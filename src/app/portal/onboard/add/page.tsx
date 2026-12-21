import { requireMember } from '@/lib/hire/session';
import { getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { AddHireForm } from '@/components/hire/AddHireForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export const metadata = { title: 'Add a new hire' };

export default async function AddNewHirePage() {
  const me = await requireMember();
  const sites = await getSites(me.customerId);
  const demo = hireDemoEnabled();
  const first = demo ? 'Alex' : 'them';
  return (
    <>
      <PageHeader product="onboard" title="Add a new hire" sub="Hired someone outside Cobba Hire? Add them here and Cobba starts the 27 items." />
      <div className="cols">
        <div className="c2" style={{ flexBasis: 560 }}>
          <AddHireForm sites={sites} demo={demo} />
        </div>
        <aside className="c1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="card pad">
            <div className="lab" style={{ color: 'var(--onboard)' }}>What happens next</div>
            <ol style={{ margin: '14px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5, lineHeight: 1.45 }}>
              <li>Cobba texts and emails {first} a link to the forms</li>
              <li>Checks, licences and references are verified</li>
              <li>Medicals and inductions are booked</li>
              <li>At 27 of 27 the Mobe Pack goes out</li>
              <li>You choose who employs them: Cobba Pay or direct</li>
            </ol>
          </section>
          <section className="card pad">
            <div className="lab">Hired through Cobba Hire?</div>
            <p style={{ margin: '12px 0 0', fontSize: 13.5, color: 'var(--soft)', lineHeight: 1.45 }}>No need to add them. They arrive here by themselves with 10 of 27 already done.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
