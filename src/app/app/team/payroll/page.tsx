import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { PayMasterBoard } from '@/components/hire/PayMasterBoard';
import { PayPackSend } from '@/components/hire/PayPackSend';
import { fmtDate } from '@/lib/hire/format';
import { setAstuteGate, togglePayStep } from '@/lib/hire/pay-actions';
import { readPayMasters, readPayPacks } from '@/lib/hire/pay-pack-store';
import { astutePayrollUrl, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';
import { DEMO_CUSTOMER_ID } from '@/lib/hire/demo';
import { getMemberOrNull } from '@/lib/hire/session';

export const metadata = { title: 'Payroll queue' };

export default async function TeamPayrollPage() {
  await requireNucrewTeam();
  const me = await getMemberOrNull();
  const customerId = me?.customerId ?? DEMO_CUSTOMER_ID;
  const [state, masters, packs] = await Promise.all([readPortalState(), readPayMasters(customerId), readPayPacks(customerId)]);
  const astuteUrl = astutePayrollUrl();
  return (
    <>
      <h1>Payroll queue</h1>
      <p className="setup-copy">Generate and send the e-sign pack, then tick the manual payroll checks before the worker’s start date.</p>
      <PayMasterBoard nucrew="1" masters={masters} />
      {state.payWorkers.length === 0 && <section className="card pad" style={{ marginTop: 14 }}>No quote-approved workers are waiting on payroll.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        const workerPacks = packs[worker.id] ?? {};
        return (
          <section key={worker.id} className="card" style={{ marginTop: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, 'Australia/Perth')}` : ''}{worker.rate ? ` · ${worker.rate.replace(/^AUD\s*/, '')}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start' : 'Quote approved'}</span>
            </div>
            <div className="check-row">
              <div className="grow">
                <b>1. Placement recorded</b>
                <small>{worker.checklist.placement ? 'Manual check done' : 'Manual check'}</small>
              </div>
              <form action={togglePayStep}>
                <input type="hidden" name="workerId" value={worker.id} />
                <input type="hidden" name="key" value="placement" />
                <button type="submit" className={worker.checklist.placement ? 'btn mint' : 'btn ghost'}>{worker.checklist.placement ? 'Done' : 'Mark done'}</button>
              </form>
            </div>
            <PayPackSend
              workerId={worker.id}
              workerName={worker.name}
              email={worker.email ?? null}
              nucrew="1"
              masters={masters}
              packs={workerPacks}
              checklist={{ letter: worker.checklist.letter, contract: worker.checklist.contract, whs: worker.checklist.whs, atd: worker.checklist.atd }}
            />
            <div className="pad astute-gate">
              <div className="check-row">
                <div className="grow">
                  <b>6. Payroll system ready</b>
                  <small>Astute Payroll setup opens after the worker is placed. Weekly timesheets due Monday 10:00am AWST.</small>
                  <a href={astuteUrl} target="_blank" rel="noopener noreferrer">Open payroll system</a>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="payrollReady" />
                  <button type="submit" className={worker.payrollReady ? 'btn mint' : 'btn ghost'}>{worker.payrollReady ? 'Payroll ready' : 'Mark payroll ready'}</button>
                </form>
              </div>
              <div className="check-row">
                <div className="grow">
                  <b>7. 12% Super conditions activated</b>
                  <small>Ready to start flips on only when payroll ready and 12% Super are both checked.</small>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="super12Active" />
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
