'use client';

import { useState } from 'react';
import { SignaturePad } from '@/components/hire/SignaturePad';

export function PaySignForm({ token, title }: { token: string; title: string }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    setMessage('');
    const response = await fetch(`/api/pay/sign/${token}`, { method: 'POST', body: form });
    const payload = await response.json().catch(() => ({})) as { error?: string; message?: string };
    setBusy(false);
    if (!response.ok) {
      setError(payload.error || 'The signature could not be saved.');
      return;
    }
    setMessage(payload.message || `${title} signed.`);
    window.location.reload();
  }

  if (message) return <p className="banner ok" role="status">{message}</p>;

  return (
    <form action={submit} className="pay-sign-form">
      <SignaturePad disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="btn orange" disabled={busy}>{busy ? 'Saving signature…' : 'Sign electronically'}</button>
    </form>
  );
}
