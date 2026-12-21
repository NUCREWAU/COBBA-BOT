'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const REASONS = [
  'Roles filled for now',
  'Moved recruitment in-house',
  'Pricing or budget',
  'Missing a feature we needed',
  'Switching to another provider',
  'Other',
] as const;

type Step = 'closed' | 'reason' | 'offer' | 'notice';

export function LeaveCobba({
  billingEmail,
  alreadyEnding,
  planLabel,
  standardMonthlyExGst,
  discountedMonthlyExGst,
  effectiveFromLabel,
  finalBillingLabel,
  accessEndLabel,
  retentionActive,
  retentionSummary,
}: {
  billingEmail: string;
  alreadyEnding: boolean;
  planLabel: string;
  standardMonthlyExGst: number;
  discountedMonthlyExGst: number;
  effectiveFromLabel: string;
  finalBillingLabel: string;
  accessEndLabel: string;
  retentionActive: boolean;
  retentionSummary: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('closed');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState(
    alreadyEnding
      ? `Your 4 weeks’ notice is confirmed. Final billing date: ${finalBillingLabel} AWST. Access end date: ${accessEndLabel} AWST. You keep full access until then. We've emailed this confirmation to ${billingEmail}.`
      : '',
  );
  const [pending, setPending] = useState(false);
  const [stayed, setStayed] = useState(retentionSummary);

  function money(amount: number) {
    return `$${amount.toLocaleString('en-AU')}`;
  }

  async function stay() {
    setPending(true);
    setError('');
    try {
      const res = await fetch('/api/billing/retention', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, feedback }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok || !data.message) {
        setError(data.error || 'The 20% retention rate could not be applied.');
        return;
      }
      setStayed(data.message);
      setMessage('');
      setStep('closed');
      router.refresh();
    } catch {
      setError('The 20% retention rate could not be applied.');
    } finally {
      setPending(false);
    }
  }

  async function cancel() {
    setPending(true);
    setError('');
    try {
      const res = await fetch('/api/billing/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, feedback }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok || !data.message) {
        setError(data.error || 'Could not confirm the cancellation.');
        return;
      }
      setMessage(data.message);
      setStep('closed');
      router.refresh();
    } catch {
      setError('Could not confirm the cancellation.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card pad form-card" id="leave">
      <div className="lab">Leave COBBA BOT</div>
      <p className="setup-copy">You can leave with 4 weeks’ notice. Before anything is final, we’ll show a stay offer. If you continue, we’ll confirm the final billing date and the access end date.</p>
      {stayed && <div className="banner ok" role="status">{stayed}</div>}
      {message && <div className="banner ok" role="status">{message}</div>}
      {!message && step === 'closed' && (
        <button type="button" className="btn ghost" onClick={() => { setError(''); setStep('reason'); }}>Leave COBBA BOT</button>
      )}
      {!message && step === 'reason' && (
        <form className="setup-stack" onSubmit={(event) => {
          event.preventDefault();
          if (!reason) {
            setError('Choose a reason for leaving.');
            return;
          }
          setError('');
          setStep(retentionActive ? 'notice' : 'offer');
        }}>
          <h2 className="leave-title">We're so sad to see you go</h2>
          <p className="setup-copy">Tell us why you’re leaving. Your note helps us look after the next crew better.</p>
          {error && <div className="banner err" role="alert">{error}</div>}
          <fieldset className="leave-reasons">
            <legend>Reason for leaving</legend>
            {REASONS.map((item) => (
              <label key={item} className="check">
                <input type="radio" name="reason" value={item} checked={reason === item} onChange={() => setReason(item)} />
                {item}
              </label>
            ))}
          </fieldset>
          <label className="fld">
            <span>Anything we could have done better? Your feedback genuinely helps us improve COBBA BOT.</span>
            <textarea name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Optional" />
          </label>
          <div className="setup-actions">
            <button type="submit" className="btn orange">Continue</button>
            <button type="button" className="btn ghost" onClick={() => setStep('closed')}>Keep my subscription</button>
          </div>
        </form>
      )}
      {!message && step === 'offer' && (
        <div className="save-offer">
          <span className="pill orange">20% Off Retention Save Offer</span>
          <h2 className="leave-title">Stay, and we’ll drop {planLabel} by 20% from today</h2>
          <p className="setup-copy">
            {planLabel} moves from <b>{money(standardMonthlyExGst)}</b> to <b>{money(discountedMonthlyExGst)} per 4 weeks</b> plus GST, effective from {effectiveFromLabel} AWST.
          </p>
          <p className="save-figure">{money(standardMonthlyExGst)} → {money(discountedMonthlyExGst)} per 4 weeks</p>
          {error && <div className="banner err" role="alert">{error}</div>}
          <div className="setup-actions">
            <button type="button" className="btn orange" disabled={pending} onClick={() => void stay()}>{pending ? 'Applying…' : 'Approve 20% Off & Stay'}</button>
            <button type="button" className="btn ghost" disabled={pending} onClick={() => { setError(''); setStep('notice'); }}>No thanks, continue cancellation</button>
          </div>
        </div>
      )}
      {!message && step === 'notice' && (
        <div className="setup-stack">
          <h2 className="leave-title">4 weeks’ notice</h2>
          <p className="setup-copy">If you continue, notice starts today. These dates are AWST.</p>
          <div className="notice-dates">
            <div><span>Final billing date</span><b>{finalBillingLabel}</b></div>
            <div><span>Access end date</span><b>{accessEndLabel}</b></div>
          </div>
          {error && <div className="banner err" role="alert">{error}</div>}
          <div className="setup-actions">
            <button type="button" className="btn ghost" disabled={pending} onClick={() => void cancel()}>{pending ? 'Confirming…' : 'Confirm cancellation'}</button>
            {!retentionActive && <button type="button" className="btn orange" disabled={pending} onClick={() => setStep('offer')}>Back to the 20% offer</button>}
          </div>
        </div>
      )}
    </section>
  );
}
