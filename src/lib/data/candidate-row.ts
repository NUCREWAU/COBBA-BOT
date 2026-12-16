import { CHECKLIST_ITEMS, type CheckValue } from "@/lib/checklist/catalog";
import { lastCallFlag, perthToday, scoreCandidate } from "@/lib/checklist/score";
import type { SampleCandidate } from "@/lib/sample/workspace";

function text(value: unknown) {
  return value == null ? "" : String(value);
}

function date(value: unknown) {
  if (typeof value !== "string" || value.length < 10) return null;
  return value.slice(0, 10);
}

function mark(value: unknown): CheckValue | null {
  return value === "YES" || value === "NO" || value === "N/A" ? value : null;
}

export function candidateFromRow(row: Record<string, unknown>, asOf = perthToday()): SampleCandidate {
  const checks: Record<string, CheckValue | null> = {};
  for (const item of CHECKLIST_ITEMS) checks[item.key] = mark(row[item.key]);
  const client = text(row.client);
  const clientDashboard = text(row.client_dashboard);
  const position = text(row.position);
  const dotCheckedOn = date(row.dot_checked_on);
  const score = scoreCandidate({ client, clientDashboard, position, checks, dotCheckedOn, asOf });
  const lastCallOn = date(row.last_call_on) ?? "";
  return {
    id: text(row.id),
    fullName: text(row.full_name),
    mobeStatus: row.mobe_status === "ON HOLD" ? "ON HOLD" : "Active",
    consultant: text(row.consultant),
    client,
    clientDashboard,
    position,
    site: text(row.site),
    roster: text(row.roster),
    startDate: date(row.start_date),
    payRate: Number(row.pay_rate ?? 0),
    chargeRate: Number(row.charge_rate ?? 0),
    allowances: text(row.allowances),
    ppeSize: text(row.ppe_size),
    email: text(row.email),
    mobile: text(row.mobile),
    address: text(row.address),
    emergencyContact: text(row.emergency_contact),
    dateOfBirth: date(row.date_of_birth) ?? "",
    lastCallOn,
    lastCallBy: text(row.last_call_by),
    lastCallNote: text(row.last_call_note),
    lastCallFlag: lastCallFlag(lastCallOn || null, asOf),
    dotCheckedOn,
    fitnessExpiry: date(row.fitness_to_drive_expiry),
    packSentAt: typeof row.pack_sent_at === "string" ? row.pack_sent_at : null,
    jobadderId: text(row.jobadder_id),
    checks,
    score,
    staleDot: score.lines.some((line) => line.staleDot),
  };
}
