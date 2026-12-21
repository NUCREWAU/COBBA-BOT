export const AU_STATES = ['WA', 'QLD', 'NSW', 'VIC', 'SA', 'NT', 'TAS', 'ACT'] as const;
export type AuState = (typeof AU_STATES)[number];

export const RATE_STRUCTURES = ['casual-flat', 'penalty'] as const;
export type RateStructure = (typeof RATE_STRUCTURES)[number];

export const PO_FREQUENCIES = ['Weekly', 'Fortnightly', 'Monthly', 'Hours-based'] as const;
export type PoFrequency = (typeof PO_FREQUENCIES)[number];

export const SUPER_RATE = 0.12;
export const GST_RATE = 0.1;

export type HourlyBreakdown = {
  base: number;
  superannuation: number;
  payrollTax: number;
  workersComp: number;
  markup: number;
  exGst: number;
  gst: number;
  incGst: number;
  payrollTaxRate: number;
  workersCompRate: number;
};

export type StateOnCosts = {
  state: AuState;
  name: string;
  payrollTaxRate: number;
  payrollTaxThreshold: number;
  payrollTaxNote: string;
  workersCompRate: number;
  workersCompNote: string;
};

/** Headline 2025-26 / current published rates. Payroll tax applies above the state threshold. Workers' compensation uses the published average premium rate. */
export const STATE_ON_COSTS: Record<AuState, StateOnCosts> = {
  WA: {
    state: 'WA',
    name: 'Western Australia',
    payrollTaxRate: 0.055,
    payrollTaxThreshold: 1_000_000,
    payrollTaxNote: 'WA payroll tax is 5.5% once Australia-wide wages pass AUD $1,000,000.',
    workersCompRate: 0.01823,
    workersCompNote: 'WorkCover WA recommended average premium rate for 2025-26: 1.823% of wages.',
  },
  QLD: {
    state: 'QLD',
    name: 'Queensland',
    payrollTaxRate: 0.0475,
    payrollTaxThreshold: 1_300_000,
    payrollTaxNote: 'QLD payroll tax is 4.75% once Australia-wide wages pass AUD $1,300,000. The rate is 4.95% above AUD $6.5 million.',
    workersCompRate: 0.01343,
    workersCompNote: 'WorkCover Queensland target average premium rate for 2025-26: 1.343% of wages.',
  },
  NSW: {
    state: 'NSW',
    name: 'New South Wales',
    payrollTaxRate: 0.0545,
    payrollTaxThreshold: 1_200_000,
    payrollTaxNote: 'NSW payroll tax is 5.45% once Australia-wide wages pass AUD $1,200,000.',
    workersCompRate: 0.0187,
    workersCompNote: 'icare NSW average premium rate for 2025-26: 1.87% of wages.',
  },
  VIC: {
    state: 'VIC',
    name: 'Victoria',
    payrollTaxRate: 0.0485,
    payrollTaxThreshold: 1_000_000,
    payrollTaxNote: 'VIC payroll tax is 4.85% once Australia-wide wages pass AUD $1,000,000. Regional employers may pay 1.2125%.',
    workersCompRate: 0.018,
    workersCompNote: 'WorkSafe Victoria average premium rate for 2025-26: 1.80% of wages.',
  },
  SA: {
    state: 'SA',
    name: 'South Australia',
    payrollTaxRate: 0.0495,
    payrollTaxThreshold: 1_500_000,
    payrollTaxNote: 'SA payroll tax reaches 4.95% once Australia-wide wages pass AUD $1,500,000.',
    workersCompRate: 0.0185,
    workersCompNote: 'ReturnToWorkSA average premium rate for 2025-26: 1.85% of wages.',
  },
  NT: {
    state: 'NT',
    name: 'Northern Territory',
    payrollTaxRate: 0.055,
    payrollTaxThreshold: 2_500_000,
    payrollTaxNote: 'NT payroll tax is 5.5% once Australia-wide wages pass AUD $2,500,000.',
    workersCompRate: 0.023,
    workersCompNote: 'NT premiums are set by approved insurers. This quote uses the latest published NT average, 2.30% of wages in 2023-24.',
  },
  TAS: {
    state: 'TAS',
    name: 'Tasmania',
    payrollTaxRate: 0.04,
    payrollTaxThreshold: 1_250_000,
    payrollTaxNote: 'TAS payroll tax is 4% between AUD $1,250,000 and AUD $2,000,000, then 6.1% above AUD $2,000,000.',
    workersCompRate: 0.0206,
    workersCompNote: 'Tasmania average premium rate for 2025-26: 2.06% of wages.',
  },
  ACT: {
    state: 'ACT',
    name: 'Australian Capital Territory',
    payrollTaxRate: 0.0685,
    payrollTaxThreshold: 2_000_000,
    payrollTaxNote: 'ACT payroll tax is 6.85% once Australia-wide wages pass AUD $2,000,000.',
    workersCompRate: 0.0204,
    workersCompNote: 'ACT average premium rate for 2025-26: 2.04% of wages.',
  },
};

export type AwardLoadings = {
  id: string;
  label: string;
  code: string;
  casual: number;
  overtime: number;
  saturday: number;
  sunday: number;
  publicHoliday: number;
};

/** Indicative award loadings used for the quote estimate. A matched award sets the penalty multipliers. */
export const MODERN_AWARDS: AwardLoadings[] = [
  { id: 'mining-2020', label: 'Mining Industry Award 2020 (General Mining)', code: 'MA000011', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
  { id: 'road-transport-2020', label: 'Road Transport (Long Distance Operations) Award 2020', code: 'MA000039', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
  { id: 'building-2020', label: 'Building and Construction General On-site Award 2020', code: 'MA000020', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
  { id: 'manufacturing-2020', label: 'Manufacturing and Associated Industries Award 2020', code: 'MA000010', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
  { id: 'black-coal-2020', label: 'Black Coal Mining Industry Award 2020', code: 'MA000001', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
  { id: 'clerks-2020', label: 'Clerks — Private Sector Award 2020', code: 'MA000002', casual: 1.25, overtime: 1.5, saturday: 1.5, sunday: 2, publicHoliday: 2.5 },
];

/** Quick-fill examples. The quote accepts any Modern Award name the client types. */
export const MODERN_AWARD_SUGGESTIONS = [
  'Mining Industry Award',
  'Road Transport (Long Distance Operations) Award',
  'Building and Construction General On-site Award 2020',
  'Manufacturing and Associated Industries and Occupations Award 2020',
  'Black Coal Mining Industry Award 2020',
  'Clerks—Private Sector Award 2020',
  'Electrical, Electronic and Communications Contracting Award 2020',
  'Hospitality Industry (General) Award 2020',
] as const;

export type QuoteHours = {
  ordinary: number;
  overtime: number;
  saturday: number;
  sunday: number;
  publicHoliday: number;
};

export type QuoteCalculation = {
  state: StateOnCosts;
  award: AwardLoadings;
  rateStructure: RateStructure;
  wages: number;
  superannuation: number;
  payrollTax: number;
  workersComp: number;
  markup: number;
  weeklyTotal: number;
  hours: number;
};

export function isAuState(value: string | null | undefined): value is AuState {
  return AU_STATES.includes(value as AuState);
}

export function awardById(id: string | null | undefined) {
  return MODERN_AWARDS.find((award) => award.id === id) ?? MODERN_AWARDS[0];
}

export function cleanAwardName(value: string | null | undefined) {
  return (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
}

function awardKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Match a typed award name to indicative loadings. Unknown names keep the typed label. */
export function awardByName(name: string | null | undefined) {
  const label = cleanAwardName(name);
  const key = awardKey(label);
  const known = MODERN_AWARDS.find((award) => {
    const awardLabel = awardKey(award.label);
    return award.id === label || award.code.toLowerCase() === label.toLowerCase() || awardLabel === key || (key.length >= 12 && (awardLabel.includes(key) || key.includes(awardLabel)));
  }) ?? MODERN_AWARDS.find((award) => {
    if (key.includes('black coal')) return award.id === 'black-coal-2020';
    if (key.includes('mining')) return award.id === 'mining-2020';
    if (key.includes('road transport') || key.includes('long distance')) return award.id === 'road-transport-2020';
    if (key.includes('building') || key.includes('construction')) return award.id === 'building-2020';
    if (key.includes('manufactur')) return award.id === 'manufacturing-2020';
    if (key.includes('clerk')) return award.id === 'clerks-2020';
    return false;
  });
  if (known) return { ...known, label: label || known.label };
  return {
    ...MODERN_AWARDS[0],
    id: label ? `custom-${awardKey(label).replace(/\s+/g, '-').slice(0, 72)}` : MODERN_AWARDS[0].id,
    label: label || MODERN_AWARDS[0].label,
    code: '',
  };
}

export function money(amount: number) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
}

export function audHour(amount: number) {
  return `AUD $${amount.toFixed(2)} / hr`;
}

export function hourlyRateBreakdown(hourlyRate: number, state: AuState): HourlyBreakdown {
  const onCosts = STATE_ON_COSTS[state];
  const base = roundCents(Math.max(0, hourlyRate));
  const superannuation = roundCents(base * SUPER_RATE);
  const payrollTax = roundCents(base * onCosts.payrollTaxRate);
  const workersComp = roundCents(base * onCosts.workersCompRate);
  const markup = 0;
  const exGst = roundCents(base + superannuation + payrollTax + workersComp + markup);
  const gst = roundCents(exGst * GST_RATE);
  return {
    base,
    superannuation,
    payrollTax,
    workersComp,
    markup,
    exGst,
    gst,
    incGst: roundCents(exGst + gst),
    payrollTaxRate: onCosts.payrollTaxRate,
    workersCompRate: onCosts.workersCompRate,
  };
}

export function hourlyBreakdownLines(breakdown: HourlyBreakdown) {
  return [
    `Base hourly rate: ${audHour(breakdown.base)}`,
    `Superannuation (${percent(SUPER_RATE)}): ${audHour(breakdown.superannuation)}`,
    `State Payroll Tax (${percent(breakdown.payrollTaxRate)}): ${audHour(breakdown.payrollTax)}`,
    `State Workers' Compensation (${percent(breakdown.workersCompRate)}): ${audHour(breakdown.workersComp)}`,
    `COBBA Pay / NUCREW Markup: ${audHour(breakdown.markup)} — Zero Markup`,
    `All-Inclusive Hourly Rate (ex GST): ${audHour(breakdown.exGst)} + GST`,
    `GST (10%): ${audHour(breakdown.gst)}`,
    `All-Inclusive Hourly Rate (incl. GST): ${audHour(breakdown.incGst)}`,
  ];
}

export function percent(rate: number) {
  const value = rate * 100;
  const text = value.toFixed(value % 1 === 0 ? 0 : 3).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return `${text}%`;
}

function roundCents(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function calculateQuote(input: {
  state: AuState;
  awardId?: string;
  awardName?: string;
  rateStructure: RateStructure;
  hourlyRate: number;
  hours: QuoteHours;
}): QuoteCalculation {
  const state = STATE_ON_COSTS[input.state];
  const award = input.awardName ? awardByName(input.awardName) : awardById(input.awardId);
  const rate = Math.max(0, input.hourlyRate);
  const hours = input.hours;
  const wages = input.rateStructure === 'casual-flat'
    ? rate * Math.max(0, hours.ordinary)
    : rate * (
      Math.max(0, hours.ordinary)
      + Math.max(0, hours.overtime) * award.overtime
      + Math.max(0, hours.saturday) * award.saturday
      + Math.max(0, hours.sunday) * award.sunday
      + Math.max(0, hours.publicHoliday) * award.publicHoliday
    );
  const roundedWages = roundCents(wages);
  const superannuation = roundCents(roundedWages * SUPER_RATE);
  const payrollTax = roundCents(roundedWages * state.payrollTaxRate);
  const workersComp = roundCents(roundedWages * state.workersCompRate);
  const hourTotal = input.rateStructure === 'casual-flat'
    ? Math.max(0, hours.ordinary)
    : Math.max(0, hours.ordinary) + Math.max(0, hours.overtime) + Math.max(0, hours.saturday) + Math.max(0, hours.sunday) + Math.max(0, hours.publicHoliday);
  return {
    state,
    award,
    rateStructure: input.rateStructure,
    wages: roundedWages,
    superannuation,
    payrollTax,
    workersComp,
    markup: 0,
    weeklyTotal: roundCents(roundedWages + superannuation + payrollTax + workersComp),
    hours: hourTotal,
  };
}

export const LOCKED_QUOTE_TERMS = [
  'Zero markup on payroll-managed services. The quote is pure statutory on-costs only.',
  'Clients pay the wage plus 12% Superannuation, the selected state Payroll Tax rate, and the selected state Workers’ Compensation estimate.',
  'Weekly invoices go out every Wednesday.',
  'Payment terms are 7 days.',
  'There is no sign-over period. Clients can transition workers permanently at any time with a AUD $0 transfer fee.',
] as const;
