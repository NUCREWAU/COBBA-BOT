import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import JSZip from "jszip";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { setMobilisationControl } from "../src/lib/engine/run";
import { itemTakesFile } from "../src/lib/engine/plan";
import { candidateSections, type LiveItem } from "../src/lib/forms/compose";
import { defaultSections, parseFields, type FormField } from "../src/lib/forms/master";
import { submitCandidateForm } from "../src/lib/forms/submit";
import { kudositySettings, sendSms, smsConfigured } from "../src/lib/integrations/sms";
import { buildPackZip } from "../src/lib/platform/pack";
import { submitReference } from "../src/lib/references/submit";
import { STORAGE_MESSAGE, setAdminClientForTests } from "../src/lib/supabase/admin";
import { pgliteClient } from "./pglite-client";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const owner = "11111111-1111-4111-8111-111111111111";
const calls: string[] = [];
const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  calls.push(url);
  if (url.includes("transmitmessage.com") || url.includes("api.x.ai") || url.includes("ai-gateway.vercel.sh")) {
    throw new Error(`The rehearsal tried to reach ${new URL(url).host}`);
  }
  return originalFetch(input, init);
}) as typeof fetch;

delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SMTP_HOST;
delete process.env.XAI_API_KEY;
delete process.env.AI_GATEWAY_API_KEY;
delete process.env.VERCEL;
process.env.KUDOSITY_API_KEY = "rehearsal-key";
process.env.KUDOSITY_API_SECRET = "rehearsal-secret";
process.env.KUDOSITY_SENDER = "Cobba";

async function main() {
  const settings = kudositySettings();
  assert(settings.key === "rehearsal-key" && settings.secret === "rehearsal-secret" && settings.sender === "Cobba", "texts read the Kudosity key, secret and sender");
  assert(smsConfigured() === false, "texts stay switched off");
  assert((await sendSms("0400000000", "Your Cobba Bot checklist is ready.")) === false, "a text is not sent");
  assert(!calls.some((url) => url.includes("transmitmessage.com")), "Kudosity was not called");

  const missingPack = await buildPackZip({} as SupabaseClient, {
    tenantId: owner,
    mobilisationId: owner,
    title: "Pack",
  });
  assert(!missingPack.ok && missingPack.message === STORAGE_MESSAGE, "a missing storage key says storage is not connected");
  const missingForm = await submitCandidateForm("a".repeat(24), new FormData());
  assert(missingForm.message === STORAGE_MESSAGE && missingForm.saved === false, "the form explains that storage is not connected");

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

  const clientRow = await asUser<{ id: string }>(
    "insert into public.clients (tenant_id, name) values (public.current_tenant_id(), 'North Client') returning id",
  );
  const site = await asUser<{ id: string }>(
    "insert into public.sites (tenant_id, client_id, name) values (public.current_tenant_id(), $1, 'Ridge') returning id",
    [clientRow[0]?.id],
  );
  const role = await asUser<{ id: string }>(
    "insert into public.roles (tenant_id, name) values (public.current_tenant_id(), 'Operator') returning id",
  );
  const template = await asUser<{ id: string }>(
    `insert into public.templates (tenant_id, client_id, site_id, role_id, name)
     values (public.current_tenant_id(), $1, $2, $3, 'General mobilisation') returning id`,
    [clientRow[0]?.id, site[0]?.id, role[0]?.id],
  );
  await asUser(
    `insert into public.template_items
       (tenant_id, template_id, section_label, section_order, item_order, title, actor, requires_document, kind, form_fields)
     values
       (public.current_tenant_id(), $1, 'Site', 2, 0, 'Site gate', 'person', true, 'document', $2::jsonb)`,
    [template[0]?.id, JSON.stringify([{ key: "gate", label: "Gate", kind: "text", required: true }])],
  );
  const person = await asUser<{ id: string }>(
    `insert into public.candidates (tenant_id, full_name, email, phone)
     values (public.current_tenant_id(), 'Ada Rehearsal', 'ada.rehearsal@example.com', '0400000000')
     returning id`,
  );
  await asUser(
    `insert into public.referees (tenant_id, candidate_id, first_name, surname, company, position_title, email, mobile)
     values
       (public.current_tenant_id(), $1, 'Pat', 'Stone', 'Ridge Power', 'Supervisor', 'pat.stone@example.com', '0400000001'),
       (public.current_tenant_id(), $1, 'Jo', 'Brown', 'Ridge Power', 'Leading hand', 'jo.brown@example.com', '0400000002')`,
    [person[0]?.id],
  );
  const started = await asUser<{ id: string }>(
    "select public.start_mobilisation($1, $2, current_date) as id",
    [person[0]?.id, template[0]?.id],
  );
  const mobilisationId = started[0]?.id ?? "";
  assert(mobilisationId.length > 0, "deploy can start from the template");

  const files = new Map<string, Uint8Array>();
  const client = pgliteClient(db, files);
  setAdminClientForTests(client as unknown as SupabaseClient);
  await setMobilisationControl(client as unknown as SupabaseClient, mobilisationId, "deploy");

  const events = await client.from("mobilisation_events").select("detail").eq("mobilisation_id", mobilisationId).order("created_at");
  const details = ((events.data ?? []) as { detail: string }[]).map((event) => event.detail);
  assert(details.some((detail) => detail.includes("Would have sent the checklist")), "the checklist send is on the timeline");
  assert(details.some((detail) => detail.includes("Would have emailed Pat Stone")), "Pat's reference is on the timeline");
  assert(details.some((detail) => detail.includes("Would have emailed Jo Brown")), "Jo's reference is on the timeline");
  assert(!calls.some((url) => url.includes("transmitmessage.com")), "deploy did not send a text");

  const mob = await client.from("mobilisations").select("access_token, run_state").eq("id", mobilisationId).maybeSingle();
  const token = String(mob.data?.access_token ?? "");
  assert(token.length >= 20 && mob.data?.run_state === "running", "deploy opens the checklist link");

  const itemRows = await client
    .from("mobilisation_items")
    .select("id, title, status, kind, master_key, form_fields, requires_document")
    .eq("mobilisation_id", mobilisationId);
  const live: LiveItem[] = ((itemRows.data ?? []) as Row[]).map((item) => ({
    id: String(item.id),
    title: String(item.title),
    status: String(item.status),
    kind: String(item.kind),
    masterKey: item.master_key ? String(item.master_key) : null,
    formFields: parseFields(item.form_fields),
    takesFile: itemTakesFile({ kind: String(item.kind), requires_document: Boolean(item.requires_document) }),
  }));
  const refereeCount = await client.from("referees").select("id", { count: "exact", head: true }).eq("candidate_id", person[0]?.id);
  const shown = candidateSections({ master: defaultSections(), items: live, refereeCount: refereeCount.count ?? 0 });
  assert(shown.some((section) => section.title === "Site gate"), "the site item is on the one form");
  assert(!shown.some((section) => section.key === "references"), "referees already on file are left off the form");

  const jpeg = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#123456" } }).jpeg().toBuffer();
  const form = new FormData();
  for (const section of shown) {
    for (const field of section.fields) fill(form, section.key, field, jpeg);
  }
  const saved = await submitCandidateForm(token, form);
  assert(saved.ok, saved.message);

  const requests = await client
    .from("reference_requests")
    .select("token")
    .eq("mobilisation_id", mobilisationId)
    .order("created_at");
  const tokens = ((requests.data ?? []) as { token: string }[]).map((row) => row.token);
  assert(tokens.length === 2, "both referees have a form");
  for (const referenceToken of tokens) {
    const reference = new FormData();
    reference.set("relationship", "Supervisor");
    reference.set("started", "Jan 2024");
    reference.set("ended", "Current");
    reference.set("duties", "Operated on site");
    reference.set("performance", "Reliable");
    reference.set("safety", "Careful");
    reference.set("reliability", "On time");
    reference.set("reemploy", "Yes");
    reference.set("comments", "Happy to recommend");
    reference.set("signature", "Referee");
    reference.set("signedOn", "2026-12-18");
    const result = await submitReference(referenceToken, reference);
    assert(result.ok, result.message);
  }

  const finished = await client.from("mobilisations").select("run_state").eq("id", mobilisationId).maybeSingle();
  const pack = await client.from("packs").select("storage_path, status").eq("mobilisation_id", mobilisationId).maybeSingle();
  const open = await client.from("mobilisation_items").select("title, status, kind").eq("mobilisation_id", mobilisationId);
  const waiting = ((open.data ?? []) as { title: string; status: string; kind: string }[]).filter(
    (item) => item.kind !== "pack" && item.status !== "done",
  );
  const timeline = await client.from("mobilisation_events").select("detail").eq("mobilisation_id", mobilisationId).order("created_at");
  const lines = ((timeline.data ?? []) as { detail: string }[]).map((event) => event.detail);
  const sent = await client.from("outbox").select("status").eq("tenant_id", (await asUser<{ tenant_id: string }>("select public.current_tenant_id() as tenant_id"))[0]?.tenant_id);
  assert(waiting.length === 0, `items still open: ${waiting.map((item) => item.title).join(", ")}`);
  assert(finished.data?.run_state === "complete", "the mobilisation reaches the pack");
  assert(pack.data?.status === "ready" && files.has(String(pack.data.storage_path)), "the pack is stored");
  const zip = await JSZip.loadAsync(files.get(String(pack.data?.storage_path)) ?? new Uint8Array());
  assert(Boolean(zip.file("index.txt")), "the pack lists the finished items");
  assert(lines.some((line) => line.includes("Would have emailed") && line.includes("nate@nucrew.com.au")), "the pack email is on the timeline");
  assert(!((sent.data ?? []) as { status: string }[]).some((row) => row.status === "sent"), "nothing was marked sent");
  assert(!calls.some((url) => url.includes("transmitmessage.com")), "the rehearsal sent no text");
  console.log("rehearse ok");
}

type Row = Record<string, unknown>;

function fill(form: FormData, section: string, field: FormField, jpeg: Buffer) {
  if (field.kind === "file") {
    if (!field.required) return;
    form.set(`file:${section}:${field.key}`, new File([new Uint8Array(jpeg)], `${field.key}.jpg`, { type: "image/jpeg" }));
    return;
  }
  if (!field.required && field.kind !== "yesno" && field.kind !== "choice" && field.kind !== "note") return;
  const name = `a:${section}:${field.key}`;
  if (field.kind === "note") {
    form.set(name, "Yes");
    return;
  }
  if (field.kind === "yesno") {
    form.set(name, "No");
    return;
  }
  if (field.kind === "choice") {
    const quoting = field.options?.[0] === "I am quoting my tax file number";
    form.set(name, quoting ? "I choose not to quote a tax file number" : (field.options?.[1] ?? field.options?.[0] ?? "Yes"));
    return;
  }
  if (field.kind === "date") {
    form.set(name, "2026-12-18");
    return;
  }
  if (field.key === "postcode") {
    form.set(name, "6000");
    return;
  }
  if (field.key === "bsb") {
    form.set(name, "000000");
    return;
  }
  if (field.key === "class") {
    form.set(name, "MC");
    return;
  }
  if (field.key === "email") {
    form.set(name, "ada.rehearsal@example.com");
    return;
  }
  form.set(name, field.key === "account" ? "12345678" : "Ada");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
