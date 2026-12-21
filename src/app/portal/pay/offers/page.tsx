import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { ApproveOfferForm } from '@/components/hire/ApproveOfferForm';
import { fmtDate } from '@/lib/hire/format';
import { paySetupComplete, readPortalState } from '@/lib/hire/portal-state';
import { PayQuoteSummary } from '@/components/hire/PayQuoteSummary';

export const metadata = { title: 'Pending offers' };

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ approved?: string; submitted?: string; offer?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const state = await readPortalState();
  if (!paySetupComplete(state.paySetup)) redirect('/portal/pay/company');
  const pending = state.offers.filter((offer) => offer.status === 'awaiting');
  const approved = state.offers.filter((offer) => offer.status === 'approved');
  const current = pending.find((offer) => offer.id === query.offer) ?? pending[0];
  return (
    <>
      <PageHeader product="pay" title="Pending offers" sub="Step 2. Open a pending candidate, confirm the start date, review the quote, then accept. After approval, the client’s job is done." />
      {query.submitted === '1' && <div className="banner ok" role="status">Quote submitted to Pending. Review the locked terms, then approve the quote.</div>}
      {query.approved === '1' && <div className="banner ok" role="status">Quote Approved — Sent to Payroll. Payroll has been notified at payroll@nucrew.com.au.</div>}
      <section className="card">
        <div className="card-h">Pending<small>{pending.length}</small></div>
        {pending.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No pending quotes.</div>}
        {pending.map((offer) => (
          <Link key={offer.id} href={`/portal/pay/offers?offer=${offer.id}`} className="list-row" aria-current={offer.id === current?.id ? 'page' : undefined}>
            <div className="grow"><b>{offer.name}</b><small>{offer.role} · {offer.site} · start {fmtDate(offer.startDate, me.timezone)}</small></div>
            <span className="pill orange">Pending</span>
          </Link>
        ))}
      </section>
      {current && (
        <section className="card" style={{ marginTop: 14 }}>
          <div className="card-h">
            <div>{current.name} · {current.role}<small style={{ display: 'block' }}>{current.site} · {current.rate} · {current.roster}</small></div>
            <span className="pill orange">Pending</span>
          </div>
          <div className="pad">
            {current.quote && <PayQuoteSummary quote={current.quote} />}
            <ApproveOfferForm offerId={current.id} name={current.name} role={current.role} startDate={current.startDate} rate={current.rate} roster={current.roster} site={current.site} awardLabel={current.quote?.awardLabel} />
          </div>
        </section>
      )}
      {approved.map((offer) => (
        <section key={offer.id} className="card" style={{ marginTop: 14 }}>
          <div className="card-h">
            <div>{offer.name} · {offer.role}<small style={{ display: 'block' }}>{offer.site} · start {fmtDate(offer.startDate, me.timezone)}</small></div>
            <span className="pill green">Quote Approved — Sent to Payroll</span>
          </div>
        </section>
      ))}
    </>
  );
}
