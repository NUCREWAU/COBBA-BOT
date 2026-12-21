import type { OnboardPerson } from './data';
import { candidateName, fmtDate } from './format';

export const ONBOARD_ACTIONS = [
  { label: '+ Set up a new template', href: '/portal/onboard/templates' },
  { label: '+ Add a new hire', href: '/portal/onboard/add' },
] as const;

export const ONBOARD_ADD = ONBOARD_ACTIONS[1];

export const ONBOARD_GROUPS = [
  { title: 'Licences and tickets', total: 4, sub: 'White card, trade tickets and site tickets' },
  { title: 'Identity and checks', total: 4, sub: 'Right to work, police check and ID' },
  { title: 'Onboarding forms', total: 6, sub: 'Tax, super, bank and emergency details' },
  { title: 'Medical', total: 4, sub: 'Medical, drug and alcohol, and fitness' },
  { title: 'Client and site forms', total: 4, sub: 'Site induction and client forms' },
  { title: 'Mobe Pack', total: 3, sub: 'Travel, accommodation and site info' },
  { title: 'Final steps', total: 2, sub: 'First-day details and employment choice' },
] as const;

export function sourceLabel(person: OnboardPerson) {
  return person.source === 'hire' ? 'From Cobba Hire' : 'Added by you';
}

export function starterLine(person: OnboardPerson, tz: string) {
  return [person.role, person.site, person.start_date ? `start ${fmtDate(person.start_date, tz)}` : ''].filter(Boolean).join(' · ');
}

export function chasingCount(person: OnboardPerson) {
  if (person.items_done >= person.items_total) return 0;
  if (person.source === 'hire' && person.items_done <= 10) return 0;
  return Math.max(1, Math.min(4, person.items_total - person.items_done > 8 ? 3 : 2));
}

export function starterStatus(person: OnboardPerson) {
  if (person.items_done >= person.items_total) return { label: 'Ready to start', tone: 'green' as const };
  if (person.source === 'hire' && person.items_done <= 10) return { label: 'New from Hire', tone: 'blue' as const };
  const chasing = chasingCount(person);
  if (chasing > 0 && person.items_done < 14) return { label: `Chasing ${chasing} ${chasing === 1 ? 'item' : 'items'}`, tone: 'orange' as const };
  return { label: 'Working', tone: 'orange' as const };
}

export function groupProgress(done: number) {
  let left = done;
  return ONBOARD_GROUPS.map((group) => {
    const complete = Math.min(group.total, Math.max(0, left));
    left -= complete;
    const state = complete >= group.total ? 'Done' : complete > 0 ? 'Working' : 'Waiting';
    return { ...group, done: complete, state };
  });
}

export function overviewStats(people: OnboardPerson[]) {
  const mobilising = people.filter((person) => person.items_done < person.items_total).length;
  const ready = people.filter((person) => person.items_done >= person.items_total).length;
  const average = people.length ? Math.round(people.reduce((sum, person) => sum + (person.items_done / person.items_total) * 100, 0) / people.length) : 0;
  const needs = people.filter((person) => person.items_done >= person.items_total).length;
  return { mobilising, ready, average, needs };
}

type CheckRow = { id: string; name: string; title: string; sub: string; status: string; tone: 'green' | 'orange' | 'blue' };

export function documentRows(people: OnboardPerson[], tz: string): CheckRow[] {
  return people.flatMap((person): CheckRow[] => {
    const name = candidateName(person.candidate);
    if (person.items_done >= 27) {
      return [
        { id: `${person.id}-dl`, name, title: 'Driver licence', sub: `Uploaded 18/12/2026 · Expires 03/2029`, status: 'Verified', tone: 'green' as const },
        { id: `${person.id}-vevo`, name, title: 'Right to work', sub: 'VEVO check · No expiry', status: 'Verified', tone: 'green' as const },
      ];
    }
    if (person.items_done >= 14) {
      return [
        { id: `${person.id}-dl`, name, title: 'Driver licence', sub: `Uploaded 16/12/2026 · Expires 11/2028`, status: 'Verified', tone: 'green' as const },
        { id: `${person.id}-police`, name, title: 'Police check', sub: 'In progress', status: 'In progress', tone: 'orange' as const },
      ];
    }
    if (person.items_done >= 10) {
      return [
        { id: `${person.id}-ticket`, name, title: 'White card', sub: `Uploaded 20/12/2026 · No expiry`, status: 'Verified', tone: 'green' as const },
        { id: `${person.id}-police`, name, title: 'Police check', sub: 'Chasing by SMS and email', status: 'Chasing', tone: 'orange' as const },
      ];
    }
    return [
      { id: `${person.id}-id`, name, title: 'Identity documents', sub: person.start_date ? `Start ${fmtDate(person.start_date, tz)}` : 'Waiting on upload', status: 'Chasing', tone: 'orange' as const },
    ];
  });
}

export function medicalRows(people: OnboardPerson[]): CheckRow[] {
  return people.flatMap((person): CheckRow[] => {
    const name = candidateName(person.candidate);
    if (person.items_done >= 27) {
      return [
        { id: `${person.id}-pem`, name, title: 'Pre-employment medical', sub: 'Results filed 19/12/2026', status: 'Cleared', tone: 'green' as const },
        { id: `${person.id}-da`, name, title: 'Drug and alcohol test', sub: 'Results filed 19/12/2026', status: 'Cleared', tone: 'green' as const },
      ];
    }
    if (person.items_done >= 19) {
      return [
        { id: `${person.id}-pem`, name, title: 'Pre-employment medical', sub: '08/01/2027 · 09:00 · Perth', status: 'Booked', tone: 'blue' as const },
        { id: `${person.id}-da`, name, title: 'Drug and alcohol test', sub: 'Results filed 20/12/2026', status: 'Cleared', tone: 'green' as const },
      ];
    }
    if (person.items_done >= 10) {
      return [
        { id: `${person.id}-pem`, name, title: 'Pre-employment medical', sub: 'Cobba is booking a clinic', status: 'Chasing', tone: 'orange' as const },
      ];
    }
    return [];
  });
}

export function mobeTiles(person: OnboardPerson, tz: string) {
  const start = person.start_date ? fmtDate(person.start_date, tz) : 'To be confirmed';
  return [
    { title: 'Travel', lines: ['Flight QF 768', 'Perth to site', `Arrive ${start}`] },
    { title: 'Accommodation', lines: ['Site village', 'Room allocated on arrival', 'Meals included'] },
    { title: 'Site', lines: [person.site || 'Saved site', person.role, 'Report to the site office'] },
    { title: 'Contacts', lines: ['Site supervisor on arrival', 'Mobilisation contact', 'SMS and email only'] },
    { title: 'What to bring', lines: ['Photo ID', 'Tickets and licences', 'PPE listed in the pack'] },
    { title: 'First day', lines: [`Start ${start}`, '06:30 site induction', 'Bring this Mobe Pack'] },
  ];
}

export function sortByStart(people: OnboardPerson[]) {
  return [...people].sort((a, b) => String(a.start_date ?? '').localeCompare(String(b.start_date ?? '')));
}
