import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { recordEvent } from "@/lib/engine/events";
import { applyNamePattern, DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { advanceMobilisation } from "@/lib/engine/run";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { stageTwoLine } from "./email";
import { sha256, stampSignedPdf } from "./stamp";
import { CONSENT_TEXT, parseSignFields, parseSignPages, type SignField } from "./types";

const BUCKET = "documents";

async function download(admin: SupabaseClient, path: string) {
  const bucket = await admin.storage.getBucket(BUCKET);
  if (bucket.error) await admin.storage.createBucket(BUCKET, { public: false });
  const file = await admin.storage.from(BUCKET).download(path);
  if (!file.data) return null;
  return new Uint8Array(await file.data.arrayBuffer());
}

function mappedValue(field: SignField, known: Record<string, string>, given: Record<string, string>) {
  const typed = (given[field.id] ?? "").replace(/\s+/g, " ").trim();
  if (typed) return typed.slice(0, 180);
  if (!field.map) return "";
  return (known[field.map] ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
}

export async function submitSign(token: string, form: FormData, meta: { ip: string; userAgent: string }) {
  if (!linkTokenOk(token)) return { ok: false as const, message: "This link is not active." };
  const admin = createAdminClient();
  if (!admin) return { ok: false as const, message: STORAGE_MESSAGE };
  if (form.get("consent") !== "yes") return { ok: false as const, message: "Tick the electronic signature consent before you sign." };
  const itemId = String(form.get("itemId") ?? "");
  const mob = await admin.from("mobilisations").select("id, tenant_id, candidate_id, run_state, role_name, site_name, client_name, start_on").eq("access_token", token).maybeSingle();
  if (!mob.data || mob.data.run_state === "archived" || mob.data.run_state === "draft") {
    return { ok: false as const, message: "This link is not active." };
  }
  const item = await admin
    .from("mobilisation_items")
    .select("id, title, status, stage, sign_template_id")
    .eq("id", itemId)
    .eq("mobilisation_id", mob.data.id)
    .maybeSingle();
  const signedItem = item.data;
  if (!signedItem?.sign_template_id) return { ok: false as const, message: "This document is not ready to sign." };
  if (signedItem.status === "done") return { ok: true as const, message: "This document is already signed." };
  const [template, person, request, tenant] = await Promise.all([
    admin.from("sign_templates").select("id, name, storage_path, source_sha256, page_dimensions, fields").eq("id", signedItem.sign_template_id).maybeSingle(),
    admin.from("candidates").select("full_name, email, phone").eq("id", mob.data.candidate_id).maybeSingle(),
    admin.from("sign_requests").select("id").eq("mobilisation_item_id", signedItem.id).maybeSingle(),
    admin.from("tenants").select("document_name_pattern, name").eq("id", mob.data.tenant_id).maybeSingle(),
  ]);
  if (!template.data) return { ok: false as const, message: "This document is not ready to sign." };
  const original = await download(admin, template.data.storage_path);
  if (!original) return { ok: false as const, message: STORAGE_MESSAGE };
  const fields = parseSignFields(template.data.fields);
  const pages = parseSignPages(template.data.page_dimensions);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date());
  const known: Record<string, string> = {
    full_name: person.data?.full_name ?? "",
    email: person.data?.email ?? "",
    mobile: person.data?.phone ?? "",
    role: mob.data.role_name ?? "",
    site: mob.data.site_name ?? "",
    client: mob.data.client_name ?? "",
    start_date: mob.data.start_on ?? "",
    today,
    dob: "",
    address: "",
  };
  let given: Record<string, string> = {};
  try {
    const parsed = JSON.parse(String(form.get("values") ?? "{}")) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      given = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value ?? "")]).slice(0, 80));
    }
  } catch {
    return { ok: false as const, message: "Those answers could not be read." };
  }
  const values: Record<string, string> = {};
  for (const field of fields) {
    if (field.kind === "signature" || field.kind === "initials") continue;
    values[field.id] = mappedValue(field, known, given);
    if (field.required && field.kind !== "checkbox" && !values[field.id]) {
      return { ok: false as const, message: `Finish ${field.label}.` };
    }
    if (field.required && field.kind === "checkbox" && given[field.id] !== "Yes") {
      return { ok: false as const, message: `Tick ${field.label}.` };
    }
    if (field.kind === "checkbox") values[field.id] = given[field.id] === "Yes" ? "Yes" : "";
  }
  const signatureText = String(form.get("signatureText") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const initialsText = String(form.get("initialsText") ?? "").replace(/\s+/g, " ").trim().slice(0, 12);
  const signaturePng = String(form.get("signaturePng") ?? "").slice(0, 180000);
  const initialsPng = String(form.get("initialsPng") ?? "").slice(0, 180000);
  if (fields.some((field) => field.kind === "signature" && field.required) && !signatureText && signaturePng.length < 40) {
    return { ok: false as const, message: "Add your signature." };
  }
  const signedAt = new Date();
  const awst = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", dateStyle: "full", timeStyle: "long" }).format(signedAt);
  const originalHash = sha256(original);
  const requestId = request.data?.id ?? signedItem.id;
  const certificate = [
    `Document title: ${template.data.name}`,
    `Document ID: ${requestId}`,
    `Original PDF SHA-256: ${template.data.source_sha256 || originalHash}`,
    "Signed PDF SHA-256: stored with this record in Sydney after this certificate is written.",
    `Signer: ${person.data?.full_name || "Candidate"}`,
    `Email: ${person.data?.email || "Not on file"}`,
    `Mobile: ${person.data?.phone || "Not on file"}`,
    `Signed (AWST, Perth): ${awst}`,
    `Signed (UTC): ${signedAt.toISOString()}`,
    `Signer IP address: ${(meta.ip || "Not available").slice(0, 80)}`,
    `User agent: ${(meta.userAgent || "Not available").slice(0, 180)}`,
    `Electronic consent: ${CONSENT_TEXT}`,
    "Stored in Sydney, Australia.",
  ];
  const signed = await stampSignedPdf({
    original,
    pages,
    fields,
    values,
    signaturePng,
    initialsPng,
    signatureText,
    initialsText,
    certificate,
    brand: String(tenant.data?.name ?? "").trim() || "Signed document",
  });
  const signedHash = sha256(signed);
  if (signed.byteLength > 10 * 1024 * 1024) return { ok: false as const, message: "That signed file is too large." };
  const fileName = applyNamePattern(tenant.data?.document_name_pattern || DEFAULT_NAME_PATTERN, {
    person: person.data?.full_name || "Candidate",
    document: template.data.name,
  });
  const path = `${mob.data.tenant_id}/signed/${signedItem.id}.pdf`;
  const bucket = await admin.storage.getBucket(BUCKET);
  if (bucket.error) await admin.storage.createBucket(BUCKET, { public: false });
  const uploaded = await admin.storage.from(BUCKET).upload(path, signed, { contentType: "application/pdf", upsert: true });
  if (uploaded.error) return { ok: false as const, message: STORAGE_MESSAGE };
  const saved = await admin.from("documents").insert({
    tenant_id: mob.data.tenant_id,
    mobilisation_item_id: signedItem.id,
    storage_path: path,
    file_name: fileName,
    mime_type: "application/pdf",
    byte_size: signed.byteLength,
    check_status: "accepted",
  });
  if (saved.error) return { ok: false as const, message: "The signed file could not be stored." };
  const patch = {
    field_values: values,
    signature_data: (signaturePng || signatureText).slice(0, 180000),
    initials_data: (initialsPng || initialsText).slice(0, 180000) || null,
    consent_text: CONSENT_TEXT,
    signer_ip: (meta.ip || "").slice(0, 80) || null,
    user_agent: (meta.userAgent || "").slice(0, 400) || null,
    signed_at: signedAt.toISOString(),
    original_sha256: originalHash,
    signed_sha256: signedHash,
    signed_storage_path: path,
    file_name: fileName,
  };
  if (request.data?.id) {
    await admin.from("sign_requests").update(patch).eq("id", request.data.id);
  } else {
    await admin.from("sign_requests").insert({
      ...patch,
      tenant_id: mob.data.tenant_id,
      mobilisation_id: mob.data.id,
      mobilisation_item_id: signedItem.id,
      sign_template_id: template.data.id,
      candidate_id: mob.data.candidate_id,
    });
  }
  await admin.from("mobilisation_items").update({ status: "done", sent_at: signedAt.toISOString(), viewed_at: signedAt.toISOString() }).eq("id", signedItem.id);
  await recordEvent(admin, {
    tenantId: mob.data.tenant_id,
    mobilisationId: mob.data.id,
    kind: "filed",
    detail: `Signed & filed ${fileName}.`,
  });
  const open = await admin.from("mobilisation_items").select("id, stage, status, kind, enabled").eq("mobilisation_id", mob.data.id);
  const stage = Number(signedItem.stage) || 1;
  const earlierOpen = (open.data ?? []).some((row) => row.enabled !== false && row.kind !== "pack" && Number(row.stage ?? 2) <= stage && row.status !== "done" && row.id !== signedItem.id);
  if (!earlierOpen) {
    await recordEvent(admin, {
      tenantId: mob.data.tenant_id,
      mobilisationId: mob.data.id,
      kind: "section",
      detail: stageTwoLine(),
    });
  }
  if (mob.data.run_state === "running") await advanceMobilisation(admin, mob.data.id, { force: true });
  return { ok: true as const, message: "Signed and filed in Sydney." };
}
