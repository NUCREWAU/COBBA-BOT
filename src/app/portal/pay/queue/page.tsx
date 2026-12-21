import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { setAstuteGate, togglePayStep } from '@/lib/hire/pay-actions';
import { isNucrewAdmin } from '@/lib/hire/nucrew';
import { astutePayrollUrl, PAY_STEPS, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'NUCREW Internal Payroll Queue' };

export default async function PayQueuePage({ searchParams }: { searchParams: Promise<{ nucrew?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  if (!isNucrewAdmin(me, query.nucrew === '1')) redirect('/portal/pay/workers');
  const state = await readPortalState();
  const astuteUrl = astutePayrollUrl();
  const nucrew = query.nucrew === '1' ? '1' : '';
  return (
    <>
      <PageHeader product="pay" title="NUCREW Internal Payroll Queue" sub="Admin only. Tick the pre-start checklist before the worker’s start date." />
      <span className="pill orange">NUCREW ADMIN ONLY</span>
      {state.payWorkers.length === 0 && <section className="card pad" style={{ marginTop: 14, color: 'var(--muted)' }}>No quote-approved workers are waiting on payroll.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        return (
          <section key={worker.id} className="card" style={{ marginTop: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start' : 'Quote Approved — Sent to Payroll'}</span>
            </div>
            {PAY_STEPS.filter((step) => step.key !== 'astute').map((step, index) => (
              <div key={step.key} className="check-row">
                <div className="grow">
                  <b>{index + 1}. {step.label === 'JobAdder placement' ? 'JobAdder placement' : step.label === 'Letter of offer' ? 'Letter of offer' : step.label === 'Employment contract' ? 'Employment contract' : step.label === 'WHS induction' ? 'WHS induction' : 'Authority to deduct form'}</b>
                  <small>{worker.checklist[step.key] ? 'Done' : 'Still to complete'}</small>
                </div>
                <form action={togglePayStep}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="key" value={step.key} />
                  <input type="hidden" name="nucrew" value={nucrew} />
                  <button type="submit" className={worker.checklist[step.key] ? 'btn mint' : 'btn ghost'}>{worker.checklist[step.key] ? 'Done' : 'Mark done'}</button>
                </form>
              </div>
            ))}
            <div className="pad astute-gate">
              <div className="check-row">
                <div className="grow">
                  <b>6. Astute Payroll link</b>
                  <small>Payroll ready: bank, tax and super complete. Weekly timesheets due Monday 10:00am AWST.</small>
                  <a href={astuteUrl} target="_blank" rel="noopener noreferrer">{astuteUrl}</a>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="payrollReady" />
                  <input type="hidden" name="nucrew" value={nucrew} />
                  <button type="submit" className={worker.payrollReady ? 'btn mint' : 'btn ghost'}>{worker.payrollReady ? 'Payroll ready' : 'Mark payroll ready'}</button>
                </form>
              </div>
              <div className="check-row">
                <div className="grow">
                  <b>7. 12% Super conditions activated</b>
                  <small>Ready to start flips on only when Payroll ready and 12% Super conditions activated are both checked.</small>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="super12Active" />
                  <input type="hidden" name="nucrew" value={nucrew} />
                  <button type="submit" className={worker.super12Active ? 'btn mint' : 'btn ghost'}>{worker.super12Active ? '12% Super active' : 'Mark 12% Super active'}</button>
                </form>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
