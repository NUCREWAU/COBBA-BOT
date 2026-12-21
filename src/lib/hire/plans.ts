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
}> = {
  bronze: {
    label: 'Bronze',
    monthlyExGst: 1500,
    monthlyIncGst: 1650,
    priceEnv: 'STRIPE_PRICE_BRONZE',
    vacancyCap: 5,
    mobilisationCap: 10,
    features: [
      '1–5 vacancies & 1–10 mobilisations per 4 weeks',
      'Our talent network and your own database',
      '200 SMS per 4 weeks included + dedicated branded mobile number',
      'Cobba Hire & Cobba Onboard portal, native e-signing & forms',
      'Dedicated AI agent & Powered by NUCREW team access',
      'Standard support · Zero markup · Move a worker to your own payroll any time, no transfer fee',
    ],
  },
  silver: {
    label: 'Silver',
    monthlyExGst: 3000,
    monthlyIncGst: 3300,
    priceEnv: 'STRIPE_PRICE_SILVER',
    vacancyCap: 15,
    mobilisationCap: 30,
    lead: 'Everything in Bronze, plus:',
    features: [
      '6–15 vacancies & 11–30 mobilisations per 4 weeks (3× capacity)',
      '500 SMS per 4 weeks included (5× SMS allowance)',
      'Faster response support from the Powered by NUCREW team',
      'Full AI-scanned site forms & automated Mobe Pack bundling',
      'Ideal for growing teams running regular site mobilisations',
    ],
  },
  gold: {
    label: 'Gold',
    monthlyExGst: 5500,
    monthlyIncGst: 6050,
    priceEnv: 'STRIPE_PRICE_GOLD',
    vacancyCap: null,
    mobilisationCap: null,
    lead: 'Everything in Silver, plus:',
    features: [
      'Unlimited vacancies & Unlimited mobilisations',
      'Unlimited SMS included (zero overage charges)',
      'Multi-site brand workspaces',
      'Custom compliance templates tailored to your sites',
      'Priority onboarding & dedicated rollout',
      'Enterprise support & direct Powered by NUCREW workforce partnership',
    ],
  },
};

export const PLAN_ORDER: PlanTier[] = ['bronze', 'silver', 'gold'];

export function signupOffer(tier: PlanTier) {
  const billed = PLAN_TIERS[tier].monthlyExGst;
  return {
    billed,
    billedLabel: `$${billed.toLocaleString('en-AU')} per 4 weeks + GST`,
    popular: tier === 'silver',
  };
}

export const SMS_OVERAGE = '$0.08 + GST per SMS';

export const SMS_ALLOWANCES = [
  { tier: 'Bronze', allowance: '200 SMS per 4 weeks included' },
  { tier: 'Silver', allowance: '500 SMS per 4 weeks included' },
  { tier: 'Gold', allowance: 'Unlimited SMS included' },
] as const;

export const PLAN_GUARANTEE = 'Every plan includes zero markup on payroll-managed services, and you can move a worker to your own payroll any time, no transfer fee, plus Powered by NUCREW support';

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
  const noun = kind === 'vacancy' ? 'vacancies' : 'mobilisations';
  return `${plan.label} includes up to ${cap} ${noun} per 4 weeks. Move to a higher plan in Customer Set-up to add more.`;
}
