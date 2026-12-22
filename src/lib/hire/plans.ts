export type PlanTier = 'bronze' | 'silver' | 'gold';

export const PLAN_TIERS: Record<PlanTier, {
  label: string;
  monthlyExGst: number;
  monthlyIncGst: number;
  priceEnv: 'STRIPE_PRICE_BRONZE' | 'STRIPE_PRICE_SILVER' | 'STRIPE_PRICE_GOLD';
  vacancyCap: number | null;
  mobilisationCap: number | null;
  features: string[];
  lead?: string;
  badge?: string;
  subtitle: string;
  points: { label: string; text: string }[];
}> = {
  bronze: {
    label: 'Bronze',
    monthlyExGst: 1500,
    monthlyIncGst: 1650,
    priceEnv: 'STRIPE_PRICE_BRONZE',
    vacancyCap: 2,
    mobilisationCap: 5,
    subtitle: 'AUD + GST • Hire & Onboard',
    lead: 'Cobba Hire + Cobba Onboard. Cobba Pay not included.',
    points: [
      { label: 'Modules', text: 'Cobba Hire + Cobba Onboard (no Cobba Pay)' },
      { label: 'Included', text: 'Up to 2 active roles • 5 mobilisations / 4 wks • 200 SMS • 2 portal users • 1 ABN' },
      { label: 'Best for', text: 'Small teams running their own payroll' },
    ],
    features: [
      'Cobba Hire + Cobba Onboard (no Cobba Pay)',
      'Up to 2 active roles',
      '5 mobilisations / 4 wks',
      '200 SMS',
      '2 portal users',
      '1 ABN',
      'Best for small teams running their own payroll',
    ],
  },
  silver: {
    label: 'Silver',
    monthlyExGst: 3000,
    monthlyIncGst: 3300,
    priceEnv: 'STRIPE_PRICE_SILVER',
    vacancyCap: 10,
    mobilisationCap: 20,
    badge: 'MOST POPULAR',
    subtitle: 'AUD + GST • Hire & Onboard',
    lead: 'Cobba Hire + Cobba Onboard. Cobba Pay not included.',
    points: [
      { label: 'Modules', text: 'Cobba Hire + Cobba Onboard (no Cobba Pay)' },
      { label: 'Included', text: 'Up to 10 active roles • 20 mobilisations / 4 wks • 1,000 SMS • 5 portal users • custom Mobe Packs • 1 ABN' },
      { label: 'Best for', text: 'Growing employers running their own payroll' },
    ],
    features: [
      'Cobba Hire + Cobba Onboard (no Cobba Pay)',
      'Up to 10 active roles',
      '20 mobilisations / 4 wks',
      '1,000 SMS',
      '5 portal users',
      'Custom Mobe Packs',
      '1 ABN',
      'Best for growing employers running their own payroll',
    ],
  },
  gold: {
    label: 'Gold',
    monthlyExGst: 5500,
    monthlyIncGst: 6050,
    priceEnv: 'STRIPE_PRICE_GOLD',
    vacancyCap: null,
    mobilisationCap: 30,
    badge: 'FULL PLATFORM',
    subtitle: 'AUD + GST • Full platform + Cobba Pay',
    lead: 'Cobba Hire + Cobba Onboard + Cobba Pay. 0% recruitment margin, no temp-to-perm sign-over fee.',
    points: [
      { label: 'Modules', text: 'Cobba Hire + Cobba Onboard + Cobba Pay (0% recruitment margin, no temp-to-perm sign-over fee)' },
      { label: 'Included', text: 'Unlimited active roles • 30 mobilisations / 4 wks • 2,000 SMS • 10 portal users • 1 ABN • up to 10 active workers on Cobba Pay' },
      { label: 'Over-cap', text: '+$450 per extra active worker / 4 wks (or Enterprise)' },
    ],
    features: [
      'Cobba Hire + Cobba Onboard + Cobba Pay',
      '0% recruitment margin, no temp-to-perm sign-over fee',
      'Unlimited active roles',
      '30 mobilisations / 4 wks',
      '2,000 SMS',
      '10 portal users',
      '1 ABN',
      'Up to 10 active workers on Cobba Pay',
      '+$450 per extra active worker / 4 wks, or Enterprise',
    ],
  },
};

export const PLAN_ORDER: PlanTier[] = ['bronze', 'silver', 'gold'];

export function signupOffer(tier: PlanTier) {
  const billed = PLAN_TIERS[tier].monthlyExGst;
  return {
    billed,
    billedLabel: `$${billed.toLocaleString('en-AU')} / 4 wks`,
    popular: tier === 'silver',
    badge: PLAN_TIERS[tier].badge ?? null,
  };
}

export const SMS_OVERAGE = '$0.08 + GST per SMS';

export const SMS_ALLOWANCES = [
  { tier: 'Bronze', allowance: '200 SMS per 4 weeks included' },
  { tier: 'Silver', allowance: '1,000 SMS per 4 weeks included' },
  { tier: 'Gold', allowance: '2,000 SMS per 4 weeks included' },
] as const;

export const PLAN_GUARANTEE = 'What’s included vs what’s not. All prices AUD + GST, per 4 weeks.';

export const PLAN_SUMMARY = 'Bronze is $1,500, Silver is $3,000 and Gold is $5,500 per 4 weeks + GST. Bronze and Silver include Cobba Hire and Cobba Onboard. Cobba Pay is on Gold only, with 0% recruitment margin and no temp-to-perm sign-over fee. Bronze includes up to 2 active roles, 5 mobilisations, 200 SMS, 2 portal users and 1 ABN. Silver includes up to 10 active roles, 20 mobilisations, 1,000 SMS, 5 portal users, custom Mobe Packs and 1 ABN. Gold includes unlimited active roles, 30 mobilisations, 2,000 SMS, 10 portal users, 1 ABN and up to 10 active workers on Cobba Pay. Additional active workers above 10 on Gold are +$450 per worker per 4 weeks, or Enterprise. No lock-in. Billed every 4 weeks, with 4 weeks’ notice to cancel.';

export const PLAN_EXCLUSION_BAR = 'Medicals, PPE, SEEK / job-board ad spend, and site-specific tickets or inductions (client-paid) • Cobba Pay excluded on Bronze & Silver • 1 ABN per plan (multi-ABN & larger fleets available on Enterprise) • Active workers over 10 on Gold (+$450/worker per 4 wks, or Enterprise)';

export function isPlanTier(value: string | null | undefined): value is PlanTier {
  return value === 'bronze' || value === 'silver' || value === 'gold';
}

export function aud(amount: number) {
  return `$${amount.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function audCents(cents: number) {
  return aud(cents / 100);
}

export function planCapMessage(kind: 'vacancy' | 'mobilisation', tier: PlanTier) {
  const plan = PLAN_TIERS[tier];
  const cap = kind === 'vacancy' ? plan.vacancyCap : plan.mobilisationCap;
  if (cap == null) return '';
  const noun = kind === 'vacancy' ? 'active roles' : 'mobilisations';
  if (tier === 'gold') return `${plan.label} includes up to ${cap} ${noun} per 4 weeks. Talk to us about Enterprise if you need more.`;
  return `${plan.label} includes up to ${cap} ${noun} per 4 weeks. Move to a higher plan in Customer Set-up to add more.`;
}
