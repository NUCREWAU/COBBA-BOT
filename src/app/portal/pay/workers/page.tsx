import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { fmtDate } from '@/lib/hire/format';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { isNucrewAdmin } from '@/lib/hire/nucrew';
import { paySetupComplete, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Workers on payroll' };

export default async function PayWorkersPage({ searchParams }: { searchParams: Promise<{ nucrew?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const state = await readPortalState();
  if (!paySetupComplete(state.paySetup)) redirect('/portal/pay/company');
  const admin = isNucrewAdmin(me, query.nucrew === '1');
  return (
    <>
      <PageHeader product="pay" title="Workers on payroll" sub="Once a quote is approved, the client’s job is done. Payroll readiness is handled by NUCREW." />
      {hireDemoEnabled() && !admin && <p className="setup-copy"><Link href="/portal/pay/workers?nucrew=1">Open NUCREW admin view</Link></p>}
      {state.payWorkers.length === 0 && <section className="card pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</section>}
      {state.payWorkers.map((worker) => {
        const ready = payWorkerReady(worker);
        return (
          <section key={worker.id} className="card" style={{ marginBottom: 14 }}>
            <div className="card-h">
              <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.startDate ? ` · start ${fmtDate(worker.startDate, me.timezone)}` : ''}</small></div>
              <span className={ready ? 'pill green' : 'pill orange'}>{ready ? 'Ready to start' : 'Quote Approved — Sent to Payroll'}</span>
            </div>
          </section>
        );
      })}
      {admin && (
        <section className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="pill orange">NUCREW ADMIN ONLY</span>
          <p style={{ margin: 0 }}>The internal pre-start checklist is on the NUCREW Internal Payroll Queue.</p>
          <Link href="/portal/pay/queue?nucrew=1" className="btn primary" style={{ alignSelf: 'flex-start' }}>Open payroll queue</Link>
        </section>
      )}
    </>
  );
}
