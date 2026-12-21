export type PlanTier = 'bronze' | 'silver' | 'gold';

export const PLAN_TIERS: Record<PlanTier, {
  label: string;
  monthlyExGst: number;
  monthlyIncGst: number;
  priceEnv: 'STRIPE_PRICE_BRONZE' | 'STRIPE_PRICE_SILVER' | 'STRIPE_PRICE_GOLD';
  vacancyCap: number | null;
  mobilisationCap: number | null;
  features: string[];
}> = {
  bronze: {
    label: 'Bronze',
    monthlyExGst: 1500,
    monthlyIncGst: 1650,
    priceEnv: 'STRIPE_PRICE_BRONZE',
    vacancyCap: 5,
    mobilisationCap: 10,
    features: [
      '1–5 vacancies / month, capped at 5 in Cobba Hire',
      '1–10 mobilisations / month, capped at 10 in Cobba Onboard',
      'Dedicated branded mobile number provided',
      '500 SMS/month included',
      'Dedicated AI agent for your business',
      'Native e-signing & full forms access (including AI-scanned site forms)',
      'Full access to the Powered by NUCREW team to support workforce management across your business',
      'Full Cobba Hire and Cobba Onboard portal access',
      'Standard support',
      'Zero markup on labour hire and payroll-managed services (pure statutory on-costs only)',
      'No sign-over period (clients can transition workers permanently anytime with $0 fee)',
    ],
  },
  silver: {
    label: 'Silver',
    monthlyExGst: 3000,
    monthlyIncGst: 3300,
    priceEnv: 'STRIPE_PRICE_SILVER',
    vacancyCap: 15,
    mobilisationCap: 30,
    features: [
      '6–15 vacancies / month, capped at 15 in Cobba Hire',
      '11–30 mobilisations / month, capped at 30 in Cobba Onboard',
      'Dedicated branded mobile number provided',
      '1,500 SMS/month included',
      'Dedicated AI agent for your business',
      'Native e-signing & full forms access (including AI-scanned site forms)',
      'Full access to the Powered by NUCREW team to support workforce management across your business',
      'Full Cobba Hire and Cobba Onboard portal access',
      'Standard support with faster response times',
      'Zero markup on labour hire and payroll-managed services (pure statutory on-costs only)',
      'No sign-over period (clients can transition workers permanently anytime with $0 fee)',
    ],
  },
  gold: {
    label: 'Gold',
    monthlyExGst: 5500,
    monthlyIncGst: 6050,
    priceEnv: 'STRIPE_PRICE_GOLD',
    vacancyCap: null,
    mobilisationCap: null,
    features: [
      'Unlimited vacancies / month in Cobba Hire',
      'Unlimited mobilisations / month in Cobba Onboard',
      'Dedicated branded mobile number provided',
      'Multi-site brand workspaces',
      'Unlimited SMS included',
      'Dedicated AI agent for your business',
      'Native e-signing & full forms access (including AI-scanned site forms)',
      'Full access to the Powered by NUCREW team to support workforce management across your business',
      'Full Cobba Hire and Cobba Onboard portal access',
      'Custom compliance templates',
      'Priority onboarding and dedicated rollout',
      'Enterprise support',
      'Zero markup on labour hire and payroll-managed services (pure statutory on-costs only)',
      'No sign-over period (clients can transition workers permanently anytime with $0 fee)',
    ],
  },
};

export const PLAN_ORDER: PlanTier[] = ['bronze', 'silver', 'gold'];

export const SMS_OVERAGE = 'AUD $0.08 + GST per SMS';

export const SMS_ALLOWANCES = [
  { tier: 'Bronze', allowance: '500 SMS/month included' },
  { tier: 'Silver', allowance: '1,500 SMS/month included' },
  { tier: 'Gold', allowance: 'Unlimited SMS included' },
] as const;

export function isPlanTier(value: string | null | undefined): value is PlanTier {
  return value === 'bronze' || value === 'silver' || value === 'gold';
}

export function aud(amount: number) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
}

export function audCents(cents: number) {
  return aud(cents / 100);
}

export function planCapMessage(kind: 'vacancy' | 'mobilisation', tier: PlanTier) {
  const plan = PLAN_TIERS[tier];
  const cap = kind === 'vacancy' ? plan.vacancyCap : plan.mobilisationCap;
  if (cap == null) return '';
  const noun = kind === 'vacancy' ? 'vacancies' : 'mobilisations';
  return `${plan.label} includes up to ${cap} ${noun} a month. Move to a higher plan in Customer Set-up to add more.`;
}
