"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import type { FormState } from "@/lib/platform/actions";
import { defaultSections, FIELD_KINDS, parseFields, parseMaster, type FormField, type FormSection } from "./master";

const kindSchema = z.enum(FIELD_KINDS);

function keyFor(label: string, taken: Set<string>) {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "question";
  let key = base;
  let count = 2;
  while (taken.has(key)) {
    key = `${base.slice(0, 20)}_${count}`;
    count += 1;
  }
  return key;
}

async function currentMaster() {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { session, sections: null as FormSection[] | null, message: "An owner or admin can change this." };
  const row = await session.supabase.from("form_masters").select("definition").eq("tenant_id", session.profile.tenant_id).maybeSingle();
  return { session, sections: parseMaster(row.data?.definition) ?? defaultSections(), message: "" };
}

async function writeMaster(tenantId: string, sections: FormSection[], supabase: Awaited<ReturnType<typeof requireDesk>>["supabase"]) {
  const saved = await supabase.from("form_masters").upsert(
    {
      tenant_id: tenantId,
      definition: { sections },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "tenant_id" },
  );
  if (saved.error) return { message: "The master form could not be saved." };
  revalidatePath("/app/setup/master");
  revalidatePath("/app/setup");
  return { message: "Saved. The next deployment uses this form." };
}

export async function renameMasterSection(_prev: FormState, form: FormData): Promise<FormState> {
  const loaded = await currentMaster();
  if (!loaded.sections) return { message: loaded.message };
  const key = z.string().regex(/^[a-z0-9_]{1,40}$/).safeParse(form.get("sectionKey"));
  const title = z.string().trim().min(1, "Add a title.").max(80).safeParse(form.get("title"));
  if (!key.success || !title.success) return { message: title.success ? "That section could not be found." : title.error.issues[0]?.message ?? "Add a title." };
  const sections = loaded.sections.map((section) => (section.key === key.data ? { ...section, title: title.data } : section));
  return writeMaster(loaded.session.profile.tenant_id, sections, loaded.session.supabase);
}

export async function addMasterField(_prev: FormState, form: FormData): Promise<FormState> {
  const loaded = await currentMaster();
  if (!loaded.sections) return { message: loaded.message };
  const key = z.string().regex(/^[a-z0-9_]{1,40}$/).safeParse(form.get("sectionKey"));
  const label = z.string().trim().min(1, "Add a question.").max(160).safeParse(form.get("label"));
  const kind = kindSchema.safeParse(form.get("kind"));
  if (!key.success || !label.success || !kind.success) return { message: "Check the question." };
  const target = loaded.sections.find((section) => section.key === key.data);
  if (!target) return { message: "That section could not be found." };
  if (target.fields.length >= 24) return { message: "This section already has 24 questions." };
  const options = String(form.get("options") ?? "").split(",").map((part) => part.trim()).filter(Boolean).slice(0, 20);
  if (kind.data === "choice" && options.length < 2) return { message: "Add at least two choices, separated by commas." };
  const sections = loaded.sections.map((section) => {
    if (section.key !== key.data) return section;
    if (section.fields.length >= 24) return section;
    const next: FormField = {
      key: keyFor(label.data, new Set(section.fields.map((field) => field.key))),
      label: label.data,
      kind: kind.data,
      required: form.get("required") === "on",
      ...(kind.data === "choice" ? { options } : {}),
    };
    return { ...section, fields: [...section.fields, next] };
  });
  return writeMaster(loaded.session.profile.tenant_id, sections, loaded.session.supabase);
}

export async function removeMasterField(_prev: FormState, form: FormData): Promise<FormState> {
  const loaded = await currentMaster();
  if (!loaded.sections) return { message: loaded.message };
  const sectionKey = String(form.get("sectionKey") ?? "");
  const fieldKey = String(form.get("fieldKey") ?? "");
  const section = loaded.sections.find((row) => row.key === sectionKey);
  if (!section?.fields.some((field) => field.key === fieldKey)) return { message: "That question could not be found." };
  if (section.fields.length <= 1) return { message: "Keep at least one question in each section." };
  const sections = loaded.sections.map((section) => {
    if (section.key !== sectionKey) return section;
    if (section.fields.length <= 1) return section;
    return { ...section, fields: section.fields.filter((field) => field.key !== fieldKey) };
  });
  return writeMaster(loaded.session.profile.tenant_id, sections, loaded.session.supabase);
}

export async function resetMaster(): Promise<void> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return;
  await session.supabase.from("form_masters").delete().eq("tenant_id", session.profile.tenant_id);
  revalidatePath("/app/setup/master");
}

export async function addTemplateQuestion(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const itemId = z.string().uuid().safeParse(form.get("itemId"));
  const templateId = z.string().uuid().safeParse(form.get("templateId"));
  const label = z.string().trim().min(1, "Add a question.").max(160).safeParse(form.get("label"));
  const kind = kindSchema.safeParse(form.get("kind"));
  if (!itemId.success || !templateId.success || !label.success || !kind.success) return { message: "Check the question." };
  const options = String(form.get("options") ?? "").split(",").map((part) => part.trim()).filter(Boolean).slice(0, 20);
  if (kind.data === "choice" && options.length < 2) return { message: "Add at least two choices, separated by commas." };
  const item = await session.supabase.from("template_items").select("id, form_fields").eq("id", itemId.data).eq("template_id", templateId.data).maybeSingle();
  if (!item.data) return { message: "That checklist item could not be found." };
  const fields = parseFields(item.data.form_fields);
  if (fields.length >= 12) return { message: "This item already has 12 questions." };
  const next: FormField = {
    key: keyFor(label.data, new Set(fields.map((field) => field.key))),
    label: label.data,
    kind: kind.data,
    required: form.get("required") === "on",
    ...(kind.data === "choice" ? { options } : {}),
  };
  const saved = await session.supabase.from("template_items").update({ form_fields: [...fields, next] }).eq("id", itemId.data);
  if (saved.error) return { message: "That question could not be saved." };
  revalidatePath(`/app/setup/${templateId.data}`);
  return { message: "Saved. It is added on the next deployment." };
}

export async function removeTemplateQuestion(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return { message: "An owner or admin can change this." };
  const itemId = z.string().uuid().safeParse(form.get("itemId"));
  const templateId = z.string().uuid().safeParse(form.get("templateId"));
  const fieldKey = z.string().regex(/^[a-z0-9_]{1,40}$/).safeParse(form.get("fieldKey"));
  if (!itemId.success || !templateId.success || !fieldKey.success) return { message: "That question could not be found." };
  const item = await session.supabase.from("template_items").select("id, form_fields").eq("id", itemId.data).eq("template_id", templateId.data).maybeSingle();
  if (!item.data) return { message: "That checklist item could not be found." };
  const fields = parseFields(item.data.form_fields).filter((field) => field.key !== fieldKey.data);
  const saved = await session.supabase.from("template_items").update({ form_fields: fields }).eq("id", itemId.data);
  if (saved.error) return { message: "That question could not be removed." };
  revalidatePath(`/app/setup/${templateId.data}`);
  return { message: "Removed." };
}
