import { LOCKED_QUOTE_TERMS } from '@/lib/hire/payroll-costs';
import type { PayQuoteDetails } from '@/lib/hire/portal-state';
import { supervisorLine } from '@/lib/hire/supervisors';
import { calculateCharge, isAuState } from '@/lib/pay/oncosts';
import { ChargeRatePanel } from '@/components/hire/ChargeRatePanel';

export function PayQuoteSummary({ quote }: { quote: PayQuoteDetails }) {
  const charge = quote.charge ?? (isAuState(quote.state) ? calculateCharge({ base: quote.hourlyRate, state: quote.state, card: quote.rateSnapshot }) : null);
  return (
    <div className="quote-summary">
      <p className="setup-copy">Modern Award: {quote.awardLabel}</p>
      <p className="setup-copy">{quote.state} · {quote.rateStructure === 'casual-flat' ? 'Casual Flat Rate' : 'Penalty Rates'}</p>
      {charge && <ChargeRatePanel quote={charge} />}
      <p className="setup-copy">Supervisor 1: {supervisorLine(quote.supervisor1)}</p>
      <p className="setup-copy">Supervisor 2: {supervisorLine(quote.supervisor2)}</p>
      <p className="setup-copy">Accounts: {quote.accountsName} · {quote.accountsEmail} · {quote.accountsPhone}</p>
      <p className="setup-copy">PO Required: {quote.poRequired ? `Yes · ${quote.poFrequency}${quote.poNumber ? ` · ${quote.poNumber}` : ''}` : 'No'}</p>
      <div className="locked-terms">
        <div className="lab" style={{ color: 'var(--pay)' }}>Locked quote terms</div>
        <ul>{LOCKED_QUOTE_TERMS.map((term) => <li key={term}>{term}</li>)}</ul>
      </div>
    </div>
  );
}
