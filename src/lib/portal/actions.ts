"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { advanceMobilisation, setMobilisationControl } from "@/lib/engine/run";
import { parseRefereeRows } from "@/lib/references/people";
import { createAdminClient } from "@/lib/supabase/admin";
import { ACCENT_SWATCHES, validAbn } from "./abn";
import { parseAuDate } from "./present";

export type FormState = { message: string } | null;

const uuid = z.string().uuid();

function issue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the form.";
}

export async function markPortalItem(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      itemId: uuid,
      mobilisationId: uuid,
      status: z.enum(["done", "na", "needs_you", "queued", "in_progress"]),
      note: z.string().trim().max(240).optional().or(z.literal("")),
    })
    .safeParse({
      itemId: form.get("itemId"),
      mobilisationId: form.get("mobilisationId"),
      status: form.get("status"),
      note: String(form.get("note") ?? ""),
    });
  if (!parsed.success) return { message: issue(parsed.error) };
  const saved = await session.supabase
    .from("mobilisation_items")
    .update({ status: parsed.data.status, note: parsed.data.note || null })
    .eq("id", parsed.data.itemId)
    .eq("mobilisation_id", parsed.data.mobilisationId);
  if (saved.error) return { message: "That item could not be updated. Apply the portal migration, then try again." };
  const mob = await session.supabase.from("mobilisations").select("run_state").eq("id", parsed.data.mobilisationId).maybeSingle();
  if (mob.data?.run_state === "running" && (parsed.data.status === "done" || parsed.data.status === "na")) {
    await advanceMobilisation(session.supabase, parsed.data.mobilisationId, { force: true });
  }
  revalidatePath("/app");
  revalidatePath(`/app/mobilisation/${parsed.data.mobilisationId}`);
  return { message: "Saved." };
}

export async function tickPortalItem(form: FormData) {
  const result = await markPortalItem(null, form);
  const id = String(form.get("mobilisationId") ?? "");
  if (result?.message && result.message !== "Saved.") redirect(`/app?c=${id}&notice=${encodeURIComponent(result.message)}`);
  redirect(`/app?c=${id}`);
}

export async function logContact(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const parsed = z
    .object({
      mobilisationId: uuid,
      channel: z.enum(["call", "sms", "email", "note"]),
      note: z.string().trim().min(2, "Add a short note.").max(240),
    })
    .safeParse({
      mobilisationId: form.get("mobilisationId"),
      channel: form.get("channel") || "note",
      note: form.get("note"),
    });
  if (!parsed.success) return { message: issue(parsed.error) };
  const saved = await session.supabase.from("contacts").insert({
    tenant_id: session.profile.tenant_id,
    mobilisation_id: parsed.data.mobilisationId,
    by_name: session.profile.full_name || "Your team",
    channel: parsed.data.channel,
    note: parsed.data.note,
  });
  if (saved.error) return { message: "Contact history is not ready yet. Apply the portal migration, then try again." };
  revalidatePath("/app");
  return { message: "Saved." };
}

export async function deployHire(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const startRaw = String(form.get("startOn") ?? "").trim();
  const startOn = startRaw ? parseAuDate(startRaw) : "";
  if (startRaw && !startOn) return { message: "Use the start date as DD/MM/YYYY." };
  const parsed = z
    .object({
      first: z.string().trim().min(1, "Add a first name.").max(80),
      last: z.string().trim().min(1, "Add a last name.").max(80),
      templateId: uuid,
      email: z.string().trim().email("Use an email address.").max(200).or(z.literal("")),
      phone: z.string().trim().max(40),
      startOn: z.string(),
      roster: z.string().trim().max(80),
      pay: z.string().trim().max(40),
      recruiter: z.string().trim().max(80),
      notes: z.string().trim().max(500),
      mode: z.enum(["draft", "deploy"]),
    })
    .safeParse({
      first: form.get("first"),
      last: form.get("last"),
      templateId: form.get("templateId"),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      startOn,
      roster: String(form.get("roster") ?? ""),
      pay: String(form.get("pay") ?? ""),
      recruiter: String(form.get("recruiter") ?? ""),
      notes: String(form.get("notes") ?? ""),
      mode: form.get("mode") === "draft" ? "draft" : "deploy",
    });
  if (!parsed.success) return { message: issue(parsed.error) };
  const referees = parseRefereeRows([
    {
      firstName: String(form.get("ref1First") ?? ""),
      surname: String(form.get("ref1Last") ?? ""),
      company: String(form.get("ref1Company") ?? ""),
      position: String(form.get("ref1Position") ?? ""),
      email: String(form.get("ref1Email") ?? ""),
      mobile: String(form.get("ref1Mobile") ?? ""),
    },
    {
      firstName: String(form.get("ref2First") ?? ""),
      surname: String(form.get("ref2Last") ?? ""),
      company: String(form.get("ref2Company") ?? ""),
      position: String(form.get("ref2Position") ?? ""),
      email: String(form.get("ref2Email") ?? ""),
      mobile: String(form.get("ref2Mobile") ?? ""),
    },
  ]);
  if (!referees.ok) return { message: referees.message };
  const inserted = await session.supabase
    .from("candidates")
    .insert({
      tenant_id: session.profile.tenant_id,
      full_name: `${parsed.data.first} ${parsed.data.last}`.trim(),
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      roster: parsed.data.roster || null,
      pay_rate: parsed.data.pay || null,
      recruiter: parsed.data.recruiter || null,
      bot_notes: parsed.data.notes || null,
    })
    .select("id")
    .single();
  let candidateId = inserted.data?.id ?? "";
  if (inserted.error) {
    const plain = await session.supabase
      .from("candidates")
      .insert({
        tenant_id: session.profile.tenant_id,
        full_name: `${parsed.data.first} ${parsed.data.last}`.trim(),
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
      })
      .select("id")
      .single();
    if (plain.error || !plain.data) return { message: "That person could not be saved." };
    candidateId = plain.data.id;
  }
  const refs = await session.supabase.from("referees").insert(
    referees.rows.map((row) => ({
      tenant_id: session.profile.tenant_id,
      candidate_id: candidateId,
      first_name: row.firstName,
      surname: row.surname,
      company: row.company,
      position_title: row.position,
      email: row.email || null,
      mobile: row.mobile || null,
    })),
  );
  if (refs.error) return { message: "The person was saved, but the referees were not." };
  const started = await session.supabase.rpc("start_mobilisation", {
    p_candidate: candidateId,
    p_template: parsed.data.templateId,
    p_start: parsed.data.startOn || null,
  });
  if (started.error || !started.data) return { message: "The mobilisation could not be opened from that template." };
  const mobilisationId = String(started.data);
  await session.supabase
    .from("mobilisations")
    .update({
      consultant_name: parsed.data.recruiter || session.profile.full_name,
      lead_name: "Cobba Bot",
      bot_notes: parsed.data.notes || null,
    })
    .eq("id", mobilisationId);
  if (parsed.data.mode === "deploy") {
    await setMobilisationControl(session.supabase, mobilisationId, "deploy");
  }
  revalidatePath("/app");
  revalidatePath("/app/people");
  redirect(`/app?c=${mobilisationId}`);
}

function logoKind(bytes: Uint8Array, name: string) {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50) return { ext: "png", type: "image/png" };
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return { ext: "jpg", type: "image/jpeg" };
  if (bytes.length > 12 && bytes[8] === 0x57 && bytes[9] === 0x45) return { ext: "webp", type: "image/webp" };
  const text = new TextDecoder().decode(bytes.slice(0, 400)).toLowerCase();
  if ((name.endsWith(".svg") || text.includes("<svg")) && !text.includes("<script")) return { ext: "svg", type: "image/svg+xml" };
  return null;
}

export async function setTemplateOwner(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const actor = form.get("actor") === "person" ? "person" : "bot";
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(itemId).success) redirect(`/app/setup/${templateId}`);
  await session.supabase.from("template_items").update({ actor }).eq("id", itemId);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function setTemplateNeed(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const need = String(form.get("need") ?? "form");
  const kind = need === "upload" ? "document" : need === "result" ? "medical" : need === "certificate" ? "contract" : "task";
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(itemId).success) redirect(`/app/setup/${templateId}`);
  await session.supabase.from("template_items").update({ kind, requires_document: kind === "document" }).eq("id", itemId);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function moveTemplateItem(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const direction = form.get("direction") === "down" ? 1 : -1;
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(itemId).success) redirect(`/app/setup/${templateId}`);
  const current = await session.supabase.from("template_items").select("id, section_order, item_order, section_label").eq("template_id", templateId);
  const rows = (current.data ?? []) as { id: string; section_order: number; item_order: number; section_label: string }[];
  const item = rows.find((row) => row.id === itemId);
  if (!item) redirect(`/app/setup/${templateId}`);
  const siblings = rows.filter((row) => row.section_order === item.section_order && row.section_label === item.section_label).sort((a, b) => a.item_order - b.item_order);
  const index = siblings.findIndex((row) => row.id === itemId);
  const swap = siblings[index + direction];
  if (!swap) redirect(`/app/setup/${templateId}`);
  await session.supabase.from("template_items").update({ item_order: swap.item_order }).eq("id", item.id);
  await session.supabase.from("template_items").update({ item_order: item.item_order }).eq("id", swap.id);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function duplicateTemplate(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(templateId).success) redirect("/app/setup");
  const source = await session.supabase.from("templates").select("client_id, site_id, role_id, name").eq("id", templateId).maybeSingle();
  if (!source.data) redirect("/app/setup");
  const copy = await session.supabase
    .from("templates")
    .insert({
      tenant_id: session.profile.tenant_id,
      client_id: source.data.client_id,
      site_id: source.data.site_id,
      role_id: source.data.role_id,
      name: `${source.data.name} copy`.slice(0, 160),
    })
    .select("id")
    .single();
  if (!copy.data) redirect("/app/setup");
  const items = await session.supabase.from("template_items").select("section_label, section_order, item_order, title, actor, kind, requires_document, form_fields, enabled, sign_template_id, stage").eq("template_id", templateId);
  if ((items.data ?? []).length > 0) {
    await session.supabase.from("template_items").insert(
      (items.data ?? []).map((item) => ({
        tenant_id: session.profile.tenant_id,
        template_id: copy.data.id,
        section_label: item.section_label,
        section_order: item.section_order,
        item_order: item.item_order,
        title: item.title,
        actor: item.actor,
        kind: item.kind,
        requires_document: item.requires_document,
        form_fields: item.form_fields,
        enabled: item.enabled,
        sign_template_id: item.sign_template_id,
        stage: item.stage,
      })),
    );
  }
  revalidatePath("/app/setup");
  redirect(`/app/setup/${copy.data.id}`);
}

export async function renameTemplateItem(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(itemId).success || title.length < 1) redirect(`/app/setup/${templateId}`);
  await session.supabase.from("template_items").update({ title }).eq("id", itemId);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function addTemplateSection(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const label = String(form.get("section") ?? "New section").trim().slice(0, 80) || "New section";
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(templateId).success) redirect("/app/setup");
  const current = await session.supabase.from("template_items").select("section_order").eq("template_id", templateId);
  const next = Math.max(-1, ...(current.data ?? []).map((row) => Number(row.section_order))) + 1;
  await session.supabase.from("template_items").insert({
    tenant_id: session.profile.tenant_id,
    template_id: templateId,
    section_label: label,
    section_order: Math.min(next, 99),
    item_order: 0,
    title: "New item",
    actor: "bot",
    kind: "task",
    requires_document: false,
  });
  revalidatePath(`/app/setup/${templateId}`);
}

export async function addTemplateItem(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const section = String(form.get("section") ?? "").trim().slice(0, 80);
  const sectionOrder = Number(form.get("sectionOrder") ?? 0);
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(templateId).success || !section) redirect(`/app/setup/${templateId}`);
  const current = await session.supabase.from("template_items").select("item_order").eq("template_id", templateId).eq("section_order", sectionOrder).eq("section_label", section);
  const next = Math.max(-1, ...(current.data ?? []).map((row) => Number(row.item_order))) + 1;
  await session.supabase.from("template_items").insert({
    tenant_id: session.profile.tenant_id,
    template_id: templateId,
    section_label: section,
    section_order: sectionOrder,
    item_order: Math.min(next, 199),
    title: "New item",
    actor: "bot",
    kind: "task",
    requires_document: false,
  });
  revalidatePath(`/app/setup/${templateId}`);
}

export async function reorderTemplateItems(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const ids = String(form.get("ids") ?? "").split(",").map((id) => id.trim()).filter((id) => uuid.safeParse(id).success);
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(templateId).success) redirect(`/app/setup/${templateId}`);
  for (let index = 0; index < ids.length; index += 1) {
    await session.supabase.from("template_items").update({ item_order: index }).eq("id", ids[index]).eq("template_id", templateId);
  }
  revalidatePath(`/app/setup/${templateId}`);
}

export async function retargetTemplate(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const clientId = String(form.get("clientId") ?? "");
  const siteId = String(form.get("siteId") ?? "");
  const roleId = String(form.get("roleId") ?? "");
  if (!canWriteSetup(session.profile.role) || ![templateId, clientId, siteId, roleId].every((id) => uuid.safeParse(id).success)) {
    redirect(`/app/setup/${templateId}`);
  }
  await session.supabase.from("templates").update({ client_id: clientId, site_id: siteId, role_id: roleId }).eq("id", templateId);
  revalidatePath(`/app/setup/${templateId}`);
  revalidatePath("/app/setup");
}

export async function importMobilisations(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return { message: "This page is for the team." };
  const text = String(form.get("csv") ?? "").trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return { message: "Add a header row and at least one hire." };
  const header = lines[0].split(",").map((cell) => cell.trim().toLowerCase());
  const index = (name: string) => header.indexOf(name);
  const templates = await session.supabase.from("templates").select("id, name");
  const byName = new Map((templates.data ?? []).map((row) => [row.name.trim().toLowerCase(), row.id]));
  let saved = 0;
  for (const line of lines.slice(1)) {
    const cells = line.split(",").map((cell) => cell.trim());
    const first = cells[index("first")] ?? "";
    const last = cells[index("last")] ?? "";
    const templateName = (cells[index("template")] ?? "").toLowerCase();
    const templateId = byName.get(templateName);
    if (!first || !last || !templateId) continue;
    const person = await session.supabase
      .from("candidates")
      .insert({
        tenant_id: session.profile.tenant_id,
        full_name: `${first} ${last}`.slice(0, 120),
        email: cells[index("email")] || null,
        phone: cells[index("phone")] || null,
      })
      .select("id")
      .single();
    if (!person.data) continue;
    const start = cells[index("start")] ?? "";
    const started = await session.supabase.rpc("start_mobilisation", {
      p_candidate: person.data.id,
      p_template: templateId,
      p_start: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : null,
    });
    if (started.data) saved += 1;
  }
  revalidatePath("/app");
  revalidatePath("/app/candidates");
  return { message: saved > 0 ? `Imported ${saved} mobilisation${saved === 1 ? "" : "s"}. Nothing was texted.` : "No rows matched a saved template." };
}

export async function saveTemplateBundle(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const clientId = String(form.get("clientId") ?? "");
  const siteId = String(form.get("siteId") ?? "");
  const roleId = String(form.get("roleId") ?? "");
  if (!canWriteSetup(session.profile.role) || ![templateId, clientId, siteId, roleId].every((id) => uuid.safeParse(id).success)) {
    redirect(`/app/setup/${templateId}`);
  }
  await session.supabase.from("templates").update({ client_id: clientId, site_id: siteId, role_id: roleId }).eq("id", templateId);
  const emails = String(form.get("emails") ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"))
    .slice(0, 6);
  await session.supabase.from("templates").update({ pack_emails: emails }).eq("id", templateId);
  for (const [key, value] of form.entries()) {
    if (!key.startsWith("title:")) continue;
    const itemId = key.slice(6);
    const title = String(value).trim().slice(0, 160);
    if (!uuid.safeParse(itemId).success || !title) continue;
    await session.supabase.from("template_items").update({ title }).eq("id", itemId).eq("template_id", templateId);
  }
  revalidatePath(`/app/setup/${templateId}`);
  revalidatePath("/app/setup");
  redirect(`/app/setup/${templateId}`);
}

export async function savePhoneTemplateItem(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  const section = String(form.get("section") ?? "").trim().slice(0, 80);
  const actor = form.get("actor") === "person" ? "person" : "bot";
  const need = String(form.get("need") ?? "form");
  const kind = need === "upload" ? "document" : need === "result" ? "medical" : need === "certificate" ? "contract" : "task";
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(itemId).success || !title || !section) redirect(`/app/setup/${templateId}`);
  const current = await session.supabase.from("template_items").select("section_order").eq("template_id", templateId).eq("section_label", section).limit(1).maybeSingle();
  const patch = {
    title,
    section_label: section,
    section_order: current.data?.section_order ?? 0,
    actor,
    kind,
    requires_document: kind === "document",
    check_expiry: form.get("checkExpiry") === "on",
    include_in_pack: form.get("includeInPack") === "on",
    allow_na: form.get("allowNa") === "on",
  };
  const saved = await session.supabase.from("template_items").update(patch).eq("id", itemId).eq("template_id", templateId);
  if (saved.error) {
    await session.supabase.from("template_items").update({
      title,
      section_label: section,
      section_order: current.data?.section_order ?? 0,
      actor,
      kind,
      requires_document: kind === "document",
    }).eq("id", itemId).eq("template_id", templateId);
  }
  revalidatePath(`/app/setup/${templateId}`);
  redirect(`/app/setup/${templateId}`);
}

export async function saveTemplatePack(form: FormData) {
  const session = await requireDesk();
  const templateId = String(form.get("templateId") ?? "");
  const emails = String(form.get("emails") ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"))
    .slice(0, 6);
  if (!canWriteSetup(session.profile.role) || !uuid.safeParse(templateId).success) redirect("/app/setup");
  await session.supabase.from("templates").update({ pack_emails: emails }).eq("id", templateId);
  revalidatePath(`/app/setup/${templateId}`);
}

export async function saveCompanySetup(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const emails = String(form.get("emails") ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
  const accent = String(form.get("accent") ?? "#F26B1D").toUpperCase();
  if (!(ACCENT_SWATCHES as readonly string[]).includes(accent)) return { message: "Pick one of the six accent colours." };
  const abn = String(form.get("abn") ?? "");
  if (!validAbn(abn)) return { message: "That ABN does not pass the checksum." };
  if (!emails.every((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { message: "Each Mobe Pack address needs to be an email." };
  const file = form.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 1_500_000) return { message: "Keep the logo under 1.5 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = logoKind(bytes, file.name.toLowerCase());
    if (!kind) return { message: "Use a PNG, JPG, WebP or SVG logo." };
    const admin = createAdminClient();
    if (!admin) return { message: "Storage is not connected yet." };
    const path = `${session.profile.tenant_id}/brand/logo.${kind.ext}`;
    const bucket = await admin.storage.getBucket("documents");
    if (bucket.error) await admin.storage.createBucket("documents", { public: false });
    const stored = await admin.storage.from("documents").upload(path, bytes, { contentType: kind.type, upsert: true });
    if (stored.error) return { message: "The logo could not be stored." };
    const marked = await session.supabase.rpc("save_tenant_logo", { p_path: path });
    if (marked.error) return { message: "The logo could not be saved. Apply the portal migration if this is an SVG." };
  }
  const saved = await session.supabase.rpc("save_company_setup", {
    p_name: String(form.get("name") ?? ""),
    p_trading: String(form.get("trading") ?? ""),
    p_abn: abn,
    p_acn: String(form.get("acn") ?? ""),
    p_phone: String(form.get("phone") ?? ""),
    p_street: String(form.get("street") ?? ""),
    p_locality: String(form.get("locality") ?? ""),
    p_accent: accent,
    p_sender: String(form.get("sender") ?? ""),
    p_emails: emails,
    p_cc_site: form.get("ccSite") === "on",
    p_cc_me: form.get("ccMe") === "on",
  });
  if (saved.error) {
    return { message: "Company setup storage is not ready yet. Apply the portal migration, then save again." };
  }
  revalidatePath("/app");
  revalidatePath("/app/setup/business");
  redirect("/app/setup");
}
