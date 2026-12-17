import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { safeOrigin } from "@/lib/http/origin";
import { documentChecksEnabled } from "@/lib/integrations/checks";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";
import { sendSms, smsConfigured } from "@/lib/integrations/sms";
import { buildPackZip } from "@/lib/platform/pack";
import { packFileName, packInbox } from "./name";
import { nateLines, natePackLine } from "./nate";
import { nextRunState, nextStep, perthClock, type ItemSnapshot, type RunControl, type Step } from "./plan";

type ItemRow = {
  id: string;
  title: string;
  kind: string;
  actor: string;
  requires_document: boolean;
  status: string;
  nudge_count: number;
  last_nudged_at: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  section_label: string;
  section_order: number;
  item_order: number;
};

type MobRow = {
  id: string;
  tenant_id: string;
  candidate_id: string;
  run_state: string;
  access_token: string | null;
  deployed_at: string | null;
  last_tick_at: string | null;
  pack_sent_at: string | null;
  client_name: string;
  site_name: string;
  role_name: string;
};

function snapshot(item: ItemRow, files: { check_status: string }[], hasResult: boolean): ItemSnapshot {
  return {
    status: item.status,
    kind: item.kind,
    actor: item.actor,
    requiresDocument: item.requires_document,
    nudgeCount: item.nudge_count,
    lastNudgedAt: item.last_nudged_at,
    sentAt: item.sent_at,
    viewedAt: item.viewed_at,
    hasAcceptedFile: files.some((file) => file.check_status === "accepted"),
    hasAnyFile: files.length > 0,
    hasResult,
    checksOn: documentChecksEnabled(),
  };
}

async function loadMob(supabase: SupabaseClient, id: string) {
  const mob = await supabase
    .from("mobilisations")
    .select("id, tenant_id, candidate_id, run_state, access_token, deployed_at, last_tick_at, pack_sent_at, client_name, site_name, role_name")
    .eq("id", id)
    .maybeSingle();
  return (mob.data as MobRow | null) ?? null;
}

export async function setMobilisationControl(supabase: SupabaseClient, id: string, control: RunControl) {
  const mob = await loadMob(supabase, id);
  if (!mob) return;
  const next = nextRunState(mob.run_state, control);
  if (control === "pause" && next !== "paused") return;
  const now = new Date().toISOString();
  const patch: Record<string, string | null> = { run_state: next };
  if (control === "deploy") {
    patch.paused_at = null;
    patch.archived_at = null;
    patch.deployed_at = mob.deployed_at ?? now;
    patch.access_token = mob.access_token ?? randomBytes(24).toString("base64url");
  }
  if (control === "pause") patch.paused_at = now;
  if (control === "archive") patch.archived_at = now;
  await supabase.from("mobilisations").update(patch).eq("id", id);
  if (control !== "deploy") return;
  await supabase.from("mobilisation_items").update({ status: "in_progress" }).eq("mobilisation_id", id).eq("status", "queued");
  await advanceMobilisation(supabase, id, { force: true });
}

async function finishPack(supabase: SupabaseClient, mob: MobRow, person: string) {
  if (mob.pack_sent_at) {
    await supabase.from("mobilisations").update({ run_state: "complete" }).eq("id", mob.id);
    return;
  }
  const fileName = packFileName({
    person,
    client: mob.client_name,
    site: mob.site_name,
    role: mob.role_name,
  });
  const built = await buildPackZip(supabase, {
    tenantId: mob.tenant_id,
    mobilisationId: mob.id,
    title: fileName.replace(/\.zip$/, ""),
    fileName,
  });
  if (!built.ok) return;
  await supabase.from("mobilisation_items").update({ status: "done" }).eq("mobilisation_id", mob.id).eq("kind", "pack");
  const inbox = packInbox();
  let sent = false;
  if (inbox.includes("@") && built.bytes) {
    const mailed = await sendMail({
      to: inbox,
      subject: "Mobilisation pack ready",
      text: `${(await natePackLine()) || "The mobilisation pack is attached. A copy stays in Sydney."} File: ${fileName}`,
      attachment: { filename: fileName, content: built.bytes },
    });
    sent = mailed.sent;
    await supabase.from("outbox").insert({
      tenant_id: mob.tenant_id,
      channel: "email",
      recipient: inbox,
      subject: "Mobilisation pack ready",
      body: "Mobilisation pack is ready.",
      status: sent ? "sent" : "queued",
    });
  }
  await supabase
    .from("mobilisations")
    .update({ run_state: "complete", pack_sent_at: sent ? new Date().toISOString() : mob.pack_sent_at })
    .eq("id", mob.id);
}

export async function advanceMobilisation(supabase: SupabaseClient, id: string, options?: { force?: boolean }) {
  const mob = await loadMob(supabase, id);
  if (!mob || mob.run_state !== "running") return;
  const nowMs = Date.now();
  const cutoff = new Date(nowMs - 20_000).toISOString();
  let claim = supabase
    .from("mobilisations")
    .update({ last_tick_at: new Date(nowMs).toISOString() })
    .eq("id", id)
    .eq("run_state", "running");
  if (!options?.force) claim = claim.or(`last_tick_at.is.null,last_tick_at.lt.${cutoff}`);
  const claimed = await claim.select("id");
  if (!claimed.data?.length) return;

  const [itemsResult, personResult] = await Promise.all([
    supabase
      .from("mobilisation_items")
      .select("id, title, kind, actor, requires_document, status, nudge_count, last_nudged_at, sent_at, viewed_at, section_label, section_order, item_order")
      .eq("mobilisation_id", id),
    supabase.from("candidates").select("full_name, email, phone").eq("id", mob.candidate_id).maybeSingle(),
  ]);
  const items = (itemsResult.data ?? []) as ItemRow[];
  if (items.length === 0) return;
  const person = personResult.data;
  const itemIds = items.map((item) => item.id);
  const [docsResult, requestsResult] = await Promise.all([
    supabase.from("documents").select("mobilisation_item_id, check_status").in("mobilisation_item_id", itemIds),
    supabase.from("partner_requests").select("mobilisation_item_id, status").in("mobilisation_item_id", itemIds),
  ]);
  const docs = docsResult.data ?? [];
  const requests = requestsResult.data ?? [];
  const clock = perthClock(new Date(nowMs));
  const planned = items.map((item) => {
    const files = docs.filter((doc) => doc.mobilisation_item_id === item.id);
    const hasResult = requests.some((row) => row.mobilisation_item_id === item.id && row.status === "result");
    const step = nextStep(snapshot(item, files, hasResult), { awake: clock.awake, now: nowMs });
    return { item, step };
  });

  const token = mob.access_token;
  const origin = token ? await safeOrigin() : "";
  const link = token ? `${origin}/track/${token}` : "";
  const firstName = (person?.full_name ?? "").trim().split(/\s+/)[0] || "";
  const needsCopy = planned.some((row) => row.step === "send" || row.step === "nudge");
  const lines = needsCopy
    ? await nateLines(planned.map(({ item, step }) => ({ title: item.title, kind: item.kind, step })))
    : { send: "", nudge: "", usedNate: false };
  const greet = lines.usedNate ? (firstName ? `${lines.send} ${firstName}, open: ${link}` : `${lines.send} ${link}`) : "";
  const nudgeText = lines.usedNate ? (firstName ? `${lines.nudge} ${firstName}, open: ${link}` : `${lines.nudge} ${link}`) : "";

  const canText = smsConfigured() && Boolean(person?.phone);
  const canMail = mailConfigured() && Boolean(person?.email);
  const sendItems = planned.filter((row) => row.step === "send");
  const nudgeItems = planned.filter((row) => row.step === "nudge");

  let sentOk = false;
  if (sendItems.length > 0 && link && lines.usedNate && (canText || canMail)) {
    if (canText && person?.phone) sentOk = (await sendSms(person.phone, greet.slice(0, 600))) || sentOk;
    if (canMail && person?.email) {
      const mailed = await sendMail({
        to: person.email,
        subject: "Your Cobba Bot checklist",
        text: greet.slice(0, 600),
      });
      sentOk = mailed.sent || sentOk;
      await supabase.from("outbox").insert({
        tenant_id: mob.tenant_id,
        channel: "email",
        recipient: person.email,
        subject: "Your Cobba Bot checklist",
        body: "Checklist link sent.",
        status: mailed.sent ? "sent" : "queued",
      });
    }
  }

  let nudgeOk = false;
  if (nudgeItems.length > 0 && link && lines.usedNate && (canText || canMail)) {
    if (canText && person?.phone) nudgeOk = (await sendSms(person.phone, nudgeText.slice(0, 600))) || nudgeOk;
    if (canMail && person?.email) {
      const mailed = await sendMail({
        to: person.email,
        subject: "Cobba Bot is still waiting",
        text: nudgeText.slice(0, 600),
      });
      nudgeOk = mailed.sent || nudgeOk;
    }
  }

  for (const { item, step } of planned) {
    await applyStep(supabase, mob, item, step, { sentOk, nudgeOk, now: new Date(nowMs).toISOString() });
  }

  const fresh = await supabase.from("mobilisation_items").select("status, kind").eq("mobilisation_id", id);
  const rows = fresh.data ?? [];
  const open = rows.filter((row) => row.kind !== "pack" && row.status !== "done");
  if (rows.length > 0 && open.length === 0) {
    await finishPack(supabase, mob, person?.full_name || "Candidate");
  }
}

async function applyStep(
  supabase: SupabaseClient,
  mob: MobRow,
  item: ItemRow,
  step: Step,
  input: { sentOk: boolean; nudgeOk: boolean; now: string },
) {
  if (step === "progress" && item.status !== "in_progress") {
    await supabase.from("mobilisation_items").update({ status: "in_progress" }).eq("id", item.id);
  }
  if ((item.kind === "medical" || item.kind === "background") && step !== "wait" && step !== "complete") {
    const existing = await supabase
      .from("partner_requests")
      .select("id")
      .eq("mobilisation_item_id", item.id)
      .limit(1);
    if ((existing.data ?? []).length === 0) {
      await supabase.from("partner_requests").insert({
        tenant_id: mob.tenant_id,
        mobilisation_item_id: item.id,
        kind: item.kind,
        status: "requested",
        detail: "Requested by Cobba Bot",
      });
    }
  }
  if (step === "send" && input.sentOk) {
    const doneNow = item.actor === "bot" && item.kind === "task" && !item.requires_document;
    await supabase
      .from("mobilisation_items")
      .update({
        status: doneNow ? "done" : "sent",
        sent_at: input.now,
      })
      .eq("id", item.id);
  }
  if (step === "nudge" && input.nudgeOk) {
    await supabase
      .from("mobilisation_items")
      .update({
        nudge_count: item.nudge_count + 1,
        last_nudged_at: input.now,
      })
      .eq("id", item.id);
  }
  if (step === "flag") {
    await supabase.from("mobilisation_items").update({ status: "needs_you" }).eq("id", item.id);
  }
  if (step === "complete" && item.status !== "done") {
    await supabase.from("mobilisation_items").update({ status: "done" }).eq("id", item.id);
  }
}

export async function advanceRunning(supabase: SupabaseClient) {
  const running = await supabase.from("mobilisations").select("id").eq("run_state", "running").limit(40);
  for (const row of running.data ?? []) {
    await advanceMobilisation(supabase, row.id);
  }
}
