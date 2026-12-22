'use client';

import { useActionState } from 'react';
import { submitSetupForApproval, type SetupState } from '@/lib/hire/setup-actions';
import { SETUP_STEP_TOTAL } from '@/lib/hire/setup';

export function SubmitApproval() {
  const [state, action, pending] = useActionState(submitSetupForApproval, {} as SetupState);
  return (
    <section className="card pad form-card" id="approval">
      <div className="lab" style={{ color: 'var(--orange)' }}>Submit for approval</div>
      <p className="setup-copy">All {SETUP_STEP_TOTAL} steps are filled. Submit the account so an authorised person at hello@cobbabot.com.au can approve it. The rest of the portal stays locked until then.</p>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      {state.message && <div className="banner ok">{state.message}</div>}
      <form action={action}>
        <button className="btn orange" disabled={pending}>{pending ? 'Submitting…' : 'Submit for approval'}</button>
      </form>
    </section>
  );
}
