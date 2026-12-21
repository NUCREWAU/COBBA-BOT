import { requireMember } from '@/lib/hire/session';
import { getCustomer, getReceipts, getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { isAccountApproved, isSetupFilled, setupDoneCount, setupSteps, type SetupCustomer } from '@/lib/hire/setup';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { SetupBoard } from './SetupBoard';
import { SubmitApproval } from './SubmitApproval';
import { readSetupRecord } from '@/lib/hire/setup-docs';
import { formatAwstDay, readBillingOverlay, retentionQuote } from '@/lib/hire/retention';
import { resolvedSupervisors } from '@/lib/hire/supervisors';
import { readAppliedDiscount } from '@/lib/hire/discount-codes';
import { discountedAmount } from '@/lib/hire/discount-view';

export const metadata = { title: 'Customer set-up' };

const PENDING_COPY = "All 6 set-up steps completed — your account is pending approval from an authorised person at hello@cobbabot.com.au. The rest of your portal stays locked until approved, and we'll email you as soon as you're live.";

export default async function Setup({ searchParams }: { searchParams: Promise<{ gate?: string; billing?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const demo = hireDemoEnabled();
  const [customer, sites, receipts, record, overlay, discount] = await Promise.all([
    getCustomer(me.customerId),
    getSites(me.customerId),
    getReceipts(me.customerId),
    readSetupRecord(me.customerId),
    readBillingOverlay(me.customerId),
    readAppliedDiscount(me.customerId),
  ]);
  if (!customer) return null;
  const steps = setupSteps(customer, sites.length);
  const done = setupDoneCount(customer, sites.length);
  const filled = isSetupFilled(customer, sites);
  const approved = isAccountApproved(customer as SetupCustomer);
  const pending = customer.approval_status === 'pending_approval';
  const quote = retentionQuote(overlay.retention?.planTier ?? customer.plan_tier);
  const billingSummary = overlay.retention
    ? `20% retention rate active. ${quote.label} is $${overlay.retention.discountedMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, down from $${overlay.retention.standardMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, effective from ${formatAwstDay(overlay.retention.effectiveFrom)} AWST.`
    : overlay.cancellation
      ? `4 weeks’ notice is in place. Final billing date ${formatAwstDay(overlay.cancellation.finalBillingDate)} AWST. Access end date ${formatAwstDay(overlay.cancellation.accessEnd)} AWST.`
      : discount
        ? `${quote.label} · $${discountedAmount(quote.standardMonthlyExGst, discount.discountPercent).toLocaleString('en-AU')} per 4 weeks${discount.discountPercent >= 100 ? '' : ' + GST'} · ${discount.statusLabel}.`
        : `${quote.label} · $${quote.standardMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST.`;
  return (
    <>
      <PageHeader kicker="Customer set-up" title="Customer set-up" sub="All 6 green ticks, then approval from hello@cobbabot.com.au, are required before the portal unlocks." />
      {pending && (
        <section className="card pad form-card" id="pending-approval">
          <div className="lab" style={{ color: 'var(--orange)' }}>Pending approval</div>
          <p className="setup-copy" role="status">{PENDING_COPY}</p>
        </section>
      )}
      {query.gate === '1' && !pending && <div className="banner warn" role="status">Complete all 6 green ticks in Customer Set-up, then wait for approval from hello@cobbabot.com.au, to unlock your COBBA BOT portal.</div>}
      {query.billing === 'success' && <div className="banner ok">{discount?.discountPercent === 100 ? 'Subscription confirmed. $0 due.' : 'Subscription confirmed.'} A COBBA BOT tax invoice will be emailed to {customer.billing_email || 'the billing email on file'}.</div>}
      {query.billing === 'cancelled' && <div className="banner warn">Stripe Checkout was cancelled. Choose a plan when you are ready.</div>}
      {query.billing === 'portal' && <div className="banner ok">You can update the payment method or cancel anytime in Stripe.</div>}
      <Stats items={[
        { n: `${done}/6`, label: 'green ticks', colour: done === 6 ? 'var(--green)' : 'var(--orange)' },
        { n: sites.length, label: 'sites saved' },
        { n: overlay.retention ? `$${overlay.retention.discountedMonthlyExGst.toLocaleString('en-AU')}` : (customer.plan_tier ? customer.plan_tier[0].toUpperCase() + customer.plan_tier.slice(1) : '—'), label: overlay.retention ? '20% retention rate' : 'plan' },
        { n: pending ? 'Pending' : approved ? 'Approved' : (customer.billing_on_file ?? '—'), label: pending || approved ? 'account' : 'on file' },
      ]} />
      <SetupBoard
        customer={customer}
        sites={sites}
        receipts={receipts}
        steps={steps}
        record={record}
        canEdit={me.role !== 'viewer'}
        canUploadCredit={me.role === 'admin'}
        billingSummary={billingSummary}
        discount={discount}
        supervisors={resolvedSupervisors(record.supervisors, demo)}
      />
      {filled && !pending && !approved && me.role !== 'viewer' && <SubmitApproval />}
    </>
  );
}
