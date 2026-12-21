import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { applyRetentionDiscount, stripeConfigured } from '@/lib/hire/integrations/stripe';
import { sendEmail } from '@/lib/hire/integrations/graph';
import { formatAwstDay, readBillingOverlay, retentionQuote, writeBillingOverlay } from '@/lib/hire/retention';

const REASONS = [
  'Roles filled for now',
  'Moved recruitment in-house',
  'Pricing or budget',
  'Missing a feature we needed',
  'Switching to another provider',
  'Other',
] as const;

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role !== 'admin' && me.role !== 'manager') {
    return Response.json({ error: 'Only an admin or manager can update the subscription.' }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as { reason?: string; feedback?: string } | null;
  const reason = body?.reason?.trim() ?? '';
  if (!REASONS.includes(reason as (typeof REASONS)[number])) {
    return Response.json({ error: 'Choose a reason for leaving.' }, { status: 400 });
  }
  const customer = await getCustomer(me.customerId);
  if (!customer) return Response.json({ error: 'Customer not found.' }, { status: 404 });
  const quote = retentionQuote(customer.plan_tier);
  const overlay = await readBillingOverlay(me.customerId);
  if (overlay.cancellation) {
    return Response.json({ error: 'This subscription is already set to end. Contact hello@cobbabot.com.au to stay.' }, { status: 409 });
  }
  const effectiveFrom = overlay.retention?.effectiveFrom ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (!hireDemoEnabled()) {
    if (!customer.stripe_subscription_id) return Response.json({ error: 'There is no active Stripe subscription to update.' }, { status: 400 });
    if (!stripeConfigured()) return Response.json({ error: 'Stripe is not connected yet.' }, { status: 503 });
    try {
      await applyRetentionDiscount(customer.stripe_subscription_id);
    } catch (error) {
      console.error(error);
      return Response.json({ error: 'The 20% retention rate could not be applied.' }, { status: 502 });
    }
  }
  const acceptedAt = new Date().toISOString();
  await writeBillingOverlay(me.customerId, {
    retention: {
      percent: 20,
      planTier: quote.planTier,
      standardMonthlyExGst: quote.standardMonthlyExGst,
      discountedMonthlyExGst: quote.discountedMonthlyExGst,
      effectiveFrom,
      acceptedAt,
    },
    cancellation: null,
  });
  const billingEmail = customer.billing_email || me.email;
  const day = formatAwstDay(effectiveFrom);
  const message = `You're staying on ${quote.label}. Your subscription is now $${quote.discountedMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, down from $${quote.standardMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, effective from ${day} AWST. The exit request has been cancelled.`;
  if (!hireDemoEnabled()) {
    await sendEmail(
      { name: customer.name, email: billingEmail },
      `COBBA BOT 20% retention rate confirmed — ${quote.label}`,
      `<p>Hello ${customer.name},</p><p>Your ${quote.label} subscription is now $${quote.discountedMonthlyExGst.toLocaleString('en-AU')} per 4 weeks + GST, effective from ${day} AWST.</p><p>The cancellation request has been cancelled, and your portal stays active.</p>`,
    ).catch(console.error);
  }
  return Response.json({
    ok: true,
    message,
    planLabel: quote.label,
    standardMonthlyExGst: quote.standardMonthlyExGst,
    discountedMonthlyExGst: quote.discountedMonthlyExGst,
    effectiveFrom: day,
  });
}
