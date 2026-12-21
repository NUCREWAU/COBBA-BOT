import type { OnboardPerson } from './data';

export const ONBOARD_STEPS = ['Mobilising', 'Documents and checks', 'Medicals', 'Mobe pack'] as const;

export function onboardStep(person: OnboardPerson) {
  if (person.items_done >= person.items_total) return 3;
  if (person.items_done >= 20) return 2;
  if (person.items_done >= 14) return 1;
  return 0;
}

export function contactLine(person: OnboardPerson) {
  return [person.candidate.mobile, person.candidate.email].filter(Boolean).join(' · ');
}
