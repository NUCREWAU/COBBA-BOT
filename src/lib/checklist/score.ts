import { CHECKLIST_ITEMS, type CheckValue, type ChecklistItem } from "./catalog";

export type Checks = Record<string, CheckValue | null | undefined>;

export type ScoreInput = {
  client: string;
  clientDashboard: string;
  position: string;
  checks: Checks;
  /** ISO date (YYYY-MM-DD) the DOT check was done. */
  dotCheckedOn?: string | null;
  /** ISO date the score is calculated against. Defaults to today in Perth. */
  asOf?: string;
};

export type ChecklistLine = {
  key: string;
  label: string;
  section: ChecklistItem["section"];
  sort: number;
  rule: ChecklistItem["rule"];
  stored: CheckValue | null;
  /** Status after client rules and the 30-day DOT check. */
  status: CheckValue | null;
  inTarget: boolean;
  red: boolean;
  staleDot: boolean;
};

export type Score = {
  redCount: number;
  yellowCount: number;
  readyTarget: number;
  ready: boolean;
  readyLabel: "READY" | "NOT READY";
  /** 0 to 1. Matches Mobilisation Completion: (target - red) / target. */
  pctComplete: number;
  mobeChecklist: string;
  redList: string;
  qube: boolean;
  mc: boolean;
  lines: ChecklistLine[];
};

export type RoleFlags = {
  qube: boolean;
  hampton: boolean;
  saltbush: boolean;
  mlg: boolean;
  mc: boolean;
};

const MC_ROLE =
  /(?:^|[^a-z0-9_])mc(?:[^a-z0-9_]|$)|road train|side tipper|water ?cart/i;

export function isMcRole(position: string) {
  return MC_ROLE.test(position.toLowerCase());
}

export function roleFlags(
  client: string,
  clientDashboard: string,
  position: string,
): RoleFlags {
  const name = client.toLowerCase();
  return {
    qube: name.includes("qube") || clientDashboard === "QUBE Bulk",
    hampton: name.includes("hampton"),
    saltbush: name.includes("saltbush"),
    mlg: name.includes("mlg"),
    mc: isMcRole(position),
  };
}

/** Today in Australia/Perth, as YYYY-MM-DD. */
export function perthToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Perth",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysSince(from: string, asOf: string) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${asOf}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function shiftIso(iso: string, days: number) {
  const next = Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000;
  return new Date(next).toISOString().slice(0, 10);
}

export function lastCallFlag(lastCallOn: string | null | undefined, asOf: string) {
  if (!lastCallOn) return "NO CALL FOUND";
  const days = daysSince(lastCallOn, asOf);
  if (days <= 0) return "CALLED TODAY";
  if (days === 1) return "OK";
  return `NO CALL ${days}d`;
}

function normalise(value: CheckValue | null | undefined): CheckValue | null {
  if (value == null || value === undefined) return null;
  return value;
}

function effectiveStatus(
  entry: ChecklistItem,
  stored: CheckValue | null,
  flags: RoleFlags,
  dotCheckedOn: string | null,
  asOf: string,
): { status: CheckValue | null; staleDot: boolean } {
  let status = stored;
  let staleDot = false;
  if (entry.key === "dot_check" && status === "YES") {
    const age = dotCheckedOn ? daysSince(dotCheckedOn, asOf) : null;
    if (age == null || age < 0 || age > 30) {
      status = "NO";
      staleDot = stored === "YES";
    }
  }
  if (entry.rule === "saltbush" && flags.saltbush && status == null) {
    status = "NO";
  }
  if (entry.rule === "hampton_or_set" && flags.hampton && status == null) {
    status = "NO";
  }
  return { status, staleDot };
}

function countsTowardTarget(
  entry: ChecklistItem,
  status: CheckValue | null,
  flags: RoleFlags,
) {
  if (flags.qube) return entry.qube;
  switch (entry.rule) {
    case "display_only":
      return false;
    case "core":
      return true;
    case "mc_only":
      return flags.mc;
    case "hampton_skip":
      return !flags.hampton;
    case "saltbush":
    case "site_optional":
      return status != null;
    case "mc_optional":
      return flags.mc && status != null;
    case "hampton_or_set":
      return flags.hampton || status != null;
    default:
      return false;
  }
}

function filled(status: CheckValue | null) {
  return status === "YES" || status === "N/A";
}

export function scoreCandidate(input: ScoreInput): Score {
  const flags = roleFlags(input.client, input.clientDashboard, input.position);
  const asOf = input.asOf ?? perthToday();
  const dotCheckedOn = input.dotCheckedOn ?? null;

  const lines: ChecklistLine[] = CHECKLIST_ITEMS.map((entry) => {
    const stored = normalise(input.checks[entry.key]);
    const { status, staleDot } = effectiveStatus(
      entry,
      stored,
      flags,
      dotCheckedOn,
      asOf,
    );
    const inTarget = countsTowardTarget(entry, status, flags);
    const label =
      flags.mc && entry.mcLabel ? entry.mcLabel : entry.label;
    return {
      key: entry.key,
      label,
      section: entry.section,
      sort: entry.sort,
      rule: entry.rule,
      stored,
      status,
      inTarget,
      red: inTarget && status === "NO",
      staleDot,
    };
  });

  const targeted = lines.filter((line) => line.inTarget);
  const redCount = targeted.filter((line) => line.red).length;
  const yellowCount = targeted.filter((line) => filled(line.status)).length;
  const readyTarget = flags.qube ? 8 : targeted.length;
  const ready = readyTarget > 0 && redCount === 0 && yellowCount === readyTarget;
  const pctComplete =
    readyTarget === 0 ? 0 : Math.max(0, (readyTarget - redCount) / readyTarget);

  const visible = lines.filter((line) => {
    if (line.inTarget) return true;
    if (flags.qube && line.stored != null) return true;
    if (line.rule === "display_only" && line.stored != null) return true;
    return false;
  });

  const mobeChecklist = visible
    .map((line) => `${line.label}: ${line.status ?? "BLANK"}`)
    .join("\n");
  const redList = targeted
    .filter((line) => line.red)
    .map((line) => line.label)
    .join(", ");

  return {
    redCount,
    yellowCount,
    readyTarget,
    ready,
    readyLabel: ready ? "READY" : "NOT READY",
    pctComplete,
    mobeChecklist,
    redList,
    qube: flags.qube,
    mc: flags.mc,
    lines,
  };
}

export function visibleLines(score: Score) {
  return score.lines.filter((line) => {
    if (line.inTarget) return true;
    if (score.qube && line.stored != null) return true;
    if (line.rule === "display_only" && line.stored != null) return true;
    return false;
  });
}
