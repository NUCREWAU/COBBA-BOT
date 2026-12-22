import { LOCKED_QUOTE_TERMS } from '@/lib/hire/payroll-costs';
import type { PayQuoteDetails } from '@/lib/hire/portal-state';
import { supervisorLine } from '@/lib/hire/supervisors';
import { RATES_VALID_NOTICE, clientCharge, isAuState } from '@/lib/pay/oncosts';
import { assessAward } from '@/lib/pay/modern-awards';
import { ChargeRatePanel } from '@/components/hire/ChargeRatePanel';

export function PayQuoteSummary({ quote, role = '' }: { quote: PayQuoteDetails; role?: string }) {
  const charge = isAuState(quote.state) ? clientCharge({ base: quote.hourlyRate, state: quote.state }) : quote.charge ?? null;
  const award = quote.awardCheck ?? assessAward({ role, payRate: quote.hourlyRate, rateStructure: quote.rateStructure, code: quote.awardId, classificationId: quote.awardClassificationId });
  return (
    <div className="quote-summary">
      <p className="rates-valid">{RATES_VALID_NOTICE}</p>
      {award.status === 'above' ? (
        <div className="award-check ok">
          <b>{award.signedOff ? '✓ Above Modern Award · NUCREW signed off' : '✓ Above Modern Award (pending NUCREW sign-off)'}</b>
          <p>{award.shortName} ({award.code}) · {award.classification} min ${award.minimum.toFixed(2)}/hr (+${award.headroom.toFixed(2)}/hr above award)</p>
          <a href={award.url} target="_blank" rel="noopener noreferrer">View award ↗</a>
        </div>
      ) : (
        <div className="award-check bad">
          <b>⚠ Below Modern Award minimum — review required</b>
          <p>{moneyGap(award)}</p>
          <a href={award.url} target="_blank" rel="noopener noreferrer">View award ↗</a>
        </div>
      )}
      <p className="setup-copy">{quote.state} · {quote.rateStructure === 'casual-flat' ? 'Casual Flat Rate' : 'Penalty Rates'}</p>
      {charge && <ChargeRatePanel quote={charge} rateStructure={quote.rateStructure} />}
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

function moneyGap(award: { shortfall: number; code: string; minimum: number }) {
  return `$${award.shortfall.toFixed(2)}/hr below ${award.code} minimum of $${award.minimum.toFixed(2)}/hr`;
}
