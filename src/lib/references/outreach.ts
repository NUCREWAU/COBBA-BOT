import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { recordEvent } from "@/lib/engine/events";
import { perthClock } from "@/lib/engine/plan";
import { allocateReferenceToken } from "@/lib/http/allocate-token";
import { tenantLinkOrigin } from "@/lib/http/origin";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";
import { sendSmsResult, smsConfigured } from "@/lib/integrations/sms";
import { referenceInvite, referenceInviteSms, referenceNudgeSms, referenceSlot } from "./copy";
import { claimRefereeSms, mobileTextedRecently, normaliseMobile } from "./mobile";

const GAP_MS = 4 * 60 * 60 * 1000;
const HOLD_MS = 15 * 60 * 1000;

type Mob = { id: string; tenant_id: string; candidate_id: string };

type RequestRow = {
  id: string;
  referee_id: string;
  token: string;
  sent_at: string | null;
  held_at: string | null;
  nudge_count: number;
  last_nudged_at: string | null;
  submitted_at: string | null;
};

type ChannelResult = "sent" | "queued" | "failed" | "skipped";

async function sendReference(
  supabase: SupabaseClient,
  mob: Mob,
  request: RequestRow,
  contact: { email: string; mobile: string },
  name: string,
  mailText: string,
  smsText: string,
  nowMs: number,
  nudge: boolean,
  company: string,
  retryHeld = false,
  skipSms = false,
) {
  const fromName = company || "Onboarding";
  const subject = nudge ? `${fromName}: a reference is still waiting` : `${fromName}: a reference request`;
  if (!retryHeld && request.held_at && nowMs - new Date(request.held_at).getTime() < HOLD_MS) return;
  const now = new Date(nowMs).toISOString();
  const claimed = retryHeld
    ? await supabase.from("reference_requests").update({ held_at: now }).eq("id", request.id).not("held_at", "is", null).select("id")
    : nudge
      ? await supabase
          .from("reference_requests")
          .update({ nudge_count: request.nudge_count + 1, last_nudged_at: now })
          .eq("id", request.id)
          .eq("nudge_count", request.nudge_count)
          .select("id")
      : await supabase.from("reference_requests").update({ sent_at: now }).eq("id", request.id).is("sent_at", null).select("id");
  if (!claimed.data?.length) return;

  const smsTask = contact.mobile && !skipSms
    ? smsConfigured()
      ? sendSmsResult(contact.mobile, smsText).then((result) => (result.ok ? "sent" : "failed") as ChannelResult)
      : Promise.resolve("queued" as ChannelResult)
    : Promise.resolve("skipped" as ChannelResult);
  const mailTask = contact.email
    ? mailConfigured()
      ? sendMail({ to: contact.email, subject, text: mailText, fromName }).then((result) => (result.sent ? "sent" : "failed") as ChannelResult)
      : Promise.resolve("queued" as ChannelResult)
    : Promise.resolve("skipped" as ChannelResult);

  const [sms, mail] = await Promise.allSettled([smsTask, mailTask]);
  const smsResult: ChannelResult = sms.status === "fulfilled" ? sms.value : "failed";
  const mailResult: ChannelResult = mail.status === "fulfilled" ? mail.value : "failed";

  if (smsResult === "sent") {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: nudge ? `Chased ${name} by text.` : `Texted ${name} for a reference.`,
    });
  } else if (smsResult === "queued") {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: `Would have texted ${name} the reference request.`,
    });
  } else if (smsResult === "failed") {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: `Could not text ${name} for a reference.`,
    });
  }

  if (mailResult === "sent") {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: nudge ? `Chased ${name} by email.` : `Emailed ${name} for a reference.`,
    });
  } else if (mailResult === "queued") {
    if (!retryHeld && contact.email) {
      await supabase.from("outbox").insert({
        tenant_id: mob.tenant_id,
        channel: "email",
        recipient: contact.email,
        subject,
        body: mailText,
        status: "queued",
      });
    }
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: `Would have emailed ${name} the reference request.`,
    });
  } else if (mailResult === "failed") {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: `Could not email ${name} for a reference.`,
    });
  }

  const delivered = smsResult === "sent" || mailResult === "sent";
  const waitingOnProvider = smsResult === "queued" || mailResult === "queued";
  if (delivered) {
    if (retryHeld || request.held_at) await supabase.from("reference_requests").update({ held_at: null, sent_at: request.sent_at ?? now }).eq("id", request.id);
    return;
  }
  if (waitingOnProvider && !retryHeld) {
    await supabase.from("reference_requests").update({ held_at: now }).eq("id", request.id);
    return;
  }
  if (retryHeld) return;
  await supabase
    .from("reference_requests")
    .update(
      nudge
        ? { nudge_count: request.nudge_count, last_nudged_at: request.last_nudged_at, held_at: now }
        : { sent_at: null, held_at: now },
    )
    .eq("id", request.id);
}

export async function chaseReferences(supabase: SupabaseClient, mob: Mob, nowMs: number) {
  const [referees, requests, person, items] = await Promise.all([
    supabase.from("referees").select("id, first_name, surname, email, mobile").eq("candidate_id", mob.candidate_id).order("created_at"),
    supabase
      .from("reference_requests")
      .select("id, referee_id, token, sent_at, held_at, nudge_count, last_nudged_at, submitted_at")
      .eq("mobilisation_id", mob.id),
    supabase.from("candidates").select("full_name").eq("id", mob.candidate_id).maybeSingle(),
    supabase.from("mobilisation_items").select("id, title, status").eq("mobilisation_id", mob.id),
  ]);
  if (referees.error || requests.error || !referees.data) return;
  const candidate = person.data?.full_name || "A candidate";
  const tenant = await supabase.from("tenants").select("name").eq("id", mob.tenant_id).maybeSingle();
  const company = String(tenant.data?.name ?? "").trim();
  const origin = await tenantLinkOrigin(supabase, mob.tenant_id);
  const awake = perthClock(new Date(nowMs)).awake;
  const byReferee = new Map((requests.data ?? []).map((row) => [row.referee_id, row as RequestRow]));
  const textedMobiles = new Set<string>();
  const recentMobiles = (referees.data ?? []).flatMap((referee) => {
    const request = byReferee.get(referee.id);
    if (!request) return [];
    return [{ refereeId: referee.id, mobile: String(referee.mobile ?? ""), sentAt: request.sent_at, nudgedAt: request.last_nudged_at }];
  });
  const smsBlocked = (mobile: string, refereeId: string) => {
    if (!mobile) return false;
    const key = normaliseMobile(mobile);
    if (!key) return false;
    if (textedMobiles.has(key)) return true;
    return mobileTextedRecently(
      recentMobiles.filter((row) => row.refereeId !== refereeId),
      mobile,
      nowMs,
    );
  };
  for (let index = 0; index < referees.data.length; index += 1) {
    const referee = referees.data[index];
    const name = `${referee.first_name} ${referee.surname}`.trim();
    const email = String(referee.email ?? "").trim();
    const mobile = String(referee.mobile ?? "").trim();
    const item = (items.data ?? []).find((row) => referenceSlot(row.title) === index + 1);
    let request: RequestRow | undefined = byReferee.get(referee.id);
    if (!request) {
      const inserted = await supabase
        .from("reference_requests")
        .insert({
          tenant_id: mob.tenant_id,
          mobilisation_id: mob.id,
          candidate_id: mob.candidate_id,
          referee_id: referee.id,
          token: await allocateReferenceToken(supabase),
        })
        .select("id, referee_id, token, sent_at, held_at, nudge_count, last_nudged_at, submitted_at")
        .maybeSingle();
      if (!inserted.data) continue;
      request = inserted.data as RequestRow;
    }
    if (!request) continue;
    if (request.submitted_at) continue;
    if (!email && !mobile) {
      if (item && item.status !== "done" && item.status !== "needs_you") {
        await supabase.from("mobilisation_items").update({ status: "needs_you" }).eq("id", item.id);
        await recordEvent(supabase, {
          tenantId: mob.tenant_id,
          mobilisationId: mob.id,
          kind: "reference",
          detail: `Needs you: ${name} has no mobile or email for a reference.`,
        });
      }
      continue;
    }
    const url = `${origin}/reference/${request.token}`;
    const mailText = `${referenceInvite(referee.first_name, candidate, company)}\n\n${url}`;
    const contact = { email, mobile };
    const sendNow = async (nudge: boolean, retryHeld = false) => {
      const skipSms = smsBlocked(mobile, referee.id);
      if (!skipSms && mobile) claimRefereeSms(textedMobiles, mobile);
      if (skipSms && mobile) {
        await recordEvent(supabase, {
          tenantId: mob.tenant_id,
          mobilisationId: mob.id,
          kind: "reference",
          detail: `Skipped a second text to the same mobile for ${name}.`,
        });
      }
      await sendReference(
        supabase,
        mob,
        request,
        contact,
        name,
        mailText,
        nudge ? referenceNudgeSms(referee.first_name, candidate, company, url) : referenceInviteSms(referee.first_name, candidate, company, url),
        nowMs,
        nudge,
        company,
        retryHeld,
        skipSms,
      );
      if (!skipSms && mobile) recentMobiles.push({ refereeId: referee.id, mobile, sentAt: new Date(nowMs).toISOString(), nudgedAt: nudge ? new Date(nowMs).toISOString() : null });
    };
    if (!request.sent_at) {
      await sendNow(false);
      continue;
    }
    if (request.held_at && (mailConfigured() || smsConfigured())) {
      await sendNow(false, true);
      continue;
    }
    const since = request.last_nudged_at ?? request.sent_at;
    if (nowMs - new Date(since).getTime() < GAP_MS || !awake) continue;
    if (request.nudge_count >= 3) {
      if (item && item.status !== "done" && item.status !== "needs_you") {
        await supabase.from("mobilisation_items").update({ status: "needs_you" }).eq("id", item.id);
        await recordEvent(supabase, {
          tenantId: mob.tenant_id,
          mobilisationId: mob.id,
          kind: "reference",
          detail: `Needs you: ${name} has not returned the reference.`,
        });
      }
      continue;
    }
    await sendNow(true);
  }
}
