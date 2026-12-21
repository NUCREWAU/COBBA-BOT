import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Payroll ready' };

export default async function PayWorkersPage() {
  const me = await requireMember();
  const state = await readPortalState();
  return (
    <>
      <PageHeader product="pay" title="Payroll ready" sub="Once a quote is approved, your job is done. Payroll readiness is handled for you." />
      {state.payWorkers.length === 0 && <section className="card pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        return (
          <section key={worker.id} className="card" style={{ marginBottom: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}{worker.rate ? ` · ${worker.rate.replace(/^AUD\s*/, '')}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start' : 'Quote approved'}</span>
            </div>
          </section>
        );
      })}
    </>
  );
}
