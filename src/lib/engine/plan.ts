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
};

const NUDGE_GAP_MS = 4 * 60 * 60 * 1000;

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
  return item.hasAnyFile && !item.checksOn && (item.requiresDocument || item.kind === "document");
}

export function nextStep(item: ItemSnapshot, input: { awake: boolean; now: number }): Step {
  if (item.status === "done" || item.status === "needs_you" || item.kind === "pack") return "wait";
  if (item.status === "queued") return "progress";
  if (!item.sentAt) return "send";
  if (documentReady(item)) return "complete";
  if ((item.kind === "medical" || item.kind === "background") && item.hasResult) return "complete";
  if (item.actor === "bot" && item.kind === "task" && !item.requiresDocument) return "complete";
  if (item.viewedAt || item.status === "viewed") {
    if (item.kind === "contract") return "wait";
    if (!item.requiresDocument && item.kind === "task") return "complete";
    return "progress";
  }
  if (!input.awake) return "wait";
  if (item.nudgeCount >= 3) return "flag";
  if (item.lastNudgedAt && input.now - new Date(item.lastNudgedAt).getTime() < NUDGE_GAP_MS) return "wait";
  return "nudge";
}
