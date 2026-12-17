import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { CHECKLIST_ITEMS } from "../src/lib/checklist/catalog";
import { scoreCandidate, type Checks } from "../src/lib/checklist/score";
import { buildWorkspace } from "../src/lib/sample/workspace";

const packRoute = readFileSync("src/app/api/mobe-pack/[id]/route.ts", "utf8");
assert(!/fetch\s*\(/.test(packRoute), "pack route must not call fetch");
assert(!/nodemailer|resend|sendgrid|smtp/i.test(packRoute), "pack route must not import a mailer");
assert(packRoute.includes("sent: false"), "pack route reports that nothing was sent");

const asOf = "2026-12-16";
const workspace = buildWorkspace(asOf);

function tally(values: number[]) {
  return values.reduce<Record<number, number>>((map, value) => {
    map[value] = (map[value] ?? 0) + 1;
    return map;
  }, {});
}

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const reds = workspace.candidates.map((row) => row.score.redCount);
assert(workspace.candidates.length === 33, "expected 33 candidates");
assert(workspace.candidates.filter((row) => row.score.ready).length === 7, "expected 7 ready");
assert(
  JSON.stringify(tally(reds)) ===
    JSON.stringify({
      0: 7,
      1: 3,
      2: 3,
      3: 2,
      4: 1,
      6: 5,
      7: 1,
      10: 2,
      13: 1,
      15: 1,
      18: 1,
      19: 1,
      20: 1,
      23: 1,
      24: 2,
      27: 1,
    }),
  `red distribution drifted: ${JSON.stringify(tally(reds))}`,
);
assert(
  workspace.tenant.packDestinationEmail === "hello@cobbabot.com.au",
  "pack inbox",
);
assert(
  workspace.candidates.every((row) => row.email.endsWith("@example.com")),
  "candidate emails must stay on example.com",
);
assert(
  workspace.candidates.filter((row) => row.score.qube).every((row) =>
    CHECKLIST_ITEMS.filter((item) => !item.qube).every(
      (item) => row.checks[item.key] === "N/A",
    ),
  ),
  "Client A lines keep every non-tracked item as N/A",
);

const eden = workspace.candidates.find((row) => row.fullName === "Eden Cho");
assert(eden?.checks.dot_check === "YES" && eden.score.lines.find((line) => line.key === "dot_check")?.red, "stale DOT counts as NO");

function synthetic(
  client: string,
  dashboard: string,
  position: string,
  checks: Checks,
  dotCheckedOn?: string | null,
) {
  return scoreCandidate({
    client,
    clientDashboard: dashboard,
    position,
    checks,
    dotCheckedOn,
    asOf,
  });
}

const saltbushBlank = synthetic("Client C", "Client C", "Dump Truck Operator", {});
assert(saltbushBlank.redCount === 6, `saltbush blank red ${saltbushBlank.redCount}`);

const hamptonBlank = synthetic("Client D", "Client D", "Loader Operator", {});
assert(
  hamptonBlank.lines.find((line) => line.key === "nsr_medical_questionnaire")?.red,
  "hampton blank NSR medical is red",
);
assert(
  !hamptonBlank.lines.find((line) => line.key === "client_site_access_approval")?.inTarget,
  "hampton drops client site access",
);

const nonMcFatigue = synthetic("Client B", "Client B", "Dump Truck Operator", {
  wa_fatigue: "NO",
});
assert(!nonMcFatigue.lines.find((line) => line.key === "wa_fatigue")?.red, "WA fatigue is MC only");

const mcFatigue = synthetic("Client B", "Client B", "Water Cart Operator", {
  wa_fatigue: "NO",
  fitness_to_drive: "NO",
});
assert(mcFatigue.mc, "water cart is an MC role");
assert(mcFatigue.lines.find((line) => line.key === "wa_fatigue")?.red, "MC fatigue NO is red");
assert(mcFatigue.lines.find((line) => line.key === "fitness_to_drive")?.red, "MC fitness NO is red");
assert(mcFatigue.lines.find((line) => line.key === "drivers_licence")?.label === "MC licence", "MC licence label");

const freshDot = synthetic("Client B", "Client B", "Dump Truck Operator", { dot_check: "YES" }, "2026-12-01");
assert(!freshDot.lines.find((line) => line.key === "dot_check")?.red, "DOT inside 30 days stays YES");
const oldDot = synthetic("Client B", "Client B", "Dump Truck Operator", { dot_check: "YES" }, "2026-11-01");
assert(oldDot.lines.find((line) => line.key === "dot_check")?.red, "DOT older than 30 days is NO");

async function main() {
const db = new PGlite();
await db.exec(`
  create schema if not exists auth;
  create table if not exists auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb
  );
  create or replace function auth.uid() returns uuid
  language sql stable as $$ select null::uuid $$;
`);
await db.exec(readFileSync("supabase/migrations/20261216140000_init.sql", "utf8"));
await db.exec(readFileSync("supabase/seed.sql", "utf8"));
await db.exec(`
  create or replace function public.perth_today()
  returns date language sql stable as $$ select date '2026-12-16' $$;
`);

const scored = await db.query<{
  full_name: string;
  red_count: number;
  yellow_count: number;
  ready_target: number;
  pct_complete: string;
  ready: boolean;
  ready_label: string;
  red_list: string;
  mobe_checklist: string;
  last_call_flag: string;
}>(`
  select full_name, red_count, yellow_count, ready_target, pct_complete::text,
         ready, ready_label, red_list, mobe_checklist, last_call_flag
  from candidate_mobilisation
`);

assert(scored.rows.length === 33, `sql rows ${scored.rows.length}`);
for (const row of scored.rows) {
  const sample = workspace.candidates.find((candidate) => candidate.fullName === row.full_name);
  if (!sample) throw new Error(`missing ${row.full_name}`);
  assert(row.red_count === sample.score.redCount, `${row.full_name} red ${row.red_count} != ${sample.score.redCount}`);
  assert(row.yellow_count === sample.score.yellowCount, `${row.full_name} yellow ${row.yellow_count} != ${sample.score.yellowCount}`);
  assert(row.ready_target === sample.score.readyTarget, `${row.full_name} target ${row.ready_target} != ${sample.score.readyTarget}`);
  assert(row.ready === sample.score.ready, `${row.full_name} ready mismatch`);
  assert(row.ready_label === sample.score.readyLabel, `${row.full_name} label`);
  assert(row.red_list === sample.score.redList, `${row.full_name} red list\nSQL ${row.red_list}\nTS  ${sample.score.redList}`);
  assert(row.mobe_checklist === sample.score.mobeChecklist, `${row.full_name} checklist mismatch`);
  const pct = Number(row.pct_complete);
  assert(Math.abs(pct - sample.score.pctComplete) < 1e-9, `${row.full_name} pct ${pct} != ${sample.score.pctComplete}`);
  assert(row.last_call_flag === sample.lastCallFlag, `${row.full_name} call ${row.last_call_flag} != ${sample.lastCallFlag}`);
}

const pack = await db.query<{ pack_destination_email: string }>(
  "select pack_destination_email from tenants",
);
assert(pack.rows[0]?.pack_destination_email === "hello@cobbabot.com.au", "seed pack email");

const before = await db.query<{ n: string }>("select count(*)::text as n from pack_send_log");
assert(before.rows[0]?.n === "0", "seed must not queue a pack");

const felix = workspace.candidates.find((row) => row.fullName === "Felix Adeyemi");
const harper = workspace.candidates.find((row) => row.fullName === "Harper Quinn");
if (!felix || !harper) throw new Error("missing flip candidates");
const sets = CHECKLIST_ITEMS.map((item) => {
  const value = harper.checks[item.key];
  return `${item.key} = ${value == null ? "null" : `'${value}'`}`;
}).join(", ");
await db.query(
  `update candidates set ${sets}, dot_checked_on = $1, pack_sent_at = null where full_name = 'Felix Adeyemi'`,
  [harper.dotCheckedOn],
);
const queued = await db.query<{ status: string; destination_email: string; detail: string }>(
  `select status, destination_email, detail
   from pack_send_log l
   join candidates c on c.id = l.candidate_id
   where c.full_name = 'Felix Adeyemi'`,
);
assert(queued.rows.length === 1, `expected one queue row, got ${queued.rows.length}`);
assert(queued.rows[0]?.status === "queued", "status queued");
assert(queued.rows[0]?.destination_email === "hello@cobbabot.com.au", "queue destination");
assert(!queued.rows[0]?.detail.toLowerCase().includes("sent to"), "log must not claim an email was sent");

await db.query(`update candidates set site = site where full_name = 'Felix Adeyemi'`);
const still = await db.query<{ n: string }>(
  `select count(*)::text as n from pack_send_log l
   join candidates c on c.id = l.candidate_id
   where c.full_name = 'Felix Adeyemi'`,
);
assert(still.rows[0]?.n === "1", "trigger is guarded to one queue row");

console.log("verify ok");
await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
