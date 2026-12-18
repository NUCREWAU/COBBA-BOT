"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { detectFields } from "./detect";
import { sha256 } from "./stamp";
import { SIGN_CATEGORIES, parseSignFields, stageForCategory, type SignCategory } from "./types";

const BUCKET = "documents";

function categoryOf(value: FormDataEntryValue | null): SignCategory {
  const found = SIGN_CATEGORIES.find((item) => item === value);
  return found ?? "Other";
}

async function storeOriginal(path: string, bytes: Uint8Array) {
  const admin = createAdminClient();
  if (!admin) return STORAGE_MESSAGE;
  const bucket = await admin.storage.getBucket(BUCKET);
  if (bucket.error) await admin.storage.createBucket(BUCKET, { public: false });
  const saved = await admin.storage.from(BUCKET).upload(path, bytes, { contentType: "application/pdf", upsert: true });
  if (saved.error) return STORAGE_MESSAGE;
  return "";
}

export async function uploadSignTemplate(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can add a document." };
  const name = String(form.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  const category = categoryOf(form.get("category"));
  const templateId = String(form.get("templateId") ?? "");
  const file = form.get("file");
  if (!name) return { message: "Add a document name." };
  if (!(file instanceof File) || file.size === 0) return { message: "Choose a PDF." };
  if (file.size > 8 * 1024 * 1024) return { message: "Keep the PDF under 8 MB." };
  if (file.type && file.type !== "application/pdf") return { message: "That file needs to be a PDF." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength < 5 || String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return { message: "That file needs to be a PDF." };
  let detected;
  try {
    detected = await detectFields(bytes);
  } catch {
    return { message: "That PDF could not be read." };
  }
  if (detected.pageCount === 0) return { message: "That PDF has no pages." };
  const id = randomUUID();
  const path = `${session.profile.tenant_id}/sign-templates/${id}.pdf`;
  const stored = await storeOriginal(path, bytes);
  if (stored) return { message: stored };
  const { error } = await session.supabase.from("sign_templates").insert({
    id,
    tenant_id: session.profile.tenant_id,
    name,
    category,
    storage_path: path,
    page_count: detected.pageCount,
    page_dimensions: detected.pages,
    source_sha256: sha256(bytes),
    fields: detected.fields,
    status: "ready",
  });
  if (error) return { message: "That document could not be saved." };
  const stage = Number(form.get("stage")) === 1 || Number(form.get("stage")) === 2 ? Number(form.get("stage")) : stageForCategory(category);
  if (templateId) {
    const attached = await session.supabase.from("template_items").insert({
      tenant_id: session.profile.tenant_id,
      template_id: templateId,
      section_label: `Stage ${stage}`,
      section_order: stage,
      item_order: 0,
      title: name,
      actor: "person",
      requires_document: true,
      kind: "contract",
      stage,
      sign_template_id: id,
    });
    if (attached.error) return { message: "The PDF is saved. It could not be added to this checklist." };
    revalidatePath(`/app/setup/${templateId}`);
    redirect(`/app/setup/${templateId}?sign=${id}`);
  }
  revalidatePath("/app/setup/documents");
  redirect(`/app/setup/documents/${id}`);
}

export async function saveSignFields(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can edit fields." };
  const id = String(form.get("id") ?? "");
  let fields;
  try {
    fields = parseSignFields(JSON.parse(String(form.get("fields") ?? "[]")));
  } catch {
    return { message: "Those fields could not be read." };
  }
  const { error } = await session.supabase.from("sign_templates").update({ fields, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { message: "Those fields could not be saved." };
  revalidatePath(`/app/setup/documents/${id}`);
  revalidatePath("/app/setup");
  return { message: `${fields.length} field${fields.length === 1 ? "" : "s"} saved.` };
}

export async function redetectSignFields(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can detect fields." };
  const id = String(form.get("id") ?? "");
  const admin = createAdminClient();
  if (!admin) return { message: STORAGE_MESSAGE };
  const row = await session.supabase.from("sign_templates").select("storage_path").eq("id", id).maybeSingle();
  if (!row.data) return { message: "That document could not be found." };
  const file = await admin.storage.from(BUCKET).download(row.data.storage_path);
  if (!file.data) return { message: STORAGE_MESSAGE };
  const bytes = new Uint8Array(await file.data.arrayBuffer());
  let detected;
  try {
    detected = await detectFields(bytes);
  } catch {
    return { message: "That PDF could not be read." };
  }
  const { error } = await session.supabase
    .from("sign_templates")
    .update({ fields: detected.fields, page_count: detected.pageCount, page_dimensions: detected.pages, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { message: "Fields could not be detected again." };
  revalidatePath(`/app/setup/documents/${id}`);
  const templateId = String(form.get("templateId") ?? "");
  if (templateId) redirect(`/app/setup/${templateId}?sign=${id}`);
  redirect(`/app/setup/documents/${id}`);
}

export async function attachSignTemplate(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can add a document." };
  const templateId = String(form.get("templateId") ?? "");
  const signId = String(form.get("signId") ?? "");
  const row = await session.supabase.from("sign_templates").select("id, name, category").eq("id", signId).maybeSingle();
  if (!row.data) return { message: "Choose a saved PDF." };
  const stage = Number(form.get("stage")) === 1 || Number(form.get("stage")) === 2 ? Number(form.get("stage")) : stageForCategory(row.data.category);
  const existing = await session.supabase.from("template_items").select("id").eq("template_id", templateId).eq("sign_template_id", signId).maybeSingle();
  if (existing.data) return { message: "That PDF is already on this checklist." };
  const { error } = await session.supabase.from("template_items").insert({
    tenant_id: session.profile.tenant_id,
    template_id: templateId,
    section_label: `Stage ${stage}`,
    section_order: stage,
    item_order: 0,
    title: row.data.name,
    actor: "person",
    requires_document: true,
    kind: "contract",
    stage,
    sign_template_id: signId,
  });
  if (error) return { message: "That PDF could not be added." };
  revalidatePath(`/app/setup/${templateId}`);
  return { message: `${row.data.name} is on this checklist, stage ${stage}.` };
}

export async function attachPdfToItem(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can attach a PDF." };
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const signId = String(form.get("signId") ?? "");
  const item = await session.supabase.from("template_items").select("id").eq("id", itemId).eq("template_id", templateId).maybeSingle();
  const pdf = await session.supabase.from("sign_templates").select("id, name").eq("id", signId).maybeSingle();
  if (!item.data || !pdf.data) return { message: "Choose a checklist item and a saved PDF." };
  const { error } = await session.supabase.from("template_items").update({ sign_template_id: signId }).eq("id", itemId).eq("template_id", templateId);
  if (error) return { message: "That PDF could not be attached." };
  revalidatePath(`/app/setup/${templateId}`);
  return { message: `${pdf.data.name} is attached to this item.` };
}

export async function uploadPdfToItem(_prev: { message: string } | null, form: FormData) {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can attach a PDF." };
  const templateId = String(form.get("templateId") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const file = form.get("file");
  const item = await session.supabase.from("template_items").select("id, title").eq("id", itemId).eq("template_id", templateId).maybeSingle();
  if (!item.data) return { message: "That checklist item could not be found." };
  if (!(file instanceof File) || file.size === 0) return { message: "Choose a PDF." };
  if (file.size > 8 * 1024 * 1024) return { message: "Keep the PDF under 8 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength < 5 || String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return { message: "That file needs to be a PDF." };
  let detected;
  try {
    detected = await detectFields(bytes);
  } catch {
    return { message: "That PDF could not be read." };
  }
  if (detected.pageCount === 0) return { message: "That PDF has no pages." };
  const id = randomUUID();
  const path = `${session.profile.tenant_id}/sign-templates/${id}.pdf`;
  const stored = await storeOriginal(path, bytes);
  if (stored) return { message: stored };
  const name = String(form.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 160) || item.data.title.slice(0, 160);
  const { error } = await session.supabase.from("sign_templates").insert({
    id,
    tenant_id: session.profile.tenant_id,
    name,
    category: "Other",
    storage_path: path,
    page_count: detected.pageCount,
    page_dimensions: detected.pages,
    source_sha256: sha256(bytes),
    fields: detected.fields,
    status: "ready",
  });
  if (error) return { message: "That document could not be saved." };
  const linked = await session.supabase.from("template_items").update({ sign_template_id: id }).eq("id", itemId).eq("template_id", templateId);
  if (linked.error) return { message: "The PDF is saved. It could not be attached to this item." };
  revalidatePath(`/app/setup/${templateId}`);
  return { message: `${name} is attached to this item.` };
}
