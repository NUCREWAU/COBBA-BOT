import { requireMember } from '@/lib/hire/session';
import { getSites, getCustomer } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { LodgeForm } from './LodgeForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export const metadata = { title: 'Lodge a vacancy' };

export default async function Lodge() {
  const me = await requireMember();
  const [sites, customer] = await Promise.all([getSites(me.customerId), getCustomer(me.customerId)]);
  return (
    <>
      <PageHeader product="hire" title="Lodge a vacancy" sub="One short form. Cobba creates the job and starts work after our team checks the ad." />
      <div className="cols">
        <div className="c2" style={{ flexBasis: 560 }}>
          <LodgeForm sites={sites} billing={customer?.billing_on_file ?? null} demo={hireDemoEnabled()} />
        </div>
        <aside className="c1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="card pad">
            <div className="lab" style={{ color: 'var(--hire)' }}>What happens next</div>
            <ol style={{ margin: '14px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5, lineHeight: 1.45 }}>
              <li>Cobba creates the job in JobAdder and drafts the ad</li>
              <li>Our team checks and posts the ad, usually within 2 business hours</li>
              <li>Cobba searches and screens 24/7, 365 days of the year</li>
              <li>You get an alert for every shortlisted candidate</li>
              <li style={{ color: 'var(--orange)' }}>You book the interview and click Hire</li>
            </ol>
          </section>
          <section className="card pad">
            <div className="lab">Faster ways to lodge</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12, fontSize: 13.5, color: 'var(--soft)' }}>
              <span>Paste an old ad</span><span>Copy a previous job</span><span>Forward an email to jobs@cobbabot.com.au</span>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
