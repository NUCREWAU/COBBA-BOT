import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { classFromText } from "../src/lib/documents/class";
import { renderPdf, splitSides } from "../src/lib/documents/clean";
import { DEFAULT_SEND, outboundLine } from "../src/lib/engine/copy";
import { gatewayChat, grokOutputText, grokRequest, linesFrom } from "../src/lib/engine/grok";
import { applyNamePattern, packFileName } from "../src/lib/engine/name";
import { nextRunState, nextStep, perthClock, stepForItem, type BoardItem, type ItemSnapshot } from "../src/lib/engine/plan";
import { referenceInvite, referenceSlot } from "../src/lib/references/copy";
import { parseRefereeRows } from "../src/lib/references/people";
import { boardFromItems, rowLabel } from "../src/lib/platform/progress";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const sql = readFileSync("supabase/migrations/20261217200000_platform.sql", "utf8");
const actions = readFileSync("supabase/migrations/20261217210000_actions.sql", "utf8");
const engine = readFileSync("supabase/migrations/20261218020000_engine.sql", "utf8");
const clean = readFileSync("supabase/migrations/20261218040000_clean_documents.sql", "utf8");
const flow = readFileSync("supabase/migrations/20261218050000_flow.sql", "utf8");
const db = new PGlite({ extensions: { pgcrypto } });

async function main() {
const sample = boardFromItems([
  {
    id: "1",
    section_label: "Before start",
    section_order: 0,
    item_order: 0,
    title: "First",
    actor: "bot",
    requires_document: false,
    kind: "task",
    status: "done",
    note: null,
  },
  {
    id: "2",
    section_label: "Before start",
    section_order: 0,
    item_order: 1,
    title: "Second",
    actor: "person",
    requires_document: false,
    kind: "task",
    status: "queued",
    note: null,
  },
]);
assert(sample.percent === 50, "a half-finished checklist is 50 percent");
assert(sample.active?.id === "2", "the working row is the first item that is not done");
assert(sample.active !== null && rowLabel(sample.active, "2") === "Queued", "a queued row reads Queued");

const noon = perthClock(new Date("2026-06-15T04:00:00.000Z"));
const night = perthClock(new Date("2026-06-15T14:00:00.000Z"));
assert(noon.awake && noon.hour === 12, "midday in Perth is inside the nudge window");
assert(!night.awake, "10pm in Perth is outside the nudge window");
assert(nextRunState("running", "pause") === "paused", "pause holds a deployed mobilisation");
assert(nextRunState("paused", "pause") === "paused", "pause does not change a paused mobilisation");
assert(nextRunState("archived", "pause") === "archived", "pause does not wake an archive");
assert(nextRunState("paused", "deploy") === "running", "deploy resumes a pause");
assert(nextRunState("archived", "deploy") === "running", "deploy brings an archive back");
assert(nextRunState("running", "archive") === "archived", "archive sets a mobilisation aside");

const waiting: ItemSnapshot = {
  status: "sent",
  kind: "document",
  actor: "person",
  requiresDocument: true,
  nudgeCount: 0,
  lastNudgedAt: null,
  sentAt: "2026-06-15T00:00:00.000Z",
  viewedAt: null,
  hasAcceptedFile: false,
  hasAnyFile: false,
  hasResult: false,
  checksOn: false,
  holdsOpen: false,
};
assert(nextStep({ ...waiting, status: "queued", sentAt: null }, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "progress", "a new item starts in progress");
assert(nextStep({ ...waiting, status: "in_progress", sentAt: null }, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "send", "the first contact goes out even at night");
assert(nextStep(waiting, { awake: true, now: Date.parse("2026-06-15T01:00:00.000Z") }) === "wait", "the first chase waits four hours");
assert(nextStep(waiting, { awake: true, now: Date.parse("2026-06-15T04:00:00.000Z") }) === "nudge", "an unanswered item is chased in the daytime");
assert(
  nextStep(
    { ...waiting, status: "viewed", viewedAt: "2026-06-15T05:00:00.000Z" },
    { awake: true, now: Date.parse("2026-06-15T06:00:00.000Z") },
  ) === "progress",
  "a fresh view stays in progress",
);
assert(
  nextStep(
    { ...waiting, status: "viewed", viewedAt: "2026-06-15T00:00:00.000Z" },
    { awake: true, now: Date.parse("2026-06-15T05:00:00.000Z") },
  ) === "nudge",
  "a viewed item with nothing sent back is chased",
);
assert(nextStep(waiting, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "wait", "nudges wait outside 7am to 7pm");
assert(nextStep({ ...waiting, nudgeCount: 3 }, { awake: true, now: Date.parse("2026-06-15T08:00:00.000Z") }) === "flag", "the third miss flags a person");
assert(nextStep({ ...waiting, status: "viewed", viewedAt: "2026-06-15T05:00:00.000Z", hasAnyFile: true }, { awake: true, now: Date.parse("2026-06-15T06:00:00.000Z") }) === "complete", "a stored file finishes the item when checks are off");
assert(
  packFileName({ person: "Jake Morrison", client: "Client A", site: "Site A", role: "Loader operator" }) ===
    "MORRISON_Jake_Client-A_Site-A_Loader-operator_MobePack.zip",
  "the pack uses a surname-first file name",
);
const grokBody = grokRequest([{ title: "Licence", kind: "document", step: "send" }], "grok-4.7");
assert(grokBody.model === "grok-4.7" && grokBody.store === false, "Grok is called without storing the prompt");
assert(
  grokOutputText({ output: [{ content: [{ type: "output_text", text: '{"send":"Hello there","nudge":"Still waiting"}' }] }] }) ===
    '{"send":"Hello there","nudge":"Still waiting"}',
  "the Grok reply text is read from the response",
);
assert(gatewayChat([{ title: "Licence", kind: "document", step: "send" }], "spacexai/grok-4.20-non-reasoning").model.startsWith("spacexai/grok-"), "the live site asks Grok");
assert(linesFrom('{"send":"Bring your licence today","nudge":"Still need your licence"}')?.nudge === "Still need your licence", "a Grok reply becomes the text");
assert(linesFrom("no json here") === null, "a reply that is not JSON is ignored");
assert(outboundLine(false, "", DEFAULT_SEND) === DEFAULT_SEND, "a missing Grok reply still sends the standard line");
assert(outboundLine(true, "Bring your licence", DEFAULT_SEND) === "Bring your licence", "a Grok line is used when Grok answers");
assert(
  applyNamePattern("{SURNAME}, {First} - {Document}.pdf", { person: "Jake Morrison", document: "Drivers Licence", classCode: "MC" }) ===
    "MORRISON, Jake - Drivers Licence (MC).pdf",
  "a licence name includes the class",
);
assert(classFromText("Licence class MC") === "MC", "MC is read ahead of a single letter");
assert(classFromText("hello C") === "", "a stray letter is not a class");
assert(referenceSlot("Reference 2") === 2, "Reference 2 matches the second referee");
assert(
  referenceInvite("Mike", "John Stevens") ===
    "Hi Mike, John Stevens has listed you down as a referee. Please click this link to complete it at your earliest convenience. Thanks.",
  "the referee email uses the fixed sentence",
);
assert(parseRefereeRows([{ firstName: "Mike", surname: "Chen", company: "A", position: "Supervisor", email: "", mobile: "" }]).ok === false, "one referee is not enough");
const later: BoardItem = { ...waiting, status: "in_progress", sentAt: null, sectionOrder: 1 };
const earlier: BoardItem = { ...waiting, sectionOrder: 0 };
assert(stepForItem(later, [earlier, later], { awake: true, now: Date.parse("2026-06-15T08:00:00.000Z") }) === "wait", "a later section waits");
assert(
  stepForItem(later, [{ ...earlier, status: "done" }, later], { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "send",
  "the next section sends when the earlier one is done",
);
assert(
  nextStep({ ...waiting, status: "viewed", viewedAt: "2026-06-15T00:00:00.000Z", holdsOpen: true }, { awake: true, now: Date.parse("2026-06-15T05:00:00.000Z") }) === "nudge",
  "a reference stays open after the link is viewed",
);
const front = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#123456" } }).jpeg().toBuffer();
const back = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#654321" } }).jpeg().toBuffer();
const full = { rotation: 0, crop: { x: 0, y: 0, w: 1, h: 1 } };
const made = await renderPdf([front, back], [full, full]);
assert((await PDFDocument.load(made.pdf)).getPageCount() === 1, "front and back share one PDF page");
const card = await sharp({ create: { width: 180, height: 140, channels: 3, background: "#111111" } }).png().toBuffer();
const photo = await sharp({ create: { width: 600, height: 280, channels: 3, background: "#ffffff" } })
  .composite([
    { input: card, left: 30, top: 60 },
    { input: card, left: 390, top: 60 },
  ])
  .jpeg()
  .toBuffer();
assert((await splitSides(photo)).length === 2, "two cards in one photo are split");

await db.exec(`
  create extension if not exists pgcrypto;
  create schema if not exists auth;
  create table if not exists auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create or replace function auth.uid()
  returns uuid
  language sql
  stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create schema if not exists storage;
  create table if not exists storage.buckets (
    id text primary key,
    name text,
    public boolean
  );
  create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text,
    name text,
    owner uuid
  );
  create or replace function storage.foldername(name text)
  returns text[]
  language sql
  immutable
  as $$
    select string_to_array(name, '/')
  $$;
`);

await db.exec(sql);
await db.exec(actions);
await db.exec(engine);
await db.exec(clean);
await db.exec(flow);

const ownerA = "11111111-1111-4111-8111-111111111111";
const ownerB = "22222222-2222-4222-8222-222222222222";

await db.exec(`
  insert into auth.users (id, email, raw_user_meta_data)
  values
    ('${ownerA}', 'a@example.com', '{"company":"Company A","full_name":"Ada"}'::jsonb),
    ('${ownerB}', 'b@example.com', '{"company":"Company B","full_name":"Bea"}'::jsonb);
`);

async function asUser<T>(userId: string, query: string): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`select set_config('request.jwt.claim.sub', '${userId}', true)`);
    await tx.exec("set local role authenticated");
    const result = await tx.query<T>(query);
    return result.rows;
  });
}

const inserted = await asUser<{ id: string }>(
  ownerA,
  `insert into public.clients (tenant_id, name)
   values (public.current_tenant_id(), 'Placeholder')
   returning id`,
);
assert(inserted.length === 1, "owner A can add a client in their own company");

const seenByB = await asUser<{ id: string }>(ownerB, "select id from public.clients");
assert(seenByB.length === 0, "company B cannot read company A's clients");

const seenByA = await asUser<{ name: string }>(ownerA, "select name from public.clients");
assert(seenByA.length === 1 && seenByA[0]?.name === "Placeholder", "company A still sees its own client");

const stolen = await asUser<{ id: string }>(
  ownerB,
  `update public.clients set name = 'Taken' where id = '${inserted[0]?.id}' returning id`,
);
assert(stolen.length === 0, "company B cannot update company A's client");

const audits = await asUser<{ entity: string }>(
  ownerA,
  "select entity from public.audit_log where action = 'insert' and entity = 'clients'",
);
assert(audits.length === 1, "adding a client writes an audit row");

const auditsForB = await asUser<{ id: string }>(
  ownerB,
  "select id from public.audit_log where entity = 'clients'",
);
assert(auditsForB.length === 0, "company B cannot read company A's audit log");

let blocked = false;
try {
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
} catch (error) {
  blocked = String(error).includes("rate limited");
}
assert(blocked, "login attempts are rate limited");

const people = await db.query<{ n: number }>("select count(*)::int as n from public.candidates");
assert(people.rows[0]?.n === 0, "the database starts with no candidates");

const clientId = inserted[0]?.id;
const site = await asUser<{ id: string }>(
  ownerA,
  `insert into public.sites (tenant_id, client_id, name)
   values (public.current_tenant_id(), '${clientId}', 'Site')
   returning id`,
);
const role = await asUser<{ id: string }>(
  ownerA,
  `insert into public.roles (tenant_id, name)
   values (public.current_tenant_id(), 'Operator')
   returning id`,
);
const template = await asUser<{ id: string }>(
  ownerA,
  `insert into public.templates (tenant_id, client_id, site_id, role_id, name)
   values (public.current_tenant_id(), '${clientId}', '${site[0]?.id}', '${role[0]?.id}', 'Blank template')
   returning id`,
);
await asUser(
  ownerA,
  `insert into public.template_items
     (tenant_id, template_id, section_label, section_order, item_order, title, actor, kind)
   values
     (public.current_tenant_id(), '${template[0]?.id}', 'Before start', 0, 0, 'Collect a form', 'bot', 'task')`,
);
const candidate = await asUser<{ id: string }>(
  ownerA,
  `insert into public.candidates (tenant_id, full_name)
   values (public.current_tenant_id(), 'Example Person')
   returning id`,
);
const started = await asUser<{ start_mobilisation: string }>(
  ownerA,
  `select public.start_mobilisation('${candidate[0]?.id}', '${template[0]?.id}', current_date)`,
);
assert(Boolean(started[0]?.start_mobilisation), "a company can start a mobilisation from its own template");

const hidden = await asUser<{ id: string }>(ownerB, "select id from public.mobilisations");
assert(hidden.length === 0, "company B cannot read company A's mobilisation");
const hiddenItems = await asUser<{ id: string }>(ownerB, "select id from public.mobilisation_items");
assert(hiddenItems.length === 0, "company B cannot read company A's checklist");

let copied = false;
try {
  await asUser(
    ownerB,
    `select public.start_mobilisation('${candidate[0]?.id}', '${template[0]?.id}', current_date)`,
  );
} catch (error) {
  copied = String(error).includes("not allowed");
}
assert(copied, "company B cannot start a mobilisation from company A's template");

console.log("verify ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
