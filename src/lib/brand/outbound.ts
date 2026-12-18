import { outboundLine } from "@/lib/engine/copy";

export function companyLabel(name: string) {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 80);
  return clean || "Onboarding";
}

export function checklistSend(company: string) {
  return `Your ${companyLabel(company)} checklist is ready.`;
}

export function checklistNudge(company: string) {
  return `Your ${companyLabel(company)} checklist still has items waiting.`;
}

export function checklistSubject(company: string) {
  return `Your ${companyLabel(company)} checklist`;
}

export function nudgeSubject(company: string) {
  return `${companyLabel(company)} is still waiting`;
}

export function signingSubject(company: string) {
  return `Your ${companyLabel(company)} documents are ready to sign`;
}

export function namedOutbound(fromGrok: boolean, line: string, company: string, fallback: string) {
  const chosen = outboundLine(fromGrok, line, fallback);
  const label = companyLabel(company);
  if (!chosen.toLowerCase().includes(label.toLowerCase())) return fallback;
  return chosen;
}

export function signInSms(company: string, code: string) {
  const name = company.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name || /cobba/i.test(name)) return `Your sign-in code is ${code}`;
  return `Your ${name} sign-in code is ${code}`;
}
