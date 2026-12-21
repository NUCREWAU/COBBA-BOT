import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { payWorkerReady, readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Pay overview' };

export default async function PayOverview() {
  await requireMember();
  const state = await readPortalState();
  const awaiting = state.offers.filter((offer) => offer.status === 'awaiting').length;
  const ready = state.payWorkers.filter((worker) => payWorkerReady(worker)).length;
  return (
    <>
      <PageHeader product="pay" title="Pay overview" sub="Payroll-managed workers only. Direct hires stay out of Cobba Pay." />
      <Stats items={[
        { n: state.payWorkers.length, label: 'on payroll', colour: 'var(--pay)' },
        { n: awaiting, label: 'offers to enter', colour: 'var(--orange)' },
        { n: ready, label: 'payroll ready', colour: 'var(--green)' },
        { n: 'AUD $', label: 'invoices in AUD' },
      ]} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Workers on payroll</div>
          {state.payWorkers.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</div>}
          {state.payWorkers.map((worker) => (
            <Link key={worker.id} href="/portal/pay/workers" className="list-row">
              <div className="grow"><b>{worker.name}</b><small>{worker.role} · {worker.site}</small></div>
              <span className={payWorkerReady(worker) ? 'pill green' : 'pill orange'}>{payWorkerReady(worker) ? 'Ready to start · End-to-end complete' : 'Cobba Pay'}</span>
            </Link>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--pay)' }}>Next</div>
          <p style={{ margin: '12px 0 0', color: 'var(--soft)', fontSize: 14, lineHeight: 1.45 }}>When a worker receives a placement in JobAdder (ATS), Astute Payroll automatically sends them an instant link to complete their bank, tax (TFN), and super details online. Ready to start needs Payroll ready and 12% Super conditions activated. Weekly timesheets are submitted every Monday morning by 10:00am AWST.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <Link href="/portal/pay/offers" className="btn primary">Offers to enter</Link>
            <Link href="/portal/pay/timesheets" className="btn ghost">Timesheets</Link>
          </div>
        </section>
      </div>
    </>
  );
}
