import { hourMoney, money, type ChargeQuote } from '@/lib/pay/oncosts';

export function ChargeRatePanel({ quote, sticky = false }: { quote: ChargeQuote; sticky?: boolean }) {
  return (
    <aside className={sticky ? 'charge-panel sticky' : 'charge-panel'} aria-label="Charge rate you approve">
      <div className="lab" style={{ color: 'var(--pay)' }}>CHARGE RATE YOU APPROVE</div>
      <b className="charge-figure">{hourMoney(quote.charge)} + GST</b>
      <p className="setup-copy">{hourMoney(quote.incGst)} incl. GST</p>
      <div className="quote-row"><span>Base hourly rate</span><b>{hourMoney(quote.base)}</b></div>
      {quote.lines.map((line) => (
        <div key={line.key} className="quote-row"><span>{line.label} ({line.ratePct.toLocaleString('en-AU', { maximumFractionDigits: 3 })}%)</span><b>{hourMoney(line.amount)}</b></div>
      ))}
      <div className="quote-row"><span>Cost per hour</span><b>{hourMoney(quote.cost)}</b></div>
      <div className="quote-row"><span>Margin {quote.marginPct}%</span><b>{hourMoney(quote.margin)}</b></div>
      <div className="quote-row total"><span>All-inclusive charge rate</span><b>{hourMoney(quote.charge)} + GST</b></div>
      <div className="quote-row"><span>GST</span><b>{money(quote.gst)}</b></div>
      <div className="quote-row total"><span>Incl. GST</span><b>{hourMoney(quote.incGst)}</b></div>
    </aside>
  );
}
