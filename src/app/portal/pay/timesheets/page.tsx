import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const instant = false;
export const metadata = { title: 'Timesheets' };

export default async function TimesheetsPage() {
  const me = await requireMember();
  const state = await readPortalState();
  const workers = state.payWorkers.filter((worker) => payWorkerReady(worker));
  return (
    <>
      <PageHeader product="pay" title="Timesheets" sub="Weekly timesheets for workers who are Ready to start. Invoices go out every Wednesday." />
      {workers.length === 0 && <section className="card pad" style={{ color: 'var(--muted)' }}>No worker is Ready to start yet. Timesheets open once payroll is ready.</section>}
      {workers.map((worker) => (
        <section key={worker.id} className="card" style={{ marginBottom: 14 }}>
          <div className="card-h">
            <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}</small></div>
            <span className="pill green">Ready to start</span>
          </div>
          <div className="pad">
            <p className="setup-copy">Timesheets for this worker are collected each week. You do not need to approve a weekly estimate.</p>
          </div>
        </section>
      ))}
    </>
  );
}
