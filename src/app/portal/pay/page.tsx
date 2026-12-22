import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { payWorkerReady, readPortalState } from '@/lib/hire/portal-state';
import { getCustomer } from '@/lib/hire/data';
import { isAccountApproved } from '@/lib/hire/setup';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { nucrewTeamActor } from '@/lib/hire/team-gate';

export const metadata = { title: 'Pay overview' };

export default async function PayOverview({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const [state, customer] = await Promise.all([readPortalState(), getCustomer(me.customerId)]);
  const staff = Boolean(await nucrewTeamActor());
  const approved = hireDemoEnabled() || Boolean(customer && isAccountApproved(customer));
  const awaiting = state.offers.filter((offer) => offer.status === 'awaiting').length;
  const ready = state.payWorkers.filter((worker) => payWorkerReady(worker)).length;
  return (
    <>
      <PageHeader product="pay" title="Pay overview" sub={staff ? 'Enter an offer for a worker who is Ready to start. Pending offers wait for COBBA approval.' : 'Enter an offer for a worker who is Ready to start. The COBBA team then approves it.'} action={{ label: 'Enter offer', href: '/portal/pay/offer' }} />
      {query.submitted === '1' && <div className="banner ok" role="status">Offer sent to the COBBA team for approval.</div>}
      <Stats items={[
        { n: state.payWorkers.length, label: 'on payroll', colour: 'var(--pay)' },
        { n: awaiting, label: staff ? 'pending offers' : 'with COBBA team', colour: 'var(--orange)' },
        { n: ready, label: 'ready to start', colour: 'var(--green)' },
        { n: approved ? 'Approved' : 'Pending', label: 'account', colour: approved ? 'var(--green)' : 'var(--orange)' },
      ]} />
      <div className="cols">
        <section className="card c2">
          <div className="card-h">Workers on payroll</div>
          {state.payWorkers.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No payroll-managed workers yet.</div>}
          {state.payWorkers.map((worker) => (
            <Link key={worker.id} href={staff ? '/portal/pay/workers' : '/portal/pay'} className="list-row">
              <div className="grow"><b>{worker.name}</b><small>{worker.role} · {worker.site}</small></div>
              <span className={payWorkerReady(worker) ? 'pill green' : 'pill orange'}>{payWorkerReady(worker) ? 'Ready to start' : 'Quote approved'}</span>
            </Link>
          ))}
        </section>
        <section className="card c1 pad">
          <div className="lab" style={{ color: 'var(--pay)' }}>Next</div>
          <p style={{ margin: '12px 0 0', color: 'var(--soft)', fontSize: 14, lineHeight: 1.45 }}>{staff ? 'Customer set-up approval unlocks Cobba Pay. Review pending offers, then approve them into Payroll ready.' : 'Customer set-up approval unlocks Cobba Pay. Enter an offer and the COBBA team will approve it.'}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <Link href="/portal/pay/offer" className="btn primary">Enter offer</Link>
            {staff && <Link href="/portal/pay/offers" className="btn ghost">Pending offers</Link>}
          </div>
        </section>
      </div>
    </>
  );
}
