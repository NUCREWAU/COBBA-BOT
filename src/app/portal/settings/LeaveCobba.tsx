'use client';

import { useState } from 'react';

const REASONS = [
  'Roles filled for now',
  'Moved recruitment in-house',
  'Pricing or budget',
  'Missing a feature we needed',
  'Switching to another provider',
  'Other',
] as const;

export function LeaveCobba({ billingEmail, alreadyEnding, periodEndLabel }: { billingEmail: string; alreadyEnding: boolean; periodEndLabel: string | null }) {
  const [open, setOpen] = useState(alreadyEnding);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState(
    alreadyEnding && periodEndLabel
      ? `Your COBBA BOT subscription is set to end on ${periodEndLabel}. You'll keep full access until the end of your current billing period, and no further monthly charges will be made. We've emailed this confirmation to ${billingEmail}. Thank you for your feedback.`
      : '',
  );
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!reason) {
      setError('Choose a reason for leaving.');
      return;
    }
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
    } catch {
      setError('Could not confirm the cancellation.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card pad form-card" id="leave">
      <div className="lab">Leave COBBA BOT</div>
      <p className="setup-copy">You can leave whenever you need to. If you cancel, you keep full access until the end of the billing period you have already paid for. There are no further monthly charges after that.</p>
      {message && <div className="banner ok" role="status">{message}</div>}
      {!message && !open && (
        <button type="button" className="btn ghost" onClick={() => setOpen(true)}>Leave COBBA BOT</button>
      )}
      {!message && open && (
        <form onSubmit={submit} className="setup-stack">
          {error && <div className="banner err" role="alert">{error}</div>}
          <fieldset className="leave-reasons">
            <legend>Why are you leaving?</legend>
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
            <button type="submit" className="btn ghost" disabled={pending}>{pending ? 'Confirming…' : 'Confirm cancellation'}</button>
            <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Keep my subscription</button>
          </div>
        </form>
      )}
    </section>
  );
}
