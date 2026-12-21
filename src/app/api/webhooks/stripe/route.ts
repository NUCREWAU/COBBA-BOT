import { createAdmin } from '@/lib/hire/admin';
import { sendEmail } from '@/lib/hire/integrations/graph';
import {
  mapSubscriptionStatus,
  paymentMethodLabel,
  planFromMetadata,
  planFromPriceId,
  readStripeEvent,
  stripeGet,
} from '@/lib/hire/integrations/stripe';
import { PLAN_TIERS, type PlanTier } from '@/lib/hire/plans';
import { sendAccountsRemittance } from '@/lib/hire/pay-mail';
import { receiptEmailHtml } from '@/lib/hire/receipt-email';

type StripeObject = Record<string, unknown>;

function str(value: unknown) {
  return typeof value === 'string' ? value : null;
}

function num(value: unknown) {
  return typeof value === 'number' ? value : null;
}

async function customerByStripe(db: ReturnType<typeof createAdmin>, stripeCustomerId: string | null, customerId?: string | null) {
  if (customerId) {
    const { data } = await db.from('customers').select('*').eq('id', customerId).maybeSingle();
    if (data) return data;
  }
  if (!stripeCustomerId) return null;
  const { data } = await db.from('customers').select('*').eq('stripe_customer_id', stripeCustomerId).maybeSingle();
  return data;
}

async function billingEmailFor(db: ReturnType<typeof createAdmin>, customer: { id: string; billing_email: string | null; name: string }) {
  if (customer.billing_email) return { email: customer.billing_email, name: customer.name };
  const { data } = await db.from('customer_members').select('email, full_name, role').eq('customer_id', customer.id).eq('role', 'admin').limit(1).maybeSingle();
  if (!data?.email) return null;
  return { email: data.email as string, name: (data.full_name as string) || customer.name };
}

async function syncSubscription(db: ReturnType<typeof createAdmin>, subscription: StripeObject) {
  const stripeCustomerId = str(subscription.customer);
  const metadata = (subscription.metadata ?? {}) as Record<string, unknown>;
  const customer = await customerByStripe(db, stripeCustomerId, str(metadata.customerId));
  if (!customer) return;
  const items = subscription.items as { data?: { price?: { id?: string } }[] } | undefined;
  const plan = planFromMetadata(metadata.planTier) || planFromPriceId(items?.data?.[0]?.price?.id) || (customer.plan_tier as PlanTier | null);
  const periodEnd = num(subscription.current_period_end);
  const start = num(subscription.start_date) ?? num(subscription.created);
  await db.from('customers').update({
    stripe_customer_id: stripeCustomerId ?? customer.stripe_customer_id,
    stripe_subscription_id: str(subscription.id) ?? customer.stripe_subscription_id,
    plan_tier: plan,
    subscription_status: mapSubscriptionStatus(str(subscription.status)),
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : customer.current_period_end,
    active_since: customer.active_since ?? (start ? new Date(start * 1000).toISOString() : new Date().toISOString()),
    cancel_at_period_end: subscription.cancel_at_period_end === true,
    canceled_at: num(subscription.canceled_at) ? new Date(num(subscription.canceled_at)! * 1000).toISOString() : customer.canceled_at,
  }).eq('id', customer.id);
}

export async function POST(request: Request) {
  const raw = await request.text();
  const event = readStripeEvent(raw, request.headers.get('stripe-signature'));
  if (!event?.type || !event.data?.object) return Response.json({ ok: false }, { status: 400 });

  const db = createAdmin();
  const object = event.data.object;

  if (event.type === 'checkout.session.completed') {
    const metadata = (object.metadata ?? {}) as Record<string, unknown>;
    const customer = await customerByStripe(db, str(object.customer), str(metadata.customerId) ?? str(object.client_reference_id));
    if (!customer) return Response.json({ ok: true });
    const subscriptionId = str(object.subscription);
    let billingOnFile = customer.billing_on_file as string | null;
    let periodEnd: string | null = customer.current_period_end;
    let activeSince = customer.active_since as string | null;
    let plan = planFromMetadata(metadata.planTier) || (customer.plan_tier as PlanTier | null);
    if (subscriptionId) {
      const subscription = await stripeGet<StripeObject>(`/subscriptions/${subscriptionId}?expand[]=default_payment_method`);
      const method = subscription.default_payment_method;
      billingOnFile = paymentMethodLabel(typeof method === 'object' && method ? method as Parameters<typeof paymentMethodLabel>[0] : null) ?? billingOnFile;
      const end = num(subscription.current_period_end);
      if (end) periodEnd = new Date(end * 1000).toISOString();
      const start = num(subscription.start_date);
      if (!activeSince && start) activeSince = new Date(start * 1000).toISOString();
      const items = subscription.items as { data?: { price?: { id?: string } }[] } | undefined;
      plan = plan || planFromPriceId(items?.data?.[0]?.price?.id);
    }
    await db.from('customers').update({
      stripe_customer_id: str(object.customer),
      stripe_subscription_id: subscriptionId,
      plan_tier: plan,
      subscription_status: 'active',
      active_since: activeSince ?? new Date().toISOString(),
      current_period_end: periodEnd,
      billing_on_file: billingOnFile,
    }).eq('id', customer.id);
    return Response.json({ ok: true });
  }

  if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    await syncSubscription(db, object);
    return Response.json({ ok: true });
  }

  if (event.type === 'invoice.payment_failed') {
    const stripeCustomerId = str(object.customer);
    const customer = await customerByStripe(db, stripeCustomerId);
    if (customer) {
      const invoiceNumber = str(object.number) || str(object.id) || 'invoice';
      await sendAccountsRemittance(
        `Stripe payment failed · ${customer.name} · ${invoiceNumber}`,
        `<p>A Stripe payment failed for ${customer.name}.</p><p>Invoice: ${invoiceNumber}</p>`,
      ).catch(console.error);
    }
    return Response.json({ ok: true });
  }

  if (event.type === 'invoice.payment_succeeded') {
    const invoiceId = str(object.id);
    const stripeCustomerId = str(object.customer);
    if (!invoiceId || !stripeCustomerId) return Response.json({ ok: true });
    const customer = await customerByStripe(db, stripeCustomerId);
    if (!customer) return Response.json({ ok: true });

    const { data: existing } = await db.from('billing_receipts').select('id, emailed_at').eq('stripe_invoice_id', invoiceId).maybeSingle();
    const recipient = await billingEmailFor(db, customer);

    const lines = object.lines as { data?: { description?: string; period?: { start?: number; end?: number } }[] } | undefined;
    const line = lines?.data?.[0];
    const plan = (customer.plan_tier as PlanTier | null) ?? 'silver';
    const description = line?.description || `COBBA BOT — ${PLAN_TIERS[plan].label} Monthly Subscription (Cancel anytime)`;
    const subtotal = num(object.subtotal_excluding_tax) ?? num(object.subtotal) ?? 0;
    const totalPaid = num(object.amount_paid) ?? num(object.total) ?? 0;
    const tax = num(object.tax);
    const gst = tax && tax > 0 ? tax : Math.max(0, totalPaid - subtotal) || Math.round(subtotal * 0.1);
    const total = totalPaid || subtotal + gst;
    const paidAtUnix = num((object.status_transitions as { paid_at?: number } | undefined)?.paid_at) ?? num(object.created) ?? Math.floor(Date.now() / 1000);
    const paidAt = new Date(paidAtUnix * 1000).toISOString();
    const receiptNumber = str(object.number) || `CB-${invoiceId.slice(-8).toUpperCase()}`;
    const periodStart = line?.period?.start ? new Date(line.period.start * 1000).toISOString() : null;
    const periodEnd = line?.period?.end ? new Date(line.period.end * 1000).toISOString() : null;

    if (!existing) {
      const { error } = await db.from('billing_receipts').insert({
        customer_id: customer.id,
        stripe_invoice_id: invoiceId,
        receipt_number: receiptNumber,
        description,
        subtotal_cents: subtotal,
        gst_cents: gst,
        total_cents: total,
        currency: 'AUD',
        paid_at: paidAt,
        emailed_to: recipient?.email ?? 'accounts@nucrew.com.au',
        stripe_hosted_invoice_url: str(object.hosted_invoice_url),
        stripe_invoice_pdf: str(object.invoice_pdf),
      });
      if (error) return Response.json({ ok: false }, { status: 500 });
    }

    if (!existing?.emailed_at) {
      const receiptHtml = receiptEmailHtml({
        companyName: customer.name,
        abn: customer.abn,
        billingEmail: recipient?.email ?? customer.billing_email ?? 'accounts@nucrew.com.au',
        receiptNumber,
        paidAt,
        description,
        periodStart,
        periodEnd,
        subtotalCents: subtotal,
        gstCents: gst,
        totalCents: total,
        paymentMethod: customer.billing_on_file,
        pdfUrl: str(object.invoice_pdf),
        hostedUrl: str(object.hosted_invoice_url),
      });
      try {
        if (recipient) {
          await sendEmail(
            recipient,
            `COBBA BOT tax invoice ${receiptNumber} — paid`,
            receiptHtml,
          );
        }
        await sendAccountsRemittance(
          `Stripe remittance · ${customer.name} · ${receiptNumber}`,
          `<p>Payment receipt and Stripe remittance for ${customer.name}.</p>${receiptHtml}`,
        );
        await db.from('billing_receipts').update({ emailed_at: new Date().toISOString(), emailed_to: recipient?.email ?? 'accounts@nucrew.com.au' }).eq('stripe_invoice_id', invoiceId);
      } catch (error) {
        console.error(error);
        return Response.json({ ok: false }, { status: 500 });
      }
    }
    return Response.json({ ok: true });
  }

  return Response.json({ ok: true });
}
