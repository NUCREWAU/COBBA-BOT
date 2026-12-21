'use client';

import { useState } from 'react';
import {
  RATES_VALID_NOTICE,
  STATE_NAMES,
  clientCharge,
  hourMoney,
  leaveAdminPct,
  money,
  payrollLevyPct,
  type ChargeQuote,
} from '@/lib/pay/oncosts';
import type { AwardAssessment } from '@/lib/pay/modern-awards';

const PENALTIES = [1.5, 2, 2.5] as const;

function lineAmount(quote: ChargeQuote, key: string) {
  return quote.lines.find((line) => line.key === key)?.amount ?? 0;
}

function pct(value: number) {
  return `${value.toLocaleString('en-AU', { minimumFractionDigits: value % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}%`;
}

export function ChargeRatePanel({
  quote,
  sticky = false,
  rateStructure = 'casual-flat',
  award = null,
  showSubmit = false,
  submitDisabled = false,
  formId = 'pay-offer-form',
}: {
  quote: ChargeQuote;
  sticky?: boolean;
  rateStructure?: 'casual-flat' | 'penalty';
  award?: AwardAssessment | null;
  showSubmit?: boolean;
  submitDisabled?: boolean;
  formId?: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [penalty, setPenalty] = useState<number | null>(null);
  const shown = penalty ? clientCharge({ base: quote.base * penalty, state: quote.state }) : quote;
  const baseShare = shown.charge > 0 ? (shown.base / shown.charge) * 100 : 0;
  const oncostShare = shown.charge > 0 ? (shown.oncosts / shown.charge) * 100 : 0;
  const superAmount = lineAmount(shown, 'super');
  const payrollAmount = lineAmount(shown, 'payrollTax') + lineAmount(shown, 'mentalHealth') + lineAmount(shown, 'covid');
  const compAmount = lineAmount(shown, 'workersComp');
  const leaveAmount = lineAmount(shown, 'lsl') + lineAmount(shown, 'dvLeave') + lineAmount(shown, 'finance') + lineAmount(shown, 'admin');
  const leavePct = leaveAdminPct(shown.state);
  const payrollPct = payrollLevyPct(shown.state);
  const wagesAndSuper = shown.base + superAmount;

  const tiles = [
    {
      key: 'super',
      label: 'Superannuation (12%)',
      amount: superAmount,
      body: `12% superannuation guarantee on this hour’s wages (${money(shown.base)}). The same 12% applies to ordinary hours and to 1.5×, 2.0× and 2.5× penalty hours.`,
    },
    {
      key: 'payroll',
      label: `Payroll tax (${pct(payrollPct)})`,
      amount: payrollAmount,
      body: `${pct(payrollPct)} of wages + super (${money(wagesAndSuper)}), the >$10m Australia-wide tier. ${shown.state === 'VIC' ? 'Includes payroll tax 4.85%, mental health 0.5% and COVID debt 0.5%.' : shown.state === 'QLD' ? 'Includes payroll tax 4.95% and the mental health levy 0.25%.' : `State payroll tax ${pct(shown.snapshot.states[shown.state].payrollTax)}.`} Charged ${hourMoney(payrollAmount)}.`,
    },
    {
      key: 'comp',
      label: "Workers' comp (5.62%)",
      amount: compAmount,
      body: `5.62% × pay rate (${money(shown.base)}) in every state. Workers' compensation is not loaded on super. Charged ${hourMoney(compAmount)}.`,
    },
    {
      key: 'leave',
      label: `Leave & admin (${leavePct.toFixed(2)}%)`,
      amount: leaveAmount,
      body: `Long service leave ${hourMoney(lineAmount(shown, 'lsl'))}. Domestic violence leave ${hourMoney(lineAmount(shown, 'dvLeave'))}. Finance ${hourMoney(lineAmount(shown, 'finance'))}. Administration ${hourMoney(lineAmount(shown, 'admin'))}.`,
    },
  ];

  return (
    <aside className={sticky ? 'charge-panel option3 sticky' : 'charge-panel option3'} aria-label="Cobba Pay rate calculator">
      <p className="rates-valid">{RATES_VALID_NOTICE}</p>
      <div className="charge-head">
        <div className="charge-brand">
          <img src="/brand/cobba-pay.svg" alt="" width={28} height={28} />
          <span>Cobba Pay · Rate calculator</span>
        </div>
        <span className="pill green">• {shown.state} · {STATE_NAMES[shown.state]}</span>
      </div>
      <div className="charge-hero">
        <div className="lab">ALL-INCLUSIVE CHARGE RATE</div>
        <div className="charge-hero-row">
          <b className="charge-figure">{money(shown.charge)} / hr + GST</b>
          <span className="margin-pill">✓ 0% recruitment margin applied</span>
        </div>
        <p className="setup-copy">{money(shown.incGst)} incl. GST{penalty ? ` · ${penalty.toFixed(1)}× hour` : ''}</p>
      </div>
      <div className="proportion" aria-hidden="true">
        <span style={{ width: `${baseShare}%` }} />
        <i style={{ width: `${oncostShare}%` }} />
      </div>
      <div className="proportion-legend">
        <span><i className="swatch mint" /> {baseShare.toFixed(0)}% Base wage ({money(shown.base)})</span>
        <span><i className="swatch slate" /> {oncostShare.toFixed(0)}% On-costs ({money(shown.oncosts)})</span>
        <span className="margin-legend">✓ 0% Recruitment margin</span>
      </div>
      <div className="charge-grid">
        {tiles.map((tile) => (
          <button key={tile.key} type="button" className={open === tile.key ? 'charge-tile open' : 'charge-tile'} aria-expanded={open === tile.key} onClick={() => setOpen(open === tile.key ? null : tile.key)}>
            <span>{tile.label}</span>
            <b>{hourMoney(tile.amount)} <i aria-hidden="true">{open === tile.key ? '▾' : '▸'}</i></b>
            {open === tile.key && <small>{tile.body}</small>}
          </button>
        ))}
      </div>
      {rateStructure === 'penalty' && (
        <div className="penalty-panel">
          <div className="lab">PENALTY RATES</div>
          {PENALTIES.map((multiplier) => {
            const tier = clientCharge({ base: quote.base * multiplier, state: quote.state });
            const active = penalty === multiplier;
            return (
              <button key={multiplier} type="button" className={active ? 'penalty-row on' : 'penalty-row'} aria-pressed={active} onClick={() => setPenalty(active ? null : multiplier)}>
                <b>{multiplier.toFixed(1)}×</b>
                <span>Pay {hourMoney(tier.base)}</span>
                <span>Charge {money(tier.charge)} / hr + GST</span>
              </button>
            );
          })}
        </div>
      )}
      {award && (
        <div className={award.status === 'above' ? 'award-check ok' : 'award-check bad'}>
          <b>{award.status === 'above' ? '✓ Above Modern Award (pending NUCREW sign-off)' : '⚠ Below Modern Award minimum — review required'}</b>
          <p>
            {award.shortName} ({award.code}) · {award.classification}
            {award.status === 'above'
              ? ` min ${money(award.minimum)}/hr (+${money(award.headroom)}/hr above award)`
              : ` · ${money(award.shortfall)}/hr below ${award.code} minimum of ${money(award.minimum)}/hr`}
          </p>
          <a href={award.url} target="_blank" rel="noopener noreferrer">View award ↗</a>
        </div>
      )}
      {showSubmit && (
        <div className="charge-approve">
          <div>
            <b>{money(quote.charge)} + GST</b>
            <small>{money(quote.incGst)} incl. GST</small>
          </div>
          <button className="btn mint" type="submit" form={formId} disabled={submitDisabled}>Send offer to Pending →</button>
        </div>
      )}
    </aside>
  );
}
