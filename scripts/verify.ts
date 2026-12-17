import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { boardFromItems, rowLabel } from "../src/lib/platform/progress";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const sql = readFileSync("supabase/migrations/20261217200000_platform.sql", "utf8");
const actions = readFileSync("supabase/migrations/20261217210000_actions.sql", "utf8");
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
assert(sample.active !== null && rowLabel(sample.active, "2") === "Working", "the active row reads Working");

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
