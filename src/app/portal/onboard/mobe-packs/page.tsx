import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { ONBOARD_ADD, mobeTiles, sortByStart } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Mobe packs' };

export default async function MobePacks({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireMember();
  const { c } = await searchParams;
  const people = sortByStart(await getOnboardPeople(me.customerId));
  const current = people.find((person) => person.id === c) ?? people.find((person) => person.items_done >= person.items_total) ?? people[0];
  const ready = Boolean(current && current.items_done >= current.items_total);
  const first = current?.candidate.first_name ?? 'them';

  return (
    <>
      <PageHeader product="onboard" title="Mobe packs" sub="Flights, accommodation, site info and first-day details." action={ONBOARD_ADD} />
      <div className="master">
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="card-h">Mobe Packs</div>
          {people.map((person) => {
            const sent = person.items_done >= person.items_total;
            return (
              <Link key={person.id} href={`/portal/onboard/mobe-packs?c=${person.id}`} className="sel onboard" aria-current={person.id === current?.id} style={{ alignItems: 'center' }}>
                <span className="grow">
                  <b>{candidateName(person.candidate)}</b>
                  <small>{person.items_done} of 27{person.start_date ? ` · start ${fmtDate(person.start_date, me.timezone)}` : ''}</small>
                </span>
                <span className={sent ? 'pill green' : 'pill grey'}>{sent ? 'Sent' : 'Sends at 27 of 27'}</span>
              </Link>
            );
          })}
        </section>
        {current ? (
          <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <div>
                <div className="lab" style={{ color: 'var(--onboard)' }}>Mobe Pack</div>
                <h2 style={{ margin: '6px 0 0', fontFamily: 'var(--font-sg)', fontSize: 24 }}>{candidateName(current.candidate)} · {current.role}</h2>
                <p style={{ margin: '4px 0 0', color: 'var(--dim)', fontSize: 13.5 }}>{[current.site, current.start_date ? `start ${fmtDate(current.start_date, me.timezone)}` : ''].filter(Boolean).join(' · ')}</p>
              </div>
              <span className={ready ? 'pill green' : 'pill grey'}>{ready ? `Sent to ${first} and ${me.customerName}` : `Pending · ${current.items_done} of 27`}</span>
            </div>
            <div className="mobe-grid">
              {mobeTiles(current, me.timezone).map((tile) => (
                <div key={tile.title} className="mobe-tile">
                  <b>{tile.title}</b>
                  {tile.lines.map((line) => <span key={line}>{line}</span>)}
                </div>
              ))}
            </div>
            {ready ? (
              <div className="banner ok added-banner">
                <div>
                  <b style={{ color: 'var(--green)' }}>27 of 27 · ready to start</b>
                  <div style={{ marginTop: 3 }}>Last step: who employs {first}? Cobba Pay, or employ them directly.</div>
                </div>
                <Link href="/portal/pay" className="btn mint">Choose who employs →</Link>
              </div>
            ) : null}
          </section>
        ) : <section className="card pad" style={{ color: 'var(--muted)' }}>No Mobe Packs yet.</section>}
      </div>
    </>
  );
}
