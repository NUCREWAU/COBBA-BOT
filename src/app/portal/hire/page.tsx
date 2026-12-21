import Link from 'next/link';
import { connection } from 'next/server';
import { requireMember } from '@/lib/hire/session';
import { getVacancies, getFunnel, getShortlist, getInterviews, getActivity, stepIndex, VACANCY_STEPS } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { DEMO_VACANCY_DETAIL } from '@/lib/hire/demo';
import { vacancyPayLine, vacancyWorkplace } from '@/lib/hire/vacancy-pay';

export const metadata = { title: 'Hire overview' };

export default async function HireOverview() {
  await connection();
  const me = await requireMember();
  const [vacancies, shortlist, interviews, activity] = await Promise.all([
    getVacancies(me.customerId), getShortlist(me.customerId), getInterviews(me.customerId), getActivity(me.customerId, undefined, 4),
  ]);
  const open = vacancies.filter((v) => v.status !== 'closed');
  const funnels = await Promise.all(open.map((v) => getFunnel(v.id)));
  const demo = hireDemoEnabled();
  const live = demo ? 3 : open.filter((v) => ['searching', 'shortlist', 'interview'].includes(v.status)).length;
  const now = Date.now();
  const upcoming = interviews.filter((i) => i.status === 'confirmed' && new Date(i.starts_at).getTime() > now);
  const toDecide = interviews.filter((i) => i.status === 'confirmed' && new Date(i.ends_at).getTime() < now && !i.decision);
  const booked = new Set(interviews.filter((i) => ['proposed', 'confirmed'].includes(i.status)).map((i) => i.vacancy_candidate_id));

  const needs = demo
    ? [
        { key: 'book', title: 'Book Jordan M.', sub: 'Site Supervisor · meets 6 of 6', tag: 'Book', href: '/portal/hire/interviews' },
        { key: 'flag', title: 'Review a flag on Morgan P.', sub: 'Site Supervisor · one answer to check', tag: 'Review', href: '/portal/hire/shortlist' },
        { key: 'live', title: 'Electrician × 1', sub: '100k+ Database & Networks', tag: 'Live', href: '/portal/hire/vacancies?v=00000000-0000-0000-0000-0000000000c2' },
      ]
    : [
        ...toDecide.map((i) => ({ key: 'd' + i.id, title: `Decide on ${candidateName(i.candidate)}`, sub: `${i.role} · interview finished`, tag: 'Decide', href: `/portal/hire/interviews?decide=${i.id}` })),
        ...shortlist.filter((s) => s.stage === 'shortlisted' && !s.flag && !booked.has(s.id)).map((s) => ({ key: 'b' + s.id, title: `Book ${candidateName(s.candidate)}`, sub: `${s.vacancy.title} · meets ${s.why.length} of ${s.why.length}`, tag: 'Book', href: `/portal/hire/interviews?c=${s.id}` })),
        ...shortlist.filter((s) => s.flag).map((s) => ({ key: 'f' + s.id, title: `Review a flag on ${candidateName(s.candidate)}`, sub: `${s.vacancy.title} · one answer to check`, tag: 'Review', href: `/portal/hire/shortlist?c=${s.id}` })),
      ];

  return (
    <>
      <PageHeader product="hire" title="Hire overview" sub={`Cobba is working on ${live} ${live === 1 ? 'vacancy' : 'vacancies'}. Updated just now.`} action={{ label: '+ Lodge a vacancy', href: '/portal/hire/lodge' }} />
      <Stats items={[
        { n: live, label: 'live vacancies', colour: 'var(--hire)' },
        { n: demo ? 325 : funnels.reduce((a, f) => a + f.screened, 0), label: 'screened' },
        { n: demo ? 6 : shortlist.filter((s) => s.stage === 'shortlisted').length, label: 'shortlisted', colour: 'var(--orange)' },
        { n: demo ? 2 : upcoming.length, label: 'interviews' },
      ]} />

      <section className="card">
        <div className="card-h">Your vacancies, step by step<small>Live · updates as Cobba works</small></div>
        {open.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No vacancies yet. <Link href="/portal/hire/lodge">Lodge your first one.</Link></div>}
        {open.map((v, n) => {
          const at = stepIndex(v.status);
          const f = funnels[n];
          const detail = DEMO_VACANCY_DETAIL[v.id] && demo ? DEMO_VACANCY_DETAIL[v.id]
            : v.status === 'team_check' ? 'Our team is checking the ad'
            : v.status === 'lodged' ? 'Cobba is creating the job'
            : `${f.found} found · ${f.contacted} contacted · ${f.shortlisted} shortlisted`;
          return (
            <Link key={v.id} href={`/portal/hire/vacancies?v=${v.id}`} className="pipe" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="who"><b style={{ fontSize: 14.5 }}>{v.title} × {v.positions}</b><small style={{ display: 'block', fontSize: 12, color: 'var(--dim)', marginTop: 2 }}>Workplace / Site Location: {vacancyWorkplace(v)}</small><small style={{ display: 'block', fontSize: 12, color: 'var(--dim)', marginTop: 2 }}>{vacancyPayLine(v)} · lodged {fmtDate(v.created_at, me.timezone)}</small></div>
              <div className="grow">
                <div className="chips">{VACANCY_STEPS.map((s, i) => <span key={s} className={i < at ? 'chip done' : i === at ? 'chip here' : 'chip'}>{s}</span>)}</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 7 }}>{detail}</div>
              </div>
            </Link>
          );
        })}
      </section>

      <div className="cols">
        <section className="card c2">
          <div className="card-h">Needs you</div>
          {needs.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>Nothing right now. Cobba will alert you.</div>}
          {needs.map((x) => (
            <Link key={x.key} href={x.href} className="list-row">
              <div className="grow"><b>{x.title}</b><small>{x.sub}</small></div><span className="pill orange">{x.tag}</span>
            </Link>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--hire)' }}>What Cobba did overnight</div>
          <div className="ticks">{activity.map((a) => <div key={a.id}>{a.text}</div>)}</div>
        </section>
      </div>
    </>
  );
}
