import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { ONBOARD_STEPS, contactLine, onboardStep } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Onboard overview' };

export default async function OnboardOverview() {
  const me = await requireMember();
  const people = await getOnboardPeople(me.customerId);
  const mobilising = people.filter((person) => person.items_done < person.items_total);
  const packs = people.filter((person) => person.items_done >= person.items_total);
  const needs = mobilising.filter((person) => person.items_done < 14).slice(0, 4);

  return (
    <>
      <PageHeader product="onboard" title="Onboard overview" sub={`Cobba is mobilising ${mobilising.length} ${mobilising.length === 1 ? 'new hire' : 'new hires'}. Updated just now.`} action={{ label: '+ Add a new hire', href: '/portal/onboard/new' }} />
      <Stats items={[
        { n: mobilising.length, label: 'mobilising', colour: 'var(--onboard)' },
        { n: people.filter((person) => onboardStep(person) === 1).length, label: 'documents and checks' },
        { n: people.filter((person) => onboardStep(person) === 2).length, label: 'medicals', colour: 'var(--orange)' },
        { n: packs.length, label: 'mobe packs ready' },
      ]} />

      <section className="card">
        <div className="card-h">Your new hires, step by step<small>Live · updates as Cobba works</small></div>
        {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new hires yet. <Link href="/portal/onboard/new">Add a new hire</Link>, or add someone from Cobba Hire.</div>}
        {people.map((person) => {
          const at = onboardStep(person);
          return (
            <Link key={person.id} href="/portal/onboard/mobilising" className="pipe" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="who"><b style={{ fontSize: 14.5 }}>{candidateName(person.candidate)}</b><small style={{ display: 'block', fontSize: 12, color: 'var(--dim)', marginTop: 2 }}>{person.role}{person.site ? ` · ${person.site}` : ''}{person.start_date ? ` · start ${fmtDate(person.start_date, me.timezone)}` : ''}</small></div>
              <div className="grow">
                <div className="chips">{ONBOARD_STEPS.map((step, index) => <span key={step} className={index < at ? 'chip done' : index === at ? 'chip here' : 'chip'}>{step}</span>)}</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 7 }}>{person.items_done} of {person.items_total} · {person.source === 'hire' ? 'From Cobba Hire' : 'Added in Cobba Onboard'}{contactLine(person) ? ` · ${contactLine(person)}` : ''}</div>
              </div>
            </Link>
          );
        })}
      </section>

      <div className="cols">
        <section className="card c2">
          <div className="card-h">Needs you</div>
          {needs.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>Nothing right now. Cobba will alert you.</div>}
          {needs.map((person) => (
            <Link key={person.id} href="/portal/onboard/documents" className="list-row">
              <div className="grow"><b>{candidateName(person.candidate)}</b><small>{person.role} · {person.items_done} of {person.items_total} done</small></div>
              <span className="pill orange">Review</span>
            </Link>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--onboard)' }}>What Cobba does next</div>
          <div className="ticks">
            <div>Chases missing forms, tickets and checks by SMS and email</div>
            <div>Books medicals and files the results</div>
            <div>Sends the Mobe Pack when all 27 items are done</div>
          </div>
        </section>
      </div>
    </>
  );
}
