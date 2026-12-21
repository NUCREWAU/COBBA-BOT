import { requireMember } from '@/lib/hire/session';
import { getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { AddHireForm } from '@/components/hire/AddHireForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export const metadata = { title: 'Add a new hire' };

export default async function AddNewHirePage() {
  const me = await requireMember();
  const sites = await getSites(me.customerId);
  return (
    <>
      <PageHeader product="onboard" title="Add a new hire" sub="For clients using Cobba Onboard on its own. Name, contact, role, site and start date are saved once." />
      <div className="cols">
        <div className="c2" style={{ flexBasis: 560 }}>
          <AddHireForm sites={sites} demo={hireDemoEnabled()} />
        </div>
        <aside className="c1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="card pad">
            <div className="lab" style={{ color: 'var(--onboard)' }}>What happens next</div>
            <ol style={{ margin: '14px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5, lineHeight: 1.45 }}>
              <li>Cobba saves the new hire and starts the 27-item checklist</li>
              <li>The new hire gets a white-labelled link by SMS and email</li>
              <li>Cobba chases missing forms, checks and medicals</li>
              <li>You only step in when something needs you</li>
              <li style={{ color: 'var(--onboard)' }}>The Mobe Pack goes out at 27 of 27</li>
            </ol>
          </section>
          <section className="card pad">
            <div className="lab">Already hired in Cobba Hire?</div>
            <p style={{ margin: '12px 0 0', fontSize: 13.5, color: 'var(--soft)', lineHeight: 1.45 }}>Open Hired and click Add to Onboard. Contact details, role, site and start date carry over. Nothing is retyped.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
