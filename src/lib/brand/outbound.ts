import { outboundLine } from "@/lib/engine/copy";
import { fitSms, gsm7Ascii, shortenField, shrinkSms } from "@/lib/sms/gsm";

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
  const name = gsm7Ascii(company).slice(0, 80);
  const digits = gsm7Ascii(code);
  if (!name || /cobba/i.test(name)) return fitSms(`Your sign-in code is ${digits}`);
  return fitSms(`Your ${name} sign-in code is ${digits}`);
}

function checklistBits(company: string, firstName: string, url: string) {
  return {
    org: gsm7Ascii(companyLabel(company)),
    who: gsm7Ascii(firstName),
    link: gsm7Ascii(url),
  };
}

function shrinkChecklist(bits: { org: string; who: string }) {
  if (bits.org.length > 1) {
    bits.org = shortenField(bits.org, 1);
    return true;
  }
  if (bits.who.length > 1) {
    bits.who = shortenField(bits.who, 1);
    return true;
  }
  return false;
}

export function checklistSms(company: string, firstName: string, url: string) {
  const bits = checklistBits(company, firstName, url);
  return shrinkSms(
    () => (bits.who ? `Hi ${bits.who}, your ${bits.org} checklist is ready: ${bits.link}` : `Your ${bits.org} checklist is ready: ${bits.link}`),
    () => shrinkChecklist(bits),
  );
}

export function checklistNudgeSms(company: string, firstName: string, url: string) {
  const bits = checklistBits(company, firstName, url);
  return shrinkSms(
    () =>
      bits.who
        ? `Hi ${bits.who}, your ${bits.org} checklist still needs items: ${bits.link}`
        : `Your ${bits.org} checklist still needs items: ${bits.link}`,
    () => shrinkChecklist(bits),
  );
}

export function chaseSms(firstName: string, missing: string) {
  let who = gsm7Ascii(firstName) || "there";
  let items = gsm7Ascii(missing) || "the remaining checklist items";
  return shrinkSms(
    () => `Hi ${who}, please send ${items} so your start can stay on track.`,
    () => {
      if (items.length > 1) {
        items = shortenField(items, 1);
        return true;
      }
      if (who.length > 1) {
        who = shortenField(who, 1);
        return true;
      }
      return false;
    },
  );
}
