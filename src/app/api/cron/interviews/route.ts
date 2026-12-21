import { NextResponse, type NextRequest } from 'next/server';
import { createAdmin } from '@/lib/hire/admin';
import { loadInterview } from '@/lib/hire/interviews';
import { sendSms } from '@/lib/hire/integrations/sms';
import { sendEmail } from '@/lib/hire/integrations/graph';
import { msg } from '@/lib/hire/messages';
import { interviewSlot } from '@/lib/hire/interview-time';
import { hireSchemaReady } from '@/lib/hire/admin';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

/**
 * Called by a scheduler (Supabase pg_cron, or a Vercel cron on a plan that allows it).
 * Hobby cannot run this more often than once a day, so vercel.json does not schedule it.
 * 1. Reminder the day before and an hour before, to both sides.
 * 2. When an interview ends: "How did it go? Make your decision in the portal." to the client.
 */
export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse('Forbidden', { status: 403 });
  if (hireDemoEnabled() || !(await hireSchemaReady())) return NextResponse.json({ ok: true, skipped: true });
  const db = createAdmin();
  const now = Date.now();
  const iso = (ms: number) => new Date(now + ms).toISOString();
  const H = 3600_000;
  const done: string[] = [];

  const { data: dayDue } = await db.from('interviews').select('id').eq('status', 'confirmed').is('reminder_day_sent_at', null).gte('starts_at', iso(23 * H)).lte('starts_at', iso(25 * H));
  const { data: hourDue } = await db.from('interviews').select('id').eq('status', 'confirmed').is('reminder_hour_sent_at', null).gte('starts_at', iso(50 * 60_000)).lte('starts_at', iso(70 * 60_000));
  const { data: ended } = await db.from('interviews').select('id').eq('status', 'confirmed').is('decision_prompt_sent_at', null).lte('ends_at', iso(0));

  for (const { id } of dayDue ?? []) {
    try {
      const it = await loadInterview(id);
      const mode = it.row.mode === 'teams' ? 'Teams' : 'phone';
      const slot = interviewSlot(it.row.starts_at, it.tz);
      if (it.candidate.mobile && !it.candidate.opted_out) await sendSms(it.candidate.mobile, msg.reminderDay(it.candidate.first_name, slot, mode));
      if (it.client.email) await sendEmail({ name: it.client.full_name, email: it.client.email }, `Tomorrow: interview with ${it.candidate.first_name} ${it.candidate.last_initial}.`, `<p>A reminder: your ${mode} interview for ${it.vacancy.title} is ${slot}. The invite is in your calendar.</p>`);
      await db.from('interviews').update({ reminder_day_sent_at: new Date().toISOString() }).eq('id', id);
      done.push(`day:${id}`);
    } catch (e) { console.error(e); }
  }
  for (const { id } of hourDue ?? []) {
    try {
      const it = await loadInterview(id);
      const mode = it.row.mode === 'teams' ? 'Teams' : 'phone';
      if (it.candidate.mobile && !it.candidate.opted_out) await sendSms(it.candidate.mobile, msg.reminderHour(it.candidate.first_name, mode));
      if (it.client.mobile) await sendSms(it.client.mobile, `Your ${mode} interview with ${it.candidate.first_name} ${it.candidate.last_initial}. starts in an hour.`);
      await db.from('interviews').update({ reminder_hour_sent_at: new Date().toISOString() }).eq('id', id);
      done.push(`hour:${id}`);
    } catch (e) { console.error(e); }
  }
  for (const { id } of ended ?? []) {
    try {
      const it = await loadInterview(id);
      const name = `${it.candidate.first_name} ${it.candidate.last_initial}.`;
      const link = `${process.env.NEXT_PUBLIC_SITE_URL}/portal/hire/interviews?decide=${id}`;
      const first = it.client.full_name.split(' ')[0];
      if (it.client.mobile) await sendSms(it.client.mobile, msg.clientDecide(first, name, link));
      if (it.client.email) await sendEmail({ name: it.client.full_name, email: it.client.email }, `How did it go with ${name}?`,
        `<p>Hi ${first},</p><p>How did it go with ${name}? Make your decision in the portal: Hire, Second interview or Not this time.</p><p><a href="${link}">Make your decision</a></p>`);
      await db.from('interviews').update({ decision_prompt_sent_at: new Date().toISOString() }).eq('id', id);
      await db.from('activity').insert({ customer_id: it.row.customer_id, vacancy_id: it.vacancy.id, text: `Interview with ${name} finished. Waiting for your decision.` });
      done.push(`decide:${id}`);
    } catch (e) { console.error(e); }
  }
  return NextResponse.json({ ok: true, done });
}
