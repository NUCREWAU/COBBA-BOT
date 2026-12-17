export const DEFAULT_SEND = "Your Cobba Bot checklist is ready.";
export const DEFAULT_NUDGE = "Your Cobba Bot checklist still has items waiting.";

export function outboundLine(fromGrok: boolean, line: string, fallback: string) {
  const chosen = fromGrok ? line.replace(/\s+/g, " ").trim() : "";
  return (chosen || fallback).slice(0, 180);
}
