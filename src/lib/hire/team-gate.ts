import 'server-only';

import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { hireDemoEnabled } from './demo-flag';
import { isNucrewEmail } from './nucrew';

export const NUCREW_TEAM_COOKIE = 'cobba_nucrew_staff';

export type TeamActor = { email: string; name: string };

export function isNucrewTeamPath(path: string) {
  return /^\/app\/team\/(review|searches|approvals|payroll|rates|esign|admins)(\/|$)/.test(path);
}

async function demoStaff() {
  if (!hireDemoEnabled()) return null;
  const jar = await cookies();
  if (jar.get(NUCREW_TEAM_COOKIE)?.value !== '1') return null;
  return { email: 'team@nucrew.com.au', name: 'NUCREW team' } satisfies TeamActor;
}

export async function nucrewTeamActor(): Promise<TeamActor | null> {
  const demo = await demoStaff();
  if (demo) return demo;
  if (hireDemoEnabled()) return null;
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const email = user?.email ?? '';
  if (!user || !isNucrewEmail(email)) return null;
  const name = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : 'NUCREW team';
  return { email, name };
}

/** Client accounts, including the demo Client A session, cannot load team routes. */
export async function requireNucrewTeam() {
  const actor = await nucrewTeamActor();
  if (!actor) notFound();
  return actor;
}
