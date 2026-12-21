export const AU_STATES = ['WA', 'QLD', 'NSW', 'VIC', 'SA', 'TAS', 'NT', 'ACT'] as const;
export type AuState = (typeof AU_STATES)[number];

export const FY_OPTIONS = ['2026-27', '2025-26'] as const;
export type PayFy = (typeof FY_OPTIONS)[number];

export const STD = { super: 12, workersComp: 4.62, dvLeave: 0.5, finance: 1.5, admin: 1.5 } as const;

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
  marginPct: 15,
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
  marginPct: 15,
  std: STD,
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

function onWagesAndSuper(rate: number, superPct: number) {
  return rate * (1 + superPct / 100);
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
  const superLoad = 1 + std.super / 100;

  const parts: { key: string; label: string; ratePct: number }[] = [
    { key: 'super', label: 'Superannuation', ratePct: std.super },
    { key: 'payrollTax', label: 'Payroll tax', ratePct: onWagesAndSuper(stateRates.payrollTax, std.super) },
    { key: 'workersComp', label: "Workers' compensation", ratePct: onWagesAndSuper(std.workersComp, std.super) },
    { key: 'lsl', label: 'Long service leave', ratePct: stateRates.lsl },
    { key: 'dvLeave', label: 'Domestic violence leave', ratePct: std.dvLeave },
    { key: 'mentalHealth', label: mentalHealthLabel(input.state), ratePct: onWagesAndSuper(stateRates.mentalHealth, std.super) },
    { key: 'covid', label: 'COVID-19 debt surcharge', ratePct: onWagesAndSuper(stateRates.covid, std.super) },
    { key: 'finance', label: 'Finance', ratePct: std.finance },
    { key: 'admin', label: 'Administration', ratePct: std.admin },
  ];

  const lines = parts
    .filter((part) => part.ratePct > 0)
    .map((part) => ({ ...part, amount: base * (part.ratePct / 100) }));
  const totalPct = parts.reduce((sum, part) => sum + part.ratePct, 0);
  const costExact = base * (1 + totalPct / 100);
  const chargeExact = costExact / (1 - card.marginPct / 100);
  const charge = roundCents(chargeExact);
  const incGst = roundCents(chargeExact * 1.1);
  const gst = roundCents(incGst - charge);
  void superLoad;

  return {
    state: input.state,
    fy: card.fy,
    base: roundCents(base),
    marginPct: card.marginPct,
    lines: lines.map((line) => ({ ...line, amount: roundCents(line.amount), ratePct: Math.round((line.ratePct + Number.EPSILON) * 1000) / 1000 })),
    totalPct,
    oncosts: roundCents(costExact - base),
    cost: roundCents(costExact),
    margin: roundCents(chargeExact - costExact),
    charge,
    gst,
    incGst,
    snapshot: structuredClone(card),
  };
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
