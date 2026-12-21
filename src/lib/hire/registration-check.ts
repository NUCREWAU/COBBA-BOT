import { candidateFormItems, type OnboardTemplate } from './onboard-catalog';

export type RegistrationDoc = {
  itemId: string;
  fileName?: string;
  issuedOn?: string;
};

export type RegistrationIssue = {
  itemId: string;
  title: string;
  reason: 'missing' | 'expired';
  detail: string;
};

function parseAuDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

function perthToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return new Date(`${parts}T00:00:00Z`);
}

export function certificateExpired(title: string, issuedOn: string | undefined) {
  if (!issuedOn) return false;
  const issued = parseAuDate(issuedOn);
  if (!issued) return false;
  const ageMs = perthToday().getTime() - issued.getTime();
  const years = ageMs / (365.25 * 86_400_000);
  if (/fatigue/i.test(title) && years > 2) return true;
  if (/police|npc|stat dec/i.test(title) && years > 1) return true;
  return false;
}

export function checkRegistration(template: OnboardTemplate, docs: RegistrationDoc[]): RegistrationIssue[] {
  const byId = new Map(docs.map((doc) => [doc.itemId, doc]));
  const issues: RegistrationIssue[] = [];
  for (const item of candidateFormItems(template)) {
    const doc = byId.get(item.id);
    if (!doc?.fileName) {
      issues.push({ itemId: item.id, title: item.title, reason: 'missing', detail: `${item.title} is missing.` });
      continue;
    }
    if (certificateExpired(item.title, doc.issuedOn)) {
      issues.push({
        itemId: item.id,
        title: item.title,
        reason: 'expired',
        detail: /fatigue/i.test(item.title)
          ? `${item.title} is outside of 2 years.`
          : `${item.title} is out of date.`,
      });
    }
  }
  return issues;
}

export function chaseSms(firstName: string, issue: RegistrationIssue, link: string) {
  if (issue.reason === 'expired' && /fatigue/i.test(issue.title)) {
    return `Hey ${firstName}, just noticed your Fatigue Management cert is outside of 2 years — please upload a current copy using this link when you get a chance. ${link}`;
  }
  if (issue.reason === 'expired') {
    return `Hey ${firstName}, just noticed your ${issue.title} is out of date — please upload a current copy using this link when you get a chance. ${link}`;
  }
  return `Hey ${firstName}, just noticed your registration form is missing ${issue.title} — please upload it using this link when you get a chance. ${link}`;
}
