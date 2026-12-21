import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople, getOnboardToday } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { ONBOARD_ADD, overviewStats, sourceLabel, starterLine, starterStatus } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Onboard overview' };

export default async function OnboardOverview() {
  const me = await requireMember();
  const [people, today] = await Promise.all([getOnboardPeople(me.customerId), getOnboardToday(me.customerId)]);
  const stats = overviewStats(people);
  const fromHire = people.filter((person) => person.source === 'hire').length;
  const added = people.filter((person) => person.source === 'standalone').length;
  const needs = people.filter((person) => person.items_done >= person.items_total);

  return (
    <>
      <PageHeader product="onboard" title="Onboard overview" sub="Cobba chases every form, check and booking. You only step in when it matters." action={ONBOARD_ADD} />
      <Stats items={[
        { n: stats.mobilising, label: 'mobilising', colour: 'var(--onboard)' },
        { n: stats.ready, label: 'ready to start', colour: 'var(--green)' },
        { n: `${stats.average}%`, label: 'average done' },
        { n: stats.needs, label: 'needs you', colour: 'var(--orange)' },
      ]} />

      <div className="source-grid">
        <section className="card source-card">
          <div>
            <b>From Cobba Hire · automatic</b>
            <small style={{ display: 'block', marginTop: 4, color: 'var(--dim)' }}>Click Hire and they land here with 10 of 27 done</small>
          </div>
          <b className="count" style={{ color: 'var(--hire)' }}>{fromHire}</b>
        </section>
        <Link href="/portal/onboard/add" className="card source-card">
          <div>
            <b>Added by you</b>
            <small style={{ display: 'block', marginTop: 4, color: 'var(--dim)' }}>Hired another way? Add them and Cobba starts all 27</small>
          </div>
          <b className="count">{added}</b>
        </Link>
      </div>

      <section className="card">
        <div className="card-h">Your new starters, 27 items each<small>Live · updates as Cobba works</small></div>
        {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new starters yet. <Link href="/portal/onboard/add">Add a new hire</Link>, or hire someone in Cobba Hire.</div>}
        {people.map((person) => {
          const status = starterStatus(person);
          const done = person.items_done >= person.items_total;
          return (
            <Link key={person.id} href={`/portal/onboard/mobilising?c=${person.id}`} className="starter-row">
              <div className="grow">
                <b>{candidateName(person.candidate)}</b>
                <small style={{ display: 'block', color: 'var(--dim)', marginTop: 2 }}>{starterLine(person, me.timezone)}</small>
                <div className="starter-meta">
                  <div className={done ? 'progress done' : 'progress'} style={{ flex: '1 1 140px', marginTop: 0 }}><div style={{ width: `${Math.round((person.items_done / person.items_total) * 100)}%` }} /></div>
                  <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{person.items_done} of {person.items_total}</span>
                  <span className={person.source === 'hire' ? 'pill blue' : 'pill grey'}>{sourceLabel(person)}</span>
                </div>
              </div>
              <span className={`pill ${status.tone}`}>{status.label}</span>
            </Link>
          );
        })}
      </section>

      <div className="cols">
        <section className="card c2">
          <div className="card-h">Needs you</div>
          {needs.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>Nothing right now. Cobba will alert you.</div>}
          {needs.map((person) => (
            <div key={person.id} className="list-row">
              <div className="grow">
                <b>{candidateName(person.candidate)} is 27 of 27: who employs them?</b>
                <small>{person.role} · Mobe Pack sent{person.start_date ? ` · starts ${fmtDate(person.start_date, me.timezone)}` : ''}</small>
              </div>
              <Link href={`/portal/onboard/mobe-packs?c=${person.id}`} className="btn mint">Choose →</Link>
            </div>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--onboard)' }}>Today Cobba</div>
          <div className="ticks">
            <div>Sent {today.reminders} reminders by SMS and email</div>
            <div>Booked {today.medicals} medicals</div>
            <div>Collected {today.signatures} e-signatures</div>
            <div>Sent {today.packs} Mobe Packs</div>
          </div>
        </section>
      </div>
    </>
  );
}
