import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GET, POST } from "../src/app/api/webhooks/kudosity/route";
import {
  formatAwstStamp,
  inboundCcEmail,
  normaliseAuMobile,
  parseInboundSms,
  receiveInboundSms,
} from "../src/lib/sms/inbound";
import { setAdminClientForTests } from "../src/lib/supabase/admin";
import { pgliteClient } from "./pglite-client";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

delete process.env.SMTP_HOST;
delete process.env.RESEND_API_KEY;
delete process.env.COBBA_INBOUND_SMS_CC_EMAIL;
delete process.env.KUDOSITY_WEBHOOK_SECRET;

const tenant = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const candidate = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const other = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const running = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const paused = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const archived = "ffffffff-ffff-4fff-8fff-ffffffffffff";

async function main() {
  assert(normaliseAuMobile("+61 412 345 678") === "61412345678", "a +61 mobile normalises");
  assert(normaliseAuMobile("61412345678") === "61412345678", "a 61 mobile normalises");
  assert(normaliseAuMobile("0412 345 678") === "61412345678", "a 04 mobile normalises");
  assert(normaliseAuMobile("(04) 1234-5678") === "61412345678", "spaces, brackets and hyphens are stripped");
  assert(formatAwstStamp("2026-12-20T08:17:00.000Z") === "20/12/2026, 4:17 pm AWST", "the reply time is shown in AWST");
  assert(inboundCcEmail() === "hello@cobbabot.com.au", "the inbound copy defaults to the Cobba Bot inbox");
  process.env.COBBA_INBOUND_SMS_CC_EMAIL = "desk@example.com";
  assert(inboundCcEmail() === "desk@example.com", "COBBA_INBOUND_SMS_CC_EMAIL overrides the default inbox");
  delete process.env.COBBA_INBOUND_SMS_CC_EMAIL;

  const getReply = parseInboundSms({
    mobile: "0412345678",
    response: "On my way",
    response_id: "reply-1",
    message_id: "out-1",
    longcode: "61426308221",
    datetime_entry: "2026-12-20 08:17:00",
  });
  assert(getReply?.mobile === "61412345678" && getReply.body === "On my way" && getReply.providerKey === "reply-1", "a GET reply parses");
  assert(getReply?.receivedAt === "2026-12-20T08:17:00.000Z", "a Kudosity UTC time is stored as UTC");

  const formReply = parseInboundSms({ from: "+61412345678", message: "Yes", id: "form-1", to: "61426308221" });
  assert(formReply?.providerKey === "form-1" && formReply.body === "Yes", "a form reply parses");

  const jsonReply = parseInboundSms({
    timestamp: "2026-12-20T08:17:00Z",
    mo: { sender: "61412345678", message: "Thanks", recipient: "61426308221", id: "mo-1" },
  });
  assert(jsonReply?.body === "Thanks" && jsonReply.providerKey === "mo-1", "a JSON reply parses");
  assert(parseInboundSms({ message_id: "dlr-1", status: "delivered" }) === null, "a delivery receipt is ignored");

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
    "supabase/migrations/20261220162000_inbound_sms.sql",
  ]) {
    await db.exec(readFileSync(file, "utf8"));
  }

  await db.query("insert into public.tenants (id, name) values ($1, $2)", [tenant, "North Hire"]);
  await db.query(
    "insert into public.candidates (id, tenant_id, full_name, phone) values ($1, $2, $3, $4), ($5, $2, $6, $7)",
    [candidate, tenant, "Alex Chen", "0412 345 678", other, "Sam Patel", "0499 000 111"],
  );
  await db.query(
    `insert into public.mobilisations (id, tenant_id, candidate_id, client_name, site_name, role_name, run_state, created_at, last_tick_at)
     values
      ($1, $2, $3, 'Harbour', 'Kwinana', 'Rigger', 'paused', '2026-12-01T00:00:00Z', '2026-12-19T00:00:00Z'),
      ($4, $2, $3, 'Harbour', 'Kwinana', 'Rigger', 'running', '2026-12-02T00:00:00Z', '2026-12-18T00:00:00Z'),
      ($5, $2, $6, 'Harbour', 'Kwinana', 'Scaffolder', 'archived', '2026-12-03T00:00:00Z', '2026-12-19T00:00:00Z')`,
    [paused, tenant, candidate, running, archived, other],
  );

  const admin = pgliteClient(db, new Map()) as unknown as SupabaseClient;
  setAdminClientForTests(admin);
  const copies: { to: string; text: string }[] = [];
  const mail = async (input: { to: string; subject: string; text: string }) => {
    copies.push({ to: input.to, text: input.text });
    return { sent: true as const };
  };

  const first = parseInboundSms({
    mobile: "+61 412 345 678",
    response: "I can start Monday",
    response_id: "reply-live",
    longcode: "61426308221",
    datetime_entry: "2026-12-20 08:17:00",
  });
  assert(first, "the live reply parses");
  const saved = await receiveInboundSms(admin, first!, mail);
  assert(saved.ok && saved.matched && !saved.duplicate, "a matching reply is stored on the running mobilisation");
  const events = await db.query<{ mobilisation_id: string; detail: string }>(
    "select mobilisation_id, detail from public.mobilisation_events where mobilisation_id = $1",
    [running],
  );
  assert(events.rows.length === 1, "the running mobilisation has one inbound event");
  assert(events.rows[0]?.detail.includes("Inbound SMS reply from the candidate"), "the timeline labels the inbound reply");
  assert(events.rows[0]?.detail.includes("I can start Monday"), "the timeline keeps the reply text");
  assert(events.rows[0]?.detail.includes("20/12/2026, 4:17 pm AWST"), "the timeline shows the AWST time");
  const pausedEvents = await db.query("select id from public.mobilisation_events where mobilisation_id = $1", [paused]);
  assert(pausedEvents.rows.length === 0, "a paused mobilisation is not chosen ahead of a running one");
  const contacts = await db.query<{ channel: string; note: string }>(
    "select channel, note from public.contacts where mobilisation_id = $1",
    [running],
  );
  assert(contacts.rows[0]?.channel === "sms" && contacts.rows[0].note.includes("I can start Monday"), "the contact log keeps the SMS reply");
  assert(copies.length === 0, "the copy is skipped while mail is not connected");

  const again = await receiveInboundSms(admin, first!, mail);
  assert(again.ok && again.duplicate, "a repeated delivery is ignored");
  const eventCount = await db.query("select id from public.mobilisation_events where mobilisation_id = $1", [running]);
  assert(eventCount.rows.length === 1, "a repeated delivery does not add a second timeline line");

  process.env.RESEND_API_KEY = "re_inbound_test";
  const second = parseInboundSms({
    mobile: "61412345678",
    response: "Second reply",
    response_id: "reply-two",
    message_id: "out-1",
    longcode: "61426308221",
    datetime_entry: "2026-12-20 08:20:00",
  });
  const copied = await receiveInboundSms(admin, second!, mail);
  assert(copied.ok && copied.matched, "a second reply to the same outbound text is kept");
  assert(copies.length === 1 && copies[0]?.to === "hello@cobbabot.com.au", "the copy goes to the Cobba Bot inbox");
  assert(copies[0]?.text.includes("Alex Chen") && copies[0].text.includes("Second reply") && copies[0].text.includes("AWST"), "the copy names the candidate, the reply and the AWST time");

  process.env.COBBA_INBOUND_SMS_CC_EMAIL = "desk@example.com";
  const third = parseInboundSms({ mobile: "0412345678", response: "Third reply", response_id: "reply-three", longcode: "61426308221" });
  await receiveInboundSms(admin, third!, mail);
  assert(copies[1]?.to === "desk@example.com", "the override inbox is used when it is set");
  delete process.env.COBBA_INBOUND_SMS_CC_EMAIL;
  delete process.env.RESEND_API_KEY;

  const unknown = parseInboundSms({ mobile: "0400000000", response: "Who is this", response_id: "reply-unknown", longcode: "61426308221" });
  const missed = await receiveInboundSms(admin, unknown!, mail);
  assert(missed.ok && !missed.matched, "an unmatched reply is stored without failing");

  const otherNumber = parseInboundSms({ mobile: "0412345678", response: "Wrong number", response_id: "reply-other", longcode: "61426308950" });
  const ignored = await receiveInboundSms(admin, otherNumber!, mail);
  assert(ignored.ok && ignored.ignored, "a reply to the other Kudosity number is ignored");
  const otherRows = await db.query("select id from public.inbound_sms where provider_key = 'reply-other'");
  assert(otherRows.rows.length === 0, "the other Kudosity number is not stored");

  const getResponse = await GET(new Request("https://cobbabot.com.au/api/webhooks/kudosity?mobile=0412345678&response=GET%20reply&response_id=route-get&longcode=61426308221&datetime_entry=2026-12-20%2008:30:00"));
  assert(getResponse.status === 200, "the GET webhook returns 200");

  const form = new URLSearchParams({ from: "0412345678", message: "Form reply", id: "route-form", to: "61426308221" });
  const formResponse = await POST(new Request("https://cobbabot.com.au/api/webhooks/kudosity", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  }));
  assert(formResponse.status === 200, "the form webhook returns 200");

  const jsonResponse = await POST(new Request("https://cobbabot.com.au/api/webhooks/kudosity", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mo: { sender: "0412345678", message: "JSON reply", recipient: "61426308221", id: "route-json" } }),
  }));
  assert(jsonResponse.status === 200, "the JSON webhook returns 200");

  const receipt = await GET(new Request("https://cobbabot.com.au/api/webhooks/kudosity?message_id=dlr-9&status=delivered"));
  assert(receipt.status === 200, "a delivery receipt returns 200");

  process.env.KUDOSITY_WEBHOOK_SECRET = "reply-secret";
  const denied = await GET(new Request("https://cobbabot.com.au/api/webhooks/kudosity?mobile=0412345678&response=Nope&response_id=route-denied"));
  assert(denied.status === 401, "a set webhook secret rejects a callback with no token");
  const allowed = await GET(new Request("https://cobbabot.com.au/api/webhooks/kudosity?token=reply-secret&mobile=0412345678&response=Allowed&response_id=route-allowed&longcode=61426308221"));
  assert(allowed.status === 200, "the webhook accepts the shared secret");
  delete process.env.KUDOSITY_WEBHOOK_SECRET;

  const routed = await db.query<{ body: string }>(
    "select body from public.inbound_sms where provider_key in ('route-get', 'route-form', 'route-json', 'route-allowed') order by body",
  );
  assert(routed.rows.length === 4, "GET, form and JSON replies are stored");

  setAdminClientForTests(null);
  console.log("inbound sms checks passed");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
