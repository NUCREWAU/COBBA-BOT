export type PortalItem = {
  id: string;
  title: string;
  status: string;
  note: string | null;
  actor: string;
  section: string;
  sectionOrder: number;
  itemOrder: number;
  enabled: boolean;
  takesFile: boolean;
};

export type PortalMob = {
  id: string;
  first: string;
  last: string;
  phone: string;
  email: string;
  notes: string;
  role: string;
  client: string;
  site: string;
  start: string | null;
  consultant: string;
  lead: string;
  runState: string;
  items: PortalItem[];
  activity: { at: string; text: string }[];
  contact: string;
};

const DONE = new Set(["done", "na"]);

export function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: "New", last: "hire" };
  if (parts.length === 1) return { first: parts[0], last: "" };
  return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
}

export function finished(status: string) {
  return DONE.has(status);
}

export function readiness(items: { status: string; enabled?: boolean }[]) {
  const counted = items.filter((item) => item.enabled !== false);
  if (counted.length === 0) return 0;
  return Math.round((counted.filter((item) => finished(item.status)).length / counted.length) * 100);
}

export function perthDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(date);
}

export function daysUntil(start: string | null, today = perthDay()) {
  if (!start) return null;
  const from = Date.parse(`${today}T00:00:00+08:00`);
  const to = Date.parse(`${start}T00:00:00+08:00`);
  return Math.round((to - from) / 86_400_000);
}

export function startLabel(start: string | null) {
  if (!start) return "No date";
  const date = new Date(`${start}T00:00:00+08:00`);
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", weekday: "short", day: "numeric", month: "short" }).format(date);
}

export function inDaysLabel(days: number | null) {
  if (days === null) return "Date not set";
  if (days === 0) return "Starts today";
  if (days === 1) return "Starts in 1 day";
  if (days > 1) return `Starts in ${days} days`;
  if (days === -1) return "Started yesterday";
  return `Started ${Math.abs(days)} days ago`;
}

export function mobState(mob: Pick<PortalMob, "items" | "runState">) {
  const counted = mob.items.filter((item) => item.enabled);
  const needs = counted.filter((item) => item.status === "needs_you").length;
  const left = counted.filter((item) => !finished(item.status)).length;
  const ready = counted.length > 0 && left === 0;
  if (needs > 0 || mob.runState === "paused") return { kind: "needs" as const, needs, left, ready: false };
  if (ready || mob.runState === "complete") return { kind: "ready" as const, needs, left: 0, ready: true };
  return { kind: "working" as const, needs, left, ready: false };
}

export function pill(state: ReturnType<typeof mobState>) {
  if (state.kind === "needs") return `Needs you · ${Math.max(state.needs, 1)} left`;
  if (state.kind === "ready") return "Ready to start";
  return `Not ready · ${state.left} left`;
}

export function sectionsOf(items: PortalItem[]) {
  const groups: { label: string; order: number; items: PortalItem[] }[] = [];
  const ordered = [...items].filter((item) => item.enabled).sort((a, b) => a.sectionOrder - b.sectionOrder || a.itemOrder - b.itemOrder);
  for (const item of ordered) {
    const last = groups[groups.length - 1];
    if (!last || last.order !== item.sectionOrder || last.label !== item.section) groups.push({ label: item.section, order: item.sectionOrder, items: [item] });
    else last.items.push(item);
  }
  const active = ordered.find((item) => !finished(item.status) && item.status !== "needs_you");
  return groups.map((group) => {
    const done = group.items.filter((item) => finished(item.status)).length;
    const needs = group.items.some((item) => item.status === "needs_you");
    const current = group.items.some((item) => item.id === active?.id);
    const state = needs ? "Needs you" : done === group.items.length ? "Done" : current || group.items.some((item) => !finished(item.status) && item.status !== "queued") ? "Working" : "Queued";
    return {
      label: group.label,
      order: group.order,
      done,
      total: group.items.length,
      pct: group.items.length === 0 ? 0 : Math.round((done / group.items.length) * 100),
      state,
      now: current && active ? `Cobba Bot is on: ${active.title}` : "",
      items: group.items.map((item) => ({
        id: item.id,
        title: item.title,
        note: item.note ?? "",
        status: item.status,
        takesFile: item.takesFile,
        mark: item.status === "na" ? "–" : finished(item.status) ? "✓" : item.id === active?.id ? "▸" : "○",
      })),
    };
  });
}

export function clearedThisWeek(mobs: { start: string | null; ready: boolean }[], today = perthDay()) {
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Australia/Perth", weekday: "short" }).format(new Date(`${today}T12:00:00+08:00`));
  const index = Math.max(0, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(weekday));
  const monday = Date.parse(`${today}T00:00:00+08:00`) - index * 86_400_000;
  const from = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date(monday));
  const to = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date(monday + 6 * 86_400_000));
  const week = mobs.filter((mob) => mob.start && mob.start >= from && mob.start <= to);
  const pool = week.length > 0 ? week : mobs;
  const cleared = pool.filter((mob) => mob.ready).length;
  return { cleared, total: pool.length, pct: pool.length === 0 ? 0 : Math.round((cleared / pool.length) * 100) };
}

export function formatAuDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00+08:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function formatAuTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", hour: "numeric", minute: "2-digit" }).format(date);
}

export function formatAuStamp(value: string | null) {
  if (!value) return "—";
  const day = formatAuDate(value);
  const time = formatAuTime(value);
  if (day === "—" || time === "—") return "—";
  return `${day} ${time} AWST`;
}

export function parseAuDate(value: string) {
  const trimmed = value.trim();
  const au = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (au) {
    const day = Number(au[1]);
    const month = Number(au[2]);
    const year = Number(au[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return "";
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const back = formatAuDate(iso);
    return back === `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}` ? iso : "";
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : "";
}

export function maskAuDate(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function contactLabel(by: string, channel: string) {
  const safe = channel === "call" ? "note" : channel;
  const word = safe === "sms" ? "SMS" : safe === "email" ? "Email" : "Note";
  return `${by} · ${word}`;
}

export function averageDays(rows: { start: string | null; doneOn: string | null }[]) {
  const spans = rows
    .filter((row) => row.start && row.doneOn && row.doneOn >= row.start)
    .map((row) => Math.round((Date.parse(`${row.doneOn}T00:00:00Z`) - Date.parse(`${row.start}T00:00:00Z`)) / 86_400_000));
  if (spans.length < 5) return null;
  return Math.round((spans.reduce((sum, days) => sum + days, 0) / spans.length) * 10) / 10;
}
