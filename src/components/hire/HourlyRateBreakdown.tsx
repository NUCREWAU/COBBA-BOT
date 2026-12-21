import { GST_RATE, SUPER_RATE, audHour, percent, type HourlyBreakdown } from '@/lib/hire/payroll-costs';

export const HOURLY_APPROVAL_STATEMENT = 'You are approving the all-inclusive rate per hour (+ GST) for hours worked.';

export function HourlyRateBreakdown({ breakdown, penalty }: { breakdown: HourlyBreakdown; penalty?: boolean }) {
  return (
    <section className="quote-hourly" aria-label="Rate per Hour Breakdown + GST">
      <div className="lab" style={{ color: 'var(--pay)' }}>Rate per Hour Breakdown + GST</div>
      <p className="setup-copy">{HOURLY_APPROVAL_STATEMENT}</p>
      <div className="quote-row"><span>Base hourly rate</span><b>{audHour(breakdown.base)}</b></div>
      <div className="quote-row"><span>Superannuation ({percent(SUPER_RATE)})</span><b>{audHour(breakdown.superannuation)}</b></div>
      <div className="quote-row"><span>State Payroll Tax ({percent(breakdown.payrollTaxRate)})</span><b>{audHour(breakdown.payrollTax)}</b></div>
      <div className="quote-row"><span>State Workers’ Compensation ({percent(breakdown.workersCompRate)})</span><b>{audHour(breakdown.workersComp)}</b></div>
      <div className="quote-row"><span>COBBA Pay / NUCREW Markup</span><b>{audHour(breakdown.markup)} — Zero Markup</b></div>
      <div className="quote-row total"><span>All-Inclusive Hourly Rate (ex GST)</span><b>{audHour(breakdown.exGst)} + GST</b></div>
      <div className="quote-row"><span>GST ({percent(GST_RATE)})</span><b>{audHour(breakdown.gst)}</b></div>
      <div className="quote-row total"><span>All-Inclusive Hourly Rate (incl. GST)</span><b>{audHour(breakdown.incGst)}</b></div>
      {penalty && <p className="setup-copy">Penalty hours use the award loadings on this base hourly rate. The weekly quote covers those hours worked.</p>}
    </section>
  );
}
