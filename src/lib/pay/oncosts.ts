export const AU_STATES = ['WA', 'QLD', 'NSW', 'VIC', 'SA', 'TAS', 'NT', 'ACT'] as const;
export type AuState = (typeof AU_STATES)[number];

export const PAY_QUOTE_STATES = ['WA', 'QLD'] as const;
export type PayQuoteState = (typeof PAY_QUOTE_STATES)[number];

export function isPayQuoteState(value: string | null | undefined): value is PayQuoteState {
  return PAY_QUOTE_STATES.includes(value as PayQuoteState);
}

export const FY_OPTIONS = ['2026-27', '2025-26'] as const;
export type PayFy = (typeof FY_OPTIONS)[number];

/** FY 2026–27 statutory defaults. Workers' comp is a flat 5.62% of the pay rate in every state. */
export const STD = { super: 12, workersComp: 5.62, dvLeave: 0.5, finance: 1.5, admin: 1.5 } as const;

/** Prior-year workers' comp. The client calculator always uses FY 2026–27. */
const STD_2025 = { super: 12, workersComp: 4.62, dvLeave: 0.5, finance: 1.5, admin: 1.5 } as const;

export const RATES_VALID_NOTICE = 'Rates valid to 30/06/2027 (reviewed annually)';

export const STATE_NAMES: Record<AuState, string> = {
  WA: 'Western Australia',
  QLD: 'Queensland',
  NSW: 'New South Wales',
  VIC: 'Victoria',
  SA: 'South Australia',
  TAS: 'Tasmania',
  NT: 'Northern Territory',
  ACT: 'Australian Capital Territory',
};

export type StateRates = {
  payrollTax: number;
  lsl: number;
  mentalHealth: number;
  covid: number;
};

export type StdRates = {
  super: number;
  workersComp: number;
  dvLeave: number;
  finance: number;
  admin: number;
};

export type RateCard = {
  fy: PayFy;
  marginPct: number;
  std: StdRates;
  states: Record<AuState, StateRates>;
};

export const FY_2026_27: RateCard = {
  fy: '2026-27',
  marginPct: 0,
  std: STD,
  states: {
    WA: { payrollTax: 5.5, lsl: 1.667, mentalHealth: 0, covid: 0 },
    QLD: { payrollTax: 4.95, lsl: 1.667, mentalHealth: 0.25, covid: 0 },
    NSW: { payrollTax: 5.45, lsl: 1.667, mentalHealth: 0, covid: 0 },
    VIC: { payrollTax: 4.85, lsl: 1.667, mentalHealth: 0.5, covid: 0.5 },
    SA: { payrollTax: 4.95, lsl: 2.5, mentalHealth: 0, covid: 0 },
    TAS: { payrollTax: 6.1, lsl: 1.667, mentalHealth: 0, covid: 0 },
    NT: { payrollTax: 5.5, lsl: 2.5, mentalHealth: 0, covid: 0 },
    ACT: { payrollTax: 6.75, lsl: 1.667, mentalHealth: 0, covid: 0 },
  },
};

/** Prior-year card. Editable on Pay rates by state. Quotes snapshot the card used at submit. */
export const FY_2025_26: RateCard = {
  fy: '2025-26',
  marginPct: 0,
  std: STD_2025,
  states: {
    WA: { payrollTax: 5.5, lsl: 1.667, mentalHealth: 0, covid: 0 },
    QLD: { payrollTax: 4.75, lsl: 1.667, mentalHealth: 0.25, covid: 0 },
    NSW: { payrollTax: 5.45, lsl: 1.667, mentalHealth: 0, covid: 0 },
    VIC: { payrollTax: 4.85, lsl: 1.667, mentalHealth: 0.5, covid: 0 },
    SA: { payrollTax: 4.95, lsl: 2.5, mentalHealth: 0, covid: 0 },
    TAS: { payrollTax: 4, lsl: 1.667, mentalHealth: 0, covid: 0 },
    NT: { payrollTax: 5.5, lsl: 2.5, mentalHealth: 0, covid: 0 },
    ACT: { payrollTax: 6.85, lsl: 1.667, mentalHealth: 0, covid: 0 },
  },
};

export function defaultRateCard(fy: PayFy = '2026-27'): RateCard {
  return fy === '2025-26' ? structuredClone(FY_2025_26) : structuredClone(FY_2026_27);
}

export function isAuState(value: string | null | undefined): value is AuState {
  return AU_STATES.includes(value as AuState);
}

export function isPayFy(value: string | null | undefined): value is PayFy {
  return value === '2026-27' || value === '2025-26';
}

export function mentalHealthLabel(state: AuState) {
  return state === 'VIC' ? 'Mental health surcharge' : 'Mental health levy';
}

function roundCents(amount: number) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/** Leave & admin = LSL + FDV leave + finance + admin, on base wages. */
export function leaveAdminPct(state: AuState, card?: RateCard) {
  const source = card ?? FY_2026_27;
  const stateRates = source.states[state];
  return stateRates.lsl + source.std.dvLeave + source.std.finance + source.std.admin;
}

/** Payroll tax plus any mental-health or COVID levy, all on wages + super. */
export function payrollLevyPct(state: AuState, card?: RateCard) {
  const stateRates = (card ?? FY_2026_27).states[state];
  return stateRates.payrollTax + stateRates.mentalHealth + stateRates.covid;
}

function allocateCents(amounts: number[], targetCents: number) {
  const parts = amounts.map((amount) => {
    const exact = amount * 100;
    const floor = Math.floor(exact + 1e-8);
    return { floor, frac: exact - floor };
  });
  const assigned = parts.map((part) => part.floor);
  let left = targetCents - assigned.reduce((sum, value) => sum + value, 0);
  const order = parts.map((part, index) => ({ index, frac: part.frac })).sort((a, b) => b.frac - a.frac || a.index - b.index);
  for (const item of order) {
    if (left <= 0) break;
    assigned[item.index] += 1;
    left -= 1;
  }
  return assigned.map((value) => value / 100);
}

export type OncostLine = {
  key: string;
  label: string;
  ratePct: number;
  amount: number;
};

export type ChargeQuote = {
  state: AuState;
  fy: PayFy;
  base: number;
  marginPct: number;
  lines: OncostLine[];
  totalPct: number;
  oncosts: number;
  cost: number;
  margin: number;
  charge: number;
  gst: number;
  incGst: number;
  snapshot: RateCard;
};

export function calculateCharge(input: {
  base: number;
  state: AuState;
  card?: RateCard;
}): ChargeQuote {
  const card = input.card ?? defaultRateCard('2026-27');
  const stateRates = card.states[input.state];
  const std = card.std;
  const base = Math.max(0, input.base);
  const superAmount = base * (std.super / 100);
  const wagesAndSuper = base + superAmount;

  const parts: { key: string; label: string; ratePct: number; amount: number }[] = [
    { key: 'super', label: 'Superannuation', ratePct: std.super, amount: superAmount },
    { key: 'payrollTax', label: 'Payroll tax', ratePct: stateRates.payrollTax, amount: wagesAndSuper * (stateRates.payrollTax / 100) },
    { key: 'workersComp', label: "Workers' compensation", ratePct: std.workersComp, amount: base * (std.workersComp / 100) },
    { key: 'lsl', label: 'Long service leave', ratePct: stateRates.lsl, amount: base * (stateRates.lsl / 100) },
    { key: 'dvLeave', label: 'Domestic violence leave', ratePct: std.dvLeave, amount: base * (std.dvLeave / 100) },
    { key: 'mentalHealth', label: mentalHealthLabel(input.state), ratePct: stateRates.mentalHealth, amount: wagesAndSuper * (stateRates.mentalHealth / 100) },
    { key: 'covid', label: 'COVID-19 debt surcharge', ratePct: stateRates.covid, amount: wagesAndSuper * (stateRates.covid / 100) },
    { key: 'finance', label: 'Finance', ratePct: std.finance, amount: base * (std.finance / 100) },
    { key: 'admin', label: 'Administration', ratePct: std.admin, amount: base * (std.admin / 100) },
  ];

  const active = parts.filter((part) => part.ratePct > 0);
  const oncostsExact = active.reduce((sum, part) => sum + part.amount, 0);
  const baseRounded = roundCents(base);
  const charge = roundCents(base + oncostsExact);
  const oncosts = roundCents(charge - baseRounded);
  const allocated = allocateCents(active.map((part) => part.amount), Math.round(oncosts * 100));
  const incGst = roundCents(charge * 1.1);
  const gst = roundCents(incGst - charge);
  const totalPct = active.reduce((sum, part) => sum + part.ratePct, 0);

  return {
    state: input.state,
    fy: card.fy,
    base: baseRounded,
    marginPct: 0,
    lines: active.map((part, index) => ({
      key: part.key,
      label: part.label,
      ratePct: Math.round((part.ratePct + Number.EPSILON) * 1000) / 1000,
      amount: allocated[index] ?? 0,
    })),
    totalPct,
    oncosts,
    cost: charge,
    margin: 0,
    charge,
    gst,
    incGst,
    snapshot: structuredClone({ ...card, marginPct: 0 }),
  };
}

/** Client Cobba Pay quotes. Ignores any stored margin or older workers' comp rate. */
export function clientCharge(input: { base: number; state: AuState }): ChargeQuote {
  return calculateCharge({ base: input.base, state: input.state, card: defaultRateCard('2026-27') });
}

export function money(amount: number) {
  return `$${amount.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function hourMoney(amount: number) {
  return `${money(amount)}/hr`;
}

export function chargeLabel(quote: ChargeQuote) {
  return `${hourMoney(quote.charge)} + GST`;
}
