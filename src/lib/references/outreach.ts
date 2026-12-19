import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { wouldHaveReference } from "@/lib/engine/copy";
import { recordEvent } from "@/lib/engine/events";
import { perthClock } from "@/lib/engine/plan";
import { safeOrigin } from "@/lib/http/origin";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";
import { referenceInvite, referenceSlot } from "./copy";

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

async function sendReference(
  supabase: SupabaseClient,
  mob: Mob,
  request: RequestRow,
  email: string,
  name: string,
  text: string,
  nowMs: number,
  nudge: boolean,
  company: string,
  retryHeld = false,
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
  const mailed = await sendMail({
    to: email,
    subject,
    text,
    fromName,
  });
  if (mailed.sent) {
    if (retryHeld || request.held_at) await supabase.from("reference_requests").update({ held_at: null, sent_at: now }).eq("id", request.id);
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: nudge ? `Chased ${name} for a reference.` : `Emailed ${name} for a reference.`,
    });
    return;
  }
  if (!mailConfigured()) {
    if (retryHeld) return;
    await supabase.from("reference_requests").update({ held_at: now }).eq("id", request.id);
    await supabase.from("outbox").insert({
      tenant_id: mob.tenant_id,
      channel: "email",
      recipient: email,
      subject,
      body: text,
      status: "queued",
    });
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "reference",
      detail: wouldHaveReference(name),
    });
    return;
  }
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
    supabase.from("referees").select("id, first_name, surname, email").eq("candidate_id", mob.candidate_id).order("created_at"),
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
  const origin = await safeOrigin();
  const awake = perthClock(new Date(nowMs)).awake;
  const byReferee = new Map((requests.data ?? []).map((row) => [row.referee_id, row as RequestRow]));
  for (let index = 0; index < referees.data.length; index += 1) {
    const referee = referees.data[index];
    const name = `${referee.first_name} ${referee.surname}`.trim();
    const item = (items.data ?? []).find((row) => referenceSlot(row.title) === index + 1);
    let request = byReferee.get(referee.id);
    if (!request) {
      const inserted = await supabase
        .from("reference_requests")
        .insert({
          tenant_id: mob.tenant_id,
          mobilisation_id: mob.id,
          candidate_id: mob.candidate_id,
          referee_id: referee.id,
          token: randomBytes(24).toString("base64url"),
        })
        .select("id, referee_id, token, sent_at, held_at, nudge_count, last_nudged_at, submitted_at")
        .maybeSingle();
      if (!inserted.data) continue;
      request = inserted.data as RequestRow;
    }
    if (request.submitted_at) continue;
    if (!referee.email) {
      if (item && item.status !== "done" && item.status !== "needs_you") {
        await supabase.from("mobilisation_items").update({ status: "needs_you" }).eq("id", item.id);
        await recordEvent(supabase, {
          tenantId: mob.tenant_id,
          mobilisationId: mob.id,
          kind: "reference",
          detail: `Needs you: ${name} has no email for a reference.`,
        });
      }
      continue;
    }
    const text = `${referenceInvite(referee.first_name, candidate, company)}\n\n${origin}/reference/${request.token}`;
    if (!request.sent_at) {
      await sendReference(supabase, mob, request, referee.email, name, text, nowMs, false, company);
      continue;
    }
    if (request.held_at && mailConfigured()) {
      await sendReference(supabase, mob, request, referee.email, name, text, nowMs, false, company, true);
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
    await sendReference(supabase, mob, request, referee.email, name, text, nowMs, true, company);
  }
}
