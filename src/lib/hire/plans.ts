export type PlanTier = 'bronze' | 'silver' | 'gold';

export const PLAN_TIERS: Record<PlanTier, {
  label: string;
  monthlyExGst: number;
  monthlyIncGst: number;
  priceEnv: 'STRIPE_PRICE_BRONZE' | 'STRIPE_PRICE_SILVER' | 'STRIPE_PRICE_GOLD';
}> = {
  bronze: { label: 'Bronze', monthlyExGst: 1500, monthlyIncGst: 1650, priceEnv: 'STRIPE_PRICE_BRONZE' },
  silver: { label: 'Silver', monthlyExGst: 3000, monthlyIncGst: 3300, priceEnv: 'STRIPE_PRICE_SILVER' },
  gold: { label: 'Gold', monthlyExGst: 4500, monthlyIncGst: 4950, priceEnv: 'STRIPE_PRICE_GOLD' },
};

export const PLAN_ORDER: PlanTier[] = ['bronze', 'silver', 'gold'];

export function isPlanTier(value: string | null | undefined): value is PlanTier {
  return value === 'bronze' || value === 'silver' || value === 'gold';
}

export function aud(amount: number) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
}

export function audCents(cents: number) {
  return aud(cents / 100);
}
