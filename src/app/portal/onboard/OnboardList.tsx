import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople, type OnboardPerson } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { contactLine, onboardStep } from '@/lib/hire/onboard-view';

export async function OnboardList({ title, sub, step }: { title: string; sub: string; step: number }) {
  const me = await requireMember();
  const people = (await getOnboardPeople(me.customerId)).filter((person) => {
    if (step === 0) return person.items_done < person.items_total;
    return onboardStep(person) === step;
  });
  return (
    <>
      <PageHeader product="onboard" title={title} sub={sub} action={{ label: '+ Add a new hire', href: '/portal/onboard/new' }} />
      <section className="card">
        <div className="card-h">{title}<small>{people.length} {people.length === 1 ? 'person' : 'people'}</small></div>
        {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>Nobody is on this step right now.</div>}
        {people.map((person: OnboardPerson) => (
          <div key={person.id} className="list-row">
            <div className="grow">
              <b>{candidateName(person.candidate)} · {person.role}</b>
              <small>{[person.site, person.start_date ? `start ${fmtDate(person.start_date, me.timezone)}` : '', contactLine(person), person.source === 'hire' ? 'From Cobba Hire' : 'Added in Cobba Onboard'].filter(Boolean).join(' · ')}</small>
            </div>
            <span className="pill orange">{person.items_done} of {person.items_total}</span>
          </div>
        ))}
      </section>
    </>
  );
}
