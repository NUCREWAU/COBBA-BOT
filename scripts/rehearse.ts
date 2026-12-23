import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import JSZip from "jszip";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { setMobilisationControl } from "../src/lib/engine/run";
import { itemTakesFile } from "../src/lib/engine/plan";
import { candidateSections, type LiveItem } from "../src/lib/forms/compose";
import { boardFromItems } from "../src/lib/platform/progress";
import { defaultSections, parseFields, type FormField } from "../src/lib/forms/master";
import { submitCandidateForm } from "../src/lib/forms/submit";
import { mailConfigured } from "../src/lib/integrations/mail";
import { kudositySettings, sendSms, smsConfigured, smsWordingAllowed } from "../src/lib/integrations/sms";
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
    if (url.includes("transmitmessage.com") || url.includes("transmitsms.com") || url.includes("api.x.ai") || url.includes("ai-gateway.vercel.sh")) {
    throw new Error(`The rehearsal tried to reach ${new URL(url).host}`);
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
process.env.KUDOSITY_API_KEY = "rehearsal-key";
process.env.KUDOSITY_API_SECRET = "rehearsal-secret";
process.env.KUDOSITY_SENDER = "Cobba";

async function main() {
  const settings = kudositySettings();
  assert(settings.key === "rehearsal-key" && settings.secret === "rehearsal-secret" && settings.sender === "Cobba", "texts read the Kudosity key, secret and sender");
  assert(smsConfigured() === true, "texts switch on when the Kudosity key, secret and sender are set");
  assert((await sendSms("0400000000", "Your Cobba Bot sign-in code is 123456")) === false, "a product name is not sent");
  assert(smsWordingAllowed("Your North Hire checklist is ready. open: https://cobbabot.com.au/track/abc123"), "a portal link does not trip the white-label check");
  assert(smsWordingAllowed("Your North Hire checklist is ready. open: https://cobba-bot-nucrew.vercel.app/track/abc123"), "a preview link does not trip the white-label check");
  assert(!smsWordingAllowed("Your Cobba Bot checklist is ready. open: https://example.com/track/abc123"), "the product name in the wording is still refused");
  assert(mailConfigured() === false, "mail stays off when SMTP and Resend are both blank");
  process.env.RESEND_API_KEY = "re_rehearsal";
  assert(mailConfigured() === true, "Resend switches mail on when SMTP is blank");
  delete process.env.RESEND_API_KEY;
  assert(mailConfigured() === false, "mail switches off again when the Resend key is removed");
  assert(!calls.some((url) => url.includes("transmitmessage.com") || url.includes("transmitsms.com")), "Kudosity was not called");
  delete process.env.KUDOSITY_API_KEY;
  delete process.env.KUDOSITY_API_SECRET;
  delete process.env.KUDOSITY_SENDER;
  assert(smsConfigured() === false, "texts stay in rehearsal when the Kudosity values are missing");
  assert((await sendSms("0400000000", "Your onboarding checklist is ready.")) === false, "a text is not sent");
  assert(!calls.some((url) => url.includes("transmitmessage.com") || url.includes("transmitsms.com")), "Kudosity was not called");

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
  assert(details.some((detail) => detail.includes("Would have emailed Pat Stone")), "Pat's reference email is on the timeline");
  assert(details.some((detail) => detail.includes("Would have texted Pat Stone")), "Pat's reference text is on the timeline");
  assert(details.some((detail) => detail.includes("Would have emailed Jo Brown")), "Jo's reference email is on the timeline");
  assert(details.some((detail) => detail.includes("Would have texted Jo Brown")), "Jo's reference text is on the timeline");
  assert(!calls.some((url) => url.includes("transmitmessage.com") || url.includes("transmitsms.com")), "deploy did not send a text");

  const mob = await client.from("mobilisations").select("access_token, run_state").eq("id", mobilisationId).maybeSingle();
  const token = String(mob.data?.access_token ?? "");
  assert(token.length >= 6 && token.length <= 80 && mob.data?.run_state === "running", "deploy opens the checklist link");

  const itemRows = await client
    .from("mobilisation_items")
    .select("id, title, status, kind, master_key, form_fields, requires_document, section_order, section_label, item_order")
    .eq("mobilisation_id", mobilisationId);
  const deployed = (itemRows.data ?? []) as Row[];
  assert(deployed.length === 1, "deploy keeps only the template checklist item");
  assert(deployed.every((item) => !item.master_key), "deploy does not stamp general form keys onto the checklist");
  assert(deployed.every((item) => item.section_label !== "General"), "deploy does not prepend the general form");
  const live: LiveItem[] = ((itemRows.data ?? []) as Row[]).map((item) => ({
    id: String(item.id),
    title: String(item.title),
    status: String(item.status),
    kind: String(item.kind),
    masterKey: item.master_key ? String(item.master_key) : null,
    formFields: parseFields(item.form_fields),
    takesFile: itemTakesFile({ kind: String(item.kind), requires_document: Boolean(item.requires_document) }),
    sectionOrder: Number(item.section_order ?? 0),
    itemOrder: Number(item.item_order ?? 0),
  }));
  const refereeCount = await client.from("referees").select("id", { count: "exact", head: true }).eq("candidate_id", person[0]?.id);
  const shown = candidateSections({ master: defaultSections(), items: live, refereeCount: refereeCount.count ?? 0 });
  assert(shown.some((section) => section.title === "Site gate"), "the site item is on the one form");
  assert(!shown.some((section) => section.key === "personal"), "the general form is not added to the candidate portal");
  assert(!shown.some((section) => section.key === "references"), "referees already on file are left off the form");

  const westgold = await asUser<{ id: string }>(
    `insert into public.templates (tenant_id, client_id, site_id, role_id, name)
     values (public.current_tenant_id(), $1, $2, $3, 'MLG Oz – Westgold – Cue – MC Road Train Driver') returning id`,
    [clientRow[0]?.id, site[0]?.id, role[0]?.id],
  );
  const westgoldRows: [number, string, number, string, string, boolean][] = [
    [1, "Onboarding & References", 1, "Registration form", "document", true],
    [1, "Onboarding & References", 2, "Letter of Offer", "contract", true],
    [1, "Onboarding & References", 3, "Reference 1", "task", false],
    [1, "Onboarding & References", 4, "Reference 2", "task", false],
    [2, "Medicals", 1, "Medical Booking", "medical", false],
    [2, "Medicals", 2, "Medical Results", "medical", true],
    [3, "Client / Site Forms", 1, "Contractor Employee Details", "document", true],
    [3, "Client / Site Forms", 2, "Site Access Request", "document", true],
    [3, "Client / Site Forms", 3, "Third Party Consent", "document", true],
    [3, "Client / Site Forms", 4, "Release of Information", "document", true],
    [4, "Licences & Tickets", 1, "MC Driver Licence", "document", true],
    [4, "Licences & Tickets", 2, "DOT Check", "document", true],
    [4, "Licences & Tickets", 3, "White Card", "document", true],
    [4, "Licences & Tickets", 4, "Tickets and Licences", "document", true],
    [4, "Licences & Tickets", 5, "Fatigue Management Certificate", "document", true],
    [5, "Identity & Checks", 1, "Passport or Birth Certificate", "document", true],
    [5, "Identity & Checks", 2, "PID Headshot", "document", true],
    [5, "Identity & Checks", 3, "National Police Clearance", "background", true],
    [5, "Identity & Checks", 4, "VEVO Check", "background", true],
    [6, "Forms & Mobilisation Pack", 1, "Authority to Deduct", "document", true],
    [6, "Forms & Mobilisation Pack", 2, "WHS Handbook", "document", true],
    [6, "Forms & Mobilisation Pack", 3, "Mobilisation Pack Sent", "pack", false],
    [7, "Final Steps", 1, "PPE Issued", "task", false],
    [7, "Final Steps", 2, "Employment Contract", "contract", true],
    [7, "Final Steps", 3, "Astute Payroll", "task", false],
    [7, "Final Steps", 4, "Online Inductions", "task", false],
    [7, "Final Steps", 5, "Site Inductions", "task", false],
    [7, "Final Steps", 6, "Travel and Site Access", "task", false],
  ];
  for (const [sectionOrder, sectionLabel, itemOrder, title, kind, requiresDocument] of westgoldRows) {
    await asUser(
      `insert into public.template_items
         (tenant_id, template_id, section_label, section_order, item_order, title, actor, requires_document, kind)
       values (public.current_tenant_id(), $1, $2, $3, $4, $5, 'person', $6, $7)`,
      [westgold[0]?.id, sectionLabel, sectionOrder, itemOrder, title, requiresDocument, kind],
    );
  }
  const westgoldPerson = await asUser<{ id: string }>(
    `insert into public.candidates (tenant_id, full_name, email, phone)
     values (public.current_tenant_id(), 'Westgold Driver', 'westgold.driver@example.com', '0400000003')
     returning id`,
  );
  const westgoldStart = await asUser<{ id: string }>(
    "select public.start_mobilisation($1, $2, current_date) as id",
    [westgoldPerson[0]?.id, westgold[0]?.id],
  );
  const westgoldMob = westgoldStart[0]?.id ?? "";
  await setMobilisationControl(client as unknown as SupabaseClient, westgoldMob, "deploy");
  const westgoldItems = await client
    .from("mobilisation_items")
    .select("title, section_label, section_order, item_order, master_key, status, kind, actor, requires_document, id, note")
    .eq("mobilisation_id", westgoldMob);
  const westgoldDeployed = ((westgoldItems.data ?? []) as Row[]).slice().sort(
    (a, b) => Number(a.section_order) - Number(b.section_order) || Number(a.item_order) - Number(b.item_order),
  );
  assert(westgoldDeployed.length === 28, "a 28 item template deploys with exactly 28 items");
  assert(westgoldDeployed.every((item) => !item.master_key), "the 28 item deploy adds no general form keys");
  assert(westgoldDeployed.every((item) => Number(item.section_order) >= 1 && Number(item.section_order) <= 7), "the 28 items stay in sections 1 to 7");
  assert(new Set(westgoldDeployed.map((item) => Number(item.section_order))).size === 7, "the deploy keeps all 7 template sections");
  assert(
    westgoldDeployed.every((item, index) => item.title === westgoldRows[index]?.[3] && Number(item.section_order) === westgoldRows[index]?.[0]),
    "the 28 items stay in the template section and item order",
  );
  const westgoldBoard = boardFromItems(
    westgoldDeployed.map((item) => ({
      id: String(item.id),
      section_label: String(item.section_label),
      section_order: Number(item.section_order),
      item_order: Number(item.item_order),
      title: String(item.title),
      actor: String(item.actor),
      requires_document: Boolean(item.requires_document),
      kind: String(item.kind),
      status: String(item.status),
      note: item.note ? String(item.note) : null,
    })),
  );
  assert(westgoldBoard.total === 28 && westgoldBoard.groups.length === 7, "progress counts the 28 template items across 7 sections");
  const westgoldShown = candidateSections({
    master: defaultSections(),
    refereeCount: 0,
    items: westgoldDeployed.map((item) => ({
      id: String(item.id),
      title: String(item.title),
      status: String(item.status),
      kind: String(item.kind),
      masterKey: item.master_key ? String(item.master_key) : null,
      formFields: [],
      takesFile: itemTakesFile({ kind: String(item.kind), requires_document: Boolean(item.requires_document) }),
      sectionOrder: Number(item.section_order),
      itemOrder: Number(item.item_order),
    })),
  });
  assert(!westgoldShown.some((section) => section.key === "personal" || section.title === "General"), "the candidate portal does not add general form sections");
  assert(westgoldShown.every((section) => section.itemId), "the candidate portal only shows deployed checklist items");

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
    reference.set("fullName", "Pat Stone");
    reference.set("position", "Supervisor");
    reference.set("company", "Ridge Power");
    reference.set("contactNumber", "0400000001");
    reference.set("email", "pat.stone@example.com");
    reference.set("relationship", "Direct supervisor / Manager");
    reference.set("employedDates", "Jan 2024 to current");
    reference.set("responsibilities", "Operated on site");
    reference.set("technicalSkills", "Reliable");
    reference.set("problemSolving", "Solved issues on shift");
    reference.set("teamwork", "Worked well with the crew");
    reference.set("behaviour", "Professional");
    reference.set("safety", "Careful");
    reference.set("adjustments", "None");
    reference.set("rehire", "Yes");
    reference.set("comments", "Happy to recommend");
    reference.set("reliability", "5");
    reference.set("fitness", "5");
    reference.set("procedures", "4");
    reference.set("attitude", "5");
    reference.set("quality", "5");
    reference.set("anythingElse", "");
    reference.set("leftOnGoodTerms", "Yes");
    reference.set("leaveReason", "");
    reference.set("confirmed", "I confirm");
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
  const outbox = await client.from("outbox").select("status").eq("tenant_id", (await asUser<{ tenant_id: string }>("select public.current_tenant_id() as tenant_id"))[0]?.tenant_id);
  assert(waiting.length === 0, `items still open: ${waiting.map((item) => item.title).join(", ")}`);
  assert(finished.data?.run_state === "complete", "the mobilisation reaches the pack");
  assert(pack.data?.status === "ready" && files.has(String(pack.data.storage_path)), "the pack is stored");
  const zip = await JSZip.loadAsync(files.get(String(pack.data?.storage_path)) ?? new Uint8Array());
  assert(Boolean(zip.file("index.txt")), "the pack lists the finished items");
  assert(lines.some((line) => line.includes("Nothing was emailed")), "the pack stays ready to send and is not emailed on its own");
  const packed = await client.from("mobilisations").select("pack_sent_at").eq("id", mobilisationId).maybeSingle();
  assert(!packed.data?.pack_sent_at, "building the pack does not mark it sent");
  assert(!((outbox.data ?? []) as { status: string }[]).some((row) => row.status === "sent"), "nothing was marked sent");
  assert(!calls.some((url) => url.includes("transmitmessage.com") || url.includes("transmitsms.com")), "the rehearsal sent no text");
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
