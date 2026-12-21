import { chargeLabel, hourMoney, isAuState, calculateCharge } from '@/lib/pay/oncosts';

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
      charge?: ReturnType<typeof calculateCharge>;
      rateSnapshot?: Parameters<typeof calculateCharge>[0]['card'];
    };
  },
  clientName: string,
  startDate: string,
) {
  const lines = [
    `${offer.name} is accepted and sent to payroll.`,
    `${clientName} · ${offer.role} · ${offer.site} · start ${startDate}`,
    offer.rate,
  ];
  const charge = offer.quote?.charge ?? (offer.quote && isAuState(offer.quote.state)
    ? calculateCharge({ base: offer.quote.hourlyRate, state: offer.quote.state, card: offer.quote.rateSnapshot })
    : null);
  if (offer.quote?.awardLabel) {
    lines.push(`Modern Award: ${offer.quote.awardLabel}`);
    lines.push(`${offer.quote.state} · ${offer.quote.rateStructure === 'casual-flat' ? 'Casual Flat Rate' : 'Penalty Rates'}`);
  }
  if (charge) {
    lines.push(`Charge rate you approve: ${chargeLabel(charge)}`);
    lines.push(`${hourMoney(charge.incGst)} incl. GST`);
    lines.push('The client approved the all-inclusive charge rate per hour + GST.');
  }
  return lines;
}
