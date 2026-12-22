import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { ApproveOfferForm } from '@/components/hire/ApproveOfferForm';
import { fmtDate } from '@/lib/hire/format';
import { readPortalState } from '@/lib/hire/portal-state';
import { PayQuoteSummary } from '@/components/hire/PayQuoteSummary';
import { AwardOverride } from '@/components/hire/AwardOverride';
import { nucrewTeamActor } from '@/lib/hire/team-gate';

export const metadata = { title: 'Pending offers' };

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ approved?: string; submitted?: string; offer?: string }> }) {
  const me = await requireMember();
  const staff = Boolean(await nucrewTeamActor());
  const query = await searchParams;
  if (!staff) {
    return (
      <>
        <PageHeader product="pay" title="Pay overview" sub="Offers go to the COBBA team for approval." />
        <section className="card pad">
          <p>Your offer is with the COBBA team for approval. You do not need to approve it yourself.</p>
          <Link href="/portal/pay" className="btn primary">Back to Pay overview</Link>
        </section>
      </>
    );
  }
  const state = await readPortalState();
  const pending = state.offers.filter((offer) => offer.status === 'awaiting');
  const approved = state.offers.filter((offer) => offer.status === 'approved');
  const current = pending.find((offer) => offer.id === query.offer) ?? pending[0];
  return (
    <>
      <PageHeader product="pay" title="Pending offers" sub="Open a pending offer, check the charge rate, confirm the start date, then approve it for Payroll ready." />
      {query.submitted === '1' && <div className="banner ok" role="status">Offer submitted to Pending. Review the charge rate, then approve.</div>}
      {query.approved === '1' && <div className="banner ok" role="status">Offer approved and moved to Payroll ready.</div>}
      <section className="card">
        <div className="card-h">Pending<small>{pending.length}</small></div>
        {pending.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No pending offers.</div>}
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
            <div>{current.name} · {current.role}<small style={{ display: 'block' }}>{current.site} · {current.rate}</small></div>
            <span className="pill orange">Pending</span>
          </div>
          <div className="pad">
            {current.quote && <PayQuoteSummary quote={current.quote} role={current.role} />}
            {current.quote && <AwardOverride offerId={current.id} value={`${current.quote.awardCheck?.code ?? 'MA000011'}|${current.quote.awardCheck?.classificationId ?? 'l3'}`} />}
            <ApproveOfferForm offerId={current.id} name={current.name} role={current.role} startDate={current.startDate} site={current.site} />
          </div>
        </section>
      )}
      {approved.map((offer) => (
        <section key={offer.id} className="card" style={{ marginTop: 14 }}>
          <div className="card-h">
            <div>{offer.name} · {offer.role}<small style={{ display: 'block' }}>{offer.site} · start {fmtDate(offer.startDate, me.timezone)}</small></div>
            <span className="pill green">Approved</span>
          </div>
        </section>
      ))}
    </>
  );
}
