import { requireMember } from '@/lib/hire/session';
import { getCustomer, getReceipts, getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { setupDoneCount, setupSteps } from '@/lib/hire/setup';
import { SetupBoard } from './SetupBoard';

export const metadata = { title: 'Customer set-up' };

export default async function Setup({ searchParams }: { searchParams: Promise<{ gate?: string; billing?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const [customer, sites, receipts] = await Promise.all([
    getCustomer(me.customerId),
    getSites(me.customerId),
    getReceipts(me.customerId),
  ]);
  if (!customer) return null;
  const steps = setupSteps(customer, sites.length);
  const done = setupDoneCount(customer, sites.length);
  return (
    <>
      <PageHeader kicker="Customer set-up" title="Customer set-up" sub="All 6 green ticks are required before the portal unlocks." />
      {query.gate === '1' && <div className="banner warn" role="status">Complete all 6 green ticks in Customer Set-up to unlock your COBBA BOT portal.</div>}
      {query.billing === 'success' && <div className="banner ok">Subscription confirmed. A COBBA BOT tax invoice will be emailed to {customer.billing_email || 'the billing email on file'}.</div>}
      {query.billing === 'cancelled' && <div className="banner warn">Stripe Checkout was cancelled. Choose a plan when you are ready.</div>}
      {query.billing === 'portal' && <div className="banner ok">You can update the payment method or cancel anytime in Stripe.</div>}
      <Stats items={[
        { n: `${done}/6`, label: 'green ticks', colour: done === 6 ? 'var(--green)' : 'var(--orange)' },
        { n: sites.length, label: 'sites saved' },
        { n: customer.plan_tier ? customer.plan_tier[0].toUpperCase() + customer.plan_tier.slice(1) : '—', label: 'monthly plan' },
        { n: customer.billing_on_file ?? '—', label: 'on file' },
      ]} />
      <SetupBoard
        customer={customer}
        sites={sites}
        receipts={receipts}
        steps={steps}
        canEdit={me.role !== 'viewer'}
      />
    </>
  );
}
