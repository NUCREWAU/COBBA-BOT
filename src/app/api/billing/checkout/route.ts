import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { isPlanTier } from '@/lib/hire/plans';
import { appUrl, createCheckoutSession, stripeConfigured } from '@/lib/hire/integrations/stripe';
import { readAppliedDiscount } from '@/lib/hire/discount-codes';
import { discountedAmount } from '@/lib/hire/discount-view';
import { PLAN_TIERS } from '@/lib/hire/plans';

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to set up billing.' }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { planTier?: string } | null;
  if (!isPlanTier(body?.planTier)) return Response.json({ error: 'Choose Bronze, Silver or Gold.' }, { status: 400 });

  const discount = await readAppliedDiscount(me.customerId);
  const due = discountedAmount(PLAN_TIERS[body.planTier].monthlyExGst, discount?.discountPercent ?? 0);

  if (hireDemoEnabled()) {
    return Response.json({
      demo: true,
      url: '/portal/setup?billing=success',
      message: due === 0
        ? `Demo ${body.planTier} subscription confirmed. $0 due. Instant COBBA BOT receipts go to the billing email on file.`
        : `Demo ${body.planTier} subscription confirmed. Instant COBBA BOT receipts go to the billing email on file.`,
    });
  }

  const customer = await getCustomer(me.customerId);
  if (!customer?.billing_email) return Response.json({ error: 'Add the billing email in Customer Set-up first.' }, { status: 400 });
  if (!stripeConfigured()) return Response.json({ error: 'Stripe is not connected yet.' }, { status: 503 });

  try {
    const session = await createCheckoutSession({
      customerId: me.customerId,
      planTier: body.planTier,
      billingEmail: customer.billing_email,
      stripeCustomerId: customer.stripe_customer_id,
      origin: appUrl(request),
      discountPercent: discount?.discountPercent ?? null,
    });
    if (!session.url) return Response.json({ error: 'Stripe did not return a checkout page.' }, { status: 502 });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Could not start Stripe Checkout.' }, { status: 502 });
  }
}
