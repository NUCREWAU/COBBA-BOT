'use client';

import { useActionState, useState } from 'react';
import { approveOffer, type PayFormState } from '@/lib/hire/pay-actions';

function auDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

export function ApproveOfferForm({ offerId, name, role, startDate, site }: { offerId: string; name: string; role: string; startDate: string; site: string }) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(approveOffer, {});
  const [agree, setAgree] = useState(false);
  return (
    <form action={action} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input type="hidden" name="offerId" value={offerId} />
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <p style={{ margin: 0 }}><b>{name}</b> · {role}</p>
      <p style={{ margin: 0, color: 'var(--soft)' }}>Site: {site}</p>
      <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={auDate(startDate)} /></label>
      <label className="check"><input type="checkbox" name="agreeCharge" value="yes" checked={agree} onChange={(event) => setAgree(event.target.checked)} /> I approve the all-inclusive charge rate per hour + GST</label>
      <button type="submit" className="btn primary" disabled={pending || !agree} style={{ alignSelf: 'flex-start' }}>{pending ? 'Approving…' : 'Approve offer'}</button>
    </form>
  );
}
