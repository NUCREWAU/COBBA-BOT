import { connection } from 'next/server';
import { requireMember } from '@/lib/hire/session';
import { getShortlist, getInterviews, getCustomer } from '@/lib/hire/data';
import { getBusy } from '@/lib/hire/integrations/graph';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtShortDay, fmtTime, zonedToUtc } from '@/lib/hire/format';
import { INTERVIEW_TIME_ZONE, INTERVIEW_ZONES, interviewZone } from '@/lib/hire/interview-time';
import { BookInterview, type DateOpt } from './BookInterview';
import { DecideCard } from './DecideCard';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { DEMO_BUSY, DEMO_DATES, JORDAN_ID } from '@/lib/hire/demo';

export const instant = false;
export const metadata = { title: 'Interviews' };

const TIMES = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The next 8 business days in the customer's time zone, starting tomorrow. */
function nextBusinessDays(tz: string, n = 8): DateOpt[] {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [y, m, d] = today.split('-').map(Number);
  const out: DateOpt[] = [];
  for (let i = 1; out.length < n && i < 30; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i, 12));
    const wd = dt.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const ymd = dt.toISOString().slice(0, 10);
    out.push({ ymd, day: DAYS[wd], dm: `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}` });
  }
  return out;
}

export default async function Interviews({ searchParams }: { searchParams: Promise<{ c?: string; decide?: string; tz?: string }> }) {
  await connection();
  const me = await requireMember();
  const { c, decide, tz: requestedZone } = await searchParams;
  const zone = interviewZone(requestedZone || INTERVIEW_TIME_ZONE);
  const [shortlist, interviews, customer] = await Promise.all([getShortlist(me.customerId, ['shortlisted', 'interview']), getInterviews(me.customerId), getCustomer(me.customerId)]);
  const now = Date.now();

  const pending = new Set(interviews.filter((i) => ['proposed', 'confirmed'].includes(i.status)).map((i) => i.vacancy_candidate_id));
  const bookable = shortlist.filter((s) => s.stage === 'shortlisted' || (s.stage === 'interview' && !pending.has(s.id)) || s.id === c);
  const demo = hireDemoEnabled();
  const selected = bookable.find((s) => s.id === c) ?? (demo ? bookable.find((s) => s.id === JORDAN_ID) : undefined) ?? bookable.find((s) => !pending.has(s.id));

  const dates = demo ? DEMO_DATES : nextBusinessDays(zone.iana);
  let busy: string[] = demo ? DEMO_BUSY : [];
  let outlookLinked = demo;
  if (!demo && customer?.ms_tenant_id && me.email) {
    try {
      const from = zonedToUtc(dates[0].ymd, '00:00', zone.iana);
      const to = zonedToUtc(dates[dates.length - 1].ymd, '23:59', zone.iana);
      const items = await getBusy({ tenantId: customer.ms_tenant_id, email: me.email, fromUtc: from, toUtc: to });
      outlookLinked = true;
      for (const d of dates) for (const t of TIMES) {
        const s = zonedToUtc(d.ymd, t, zone.iana).getTime(), e = s + 30 * 60_000;
        if (items.some((b) => b.start.getTime() < e && b.end.getTime() > s)) busy.push(`${d.ymd} ${t}`);
      }
    } catch (e) { console.error(e); busy = []; }
  }

  const upcoming = interviews.filter((i) => ['proposed', 'confirmed'].includes(i.status) && new Date(i.ends_at).getTime() > now);
  const toDecide = interviews.filter((i) => i.status === 'confirmed' && new Date(i.ends_at).getTime() <= now && !i.decision)
    .sort((a, b) => (a.id === decide ? -1 : b.id === decide ? 1 : 0));

  return (
    <>
      <PageHeader product="hire" title="Interviews" sub="Teams or phone. Invites and reminders go out automatically." />
      <div className="cols">
        <section className="card c2 pad" style={{ padding: 20, flexBasis: 560 }}>
          {selected
            ? <BookInterview
                key={selected.id}
                candidates={bookable.map((s) => ({ id: s.id, label: `${candidateName(s.candidate)} · ${s.vacancy.title}`, first: s.candidate.first_name }))}
                selectedId={selected.id} role={selected.vacancy.title} dates={dates} times={TIMES} busy={busy} outlookLinked={outlookLinked}
                timeZone={zone.iana} zones={INTERVIEW_ZONES.map((item) => ({ iana: item.iana, label: item.label, abbr: item.abbr }))}
                initialDate={demo ? '2026-12-22' : undefined} initialTime={demo ? '10:30' : undefined} initialSent={demo} />
            : <div style={{ color: 'var(--muted)', fontSize: 14 }}>No one to book right now. Shortlisted candidates appear here.</div>}
        </section>
        <aside className="c1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="card pad">
            <div className="lab" style={{ color: 'var(--hire)' }}>Coming up</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12, fontSize: 13.5 }}>
              {upcoming.map((i) => (
                <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span>{candidateName(i.candidate)}{i.status === 'proposed' && <span className="pill orange" style={{ marginLeft: 8 }}>Awaiting YES</span>}</span>
                  <span style={{ color: 'var(--dim)' }}>{fmtShortDay(i.starts_at, interviewZone(i.timezone).iana)} · {fmtTime(i.starts_at, interviewZone(i.timezone).iana)} {interviewZone(i.timezone).abbr} · {i.mode === 'teams' ? 'Teams' : 'Phone'}</span>
                </div>
              ))}
              {upcoming.length === 0 && <span style={{ color: 'var(--muted)' }}>Nothing booked yet.</span>}
            </div>
          </section>
          {toDecide.map((i) => (
            <DecideCard key={i.id} interviewId={i.id} name={candidateName(i.candidate)} endedAt={`${fmtTime(i.ends_at, interviewZone(i.timezone).iana)} ${interviewZone(i.timezone).abbr}`} />
          ))}
        </aside>
      </div>
    </>
  );
}
