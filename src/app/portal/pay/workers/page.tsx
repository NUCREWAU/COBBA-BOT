import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { setAstuteGate, togglePayStep } from '@/lib/hire/pay-actions';
import { astutePayrollUrl, PAY_STEPS, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Workers on payroll' };

export default async function PayWorkersPage() {
  const me = await requireMember();
  const state = await readPortalState();
  const astuteUrl = astutePayrollUrl();
  return (
    <>
      <PageHeader product="pay" title="Workers on payroll" sub="A JobAdder placement sends the worker an Astute Payroll link. Ready to start needs Payroll ready and 12% Super conditions activated." />
      <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="lab" style={{ color: 'var(--pay)' }}>JobAdder to Astute Payroll</div>
        <p style={{ margin: 0, color: 'var(--soft)', lineHeight: 1.5 }}>When a worker receives a placement in JobAdder (ATS), Astute Payroll automatically sends them an instant link to complete their bank, tax (TFN), and super details online.</p>
        <a href={astuteUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--pay)', wordBreak: 'break-all' }}>{astuteUrl}</a>
        <a href={astuteUrl} className="btn ghost" target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>Open Astute Payroll</a>
      </section>
      {state.payWorkers.length === 0 && <section className="card pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        const done = PAY_STEPS.filter((step) => step.key === 'astute' ? worker.payrollReady && worker.super12Active : worker.checklist[step.key]).length;
        return (
          <section key={worker.id} className="card" style={{ marginBottom: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start · End-to-end complete' : `${done} of ${PAY_STEPS.length}`}</span>
            </div>
            {PAY_STEPS.map((step, index) => (
              <div key={step.key} className="check-row">
                <div className="grow">
                  <b>{index + 1}. {step.label}</b>
                  <small>{step.key === 'jobadder' ? 'Placement in JobAdder (ATS) triggers the Astute Payroll link for bank, tax (TFN), and super' : step.key === 'astute' ? 'Astute Payroll sends the worker the instant link to complete bank, tax (TFN), and super online' : worker.checklist[step.key] ? 'Done' : 'Still to complete'}</small>
                </div>
                {step.key === 'astute' ? (
                  <a href={astuteUrl} className="btn ghost" target="_blank" rel="noopener noreferrer">Open Astute Payroll</a>
                ) : (
                  <form action={togglePayStep}>
                    <input type="hidden" name="workerId" value={worker.id} />
                    <input type="hidden" name="key" value={step.key} />
                    <button type="submit" className={worker.checklist[step.key] ? 'btn mint' : 'btn ghost'}>{worker.checklist[step.key] ? 'Done' : 'Mark done'}</button>
                  </form>
                )}
              </div>
            ))}
            <div className="pad astute-gate">
              <div className="lab" style={{ color: 'var(--pay)' }}>Astute Payroll readiness gate</div>
              <p style={{ margin: '8px 0 0', color: 'var(--soft)', lineHeight: 1.5 }}>Before the worker starts, COBBA BOT verifies both checks in Astute Payroll. Only when both are checked does the worker flip to Ready to start.</p>
              <div className="check-row">
                <div className="grow">
                  <b>Step 1 · Payroll ready</b>
                  <small>Bank, tax, and super completed online via the automated Astute link</small>
                </div>
                <span className={worker.payrollReady ? 'pill green' : 'pill grey'}>{worker.payrollReady ? 'Payroll ready' : 'Not ready'}</span>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="payrollReady" />
                  <button type="submit" className={worker.payrollReady ? 'btn mint' : 'btn ghost'}>{worker.payrollReady ? 'Payroll ready' : 'Mark payroll ready'}</button>
                </form>
              </div>
              <div className="check-row">
                <div className="grow">
                  <b>Step 2 · 12% Super conditions activated</b>
                  <small>12% Super conditions activated in their Astute Payroll profile</small>
                </div>
                <span className={worker.super12Active ? 'pill green' : 'pill grey'}>{worker.super12Active ? 'Active' : 'Not active'}</span>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="super12Active" />
                  <button type="submit" className={worker.super12Active ? 'btn mint' : 'btn ghost'}>{worker.super12Active ? '12% Super active' : 'Mark 12% Super active'}</button>
                </form>
              </div>
              {ready && <p className="pill green" style={{ alignSelf: 'flex-start' }}>Ready to start · End-to-end complete</p>}
            </div>
          </section>
        );
      })}
    </>
  );
}
