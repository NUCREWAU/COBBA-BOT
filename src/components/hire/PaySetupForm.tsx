'use client';

import { useActionState } from 'react';
import { savePaySetup, type PayFormState } from '@/lib/hire/pay-actions';

export function PaySetupForm(props: {
  billingEmail: string;
  approver1?: { name: string; email: string; mobile: string; position?: string } | null;
  approver2?: { name: string; email: string; mobile: string; position?: string } | null;
  demo?: boolean;
}) {
  const [state, action, pending] = useActionState<PayFormState, FormData>(savePaySetup, {});
  return (
    <form action={action} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      {state.ok && <div className="banner ok">Company and billing details confirmed. Pending offers are unlocked.</div>}
      <div className="lab" style={{ color: 'var(--pay)' }}>Timesheet Approver 1</div>
      <div className="grid g4">
        <label className="fld"><span>Full name</span><input name="approver1Name" required defaultValue={props.approver1?.name || (props.demo ? 'Sam Lee' : '')} /></label>
        <label className="fld"><span>Position</span><input name="approver1Position" required defaultValue={props.approver1?.position || (props.demo ? 'Hiring Manager' : '')} /></label>
        <label className="fld"><span>Email</span><input name="approver1Email" type="email" required defaultValue={props.approver1?.email || (props.demo ? 'sam.lee@example.com' : '')} /></label>
        <label className="fld"><span>Mobile</span><input name="approver1Mobile" required defaultValue={props.approver1?.mobile || (props.demo ? '0400 111 222' : '')} /></label>
      </div>
      <div className="lab" style={{ color: 'var(--pay)' }}>Timesheet Approver 2</div>
      <div className="grid g4">
        <label className="fld"><span>Full name</span><input name="approver2Name" required defaultValue={props.approver2?.name || (props.demo ? 'Alex Chen' : '')} /></label>
        <label className="fld"><span>Position</span><input name="approver2Position" required defaultValue={props.approver2?.position || (props.demo ? 'Mobilisation Contact' : '')} /></label>
        <label className="fld"><span>Email</span><input name="approver2Email" type="email" required defaultValue={props.approver2?.email || (props.demo ? 'alex.chen@example.com' : '')} /></label>
        <label className="fld"><span>Mobile</span><input name="approver2Mobile" required defaultValue={props.approver2?.mobile || (props.demo ? '0400 333 444' : '')} /></label>
      </div>
      <label className="fld"><span>Billing & Accounts email</span><input name="billingEmail" type="email" required defaultValue={props.billingEmail} /></label>
      <button className="btn primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Saving…' : 'Confirm company and billing'}</button>
    </form>
  );
}
