import type { Member } from './session';

export function isNucrewEmail(email: string | null | undefined) {
  const value = (email ?? '').trim().toLowerCase();
  return value.endsWith('@nucrew.com.au') || value.endsWith('@cobbabot.com.au');
}

/** NUCREW staff only. Demo client accounts and query flags never grant this role. */
export function isNucrewAdmin(member: Pick<Member, 'email'> | null | undefined) {
  return isNucrewEmail(member?.email);
}
