import { HourlyRateBreakdown } from '@/components/hire/HourlyRateBreakdown';
import { LOCKED_QUOTE_TERMS, hourlyRateBreakdown, isAuState, money } from '@/lib/hire/payroll-costs';
import type { PayQuoteDetails } from '@/lib/hire/portal-state';
import { supervisorLine } from '@/lib/hire/supervisors';

export function PayQuoteSummary({ quote }: { quote: PayQuoteDetails }) {
  const hourly = quote.hourly ?? (isAuState(quote.state) ? hourlyRateBreakdown(quote.hourlyRate, quote.state) : null);
  return (
    <div className="quote-summary">
      <p className="setup-copy">Modern Award: {quote.awardLabel}</p>
      <p className="setup-copy">{quote.state} · {quote.rateStructure === 'casual-flat' ? 'Casual Flat Rate' : 'Penalty Rates'}</p>
      {hourly && <HourlyRateBreakdown breakdown={hourly} penalty={quote.rateStructure === 'penalty'} />}
      <div className="quote-row"><span>Wages</span><b>{money(quote.wages)}</b></div>
      <div className="quote-row"><span>Superannuation</span><b>{money(quote.superannuation)}</b></div>
      <div className="quote-row"><span>Payroll Tax</span><b>{money(quote.payrollTax)}</b></div>
      <div className="quote-row"><span>Workers’ Compensation estimate</span><b>{money(quote.workersComp)}</b></div>
      <div className="quote-row total"><span>Weekly quote</span><b>{money(quote.weeklyTotal)}</b></div>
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
