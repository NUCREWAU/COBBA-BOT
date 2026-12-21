import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { ApproveOfferForm } from '@/components/hire/ApproveOfferForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { fmtDate } from '@/lib/hire/format';
import { readPortalState } from '@/lib/hire/portal-state';

export const metadata = { title: 'Offers to enter' };

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ approved?: string }> }) {
  const me = await requireMember();
  const { approved } = await searchParams;
  const state = await readPortalState();
  return (
    <>
      <PageHeader product="pay" title="Offers to enter" sub="Quotes and arrangements. Approving an offer captures the Timesheet Approver and Accounts contacts." />
      {approved === '1' && <div className="banner ok" role="status">Offer approved. Timesheet Approver and Accounts details are saved.</div>}
      {state.offers.length === 0 && <section className="card pad" style={{ color: 'var(--muted)' }}>No offers waiting.</section>}
      {state.offers.map((offer) => (
        <section key={offer.id} className="card" style={{ marginBottom: 14 }}>
          <div className="card-h">
            <div>{offer.name} · {offer.role}<small style={{ display: 'block' }}>{offer.site} · start {fmtDate(offer.startDate, me.timezone)} · {offer.rate} · {offer.roster}</small></div>
            <span className={offer.status === 'approved' ? 'pill green' : 'pill orange'}>{offer.status === 'approved' ? 'Approved' : 'Awaiting approval'}</span>
          </div>
          {offer.status === 'awaiting' ? (
            <div className="pad"><ApproveOfferForm offerId={offer.id} demo={hireDemoEnabled()} /></div>
          ) : (
            <div className="pad" style={{ display: 'grid', gap: 8, fontSize: 14 }}>
              <div><b>Timesheet Approver</b><div style={{ color: 'var(--soft)' }}>{offer.timesheetApprover?.name} · {offer.timesheetApprover?.email} · {offer.timesheetApprover?.mobile}</div></div>
              <div><b>Accounts</b><div style={{ color: 'var(--soft)' }}>{offer.accounts?.name} · {offer.accounts?.email}{offer.accounts?.notes ? ` · ${offer.accounts.notes}` : ''}</div></div>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
