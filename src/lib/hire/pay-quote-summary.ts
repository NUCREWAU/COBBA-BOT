import { hourlyBreakdownLines, hourlyRateBreakdown, isAuState, money, type HourlyBreakdown } from './payroll-costs';

export function payrollQuoteSummary(
  offer: {
    name: string;
    role: string;
    site: string;
    rate: string;
    roster: string;
    quote?: {
      state: string;
      awardLabel: string;
      rateStructure: 'casual-flat' | 'penalty';
      hourlyRate: number;
      hourly?: HourlyBreakdown;
      weeklyTotal: number;
    };
  },
  clientName: string,
  startDate: string,
) {
  const lines = [
    `${offer.name} is Quote Approved — Sent to Payroll.`,
    `${clientName} · ${offer.role} · ${offer.site} · start ${startDate}`,
    `${offer.rate} · ${offer.roster}`,
  ];
  if (offer.quote?.awardLabel) {
    lines.push(`Modern Award: ${offer.quote.awardLabel}`);
    lines.push(`${offer.quote.state} · ${offer.quote.rateStructure === 'casual-flat' ? 'Casual Flat Rate' : 'Penalty Rates'} · Weekly quote ${money(offer.quote.weeklyTotal)}`);
  }
  const hourly = offer.quote?.hourly ?? (offer.quote && isAuState(offer.quote.state) ? hourlyRateBreakdown(offer.quote.hourlyRate, offer.quote.state) : null);
  if (hourly) {
    lines.push('Rate per Hour Breakdown + GST');
    lines.push(...hourlyBreakdownLines(hourly));
    lines.push('The client is approving the all-inclusive rate per hour (+ GST) for hours worked.');
  }
  return lines;
}
