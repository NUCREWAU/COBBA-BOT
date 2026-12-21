import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getOnboardFeed, getOnboardPeople } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtDate, fmtTime } from '@/lib/hire/format';
import { ONBOARD_ADD, groupProgress, sortByStart, sourceLabel, starterStatus } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Mobilising' };

export default async function Mobilising({ searchParams }: { searchParams: Promise<{ c?: string; carried?: string }> }) {
  const me = await requireMember();
  const { c, carried } = await searchParams;
  const people = sortByStart(await getOnboardPeople(me.customerId));
  const current = people.find((person) => person.id === c) ?? people[0];
  const feed = current ? await getOnboardFeed(me.customerId, current.id) : [];
  const groups = current ? groupProgress(current.items_done) : [];
  const status = current ? starterStatus(current) : null;
  const notice = carried === 'hire'
    ? 'Cobba Hire details carried over. Name, contact, role, site and start date are already here.'
    : '';

  return (
    <>
      <PageHeader product="onboard" title="Mobilising" sub="All 27 items, tracked live for every worker." action={ONBOARD_ADD} />
      {notice ? <div className="banner ok" role="status">{notice}</div> : null}
      <div className="master">
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="card-h">New starters<small>{people.length}</small></div>
          {people.map((person) => {
            const done = person.items_done >= person.items_total;
            return (
              <Link key={person.id} href={`/portal/onboard/mobilising?c=${person.id}`} className="sel onboard" aria-current={person.id === current?.id} style={{ flexDirection: 'column', gap: 6 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <b>{candidateName(person.candidate)}</b>
                  <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{person.items_done}/27</span>
                </span>
                <small>{person.role}{person.start_date ? ` · start ${fmtDate(person.start_date, me.timezone)}` : ''}</small>
                <span className={person.source === 'hire' ? 'pill blue' : 'pill grey'} style={{ alignSelf: 'flex-start' }}>{sourceLabel(person)}</span>
                <div className={done ? 'progress done' : 'progress'}><div style={{ width: `${Math.round((person.items_done / person.items_total) * 100)}%` }} /></div>
              </Link>
            );
          })}
          {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new starters yet.</div>}
        </section>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {current && status ? (
            <section className="card">
              <div className="card-h" style={{ alignItems: 'center' }}>
                <div>
                  <div>{candidateName(current.candidate)} · {current.role}</div>
                  <small>{[current.site, current.start_date ? `start ${fmtDate(current.start_date, me.timezone)}` : '', sourceLabel(current)].filter(Boolean).join(' · ')}</small>
                </div>
                <span className={`pill ${status.tone}`}>{status.label}</span>
              </div>
              <div className="pad" style={{ paddingBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}><span>Onboarding</span><span>{current.items_done} of {current.items_total}</span></div>
                <div className={current.items_done >= current.items_total ? 'progress done' : 'progress'}><div style={{ width: `${Math.round((current.items_done / current.items_total) * 100)}%` }} /></div>
              </div>
              {groups.map((group) => (
                <div key={group.title} className="group-row">
                  <span className={group.state === 'Done' ? 'tick on' : 'tick'}>{group.state === 'Done' ? '✓' : group.done}</span>
                  <div><b style={{ display: 'block', fontSize: 14 }}>{group.title}</b><small style={{ color: 'var(--dim)' }}>{group.sub}</small></div>
                  <div className={group.state === 'Done' ? 'progress done' : 'progress'} style={{ marginTop: 0 }}><div style={{ width: `${Math.round((group.done / group.total) * 100)}%` }} /></div>
                  <span className="group-count" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{group.done} of {group.total}</span>
                  <span className={group.state === 'Done' ? 'pill green' : group.state === 'Working' ? 'pill orange' : 'pill grey'}>{group.state}</span>
                </div>
              ))}
            </section>
          ) : <section className="card pad" style={{ color: 'var(--muted)' }}>Choose a starter to see the 27 items.</section>}
          <section className="card">
            <div className="card-h">What Cobba is doing</div>
            <div className="feed pad">
              {feed.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 14 }}>Cobba will log each SMS, email and check here.</div>}
              {feed.map((row) => (
                <div key={row.id}><time>{fmtTime(row.at, me.timezone)}</time><span>{row.text}</span></div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
