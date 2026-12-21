import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { paySetupComplete, payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Pay overview' };

export default async function PayOverview() {
  await requireMember();
  const state = await readPortalState();
  const awaiting = state.offers.filter((offer) => offer.status === 'awaiting').length;
  const ready = state.payWorkers.filter((worker) => payWorkerReady(worker)).length;
  const step1 = paySetupComplete(state.paySetup);
  return (
    <>
      <PageHeader product="pay" title="Pay overview" sub="Payroll-managed workers only. Direct hires stay out of Cobba Pay." />
      <Stats items={[
        { n: state.payWorkers.length, label: 'on payroll', colour: 'var(--pay)' },
        { n: awaiting, label: 'pending offers', colour: 'var(--orange)' },
        { n: ready, label: 'ready to start', colour: 'var(--green)' },
        { n: step1 ? 'Step 1' : 'To do', label: 'company & billing', colour: step1 ? 'var(--green)' : 'var(--orange)' },
      ]} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Workers on payroll</div>
          {state.payWorkers.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</div>}
          {state.payWorkers.map((worker) => (
            <Link key={worker.id} href="/portal/pay/workers" className="list-row">
              <div className="grow"><b>{worker.name}</b><small>{worker.role} · {worker.site}</small></div>
              <span className={payWorkerReady(worker) ? 'pill green' : 'pill orange'}>{payWorkerReady(worker) ? 'Ready to start' : 'Quote Approved — Sent to Payroll'}</span>
            </Link>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--pay)' }}>Next</div>
          <p style={{ margin: '12px 0 0', color: 'var(--soft)', fontSize: 14, lineHeight: 1.45 }}>Confirm company and billing first, then approve pending quotes. Once a quote is approved, the client’s job is done. Weekly invoices go to the Billing & Accounts email every Wednesday, on 7-day terms.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <Link href="/portal/pay/company" className="btn primary">Company & billing</Link>
            <Link href={step1 ? '/portal/pay/offers' : '/portal/pay/company'} className="btn ghost">Pending offers</Link>
          </div>
          {hireDemoEnabled() && <p className="setup-copy" style={{ marginTop: 12 }}><Link href="/portal/pay/queue?nucrew=1">NUCREW admin view</Link></p>}
        </section>
      </div>
    </>
  );
}
