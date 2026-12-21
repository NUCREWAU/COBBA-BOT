'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function OverridePdfButton({ personId, itemId }: { personId: string; itemId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File) {
    setBusy(true);
    setError('');
    const body = new FormData();
    body.set('personId', personId);
    body.set('itemId', itemId);
    body.set('file', file);
    const response = await fetch('/api/portal/onboard/override-pdf', { method: 'POST', body });
    const payload = await response.json().catch(() => ({})) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(payload.error || 'The override PDF could not be saved.');
      return;
    }
    router.refresh();
  }

  return (
    <label className="override-btn">
      <span>{busy ? 'Uploading…' : 'Upload / Override PDF'}</span>
      <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void upload(file);
        event.target.value = '';
      }} />
      {error && <small role="alert">{error}</small>}
    </label>
  );
}
