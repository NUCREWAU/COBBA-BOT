'use client';

import { useMemo, useState } from 'react';
import { savePayRates } from '@/lib/pay/rate-actions';
import { AU_STATES, calculateCharge, money, type AuState, type PayFy, type RateCard } from '@/lib/pay/oncosts';

const ROWS: { key: string; label: string; scope: 'std' | 'state' }[] = [
  { key: 'super', label: 'Superannuation', scope: 'std' },
  { key: 'workersComp', label: "Workers' compensation", scope: 'std' },
  { key: 'payrollTax', label: 'Payroll tax', scope: 'state' },
  { key: 'lsl', label: 'Long service leave', scope: 'state' },
  { key: 'mentalHealth', label: 'Mental health levy / surcharge', scope: 'state' },
  { key: 'covid', label: 'COVID-19 debt surcharge', scope: 'state' },
  { key: 'dvLeave', label: 'Domestic violence leave', scope: 'std' },
  { key: 'finance', label: 'Finance', scope: 'std' },
  { key: 'admin', label: 'Administration', scope: 'std' },
];

export function PayRatesBoard({ cards }: { cards: Record<PayFy, RateCard> }) {
  const [fy, setFy] = useState<PayFy>('2026-27');
  const [card, setCard] = useState(cards['2026-27']);
  const examples = useMemo(() => AU_STATES.map((state) => calculateCharge({ base: 65, state, card })), [card]);

  function switchFy(next: PayFy) {
    setFy(next);
    setCard(cards[next]);
  }

  function setStd(key: keyof RateCard['std'], value: string) {
    setCard({ ...card, std: { ...card.std, [key]: Number(value) || 0 } });
  }

  function setStateRate(state: AuState, key: keyof RateCard['states'][AuState], value: string) {
    setCard({ ...card, states: { ...card.states, [state]: { ...card.states[state], [key]: Number(value) || 0 } } });
  }

  function exportCsv() {
    const header = ['On-cost', ...AU_STATES].join(',');
    const lines = ROWS.map((row) => [row.label, ...AU_STATES.map((state) => row.scope === 'std' ? card.std[row.key as keyof RateCard['std']] : card.states[state][row.key as keyof RateCard['states'][AuState]])].join(','));
    const blob = new Blob([[header, ...lines, `Margin,${card.marginPct}`].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pay-rates-${fy}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <form action={async (form) => { await savePayRates(form); }} className="rates-board">
      <input type="hidden" name="fy" value={fy} />
      <input type="hidden" name="marginPct" value={card.marginPct} />
      <input type="hidden" name="super" value={card.std.super} />
      <input type="hidden" name="workersComp" value={card.std.workersComp} />
      <input type="hidden" name="dvLeave" value={card.std.dvLeave} />
      <input type="hidden" name="finance" value={card.std.finance} />
      <input type="hidden" name="admin" value={card.std.admin} />
      {AU_STATES.map((state) => (
        <span key={state}>
          <input type="hidden" name={`${state}-payrollTax`} value={card.states[state].payrollTax} />
          <input type="hidden" name={`${state}-lsl`} value={card.states[state].lsl} />
          <input type="hidden" name={`${state}-mentalHealth`} value={card.states[state].mentalHealth} />
          <input type="hidden" name={`${state}-covid`} value={card.states[state].covid} />
        </span>
      ))}
      <div className="quote-toggle">
        <button type="button" className={fy === '2026-27' ? 'btn primary' : 'btn ghost'} onClick={() => switchFy('2026-27')}>FY 2026–27</button>
        <button type="button" className={fy === '2025-26' ? 'btn primary' : 'btn ghost'} onClick={() => switchFy('2025-26')}>FY 2025–26</button>
      </div>
      <label className="fld"><span>Margin default %</span><input value={card.marginPct} onChange={(event) => setCard({ ...card, marginPct: Number(event.target.value) || 0 })} /></label>
      <div className="rates-scroll">
        <table className="rates-table">
          <thead><tr><th>On-cost</th>{AU_STATES.map((state) => <th key={state}>{state}</th>)}</tr></thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key}>
                <th>{row.label}</th>
                {AU_STATES.map((state) => (
                  <td key={state}>
                    <input
                      inputMode="decimal"
                      value={row.scope === 'std' ? card.std[row.key as keyof RateCard['std']] : card.states[state][row.key as 'payrollTax' | 'lsl' | 'mentalHealth' | 'covid']}
                      onChange={(event) => row.scope === 'std'
                        ? setStd(row.key as keyof RateCard['std'], event.target.value)
                        : setStateRate(state, row.key as 'payrollTax' | 'lsl' | 'mentalHealth' | 'covid', event.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th>$65.00/hr casual · on-costs/hr</th>
              {examples.map((quote) => <td key={quote.state}>{money(quote.oncosts)}</td>)}
            </tr>
            <tr>
              <th>Cost/hr</th>
              {examples.map((quote) => <td key={quote.state}>{money(quote.cost)}</td>)}
            </tr>
            <tr>
              <th>Margin</th>
              {examples.map((quote) => <td key={quote.state}>{money(quote.margin)}</td>)}
            </tr>
            <tr>
              <th>Charge rate + GST</th>
              {examples.map((quote) => <td key={quote.state}>{money(quote.charge)} + GST</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="setup-actions">
        <button type="button" className="btn ghost" onClick={exportCsv}>Export</button>
        <button type="submit" className="btn primary">Save rates</button>
      </div>
    </form>
  );
}
