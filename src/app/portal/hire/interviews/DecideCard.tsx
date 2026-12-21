'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { decide } from '@/lib/hire/actions';

/** After the interview the client comes back to the portal and makes the final decision. */
export function DecideCard({ interviewId, name, endedAt }: { interviewId: string; name: string; endedAt: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (d: 'hire' | 'second' | 'not_this_time') => start(async () => { const r = await decide(interviewId, d); router.push(r.next); });
  return (
    <section className="card pad decide" style={{ borderColor: 'var(--orange)' }}>
      <div className="lab" style={{ color: 'var(--orange)' }}>After the interview · your decision</div>
      <div style={{ background: '#111', borderRadius: 10, padding: '10px 12px', marginTop: 10, fontSize: 12.5, color: '#bdbdbd', lineHeight: 1.45 }}>
        🔔 {name}&apos;s interview ended at {endedAt}. Cobba sent you an SMS and email: &quot;How did it go? Make your decision in the portal&quot;.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
        <button type="button" className="btn orange" disabled={pending} onClick={() => go('hire')}><span>Hire</span><small>Offer to e-sign, then Cobba Onboard starts</small></button>
        <button type="button" className="btn ghost" disabled={pending} onClick={() => go('second')}><span>Second interview</span><small>Pick another date and time</small></button>
        <button type="button" className="btn ghost" disabled={pending} onClick={() => go('not_this_time')} style={{ color: '#bdbdbd' }}><span>Not this time</span><small>Cobba lets them know kindly</small></button>
      </div>
    </section>
  );
}
