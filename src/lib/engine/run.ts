import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { safeOrigin } from "@/lib/http/origin";
import { documentChecksEnabled } from "@/lib/integrations/checks";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";
import { signingConfigured } from "@/lib/integrations/sign";
import { sendSms, smsConfigured } from "@/lib/integrations/sms";
import { buildPackZip } from "@/lib/platform/pack";
import { chaseReferences } from "@/lib/references/outreach";
import { recordEvent } from "./events";
import { referenceSlot } from "@/lib/references/copy";
import { DEFAULT_NUDGE, DEFAULT_SEND, outboundLine, wouldHaveChecklist, wouldHaveNudge, wouldHavePack, wouldHaveSigning } from "./copy";
import { packFileName, packInbox } from "./name";
import { natePackLine, natePass } from "./nate";
import { attachMasterChecklist } from "@/lib/forms/attach";
import { contractPreview } from "@/lib/signing/email";
import { ensureSignRequests } from "@/lib/signing/requests";
import { activeSection, nextRunState, perthClock, stepForItem, type BoardItem, type ItemSnapshot, type RunControl, type Step } from "./plan";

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
  stage: number;
  sign_template_id: string | null;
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
    holdsOpen: referenceSlot(item.title) !== null,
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
  await recordEvent(supabase, {
    tenantId: mob.tenant_id,
    mobilisationId: mob.id,
    kind: "deploy",
    detail: "Mobilisation started.",
  });
  await attachMasterChecklist(supabase, id, mob.tenant_id);
  await ensureSignRequests(supabase, id);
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
  if (!built.ok) {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "pack",
      detail: built.message,
    });
    return;
  }
  await supabase.from("mobilisation_items").update({ status: "done" }).eq("mobilisation_id", mob.id).eq("kind", "pack");
  const inbox = packInbox();
  let sent = false;
  if (mailConfigured() && inbox.includes("@") && built.bytes) {
    const mailed = await sendMail({
      to: inbox,
      subject: "Mobilisation pack ready",
      text: `${(await natePackLine()) || "The mobilisation pack is attached. A copy stays in Sydney."} File: ${fileName}`,
      attachment: { filename: fileName, content: built.bytes },
    });
    sent = mailed.sent;
  }
  if (!sent && !mailConfigured()) {
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "pack",
      detail: wouldHavePack(fileName, inbox),
    });
    await supabase.from("outbox").insert({
      tenant_id: mob.tenant_id,
      channel: "email",
      recipient: inbox,
      subject: "Mobilisation pack ready",
      body: wouldHavePack(fileName, inbox),
      status: "queued",
    });
    await supabase.from("mobilisations").update({ run_state: "complete" }).eq("id", mob.id);
    return;
  }
  await recordEvent(supabase, {
    tenantId: mob.tenant_id,
    mobilisationId: mob.id,
    kind: "pack",
    detail: sent ? `Pack emailed as ${fileName}.` : `Pack stored as ${fileName}. Email waits until mail is connected.`,
  });
  if (!sent) return;
  await supabase.from("outbox").insert({
    tenant_id: mob.tenant_id,
    channel: "email",
    recipient: inbox,
    subject: "Mobilisation pack ready",
    body: "Mobilisation pack is ready.",
    status: "sent",
  });
  await supabase
    .from("mobilisations")
    .update({ run_state: "complete", pack_sent_at: new Date().toISOString() })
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
  await chaseReferences(supabase, mob, nowMs);

  const [itemsResult, personResult] = await Promise.all([
    supabase
      .from("mobilisation_items")
      .select("id, title, kind, actor, requires_document, status, nudge_count, last_nudged_at, sent_at, viewed_at, section_label, section_order, item_order, stage, sign_template_id")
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
  const local = items.map((item) => ({ ...item }));
  const boardOf = (): BoardItem[] =>
    local.map((item) => ({
      ...snapshot(
        item,
        docs.filter((doc) => doc.mobilisation_item_id === item.id),
        requests.some((row) => row.mobilisation_item_id === item.id && row.status === "result"),
      ),
      sectionOrder: item.section_order,
      stage: item.stage ?? 2,
    }));
  const started = activeSection(boardOf());
  let planned: { item: ItemRow; step: Step }[] = [];
  let messaged = false;
  const now = new Date(nowMs).toISOString();
  for (let round = 0; round < 8; round += 1) {
    const board = boardOf();
    planned = local.map((item, index) => ({
      item,
      step: stepForItem(board[index], board, { awake: clock.awake, now: nowMs }),
    }));
    let moved = false;
    for (const row of planned) {
      if (row.step === "complete" && row.item.status !== "done") {
        await applyStep(supabase, mob, row.item, "complete", { sentOk: false, nudgeOk: false, now });
        row.item.status = "done";
        moved = true;
      } else if (row.step === "progress" && row.item.status !== "in_progress") {
        await applyStep(supabase, mob, row.item, "progress", { sentOk: false, nudgeOk: false, now });
        row.item.status = "in_progress";
        moved = true;
      }
    }
    if (moved) continue;
    if (messaged) break;
    const actionable = planned.filter((row) => row.step === "send" || row.step === "nudge" || row.step === "flag");
    if (actionable.length === 0) break;
    const token = mob.access_token;
    const origin = token ? await safeOrigin() : "";
    const link = token ? `${origin}/track/${token}` : "";
    const firstName = (person?.full_name ?? "").trim().split(/\s+/)[0] || "";
    const pass = await natePass(planned.map(({ item, step }) => ({ title: item.title, kind: item.kind, step })));
    await supabase.rpc("log_mobilisation_pass", {
      p_mobilisation: mob.id,
      p_note: pass.audit,
      p_steps: planned.map(({ item, step }) => ({ title: item.title.slice(0, 80), step, grok: pass.usedNate })),
    });
    const sendLine = outboundLine(pass.usedNate, pass.send, DEFAULT_SEND);
    const nudgeLine = outboundLine(pass.usedNate, pass.nudge, DEFAULT_NUDGE);
    const greet = firstName ? `${sendLine} ${firstName}, open: ${link}` : `${sendLine} ${link}`;
    const nudgeText = firstName ? `${nudgeLine} ${firstName}, open: ${link}` : `${nudgeLine} ${link}`;
    const channelsOff = !smsConfigured() && !mailConfigured();
    const canText = smsConfigured() && Boolean(person?.phone);
    const canMail = mailConfigured() && Boolean(person?.email);
    const sendItems = actionable.filter((row) => row.step === "send");
    const nudgeItems = actionable.filter((row) => row.step === "nudge");
    const signSend = sendItems.length > 0 && sendItems.every((row) => row.item.sign_template_id);
    let sentOk = false;
    let heldSend = false;
    if (signSend && link && !person?.email) {
      heldSend = true;
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "flag",
        detail: `Needs you: ${sendItems[0]?.item.title ?? "the contract"} has no email for the signing link.`,
      });
    } else if (signSend && link && person?.email) {
      heldSend = true;
      const preview = contractPreview({
        to: person.email,
        first: firstName,
        role: mob.role_name,
        client: mob.client_name,
        documents: sendItems.map((row) => row.item.title),
        link,
      });
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "sent",
        detail: preview.timeline,
      });
      await supabase.from("outbox").insert({
        tenant_id: mob.tenant_id,
        channel: "email",
        recipient: preview.to,
        subject: preview.subject,
        body: preview.body,
        status: "queued",
      });
    } else if (sendItems.length > 0 && link && (canText || canMail)) {
      if (canText && person?.phone) sentOk = (await sendSms(person.phone, greet.slice(0, 600))) || sentOk;
      if (canMail && person?.email) {
        const mailed = await sendMail({ to: person.email, subject: "Your Cobba Bot checklist", text: greet.slice(0, 600) });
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
    } else if (sendItems.length > 0 && link && channelsOff) {
      heldSend = true;
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "sent",
        detail: wouldHaveChecklist(sendItems[0].item.section_label),
      });
      if (person?.phone) {
        await supabase.from("outbox").insert({
          tenant_id: mob.tenant_id,
          channel: "sms",
          recipient: person.phone,
          subject: "Your Cobba Bot checklist",
          body: greet.slice(0, 600),
          status: "queued",
        });
      }
      if (person?.email) {
        await supabase.from("outbox").insert({
          tenant_id: mob.tenant_id,
          channel: "email",
          recipient: person.email,
          subject: "Your Cobba Bot checklist",
          body: greet.slice(0, 600),
          status: "queued",
        });
      }
      for (const row of sendItems) {
        if (row.item.kind !== "contract" || signingConfigured()) continue;
        await recordEvent(supabase, {
          tenantId: mob.tenant_id,
          mobilisationId: mob.id,
          kind: "sent",
          detail: wouldHaveSigning(row.item.title),
        });
      }
    }
    let nudgeOk = false;
    let heldNudge = false;
    if (nudgeItems.length > 0 && link && (canText || canMail)) {
      if (canText && person?.phone) nudgeOk = (await sendSms(person.phone, nudgeText.slice(0, 600))) || nudgeOk;
      if (canMail && person?.email) {
        const mailed = await sendMail({ to: person.email, subject: "Cobba Bot is still waiting", text: nudgeText.slice(0, 600) });
        nudgeOk = mailed.sent || nudgeOk;
      }
    } else if (nudgeItems.length > 0 && link && channelsOff) {
      heldNudge = true;
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "nudge",
        detail: wouldHaveNudge(nudgeItems.map((row) => row.item.title).join(", ")),
      });
    }
    if (sentOk && sendItems[0]) {
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "sent",
        detail: `Sent the checklist for ${sendItems[0].item.section_label}.`,
      });
    }
    if (nudgeOk && nudgeItems.length > 0) {
      await recordEvent(supabase, {
        tenantId: mob.tenant_id,
        mobilisationId: mob.id,
        kind: "nudge",
        detail: `Chased ${nudgeItems.map((row) => row.item.title).join(", ")}.`,
      });
    }
    sentOk = sentOk || heldSend;
    nudgeOk = nudgeOk || heldNudge;
    let finished = false;
    for (const row of actionable) {
      await applyStep(supabase, mob, row.item, row.step, { sentOk, nudgeOk, now });
      const automatic = row.item.actor === "bot" && row.item.kind === "task" && !row.item.requires_document;
      if (row.step === "send" && (sentOk || automatic)) {
        row.item.sent_at = now;
        row.item.status = automatic ? "done" : "sent";
        if (automatic) finished = true;
      }
      if (row.step === "nudge" && nudgeOk) row.item.nudge_count += 1;
      if (row.step === "flag") row.item.status = "needs_you";
    }
    messaged = true;
    if (!finished) break;
  }
  const nextSection = activeSection(boardOf());
  if (started !== null && nextSection !== null && started !== nextSection) {
    const from = local.find((item) => item.section_order === started)?.section_label ?? "that section";
    const to = local.find((item) => item.section_order === nextSection)?.section_label ?? "the next section";
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "section",
      detail: `Finished ${from}. Starting ${to}.`,
    });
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
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "progress",
      detail: `Started ${item.title}.`,
    });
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
  if (step === "flag" && item.status !== "needs_you") {
    await supabase.from("mobilisation_items").update({ status: "needs_you" }).eq("id", item.id);
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "flag",
      detail: `Needs you: ${item.title}.`,
    });
  }
  if (step === "complete" && item.status !== "done") {
    await supabase.from("mobilisation_items").update({ status: "done" }).eq("id", item.id);
    await recordEvent(supabase, {
      tenantId: mob.tenant_id,
      mobilisationId: mob.id,
      kind: "done",
      detail: `Finished ${item.title}.`,
    });
  }
}

export async function advanceRunning(supabase: SupabaseClient) {
  const running = await supabase.from("mobilisations").select("id").eq("run_state", "running").limit(40);
  for (const row of running.data ?? []) {
    await advanceMobilisation(supabase, row.id);
  }
}
