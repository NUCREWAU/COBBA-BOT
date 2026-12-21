'use client';

import { useActionState } from 'react';
import { approveOffer, type PayFormState } from '@/lib/hire/pay-actions';

export function ApproveOfferForm({ offerId, demo = false }: { offerId: string; demo?: boolean }) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(approveOffer, {});
  return (
    <form action={action} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input type="hidden" name="offerId" value={offerId} />
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <div className="lab" style={{ color: 'var(--pay)' }}>Timesheet Approver</div>
      <div className="grid g3">
        <label className="fld"><span>Name</span><input name="approverName" required maxLength={80} defaultValue={demo ? 'Sam Lee' : undefined} /></label>
        <label className="fld"><span>Email</span><input name="approverEmail" type="email" required maxLength={200} defaultValue={demo ? 'sam.lee@example.com' : undefined} /></label>
        <label className="fld"><span>Mobile</span><input name="approverMobile" required maxLength={40} defaultValue={demo ? '0400 111 222' : undefined} /></label>
      </div>
      <div className="lab" style={{ color: 'var(--pay)' }}>Accounts</div>
      <div className="grid g2">
        <label className="fld"><span>Name</span><input name="accountsName" required maxLength={80} defaultValue={demo ? 'Accounts team' : undefined} /></label>
        <label className="fld"><span>Email</span><input name="accountsEmail" type="email" required maxLength={200} defaultValue={demo ? 'accounts@client-a.example' : undefined} /></label>
      </div>
      <label className="fld"><span>Billing / ABN notes</span><input name="accountsNotes" maxLength={400} defaultValue={demo ? 'ABN 12 345 678 901 · invoices weekly' : undefined} /></label>
      <button type="submit" className="btn primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Approving…' : 'Approve quote'}</button>
    </form>
  );
}
