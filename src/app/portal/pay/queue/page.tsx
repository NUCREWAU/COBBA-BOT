import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { PayMasterBoard } from '@/components/hire/PayMasterBoard';
import { PayPackSend } from '@/components/hire/PayPackSend';
import { fmtDate } from '@/lib/hire/format';
import { setAstuteGate, togglePayStep } from '@/lib/hire/pay-actions';
import { isNucrewAdmin } from '@/lib/hire/nucrew';
import { readPayMasters, readPayPacks } from '@/lib/hire/pay-pack-store';
import { astutePayrollUrl, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'NUCREW Internal Payroll Queue' };

export default async function PayQueuePage({ searchParams }: { searchParams: Promise<{ nucrew?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  if (!isNucrewAdmin(me, query.nucrew === '1')) redirect('/portal/pay/workers');
  const [state, masters, packs] = await Promise.all([readPortalState(), readPayMasters(me.customerId), readPayPacks(me.customerId)]);
  const astuteUrl = astutePayrollUrl();
  const nucrew = query.nucrew === '1' ? '1' : '';
  return (
    <>
      <PageHeader product="pay" title="NUCREW Internal Payroll Queue" sub="Admin only. Generate and send the e-sign pack, then tick the manual payroll checks before the worker’s start date." />
      <span className="pill orange">NUCREW ADMIN ONLY</span>
      <PayMasterBoard nucrew={nucrew || '1'} masters={masters} />
      {state.payWorkers.length === 0 && <section className="card pad" style={{ marginTop: 14, color: 'var(--muted)' }}>No quote-approved workers are waiting on payroll.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        const workerPacks = packs[worker.id] ?? {};
        return (
          <section key={worker.id} className="card" style={{ marginTop: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}{worker.rate ? ` · ${worker.rate}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start' : 'Quote Approved — Sent to Payroll'}</span>
            </div>
            <div className="check-row">
              <div className="grow">
                <b>1. Placement recorded</b>
                <small>{worker.checklist.placement ? 'Manual NUCREW check done' : 'Manual NUCREW admin check'}</small>
              </div>
              <form action={togglePayStep}>
                <input type="hidden" name="workerId" value={worker.id} />
                <input type="hidden" name="key" value="placement" />
                <input type="hidden" name="nucrew" value={nucrew || '1'} />
                <button type="submit" className={worker.checklist.placement ? 'btn mint' : 'btn ghost'}>{worker.checklist.placement ? 'Done' : 'Mark done'}</button>
              </form>
            </div>
            <PayPackSend
              workerId={worker.id}
              workerName={worker.name}
              email={worker.email ?? null}
              nucrew={nucrew || '1'}
              masters={masters}
              packs={workerPacks}
              checklist={{ letter: worker.checklist.letter, contract: worker.checklist.contract, whs: worker.checklist.whs, atd: worker.checklist.atd }}
            />
            <div className="pad astute-gate">
              <div className="check-row">
                <div className="grow">
                  <b>6. Astute Payroll ready</b>
                  <small>Manual NUCREW admin check. Bank, tax and super complete. Weekly timesheets due Monday 10:00am AWST.</small>
                  <a href={astuteUrl} target="_blank" rel="noopener noreferrer">{astuteUrl}</a>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="payrollReady" />
                  <input type="hidden" name="nucrew" value={nucrew || '1'} />
                  <button type="submit" className={worker.payrollReady ? 'btn mint' : 'btn ghost'}>{worker.payrollReady ? 'Payroll ready' : 'Mark payroll ready'}</button>
                </form>
              </div>
              <div className="check-row">
                <div className="grow">
                  <b>7. 12% Super conditions activated</b>
                  <small>Manual NUCREW admin check. Ready to start flips on only when Payroll ready and 12% Super conditions activated are both checked.</small>
                </div>
                <form action={setAstuteGate}>
                  <input type="hidden" name="workerId" value={worker.id} />
                  <input type="hidden" name="gate" value="super12Active" />
                  <input type="hidden" name="nucrew" value={nucrew || '1'} />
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
