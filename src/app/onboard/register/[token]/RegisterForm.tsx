'use client';

import { useState } from 'react';

export function RegisterForm({ token, items }: { token: string; items: { id: string; title: string; wetInk: boolean; formName: string | null }[] }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    setMessage('');
    const response = await fetch(`/api/onboard/register/${token}`, { method: 'POST', body: form });
    const payload = await response.json().catch(() => ({})) as { error?: string; message?: string };
    setBusy(false);
    if (!response.ok) {
      setError(payload.error || 'The registration form could not be checked.');
      return;
    }
    setMessage(payload.message || 'Registration documents received.');
  }

  return (
    <form action={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {items.map((item) => (
        <label key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>{item.title}{item.wetInk ? ' · Wet-Ink · Download → Complete → Upload' : ''}</span>
          {item.formName && <small>{item.formName}</small>}
          <input name={`file-${item.id}`} type="file" />
          {/fatigue|licence|police|npc|stat dec|medical/i.test(item.title) && (
            <input name={`issued-${item.id}`} placeholder="Issued DD/MM/YYYY" inputMode="numeric" />
          )}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Checking…' : 'Submit registration form'}</button>
    </form>
  );
}
