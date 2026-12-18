export type RunControl = "deploy" | "pause" | "archive";
export type Step = "progress" | "send" | "nudge" | "flag" | "complete" | "wait";

export type ItemSnapshot = {
  status: string;
  kind: string;
  actor: string;
  requiresDocument: boolean;
  nudgeCount: number;
  lastNudgedAt: string | null;
  sentAt: string | null;
  viewedAt: string | null;
  hasAcceptedFile: boolean;
  hasAnyFile: boolean;
  hasResult: boolean;
  checksOn: boolean;
  holdsOpen: boolean;
};

const NUDGE_GAP_MS = 4 * 60 * 60 * 1000;

function quietSince(item: ItemSnapshot) {
  return item.lastNudgedAt ?? item.viewedAt ?? item.sentAt;
}

function gapOpen(item: ItemSnapshot, now: number) {
  const since = quietSince(item);
  if (!since) return true;
  return now - new Date(since).getTime() >= NUDGE_GAP_MS;
}

export function nextRunState(current: string, control: RunControl) {
  if (control === "archive") return "archived";
  if (control === "pause") return current === "running" ? "paused" : current;
  if (current === "running") return "running";
  return "running";
}

export function perthClock(date: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Perth",
      hour: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .find((part) => part.type === "hour")?.value ?? "0",
  );
  return { hour, awake: hour >= 7 && hour < 19 };
}

function documentReady(item: ItemSnapshot) {
  if (item.hasAcceptedFile) return true;
  return item.hasAnyFile && !item.checksOn && (item.requiresDocument || item.kind === "document" || item.kind === "contract");
}

function settled(status: string) {
  return status === "done" || status === "na";
}

export function nextStep(item: ItemSnapshot, input: { awake: boolean; now: number }): Step {
  if (settled(item.status) || item.status === "needs_you" || item.kind === "pack") return "wait";
  if (item.status === "queued") return "progress";
  if (documentReady(item) || (item.holdsOpen && (item.hasAnyFile || item.hasAcceptedFile))) return "complete";
  if ((item.kind === "medical" || item.kind === "background") && item.hasResult) return "complete";
  if (item.actor === "bot" && item.kind === "task" && !item.requiresDocument && !item.holdsOpen) return "complete";
  if (!item.sentAt) return "send";
  const seen = Boolean(item.viewedAt) || item.status === "viewed";
  if (seen && !item.requiresDocument && item.kind === "task" && !item.holdsOpen) return "complete";
  if (!input.awake) return "wait";
  if (item.nudgeCount >= 3) return "flag";
  if (!gapOpen(item, input.now)) return seen ? "progress" : "wait";
  return "nudge";
}

export function itemTakesFile(item: { kind: string; requiresDocument?: boolean; requires_document?: boolean }) {
  return Boolean(item.requiresDocument || item.requires_document) || item.kind === "document" || item.kind === "contract";
}

export type BoardItem = ItemSnapshot & { sectionOrder: number; stage?: number };

function itemStage(item: { stage?: number }) {
  return item.stage ?? 2;
}

export function activeStage(items: { kind: string; status: string; stage?: number }[]) {
  const stages = [...new Set(items.filter((item) => item.kind !== "pack").map((item) => itemStage(item)))].sort((a, b) => a - b);
  for (const stage of stages) {
    if (items.some((item) => item.kind !== "pack" && itemStage(item) === stage && !settled(item.status))) return stage;
  }
  return null;
}

export function activeSection(items: BoardItem[]) {
  const stage = activeStage(items);
  const scoped = stage === null ? items : items.filter((item) => item.kind === "pack" || itemStage(item) === stage);
  const orders = [...new Set(scoped.filter((item) => item.kind !== "pack").map((item) => item.sectionOrder))].sort((a, b) => a - b);
  for (const order of orders) {
    if (scoped.some((item) => item.kind !== "pack" && item.sectionOrder === order && !settled(item.status))) return order;
  }
  return null;
}

export function stepForItem(item: BoardItem, board: BoardItem[], input: { awake: boolean; now: number }): Step {
  const stage = activeStage(board);
  if (item.kind !== "pack" && !settled(item.status) && item.status !== "needs_you" && stage !== null && itemStage(item) !== stage) {
    return "wait";
  }
  const current = activeSection(board);
  if (item.kind !== "pack" && !settled(item.status) && item.status !== "needs_you" && current !== null && item.sectionOrder !== current) {
    return "wait";
  }
  return nextStep(item, input);
}
