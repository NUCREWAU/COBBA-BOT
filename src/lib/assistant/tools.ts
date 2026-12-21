import "server-only";

import { PDFDocument, degrees } from "pdf-lib";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/lib/auth/guard";
import { buildPackZip } from "@/lib/platform/pack";
import { recordEvent } from "@/lib/engine/events";
import { mailConfigured, sendMail } from "@/lib/integrations/mail";
import { chaseSms } from "@/lib/brand/outbound";
import { sendSms, smsConfigured } from "@/lib/integrations/sms";
import { refereeChaseSms } from "@/lib/references/copy";
import { createAdminClient } from "@/lib/supabase/admin";
import { readStored } from "@/lib/documents/save";
import { maskSensitive } from "./mask";
import type { AssistantCard, AssistantReply } from "./types";

type Session = { supabase: SupabaseClient; profile: Profile };

type MobRow = {
  id: string;
  start_on: string | null;
  run_state: string | null;
  client_name: string | null;
  site_name: string | null;
  role_name: string | null;
  template_id: string | null;
  candidates: { id: string; full_name: string; phone: string | null; email: string | null } | { id: string; full_name: string; phone: string | null; email: string | null }[] | null;
  mobilisation_items: { id: string; title: string; status: string }[] | null;
};

function person(row: MobRow) {
  const value = Array.isArray(row.candidates) ? row.candidates[0] : row.candidates;
  return value ?? { id: "", full_name: "Candidate", phone: null, email: null };
}

function openItems(row: MobRow) {
  return (row.mobilisation_items ?? []).filter((item) => item.status !== "done" && item.status !== "na");
}

function auDate(value: string | null) {
  if (!value) return "no start date";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

async function loadMobs(session: Session) {
  const result = await session.supabase
    .from("mobilisations")
    .select("id, start_on, run_state, client_name, site_name, role_name, template_id, candidates(id, full_name, phone, email), mobilisation_items(id, title, status)")
    .eq("tenant_id", session.profile.tenant_id)
    .neq("run_state", "archived");
  return (result.data ?? []) as MobRow[];
}

async function log(session: Session, action: string, entityId: string | null, detail: Record<string, unknown>, mobilisationId?: string) {
  await session.supabase.rpc("log_assistant_action", {
    p_action: action,
    p_entity: "assistant",
    p_entity_id: entityId,
    p_detail: { ...detail, by: `Cobba Bot (assistant) · ${session.profile.full_name || "team"}` },
  });
  if (mobilisationId) {
    await recordEvent(session.supabase, {
      tenantId: session.profile.tenant_id,
      mobilisationId,
      kind: "assistant",
      detail: `Cobba Bot (assistant) · ${session.profile.full_name || "team"} · ${action}`,
    });
  }
}

async function saveDraft(session: Session, kind: NonNullable<AssistantCard["channel"]>, payload: Record<string, unknown>) {
  const saved = await session.supabase
    .from("assistant_drafts")
    .insert({
      tenant_id: session.profile.tenant_id,
      user_id: session.profile.id,
      kind,
      payload,
      status: "draft",
    })
    .select("id")
    .maybeSingle();
  return saved.data?.id as string | undefined;
}

function findMob(rows: MobRow[], text: string) {
  const needle = text.toLowerCase();
  return rows.find((row) => {
    const name = person(row).full_name.toLowerCase();
    return name.length > 1 && needle.includes(name);
  }) ?? null;
}

async function deskTenantFacts(session: Session) {
  const member = await session.supabase
    .from("customer_members")
    .select("customer_id")
    .eq("user_id", session.profile.id)
    .limit(1)
    .maybeSingle();
  const customerId = typeof member.data?.customer_id === "string" ? member.data.customer_id : "";
  const subscription = await session.supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("tenant_id", session.profile.tenant_id)
    .maybeSingle();
  const lines: string[] = [];
  if (subscription.data?.plan) {
    lines.push(`Subscription plan: ${subscription.data.plan}${subscription.data.status ? ` (${subscription.data.status})` : ""}.`);
  }
  if (!customerId) return lines.join(" ");
  const [customer, vacancies] = await Promise.all([
    session.supabase.from("customers").select("name, plan_tier, approval_status").eq("id", customerId).maybeSingle(),
    session.supabase.from("vacancies").select("title, status, positions").eq("customer_id", customerId).neq("status", "hired").neq("status", "closed"),
  ]);
  if (customer.data?.name) lines.push(`Customer ${customer.data.name}.`);
  if (customer.data?.plan_tier) lines.push(`Portal plan: ${customer.data.plan_tier}.`);
  if (customer.data?.approval_status) lines.push(`Customer Set-up approval: ${customer.data.approval_status}.`);
  const liveVacancies = vacancies.data ?? [];
  lines.push(
    liveVacancies.length
      ? `Active vacancies: ${liveVacancies.map((vacancy) => `${vacancy.title} (${vacancy.status})`).join("; ")}.`
      : "No active vacancies.",
  );
  return lines.join(" ");
}

export async function factsForModel(session: Session) {
  const rows = await loadMobs(session);
  const needs = rows.filter((row) => openItems(row).length > 0);
  const tenant = await deskTenantFacts(session);
  return maskSensitive(
    [
      tenant,
      `${rows.length} open ${rows.length === 1 ? "mobilisation" : "mobilisations"}.`,
      needs.length
        ? `Missing documents: ${needs.slice(0, 12).map((row) => `${person(row).full_name} needs ${openItems(row).map((item) => item.title).slice(0, 4).join(", ")}`).join("; ")}.`
        : "No missing mobilisation documents are recorded.",
      rows
        .slice(0, 30)
        .map((row) => {
          const who = person(row);
          const missing = openItems(row).map((item) => item.title).slice(0, 4).join(", ") || "ready";
          return `${who.full_name}: start ${auDate(row.start_on)}; ${missing}`;
        })
        .join("\n") || "No open mobilisations.",
    ].filter(Boolean).join("\n"),
  );
}

export async function answerAssistant(session: Session, raw: string): Promise<AssistantReply> {
  const text = raw.trim();
  const lower = text.toLowerCase();
  const smallTalk = deskSmallTalk(text);
  if (smallTalk) return { body: smallTalk, cards: [] };
  const rows = await loadMobs(session);

  if (/log |contact log|add a note|follow[- ]?up/.test(lower) && !/chase/.test(lower)) {
    const target = findMob(rows, text) ?? rows[0] ?? null;
    if (!target) return { body: "Tell me who the note is for.", cards: [] };
    const note = text.replace(/^.*?(?:note|follow[- ]?up|log)\s*/i, "").trim().slice(0, 240) || "Follow-up scheduled.";
    const saved = await session.supabase.from("contacts").insert({
      tenant_id: session.profile.tenant_id,
      mobilisation_id: target.id,
      by_name: `Cobba Bot (assistant) · ${session.profile.full_name || "team"}`,
      channel: "note",
      note,
    });
    if (saved.error) return { body: "The contact log is not ready yet.", cards: [] };
    await log(session, "added a contact-log entry", target.id, { mobilisationId: target.id }, target.id);
    return {
      body: `Logged a note for ${person(target).full_name}. Nothing was sent.`,
      cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: person(target).full_name, state: "Logged ✓" }] }],
    };
  }

  if (/chase all|chase overdue|chase everyone/.test(lower)) {
    const targets = rows.filter((row) => openItems(row).length > 0 && row.run_state !== "complete");
    if (targets.length > 10) {
      const draftId = await saveDraft(session, "bulk", { mobilisationIds: targets.map((row) => row.id), count: targets.length });
      await log(session, "bulk chase needs confirmation", null, { count: targets.length });
      return {
        body: `That chase covers ${targets.length} people. Confirm the count before I prepare anything.`,
        cards: [{
          kind: "confirm",
          title: `CONFIRM · ${targets.length} PEOPLE`,
          lines: [{ label: "People in this chase", state: String(targets.length) }],
          draftId,
          channel: "bulk",
          count: targets.length,
        }],
      };
    }
    if (targets.length === 0) return { body: "Nobody has an overdue checklist item.", cards: [] };
    const cards: AssistantCard[] = [];
    for (const target of targets) {
      const drafted = await draftChase(session, target, /email/.test(lower) ? "email" : "sms");
      cards.push(...drafted.cards);
    }
    return { body: `I prepared ${cards.length} draft${cards.length === 1 ? "" : "s"}. Nothing has been sent.`, cards };
  }

  if (/chase|follow up|text |sms|email /.test(lower) && !/who|what|summar/.test(lower)) {
    const channel = /email/.test(lower) ? "email" : "sms";
    if (/referee|reference/.test(lower)) return draftReferee(session, text, channel, rows);
    const target = findMob(rows, text) ?? rows.find((row) => openItems(row).length > 0) ?? null;
    return draftChase(session, target, channel);
  }

  if (/build|rebuild|mobe pack/.test(lower)) {
    const target = findMob(rows, text) ?? rows.find((row) => openItems(row).length === 0) ?? null;
    if (!target) return { body: "I could not find a mobilisation to pack.", cards: [] };
    const built = await buildPackZip(session.supabase, {
      tenantId: session.profile.tenant_id,
      mobilisationId: target.id,
      title: `${target.role_name ?? "Role"} · ${target.client_name ?? "Client"} · ${target.site_name ?? "Site"}`,
    });
    if (!built.ok) return { body: built.message, cards: [] };
    const inbox = await packInbox(session, target);
    const draftId = await saveDraft(session, "pack", {
      mobilisationId: target.id,
      to: inbox,
      body: "The completed onboarding pack is attached.",
      subject: "Onboarding pack ready",
    });
    await log(session, "built a Mobe Pack", target.id, { mobilisationId: target.id }, target.id);
    return {
      body: "The Mobe Pack is built. Nothing has been emailed.",
      cards: [{
        kind: "draft",
        title: `DRAFT EMAIL · TO ${inbox || "the client"}`,
        lines: [{ label: person(target).full_name, state: "Pack ready" }],
        draftId,
        channel: "pack",
        to: inbox,
        body: "The completed onboarding pack is attached.",
      }],
    };
  }

  if (/mark .+ (done|n\/a|na)|set .+ (done|n\/a)/.test(lower)) {
    const target = findMob(rows, text);
    const item = target ? openItems(target).find((entry) => lower.includes(entry.title.toLowerCase())) ?? openItems(target)[0] : null;
    if (!target || !item) return { body: "Tell me the person and the checklist item to update.", cards: [] };
    const status = /n\/a|\bna\b/.test(lower) ? "na" : "done";
    const note = text.slice(0, 240);
    const saved = await session.supabase.from("mobilisation_items").update({ status, note }).eq("id", item.id).eq("mobilisation_id", target.id);
    if (saved.error) return { body: "That checklist item could not be updated.", cards: [] };
    await log(session, `marked ${item.title} ${status}`, item.id, { itemId: item.id, status }, target.id);
    return {
      body: `${item.title} is marked ${status === "na" ? "N/A" : "done"}.`,
      cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: item.title, state: status === "na" ? "N/A ✓" : "Filed ✓" }] }],
    };
  }

  if (/rotate|crop|merge|extract|rename|file /.test(lower)) {
    return editDocument(session, text, rows);
  }

  if (/summar|this week|yesterday|changed/.test(lower)) {
    const ready = rows.filter((row) => openItems(row).length === 0).length;
    const needs = rows.filter((row) => (row.mobilisation_items ?? []).some((item) => item.status === "needs_you")).length;
    const since = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString();
    const events = await session.supabase.from("mobilisation_events").select("detail, created_at").gte("created_at", since).limit(8);
    await log(session, "summary", null, { ready, needs });
    const changed = (events.data ?? []).map((event) => ({ label: String(event.detail).slice(0, 80), state: "Updated" }));
    return {
      body: `${rows.length} mobilisations are open. ${ready} are ready. ${needs} need a person.`,
      cards: [{
        kind: "result",
        title: /yesterday|changed/.test(lower) ? "CHANGED SINCE YESTERDAY" : "SUMMARY",
        lines: [
          { label: "Open mobilisations", state: String(rows.length) },
          { label: "Ready", state: String(ready) },
          { label: "Needs you", state: String(needs) },
          ...changed.slice(0, 4),
        ],
      }],
    };
  }

  if (/start|starting|ready this week/.test(lower)) {
    if (/ready this week|how many/.test(lower)) {
      const ready = rows.filter((row) => openItems(row).length === 0);
      return {
        body: `${ready.length} ${ready.length === 1 ? "person is" : "people are"} ready.`,
        cards: [{ kind: "result", title: "READY", lines: ready.slice(0, 8).map((row) => ({ label: person(row).full_name, state: auDate(row.start_on) })) }],
      };
    }
    const lines = rows
      .filter((row) => row.start_on)
      .sort((a, b) => String(a.start_on).localeCompare(String(b.start_on)))
      .slice(0, 8)
      .map((row) => ({ label: person(row).full_name, state: auDate(row.start_on) }));
    return {
      body: lines.length ? "These are the next start dates." : "No start dates are booked yet.",
      cards: lines.length ? [{ kind: "result", title: "START DATES", lines }] : [],
    };
  }

  const needs = rows.filter((row) => (row.mobilisation_items ?? []).some((item) => item.status === "needs_you") || openItems(row).length > 0);
  if (/who needs|not ready|missing|overdue|needs me|\bwho\b/.test(lower) && !/who are you|what can you do/.test(lower)) {
    const lines = needs.slice(0, 8).map((row) => ({
      label: person(row).full_name,
      state: openItems(row).map((item) => item.title).slice(0, 2).join(", ") || "Ready",
    }));
    return {
      body: needs.length ? `${needs.length} ${needs.length === 1 ? "person needs" : "people need"} a look. I've listed them below.` : "Nobody is waiting on you. You're all clear.",
      cards: lines.length ? [{ kind: "result", title: "NEEDS YOU", lines }] : [],
    };
  }

  const ready = rows.filter((row) => openItems(row).length === 0).length;
  return {
    body: `I've got ${rows.length} open ${rows.length === 1 ? "mobilisation" : "mobilisations"}, and ${ready} ${ready === 1 ? "is" : "are"} ready. Ask who needs you, who starts when, or to chase an overdue item by SMS or email.`,
    cards: [],
  };
}

function deskSmallTalk(question: string) {
  const q = question.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ").trim();
  const pick = (options: string[]) => {
    let total = 0;
    for (const char of q) total = (total + char.charCodeAt(0)) % options.length;
    return options[total] ?? options[0];
  };
  if (/\b(who are you|what are you|what can you do|what do you do|how can you help)\b/.test(q)) {
    return pick([
      "I'm COBBA BOT on the Onboard desk. I can tell you who needs you, who starts when, chase an overdue item by SMS or email, or build a Mobe Pack.",
      "G'day, I'm COBBA BOT. Ask who needs you, who starts when, or what's still outstanding, and I'll pull the live list.",
    ]);
  }
  const workish = /\b(who needs|needs me|mobe|pack|chase|start|overdue|missing)\b/.test(q);
  if (!workish && q.split(" ").length <= 8 && (/^(thanks|thank you|cheers|legend|appreciate it|ta)\b/.test(q) || /\b(thanks|cheers|thank you)\b/.test(q))) {
    return pick([
      "No worries. Sing out whenever you want the live list.",
      "Anytime. Ask who needs you, or who starts when, and I'll check.",
    ]);
  }
  const greeting = /^(hey|hi|hello|g'day|gday|howdy|yo|morning|good morning|afternoon|good afternoon|evening|good evening)\b/.test(q)
    || /\b(how are you|how's it going|hows it going|how are ya|how's things|how are things)\b/.test(q);
  if (!greeting || workish) return null;
  return "Thanks for the message — what can I help you with?";
}

async function packInbox(session: Session, target: MobRow) {
  if (target.template_id) {
    const template = await session.supabase.from("templates").select("pack_emails").eq("id", target.template_id).maybeSingle();
    const emails = Array.isArray(template.data?.pack_emails) ? template.data.pack_emails.filter((item: unknown) => typeof item === "string") : [];
    if (emails[0]) return emails[0];
  }
  const tenant = await session.supabase.from("tenants").select("pack_email").eq("id", session.profile.tenant_id).maybeSingle();
  return typeof tenant.data?.pack_email === "string" ? tenant.data.pack_email : "";
}

async function draftChase(session: Session, target: MobRow | null, channel: "sms" | "email"): Promise<AssistantReply> {
  if (!target) return { body: "I could not find that person in your mobilisations.", cards: [] };
  const who = person(target);
  const missing = openItems(target).map((item) => item.title).slice(0, 3).join(", ") || "the remaining checklist items";
  const body = channel === "sms"
    ? chaseSms(who.full_name.split(" ")[0] ?? "", missing)
    : `Please send ${missing} so the mobilisation can stay on track.`;
  const to = channel === "sms" ? who.phone ?? "" : who.email ?? "";
  if (!to) return { body: `${who.full_name} has no ${channel === "sms" ? "mobile" : "email"} on file.`, cards: [] };
  const draftId = await saveDraft(session, channel, { mobilisationId: target.id, channel, to, body, subject: "Checklist items still needed" });
  await log(session, `drafted a ${channel}`, target.id, { mobilisationId: target.id, channel }, target.id);
  return {
    body: "I prepared a draft. Nothing has been sent.",
    cards: [{
      kind: "draft",
      title: `${channel === "sms" ? "DRAFT SMS" : "DRAFT EMAIL"} · TO ${who.full_name}`,
      lines: [{ label: missing, state: "Draft" }],
      draftId,
      channel,
      to: who.full_name,
      body,
    }],
  };
}

async function draftReferee(session: Session, text: string, channel: "sms" | "email", rows: MobRow[]): Promise<AssistantReply> {
  const target = findMob(rows, text) ?? rows[0] ?? null;
  if (!target) return { body: "I could not find that mobilisation.", cards: [] };
  const who = person(target);
  const referees = await session.supabase.from("referees").select("id, first_name, surname, email, mobile").eq("candidate_id", who.id).limit(4);
  const referee = (referees.data ?? [])[0];
  if (!referee) return { body: `${who.full_name} has no referee on file yet.`, cards: [] };
  const name = `${referee.first_name} ${referee.surname}`.trim();
  const to = channel === "sms" ? String(referee.mobile ?? "") : String(referee.email ?? "");
  if (!to) return { body: `${name} has no ${channel === "sms" ? "mobile" : "email"} on file.`, cards: [] };
  const body = channel === "sms"
    ? refereeChaseSms(referee.first_name)
    : `A reference is still needed. Please reply when you can.`;
  const draftId = await saveDraft(session, channel, { mobilisationId: target.id, channel, to, body, subject: "Reference still needed" });
  await log(session, `drafted a referee ${channel}`, target.id, { mobilisationId: target.id, channel }, target.id);
  return {
    body: "I prepared a draft for the referee. Nothing has been sent.",
    cards: [{
      kind: "draft",
      title: `${channel === "sms" ? "DRAFT SMS" : "DRAFT EMAIL"} · TO ${name}`,
      lines: [{ label: "Reference request", state: "Draft" }],
      draftId,
      channel,
      to: name,
      body,
    }],
  };
}

async function editDocument(session: Session, text: string, rows: MobRow[]): Promise<AssistantReply> {
  const target = findMob(rows, text);
  const itemIds = target ? (target.mobilisation_items ?? []).map((item) => item.id) : [];
  let query = session.supabase.from("documents").select("id, file_name, storage_path, mobilisation_item_id, mime_type").order("created_at", { ascending: false }).limit(8);
  if (itemIds.length > 0) query = query.in("mobilisation_item_id", itemIds);
  const docs = await query;
  const doc = (docs.data ?? [])[0];
  if (!doc) return { body: "There is no filed document to edit yet.", cards: [] };
  const lower = text.toLowerCase();
  if (/rename/.test(lower)) {
    const name = text.split(/rename(?: to)?/i)[1]?.trim().slice(0, 180);
    if (!name) return { body: "Tell me the new file name.", cards: [] };
    await session.supabase.from("documents").update({ file_name: name }).eq("id", doc.id);
    await log(session, "renamed a document", doc.id, { documentId: doc.id }, target?.id);
    return { body: `The file is now ${name}.`, cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: name, state: "Filed ✓" }] }] };
  }
  if (/file /.test(lower) && target) {
    const item = openItems(target)[0] ?? (target.mobilisation_items ?? [])[0];
    if (!item) return { body: "That checklist has no item to file against.", cards: [] };
    await session.supabase.from("documents").update({ mobilisation_item_id: item.id }).eq("id", doc.id);
    await log(session, "filed a document", doc.id, { documentId: doc.id, itemId: item.id }, target.id);
    return { body: `${doc.file_name} is filed to ${item.title}.`, cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: item.title, state: "Filed ✓" }] }] };
  }
  if (doc.mime_type && !String(doc.mime_type).includes("pdf") && !String(doc.file_name).toLowerCase().endsWith(".pdf")) {
    return { body: "That file needs to be a PDF before I can crop, rotate, merge, or extract a page.", cards: [] };
  }
  const admin = createAdminClient();
  if (!admin) return { body: "Document storage is not connected.", cards: [] };
  const bytes = await readStored(admin, doc.storage_path);
  if (!bytes) return { body: "That file could not be opened.", cards: [] };
  try {
    const pdf = await PDFDocument.load(bytes);
    if (/extract/.test(lower)) {
      const out = await PDFDocument.create();
      const [page] = await out.copyPages(pdf, [0]);
      out.addPage(page);
      const next = await out.save();
      await admin.storage.from("documents").upload(doc.storage_path, next, { contentType: "application/pdf", upsert: true });
    } else if (/merge/.test(lower)) {
      const other = (docs.data ?? [])[1];
      if (!other) return { body: "I need a second filed document to merge.", cards: [] };
      const secondBytes = await readStored(admin, other.storage_path);
      if (!secondBytes) return { body: "The second file could not be opened.", cards: [] };
      const second = await PDFDocument.load(secondBytes);
      const pages = await pdf.copyPages(second, second.getPageIndices());
      pages.forEach((page) => pdf.addPage(page));
      const next = await pdf.save();
      await admin.storage.from("documents").upload(doc.storage_path, next, { contentType: "application/pdf", upsert: true });
    } else if (/crop/.test(lower)) {
      const page = pdf.getPage(0);
      const { width, height } = page.getSize();
      page.setCropBox(width * 0.04, height * 0.04, width * 0.92, height * 0.92);
      const next = await pdf.save();
      await admin.storage.from("documents").upload(doc.storage_path, next, { contentType: "application/pdf", upsert: true });
    } else {
      for (const page of pdf.getPages()) page.setRotation(degrees((page.getRotation().angle + 90) % 360));
      const next = await pdf.save();
      await admin.storage.from("documents").upload(doc.storage_path, next, { contentType: "application/pdf", upsert: true });
    }
  } catch {
    return { body: "That file could not be edited.", cards: [] };
  }
  await log(session, "updated a document", doc.id, { documentId: doc.id }, target?.id);
  return { body: `${doc.file_name} is updated and filed.`, cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: doc.file_name, state: "Filed ✓" }] }] };
}

async function sendPackDraft(session: Session, mobilisationId: string, body: string) {
  const tenant = await session.supabase.from("tenants").select("pack_email, name").eq("id", session.profile.tenant_id).maybeSingle();
  const mob = await session.supabase.from("mobilisations").select("template_id").eq("id", mobilisationId).maybeSingle();
  let inbox = typeof tenant.data?.pack_email === "string" ? tenant.data.pack_email.trim() : "";
  if (mob.data?.template_id) {
    const template = await session.supabase.from("templates").select("pack_emails").eq("id", mob.data.template_id).maybeSingle();
    const emails = Array.isArray(template.data?.pack_emails) ? template.data.pack_emails.filter((item: unknown) => typeof item === "string" && item.includes("@")) : [];
    if (emails[0]) inbox = emails[0];
  }
  if (!inbox.includes("@")) return { ok: false as const, message: "Add the Mobe Pack email first." };
  const pack = await session.supabase.from("packs").select("storage_path").eq("mobilisation_id", mobilisationId).maybeSingle();
  if (!pack.data?.storage_path) return { ok: false as const, message: "Build the Mobe Pack before sending it." };
  const admin = createAdminClient();
  if (!admin) return { ok: false as const, message: "Storage is not connected yet." };
  const file = await admin.storage.from("documents").download(pack.data.storage_path);
  if (!file.data) return { ok: false as const, message: "The pack could not be opened." };
  if (!mailConfigured()) return { ok: false as const, message: "Email is not connected, so nothing was sent." };
  const bytes = new Uint8Array(await file.data.arrayBuffer());
  const company = typeof tenant.data?.name === "string" && tenant.data.name.trim() ? tenant.data.name.trim() : "Onboarding";
  const mailed = await sendMail({
    to: inbox,
    subject: `${company} onboarding pack ready`,
    text: body || "The completed onboarding pack is attached.",
    fromName: company,
    attachment: { filename: "MobePack.zip", content: bytes },
  });
  if (!mailed.sent) return { ok: false as const, message: "The pack is built. The email could not be sent." };
  await session.supabase.from("mobilisations").update({ pack_sent_at: new Date().toISOString() }).eq("id", mobilisationId);
  return { ok: true as const, message: "Sent." };
}

export async function confirmDraft(session: Session, draftId: string, editBody?: string): Promise<AssistantReply> {
  const draft = await session.supabase.from("assistant_drafts").select("id, kind, payload, status").eq("id", draftId).maybeSingle();
  if (!draft.data || draft.data.status !== "draft") return { body: "That draft is no longer waiting.", cards: [] };
  const payload = (draft.data.payload ?? {}) as Record<string, unknown>;
  if (draft.data.kind === "bulk") {
    const ids = Array.isArray(payload.mobilisationIds) ? payload.mobilisationIds.filter((id): id is string => typeof id === "string") : [];
    await session.supabase.from("assistant_drafts").update({ status: "sent" }).eq("id", draftId);
    await log(session, "confirmed bulk chase count", draftId, { count: ids.length });
    const rows = (await loadMobs(session)).filter((row) => ids.includes(row.id));
    const cards: AssistantCard[] = [];
    for (const target of rows) {
      const drafted = await draftChase(session, target, "sms");
      cards.push(...drafted.cards);
    }
    return { body: `Confirmed for ${ids.length} people. I prepared the drafts. Nothing has been sent.`, cards };
  }
  if (editBody) {
    await session.supabase.from("assistant_drafts").update({ payload: { ...payload, body: editBody } }).eq("id", draftId);
    return {
      body: "The draft is updated. Nothing has been sent.",
      cards: [{ kind: "draft", title: "DRAFT UPDATED", lines: [{ label: editBody.slice(0, 80) }], draftId, body: editBody, channel: draft.data.kind as AssistantCard["channel"] }],
    };
  }
  const body = String(payload.body ?? "");
  if (draft.data.kind === "sms") {
    const to = String(payload.to ?? "");
    if (!smsConfigured()) return { body: "SMS is not connected, so nothing was sent.", cards: [] };
    const sent = await sendSms(to, body);
    if (!sent) return { body: "The SMS could not be sent.", cards: [] };
  } else if (draft.data.kind === "email") {
    if (!mailConfigured()) return { body: "Email is not connected, so nothing was sent.", cards: [] };
    const mailed = await sendMail({ to: String(payload.to ?? ""), subject: String(payload.subject ?? "Checklist items still needed"), text: body });
    if (!mailed.sent) return { body: "The email could not be sent.", cards: [] };
  } else if (draft.data.kind === "pack") {
    const mobilisationId = typeof payload.mobilisationId === "string" ? payload.mobilisationId : "";
    const sent = await sendPackDraft(session, mobilisationId, body);
    if (!sent.ok) return { body: sent.message, cards: [] };
  }
  await session.supabase.from("assistant_drafts").update({ status: "sent" }).eq("id", draftId);
  const mobilisationId = typeof payload.mobilisationId === "string" ? payload.mobilisationId : undefined;
  await log(session, `sent a ${draft.data.kind}`, draftId, { draftId }, mobilisationId);
  return { body: "Sent.", cards: [{ kind: "result", title: "COMPLETED · 1 ACTION", lines: [{ label: draft.data.kind === "sms" ? "SMS" : "Email", state: "Sent ✓" }] }] };
}
