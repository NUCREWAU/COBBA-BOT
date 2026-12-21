import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { ONBOARD_ADD, medicalRows } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Medicals' };

const HANDLES = [
  'Booking and rebooking',
  'Reminders the day before',
  'Results filed against the worker',
  'Health answers go to a person, never an automatic no',
];

export default async function Medicals() {
  const me = await requireMember();
  const rows = medicalRows(await getOnboardPeople(me.customerId));
  return (
    <>
      <PageHeader product="onboard" title="Medicals" sub="Booked by Cobba, results filed when they arrive." action={ONBOARD_ADD} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Medicals<small>Booked by Cobba · results filed when they arrive</small></div>
          {rows.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No medicals booked yet. Cobba books them when the worker is ready.</div>}
          {rows.map((row) => (
            <div key={row.id} className="list-row">
              <div className="grow"><b>{row.name}</b><small>{row.title} · {row.sub}</small></div>
              <span className={`pill ${row.tone}`}>{row.status}</span>
            </div>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--onboard)' }}>Cobba handles</div>
          <div className="ticks">{HANDLES.map((item) => <div key={item}>{item}</div>)}</div>
        </section>
      </div>
    </>
  );
}
