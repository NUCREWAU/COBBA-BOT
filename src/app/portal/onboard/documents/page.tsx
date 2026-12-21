import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { ONBOARD_ADD, documentRows } from '@/lib/hire/onboard-view';

export const metadata = { title: 'Documents and checks' };

const HANDLES = [
  'Police checks and right to work (VEVO)',
  'Licences and tickets verified',
  'Reminders before anything expires',
  'Anything unclear goes to a person',
];

export default async function Documents() {
  const me = await requireMember();
  const rows = documentRows(await getOnboardPeople(me.customerId), me.timezone);
  return (
    <>
      <PageHeader product="onboard" title="Documents and checks" sub="Police checks, right to work, licences and tickets." action={ONBOARD_ADD} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Documents and checks<small>Checked by Cobba · expiry dates tracked</small></div>
          {rows.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No documents yet. Cobba starts as soon as a new starter is added.</div>}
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
