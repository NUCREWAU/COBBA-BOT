import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { appUrl, createPortalSession, stripeConfigured } from '@/lib/hire/integrations/stripe';

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to manage billing.' }, { status: 403 });

  if (hireDemoEnabled()) {
    return Response.json({
      demo: true,
      url: '/portal/setup?billing=portal',
      message: 'Demo billing portal. Live clients can update the card or cancel anytime in Stripe.',
    });
  }

  const customer = await getCustomer(me.customerId);
  if (!customer?.stripe_customer_id) return Response.json({ error: 'Start a Stripe subscription first.' }, { status: 400 });
  if (!stripeConfigured()) return Response.json({ error: 'Stripe is not connected yet.' }, { status: 503 });

  try {
    const session = await createPortalSession(customer.stripe_customer_id, appUrl(request));
    if (!session.url) return Response.json({ error: 'Stripe did not return a billing portal.' }, { status: 502 });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Could not open the Stripe billing portal.' }, { status: 502 });
  }
}
