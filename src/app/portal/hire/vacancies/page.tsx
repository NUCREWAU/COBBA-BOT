import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getVacancies, getFunnel, getActivity, getStageCandidates } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { vacancyPayLine, vacancyRowSummary, vacancyWorkplace } from '@/lib/hire/vacancy-pay';
import { LiveFeed } from './LiveFeed';
import { StageCandidates } from '@/components/hire/StageCandidates';

export const instant = false;
export const metadata = { title: 'Live vacancies' };

export default async function Vacancies({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const me = await requireMember();
  const { v } = await searchParams;
  const all = await getVacancies(me.customerId);
  const list = all.filter((x) => ['searching', 'shortlist', 'interview', 'hired', 'team_check', 'lodged'].includes(x.status));
  const cur = list.find((x) => x.id === v) ?? list[0];
  const [funnel, feed, stageRows] = cur
    ? await Promise.all([getFunnel(cur.id), getActivity(me.customerId, cur.id, 8), getStageCandidates(me.customerId, cur.id)])
    : [null, [], []];
  const rows = funnel ? [
    ['Found', funnel.found], ['Screened', funnel.screened], ['Contacted', funnel.contacted], ['Interested', funnel.interested], ['Shortlisted', funnel.shortlisted],
  ] as const : [];
  const searching = cur && ['lodged', 'team_check', 'searching', 'shortlist', 'interview'].includes(cur.status);

  return (
    <>
      <PageHeader product="hire" title="Live vacancies" sub="Every job Cobba is searching for, right now." action={{ label: '+ Lodge a vacancy', href: '/portal/hire/lodge' }} />
      <div className="cols">
        <section className="card c1 vacancy-list">
          <div className="card-h" style={{ fontSize: 14.5 }}>Live vacancies</div>
          {list.map((x) => (
            <Link key={x.id} href={`/portal/hire/vacancies?v=${x.id}`} className="sel vacancy-row" aria-current={x.id === cur?.id}>
              <div className="grow">
                <b>{x.title} × {x.positions}</b>
                <small>{vacancyRowSummary(x)}</small>
                <small>Lodged {fmtDate(x.created_at, me.timezone)}</small>
              </div>
              <span className="pill blue">Live</span>
            </Link>
          ))}
          {list.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>No vacancies yet.</div>}
        </section>

        {cur && (
          <div className="c2" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="card pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-sg)', fontSize: 20, fontWeight: 700 }}>{cur.title} × {cur.positions}</div>
                  <p className="setup-copy">{vacancyWorkplace(cur)} · {vacancyPayLine(cur).replace(/\s+\/\s+hr/g, '/hr')}{cur.roster ? ` · ${cur.roster}` : ''}</p>
                  <p className="setup-copy">Lodged {fmtDate(cur.created_at, me.timezone)}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {me.role !== 'viewer' && <Link href={`/portal/hire/vacancies/edit?v=${cur.id}`} className="btn ghost">Edit vacancy</Link>}
                  {searching
                    ? <span className="pill" style={{ border: '1px solid var(--orange)', color: 'var(--orange)' }}>● Cobba is searching · 24/7</span>
                    : <span className="pill orange">Our team is checking the ad</span>}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                {rows.map(([t, n], i) => (
                  <div key={t} className="funnel-row"><span>{t}</span><div className="funnel-track"><div className="funnel-fill" style={{ width: `${Math.max(funnel!.found ? (n / funnel!.found) * 100 : 0, n ? 4 : 0)}%`, background: i === 4 ? 'var(--orange)' : undefined }} /></div><b>{n}</b></div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}><Link href="/portal/hire/shortlist" className="btn orange">See the shortlist →</Link></div>
            </section>
            <StageCandidates rows={stageRows} />
            <LiveFeed customerId={me.customerId} vacancyId={cur.id} initial={feed} tz={me.timezone} live={!hireDemoEnabled()} />
          </div>
        )}
      </div>
    </>
  );
}
