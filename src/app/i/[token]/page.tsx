import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createAdmin } from '@/lib/hire/admin';
import { BotMark } from '@/components/hire/BotMark';
import { PickTime } from './PickTime';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { DEMO_DATES } from '@/lib/hire/demo';
import { INTERVIEW_TIME_ZONE, INTERVIEW_ZONES } from '@/lib/hire/interview-time';
import '../../portal/hire-portal.css';

export const instant = false;
export const metadata = { title: 'Choose another time', robots: { index: false } };

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];

/** The candidate said NO. They choose another time here. No sign-in, no client name. */
export default async function Reschedule({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  if (hireDemoEnabled()) {
    return (
      <div className="hire-app">
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
          <section className="card pad" style={{ width: 'min(560px, 100%)', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><BotMark size={26} /><b style={{ fontFamily: 'var(--font-sg)' }}>Cobba <span style={{ color: 'var(--hire)' }}>Hire</span></b></div>
            <PickTime token={token} first="Jordan" role="Site Supervisor" mode="teams" dates={DEMO_DATES} times={TIMES} timeZone={INTERVIEW_TIME_ZONE} zones={INTERVIEW_ZONES} />
          </section>
        </main>
      </div>
    );
  }
  const db = createAdmin();
  const { data: iv } = await db.from('interviews')
    .select('id, status, mode, customers(timezone), vacancy_candidates(hire_candidates(first_name), vacancies(title))')
    .eq('reschedule_token', token).single();
  if (!iv) notFound();
  const tz = INTERVIEW_TIME_ZONE;
  const vc = (Array.isArray(iv.vacancy_candidates) ? iv.vacancy_candidates[0] : iv.vacancy_candidates) as { hire_candidates: { first_name: string } | { first_name: string }[]; vacancies: { title: string } | { title: string }[] };
  const first = (Array.isArray(vc.hire_candidates) ? vc.hire_candidates[0] : vc.hire_candidates).first_name;
  const role = (Array.isArray(vc.vacancies) ? vc.vacancies[0] : vc.vacancies).title;

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [y, m, d] = today.split('-').map(Number);
  const dates: { ymd: string; day: string; dm: string }[] = [];
  for (let i = 1; dates.length < 8 && i < 30; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i, 12));
    if (dt.getUTCDay() === 0 || dt.getUTCDay() === 6) continue;
    const ymd = dt.toISOString().slice(0, 10);
    dates.push({ ymd, day: DAYS[dt.getUTCDay()], dm: `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}` });
  }

  return (
    <div className="hire-app">
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <section className="card pad" style={{ width: 'min(560px, 100%)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><BotMark size={26} /><b style={{ fontFamily: 'var(--font-sg)' }}>Cobba <span style={{ color: 'var(--hire)' }}>Hire</span></b></div>
        {iv.status === 'confirmed'
          ? <div className="banner ok">You're booked in. Check your email for the invite from hello@cobbabot.com.au.</div>
          : iv.status !== 'reschedule_requested'
            ? <div className="banner warn">This link has expired. Reply to our text and we'll sort out a time.</div>
            : <PickTime token={token} first={first} role={role} mode={iv.mode} dates={dates} times={TIMES} timeZone={tz} zones={INTERVIEW_ZONES} />}
      </section>
    </main>
    </div>
  );
}
