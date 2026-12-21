'use server';

import { z } from 'zod';
import { createAdmin } from '@/lib/hire/admin';
import { confirmInterview } from '@/lib/hire/interviews';
import { zonedToUtc, fmtSlot } from '@/lib/hire/format';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export type PickState = { ok?: boolean; slot?: string; error?: string };
const S = z.object({ token: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/) });

export async function pickTime(_p: PickState, form: FormData): Promise<PickState> {
  const p = S.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: 'Pick a date and a time.' };
  if (hireDemoEnabled()) return { ok: true, slot: `${p.data.date.slice(8, 10)}/${p.data.date.slice(5, 7)} at ${p.data.time}` };
  const db = createAdmin();
  const { data: iv } = await db.from('interviews').select('id, status, starts_at, ends_at, customers(timezone)').eq('reschedule_token', p.data.token).single();
  if (!iv || iv.status !== 'reschedule_requested') return { error: 'This link has expired.' };
  const tz = (Array.isArray(iv.customers) ? iv.customers[0] : iv.customers)?.timezone ?? 'Australia/Perth';
  const start = zonedToUtc(p.data.date, p.data.time, tz);
  if (start.getTime() < Date.now() + 2 * 3600_000) return { error: 'Pick a time at least two hours from now.' };
  const minutes = (new Date(iv.ends_at).getTime() - new Date(iv.starts_at).getTime()) / 60_000 || 30;
  await db.from('interviews').update({ starts_at: start.toISOString(), ends_at: new Date(start.getTime() + minutes * 60_000).toISOString(), status: 'proposed' }).eq('id', iv.id);
  await confirmInterview(iv.id); // candidate chose it, so it is confirmed and the Teams invite goes out
  return { ok: true, slot: fmtSlot(start, tz) };
}
