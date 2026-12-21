'use client';

import { useActionState } from 'react';
import { approveOffer, type PayFormState } from '@/lib/hire/pay-actions';
import { HOURLY_APPROVAL_STATEMENT } from '@/components/hire/HourlyRateBreakdown';

function auDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function ApproveOfferForm({ offerId, name, role, startDate, rate, roster, site, awardLabel }: { offerId: string; name: string; role: string; startDate: string; rate: string; roster: string; site: string; awardLabel?: string }) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(approveOffer, {});
  return (
    <form action={action} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input type="hidden" name="offerId" value={offerId} />
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <div className="lab" style={{ color: 'var(--pay)' }}>Quote breakdown</div>
      <p style={{ margin: 0 }}><b>{name}</b> · {role}</p>
      <p style={{ margin: 0, color: 'var(--soft)' }}>Site: {site}</p>
      <p style={{ margin: 0, color: 'var(--soft)' }}>Pay rate: {rate}</p>
      <p style={{ margin: 0, color: 'var(--soft)' }}>Roster: {roster}</p>
      {awardLabel && <p style={{ margin: 0, color: 'var(--soft)' }}>Modern Award: {awardLabel}</p>}
      <p style={{ margin: 0, color: 'var(--soft)' }}>{HOURLY_APPROVAL_STATEMENT}</p>
      <p style={{ margin: 0, color: 'var(--soft)' }}>Zero markup. The quote covers the pay rate plus statutory on-costs only, charged in AUD. There is no sign-over period and the transfer fee is AUD $0.</p>
      <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={auDate(startDate)} /></label>
      <button type="submit" className="btn primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Approving…' : 'Accept Offer & Approve Quote'}</button>
    </form>
  );
}
