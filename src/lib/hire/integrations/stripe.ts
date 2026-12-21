import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { isPlanTier, type PlanTier } from '../plans';

const STRIPE = 'https://api.stripe.com/v1';

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function priceIdFor(plan: PlanTier) {
  if (plan === 'bronze') return process.env.STRIPE_PRICE_BRONZE ?? '';
  if (plan === 'silver') return process.env.STRIPE_PRICE_SILVER ?? '';
  return process.env.STRIPE_PRICE_GOLD ?? '';
}

export function planFromPriceId(priceId: string | null | undefined): PlanTier | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_BRONZE) return 'bronze';
  if (priceId === process.env.STRIPE_PRICE_SILVER) return 'silver';
  if (priceId === process.env.STRIPE_PRICE_GOLD) return 'gold';
  return null;
}

async function stripeForm<T>(path: string, body: URLSearchParams): Promise<T> {
  const res = await fetch(`${STRIPE}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Stripe ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export async function stripeGet<T>(path: string): Promise<T> {
  const res = await fetch(`${STRIPE}${path}`, {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Stripe ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export function appUrl(request: Request) {
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '');
}

async function ensurePercentCoupon(percent: number) {
  const id = `cobba-discount-${percent}`;
  try {
    await stripeGet(`/coupons/${encodeURIComponent(id)}`);
  } catch {
    await stripeForm('/coupons', new URLSearchParams({
      id,
      percent_off: String(percent),
      duration: 'forever',
      name: `COBBA BOT ${percent}% discount`,
    }));
  }
  return id;
}

export async function createCheckoutSession(input: {
  customerId: string;
  planTier: PlanTier;
  billingEmail: string;
  stripeCustomerId?: string | null;
  origin: string;
  discountPercent?: number | null;
}) {
  const price = priceIdFor(input.planTier);
  if (!price) throw new Error('Stripe price is not configured for that plan.');
  const body = new URLSearchParams({
    mode: 'subscription',
    'payment_method_types[0]': 'card',
    'payment_method_types[1]': 'au_becs_debit',
    'line_items[0][price]': price,
    'line_items[0][quantity]': '1',
    success_url: `${input.origin}/portal/setup?billing=success`,
    cancel_url: `${input.origin}/portal/setup?billing=cancelled`,
    client_reference_id: input.customerId,
    'metadata[customerId]': input.customerId,
    'metadata[planTier]': input.planTier,
    'subscription_data[metadata][customerId]': input.customerId,
    'subscription_data[metadata][planTier]': input.planTier,
  });
  if (input.stripeCustomerId) body.set('customer', input.stripeCustomerId);
  else body.set('customer_email', input.billingEmail);
  const discountPercent = Math.round(input.discountPercent ?? 0);
  if (discountPercent >= 1 && discountPercent <= 100) {
    body.set('discounts[0][coupon]', await ensurePercentCoupon(discountPercent));
    body.set('metadata[discountPercent]', String(discountPercent));
    body.set('subscription_data[metadata][discountPercent]', String(discountPercent));
  }
  return stripeForm<{ id: string; url: string | null }>('/checkout/sessions', body);
}

export async function cancelSubscriptionAtPeriodEnd(subscriptionId: string) {
  return stripeForm<{ id: string; status: string; cancel_at_period_end: boolean; current_period_end: number; canceled_at: number | null }>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    new URLSearchParams({ cancel_at_period_end: 'true' }),
  );
}

export async function cancelSubscriptionAt(subscriptionId: string, cancelAtUnix: number) {
  return stripeForm<{ id: string; status: string; cancel_at: number | null; cancel_at_period_end: boolean; current_period_end: number; canceled_at: number | null }>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    new URLSearchParams({ cancel_at: String(cancelAtUnix), cancel_at_period_end: 'false' }),
  );
}

export async function applyRetentionDiscount(subscriptionId: string) {
  try {
    await stripeGet(`/coupons/${encodeURIComponent('cobba-retention-20')}`);
  } catch {
    await stripeForm('/coupons', new URLSearchParams({
      id: 'cobba-retention-20',
      percent_off: '20',
      duration: 'forever',
      name: 'COBBA BOT 20% retention',
    }));
  }
  return stripeForm<{ id: string; status: string }>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}`,
    new URLSearchParams({
      'discounts[0][coupon]': 'cobba-retention-20',
      cancel_at_period_end: 'false',
    }),
  );
}

export async function createPortalSession(stripeCustomerId: string, origin: string) {
  return stripeForm<{ url: string }>('/billing_portal/sessions', new URLSearchParams({
    customer: stripeCustomerId,
    return_url: `${origin}/portal/setup`,
  }));
}

/** Verify Stripe's HMAC-SHA256 stripe-signature header. */
export function readStripeEvent(raw: string, header: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  if (!secret || !header) return null;
  const timestamp = header.split(',').find((part) => part.startsWith('t='))?.slice(2);
  const signatures = header.split(',').filter((part) => part.startsWith('v1=')).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return null;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return null;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${raw}`).digest('hex');
  const valid = signatures.some((signature) => {
    const left = Buffer.from(expected);
    const right = Buffer.from(signature);
    return left.length === right.length && timingSafeEqual(left, right);
  });
  if (!valid) return null;
  try {
    return JSON.parse(raw) as { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  } catch {
    return null;
  }
}

export function mapSubscriptionStatus(status: string | null | undefined) {
  if (status === 'active' || status === 'trialing' || status === 'past_due' || status === 'canceled' || status === 'incomplete') return status;
  if (status === 'unpaid' || status === 'paused') return 'past_due';
  if (status === 'incomplete_expired') return 'incomplete';
  return 'incomplete';
}

export function planFromMetadata(value: unknown): PlanTier | null {
  return typeof value === 'string' && isPlanTier(value) ? value : null;
}

export function paymentMethodLabel(method: {
  type?: string;
  card?: { brand?: string; last4?: string };
  au_becs_debit?: { last4?: string };
} | null) {
  if (!method) return null;
  if (method.type === 'card' && method.card?.last4) {
    const brand = method.card.brand ? method.card.brand[0].toUpperCase() + method.card.brand.slice(1) : 'Card';
    return `${brand} ending ${method.card.last4}`;
  }
  if (method.type === 'au_becs_debit' && method.au_becs_debit?.last4) return `AU BECS direct debit ending ${method.au_becs_debit.last4}`;
  return 'Saved with Stripe';
}
