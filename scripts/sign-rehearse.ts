import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { advanceMobilisation, setMobilisationControl } from "../src/lib/engine/run";
import { detectFields } from "../src/lib/signing/detect";
import { sha256 } from "../src/lib/signing/stamp";
import { submitSign } from "../src/lib/signing/submit";
import { setAdminClientForTests } from "../src/lib/supabase/admin";
import { pgliteClient } from "./pglite-client";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const owner = "22222222-2222-4222-8222-222222222222";
const templatePdf = "33333333-3333-4333-8333-333333333333";
const calls: string[] = [];
const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  calls.push(url);
  if (url.includes("transmitmessage.com") || url.includes("transmitsms.com") || url.includes("api.x.ai") || url.includes("ai-gateway.vercel.sh") || url.includes("docusign")) {
    throw new Error(`The signing rehearsal tried to reach ${new URL(url).host}`);
  }
  return originalFetch(input, init);
}) as typeof fetch;

delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SMTP_HOST;
delete process.env.XAI_API_KEY;
delete process.env.AI_GATEWAY_API_KEY;
delete process.env.VERCEL_OIDC_TOKEN;
delete process.env.XAI_DOCUMENT_CHECKS;
delete process.env.VERCEL;
delete process.env.DOCUSIGN_ACCESS_TOKEN;
delete process.env.KUDOSITY_API_KEY;
delete process.env.KUDOSITY_API_SECRET;
delete process.env.KUDOSITY_SENDER;

async function samplePdf() {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  page.drawText("Full Name", { x: 72, y: 700, size: 12 });
  page.drawText("Signature", { x: 72, y: 640, size: 12 });
  page.drawText("Date", { x: 72, y: 580, size: 12 });
  page.drawText("Initials", { x: 72, y: 520, size: 12 });
  page.drawText("[ ] Site induction complete", { x: 72, y: 460, size: 12 });
  const form = pdf.getForm();
  form.createTextField("EmployeeName").addToPage(page, { x: 300, y: 360, width: 180, height: 18 });
  return new Uint8Array(await pdf.save());
}

async function main() {
  const bytes = await samplePdf();
  const detected = await detectFields(bytes);
  const labels = detected.fields.map((field) => `${field.kind}:${field.label}`).join(", ");
  assert(detected.fields.some((field) => field.kind === "name"), `an AcroForm or name line was placed (${labels})`);
  assert(detected.fields.some((field) => field.kind === "signature"), `a signature line was placed (${labels})`);
  assert(detected.fields.some((field) => field.kind === "checkbox"), `a checkbox line was placed (${labels})`);
  assert(detected.fields.some((field) => field.kind === "initials"), `an initials line was placed (${labels})`);
  const kept = detected.fields.filter((field) => field.kind !== "checkbox");
  assert(kept.length === detected.fields.length - detected.fields.filter((field) => field.kind === "checkbox").length, "an unwanted checkbox can be removed");
  assert(!kept.some((field) => field.kind === "checkbox"), "the checkbox is gone");

  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create extension if not exists pgcrypto;
    create schema if not exists auth;
    create table if not exists auth.users (
      id uuid primary key default gen_random_uuid(),
      email text,
      raw_user_meta_data jsonb not null default '{}'::jsonb
    );
    create or replace function auth.uid()
    returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create or replace function auth.role()
    returns text language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'authenticated')
    $$;
    create or replace function auth.jwt()
    returns jsonb language sql stable as $$
      select jsonb_build_object(
        'role', coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'authenticated'),
        'sub', nullif(current_setting('request.jwt.claim.sub', true), '')
      )
    $$;
    create schema if not exists storage;
    create table if not exists storage.buckets (id text primary key, name text, public boolean);
    create table if not exists storage.objects (
      id uuid primary key default gen_random_uuid(),
      bucket_id text,
      name text,
      owner uuid
    );
    create or replace function storage.foldername(name text)
    returns text[] language sql immutable as $$
      select string_to_array(name, '/')
    $$;
  `);
  for (const file of [
    "supabase/migrations/20261217200000_platform.sql",
    "supabase/migrations/20261217210000_actions.sql",
    "supabase/migrations/20261218020000_engine.sql",
    "supabase/migrations/20261218040000_clean_documents.sql",
    "supabase/migrations/20261218050000_flow.sql",
    "supabase/migrations/20261218060000_forms.sql",
    "supabase/migrations/20261218070000_signing.sql",
    "supabase/migrations/20261218120000_brand_logo.sql",
    "supabase/migrations/20261218130000_section_automation.sql",
    "supabase/migrations/20261218140000_item_enabled.sql",
    "supabase/migrations/20261218150000_business_profile.sql",
    "supabase/migrations/20261218160000_portal_shell.sql",
    "supabase/migrations/20261220214000_white_label_domain.sql",
  ]) {
    await db.exec(readFileSync(file, "utf8"));
  }

  async function asUser<T>(query: string, params: unknown[] = []) {
    return db.transaction(async (tx) => {
      await tx.exec(`select set_config('request.jwt.claim.sub', '${owner}', true)`);
      await tx.exec("select set_config('request.jwt.claim.role', 'authenticated', true)");
      await tx.exec("set local role authenticated");
      const result = await tx.query<T>(query, params);
      return result.rows;
    });
  }

  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data)
    values ('${owner}', 'owner@example.com', '{"company":"Rehearsal Co","full_name":"Owner"}'::jsonb);
  `);
  const clientRow = await asUser<{ id: string }>("insert into public.clients (tenant_id, name) values (public.current_tenant_id(), 'North Client') returning id");
  const site = await asUser<{ id: string }>("insert into public.sites (tenant_id, client_id, name) values (public.current_tenant_id(), $1, 'Ridge') returning id", [clientRow[0]?.id]);
  const role = await asUser<{ id: string }>("insert into public.roles (tenant_id, name) values (public.current_tenant_id(), 'Operator') returning id");
  const template = await asUser<{ id: string }>(
    `insert into public.templates (tenant_id, client_id, site_id, role_id, name)
     values (public.current_tenant_id(), $1, $2, $3, 'General mobilisation') returning id`,
    [clientRow[0]?.id, site[0]?.id, role[0]?.id],
  );
  const storagePath = `${owner}/sign-templates/${templatePdf}.pdf`;
  await asUser(
    `insert into public.sign_templates
       (id, tenant_id, name, category, storage_path, page_count, page_dimensions, source_sha256, fields, status)
     values ($1, public.current_tenant_id(), 'Employment contract', 'Employment Contract', $2, $3, $4::jsonb, $5, $6::jsonb, 'ready')`,
    [templatePdf, storagePath, detected.pageCount, JSON.stringify(detected.pages), sha256(bytes), JSON.stringify(kept)],
  );
  await asUser(
    `insert into public.template_items
       (tenant_id, template_id, section_label, section_order, item_order, title, actor, requires_document, kind, stage, sign_template_id)
     values (public.current_tenant_id(), $1, 'Stage 1', 1, 0, 'Employment contract', 'person', true, 'contract', 1, $2)`,
    [template[0]?.id, templatePdf],
  );
  await asUser(
    `insert into public.template_items
       (tenant_id, template_id, section_label, section_order, item_order, title, actor, requires_document, kind, stage)
     values (public.current_tenant_id(), $1, 'Site', 2, 1, 'Site induction', 'person', true, 'document', 2)`,
    [template[0]?.id],
  );
  const person = await asUser<{ id: string }>(
    `insert into public.candidates (tenant_id, full_name, email, phone)
     values (public.current_tenant_id(), 'Ada Rehearsal', 'ada.sign@example.com', '0400000099') returning id`,
    [],
  );
  const started = await asUser<{ id: string }>("select public.start_mobilisation($1, $2, current_date) as id", [person[0]?.id, template[0]?.id]);
  const mobilisationId = started[0]?.id ?? "";
  assert(mobilisationId.length > 0, "the mobilisation can start");

  const files = new Map<string, Uint8Array>();
  files.set(storagePath, bytes);
  const client = pgliteClient(db, files);
  setAdminClientForTests(client as unknown as SupabaseClient);
  await setMobilisationControl(client as unknown as SupabaseClient, mobilisationId, "deploy");

  const events = await client.from("mobilisation_events").select("detail").eq("mobilisation_id", mobilisationId).order("created_at");
  const details = ((events.data ?? []) as { detail: string }[]).map((event) => event.detail);
  const preview = details.find((detail) => detail.includes("Would have emailed ada.sign@example.com")) ?? "";
  assert(preview.includes("Subject: Your Rehearsal Co documents are ready to sign"), "the would-be subject is on the timeline");
  assert(!/cobba bot/i.test(preview), "the candidate signing email does not name the product");
  assert(preview.includes("Employment contract"), "the would-be email names the contract");
  assert(preview.includes("/onboarding/"), "the would-be email includes the signing link");
  const queued = await client.from("outbox").select("status, recipient, subject").eq("recipient", "ada.sign@example.com");
  assert(((queued.data ?? []) as { status: string }[]).every((row) => row.status === "queued"), "the contract email is queued, not sent");
  assert(!calls.some((url) => url.includes("transmitmessage.com") || url.includes("transmitsms.com") || url.includes("docusign")), "nothing was sent");

  const before = await client.from("mobilisations").select("run_state, access_token").eq("id", mobilisationId).maybeSingle();
  const token = String(before.data?.access_token ?? "");
  assert(before.data?.run_state === "running" && token.length >= 6 && token.length <= 80, "deploy opens the signing link");
  const openStage = await client.from("mobilisation_items").select("title, status, stage").eq("mobilisation_id", mobilisationId);
  const stageRows = (openStage.data ?? []) as { title: string; status: string; stage: number }[];
  assert(stageRows.some((row) => Number(row.stage) === 1 && row.status !== "done"), "stage 1 is still waiting for a signature");
  assert(stageRows.some((row) => Number(row.stage) === 2 && row.status !== "done"), "stage 2 is waiting behind the contract");

  const contract = await client.from("mobilisation_items").select("id").eq("mobilisation_id", mobilisationId).eq("title", "Employment contract").maybeSingle();
  const initials = await sharp({ create: { width: 48, height: 24, channels: 4, background: { r: 20, g: 18, b: 16, alpha: 1 } } }).png().toBuffer();
  const form = new FormData();
  form.set("itemId", String(contract.data?.id ?? ""));
  form.set("consent", "yes");
  form.set("signatureText", "Ada Rehearsal");
  form.set("initialsPng", initials.toString("base64"));
  form.set("values", "{}");
  const signed = await submitSign(token, form, { ip: "203.0.113.8", userAgent: "CobbaBotRehearsal" });
  assert(signed.ok, signed.message);

  const request = await client.from("sign_requests").select("original_sha256, signed_sha256, signed_storage_path, signer_ip, consent_text, file_name").eq("mobilisation_id", mobilisationId).maybeSingle();
  const signedPath = String(request.data?.signed_storage_path ?? "");
  const signedBytes = files.get(signedPath);
  assert(request.data?.original_sha256 === sha256(bytes), "the original PDF hash is stored");
  assert(signedBytes && request.data?.signed_sha256 === sha256(signedBytes), "the signed PDF hash matches the stored file");
  assert(String(request.data?.signer_ip) === "203.0.113.8", "the signer IP is stored");
  assert(String(request.data?.consent_text).includes("Electronic Transactions Act 1999"), "the consent record is stored");

  const mupdf = (await import("mupdf")) as unknown as {
    Document: { openDocument(data: Uint8Array, magic: string): { countPages(): number; loadPage(index: number): { toStructuredText(): { asJSON(): string } } } };
  };
  const doc = mupdf.Document.openDocument(signedBytes ?? new Uint8Array(), "application/pdf");
  let text = "";
  for (let index = 0; index < doc.countPages(); index += 1) text += doc.loadPage(index).toStructuredText().asJSON();
  assert(text.includes("Electronic Signature Audit Certificate"), "the audit certificate page is in the PDF");
  assert(text.includes("Electronic consent:") && text.includes("Transactions Act 1999"), "the certificate records the consent");
  assert(text.includes("Stored in Sydney, Australia"), "the certificate says the file stays in Sydney");
  assert(text.includes(String(request.data?.original_sha256)), "the certificate includes the original hash");
  assert(text.includes("Ada Rehearsal"), "the typed signature is stamped on the PDF");
  assert(Buffer.from(signedBytes ?? []).includes(Buffer.from("/Image")), "the drawn initials are stamped on the PDF");

  const after = await client.from("mobilisation_events").select("detail").eq("mobilisation_id", mobilisationId).order("created_at");
  const lines = ((after.data ?? []) as { detail: string }[]).map((event) => event.detail);
  assert(lines.some((line) => line.startsWith("Signed & filed")), "the timeline says the contract was signed and filed");
  assert(lines.some((line) => line.includes("Stage 1 is signed")), "signing starts stage 2");
  const still = await client.from("mobilisation_items").select("status, stage, kind").eq("mobilisation_id", mobilisationId);
  const remaining = (still.data ?? []) as { status: string; stage: number; kind: string }[];
  assert(remaining.some((row) => Number(row.stage) === 1 && row.status === "done"), "the contract item is ticked");
  assert(remaining.some((row) => Number(row.stage) === 2 && row.kind !== "pack" && row.status !== "done"), "stage 2 is now the open work");
  const running = await client.from("mobilisations").select("run_state").eq("id", mobilisationId).maybeSingle();
  assert(running.data?.run_state === "running", "the pack waits until stage 2 is finished");

  await db.query("update public.mobilisation_items set status = 'done' where mobilisation_id = $1 and kind <> 'pack'", [mobilisationId]);
  await advanceMobilisation(client as unknown as SupabaseClient, mobilisationId, { force: true });
  const packed = await client.from("packs").select("storage_path, status").eq("mobilisation_id", mobilisationId).maybeSingle();
  const zipBytes = files.get(String(packed.data?.storage_path ?? ""));
  assert(packed.data?.status === "ready" && zipBytes, "the pack is stored");
  const zip = await JSZip.loadAsync(zipBytes ?? new Uint8Array());
  const names = Object.keys(zip.files);
  assert(names.some((name) => name.includes("Employment contract")), `the signed PDF is in the pack (${names.join(", ")})`);
  const sent = await client.from("outbox").select("status");
  assert(!((sent.data ?? []) as { status: string }[]).some((row) => row.status === "sent"), "nothing was marked sent");
  console.log("sign rehearse ok");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
