import { requireMember } from '@/lib/hire/session';
import { getSites, getCustomer } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { LodgeForm } from './LodgeForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { classificationsReady, loadHireClassifications } from '@/lib/hire/classifications';

export const instant = false;
export const metadata = { title: 'Lodge a vacancy' };

export default async function Lodge() {
  const me = await requireMember();
  const [sites, customer, classifications] = await Promise.all([
    getSites(me.customerId),
    getCustomer(me.customerId),
    loadHireClassifications().catch(() => null),
  ]);
  return (
    <>
      <PageHeader product="hire" title="Lodge a vacancy" sub="One short form. Cobba starts searching as soon as you lodge. If you chose a SEEK ad, our team checks and posts it without holding up the search." />
      {classifications && classificationsReady(classifications)
        ? <LodgeForm sites={sites} billing={customer?.billing_on_file ?? null} demo={hireDemoEnabled()} classifications={classifications} />
        : <div className="banner err" role="alert">The classification lists could not be loaded.</div>}
    </>
  );
}
