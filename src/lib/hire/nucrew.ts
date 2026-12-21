import type { Member } from './session';
import { hireDemoEnabled } from './demo-flag';

export function isNucrewAdmin(member: Member, preview = false) {
  const email = member.email.toLowerCase();
  if (email.endsWith('@nucrew.com.au') || email.endsWith('@cobbabot.com.au')) return true;
  return hireDemoEnabled() && preview;
}
