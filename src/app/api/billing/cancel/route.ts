import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { createAdmin } from '@/lib/hire/admin';
import { cancelSubscriptionAtPeriodEnd, mapSubscriptionStatus, stripeConfigured } from '@/lib/hire/integrations/stripe';
import { sendEmail } from '@/lib/hire/integrations/graph';
import { cancellationEmailHtml, cancellationMessage } from '@/lib/hire/cancel-email';
import { fmtDate } from '@/lib/hire/format';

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
    return Response.json({ error: 'Only an admin or manager can leave COBBA BOT.' }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as { reason?: string; feedback?: string } | null;
  const reason = body?.reason?.trim() ?? '';
  const feedback = body?.feedback?.trim() ?? '';
  if (!REASONS.includes(reason as (typeof REASONS)[number])) {
    return Response.json({ error: 'Choose a reason for leaving.' }, { status: 400 });
  }

  const customer = await getCustomer(me.customerId);
  if (!customer) return Response.json({ error: 'Customer not found.' }, { status: 404 });
  const billingEmail = customer.billing_email || me.email;
  const fallbackEnd = customer.current_period_end || new Date().toISOString();

  if (hireDemoEnabled()) {
    return Response.json({
      ok: true,
      periodEnd: fallbackEnd,
      billingEmail,
      message: cancellationMessage(fallbackEnd, billingEmail),
    });
  }

  if (!customer.stripe_subscription_id) return Response.json({ error: 'There is no active Stripe subscription to cancel.' }, { status: 400 });
  if (!stripeConfigured()) return Response.json({ error: 'Stripe is not connected yet.' }, { status: 503 });

  try {
    const subscription = await cancelSubscriptionAtPeriodEnd(customer.stripe_subscription_id);
    const periodEnd = subscription.current_period_end
      ? new Date(subscription.current_period_end * 1000).toISOString()
      : fallbackEnd;
    const db = createAdmin();
    const { error } = await db.from('customers').update({
      subscription_status: mapSubscriptionStatus(subscription.status),
      cancel_at_period_end: true,
      canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : new Date().toISOString(),
      current_period_end: periodEnd,
    }).eq('id', me.customerId);
    if (error) return Response.json({ error: 'The cancellation could not be saved.' }, { status: 500 });

    await db.from('cancellation_feedback').insert({
      customer_id: me.customerId,
      user_id: me.userId,
      reason,
      feedback: feedback || null,
      period_end: periodEnd,
    });

    const html = cancellationEmailHtml({ companyName: customer.name, periodEnd, billingEmail });
    const recipients = new Map<string, string>();
    recipients.set(billingEmail, customer.name);
    const { data: admin } = await db.from('customer_members').select('email, full_name').eq('customer_id', me.customerId).eq('role', 'admin').limit(1).maybeSingle();
    if (admin?.email) recipients.set(admin.email, admin.full_name || customer.name);
    for (const [email, name] of recipients) {
      await sendEmail({ name, email }, `COBBA BOT cancellation confirmed — access until ${fmtDate(periodEnd)}`, html).catch(console.error);
    }
    if (process.env.TEAM_ALERT_EMAIL) {
      await sendEmail(
        { name: 'NUCREW team', email: process.env.TEAM_ALERT_EMAIL },
        `COBBA BOT cancellation: ${customer.name}`,
        `<p>${customer.name} asked to leave COBBA BOT.</p><p>Reason: ${reason}</p><p>Feedback: ${feedback || 'None given'}</p><p>Billing period ends: ${fmtDate(periodEnd)} AWST.</p>`,
      ).catch(console.error);
    }

    return Response.json({ ok: true, periodEnd, billingEmail, message: cancellationMessage(periodEnd, billingEmail) });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Could not cancel the subscription.' }, { status: 502 });
  }
}
