export const DEFAULT_SEND = "Your onboarding checklist is ready.";
export const DEFAULT_NUDGE = "Your onboarding checklist still has items waiting.";

export function outboundLine(fromGrok: boolean, line: string, fallback: string) {
  const chosen = fromGrok ? line.replace(/\s+/g, " ").trim() : "";
  const safe = /cobba/i.test(chosen) ? "" : chosen;
  return (safe || fallback).slice(0, 180);
}

export function wouldHaveChecklist(section: string) {
  return `Would have sent the checklist for ${section}. Text and email are not connected.`;
}

export function wouldHaveNudge(titles: string) {
  return `Would have chased ${titles}. Text and email are not connected.`;
}

export function wouldHaveReference(name: string) {
  return `Would have emailed ${name} the reference request.`;
}

export function wouldHavePack(fileName: string, inbox: string) {
  return `Would have emailed ${fileName} to ${inbox}. Mail is not connected. The pack is stored.`;
}

export function wouldHaveSigning(title: string) {
  return `Would have sent ${title} for signing. E-sign is not connected.`;
}
