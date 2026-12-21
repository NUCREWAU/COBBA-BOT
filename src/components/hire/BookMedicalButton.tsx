'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function BookMedicalButton({ personId, defaultOpen = false }: { personId: string; defaultOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [providerId] = useState('knight-health');
  const [preferredDate, setPreferredDate] = useState('');
  const [locationNotes, setLocationNotes] = useState('');
  const [testType, setTestType] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    const response = await fetch('/api/portal/onboard/medical-booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personId, providerId, preferredDate, locationNotes, testType }),
    });
    const payload = await response.json().catch(() => ({})) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(payload.error || 'The booking request could not be sent.');
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button type="button" className="btn primary" onClick={() => setOpen(true)}>Book Medical</button>
      {open && (
        <div className="modal-back" role="presentation" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-labelledby="book-medical-title" onClick={(event) => event.stopPropagation()}>
            <div className="lab" style={{ color: 'var(--onboard)' }}>Book Medical</div>
            <h2 id="book-medical-title">Request a medical booking</h2>
            <p>Cobba books the medical. Booking links are in Settings.</p>
            <input type="hidden" name="provider" value={providerId} />
            <label className="fld"><span>Preferred date</span><input value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} placeholder="DD/MM/YYYY" inputMode="numeric" /></label>
            <label className="fld"><span>Location notes</span><input value={locationNotes} onChange={(event) => setLocationNotes(event.target.value)} maxLength={200} placeholder="Clinic suburb or site" /></label>
            <label className="fld"><span>Test type</span><input value={testType} onChange={(event) => setTestType(event.target.value)} maxLength={120} placeholder="Pre-employment medical, Lab DAS" /></label>
            {error && <div className="banner err" role="alert">{error}</div>}
            <div className="choice">
              <button type="button" className="btn primary" disabled={busy || !providerId} onClick={submit}>{busy ? 'Sending…' : 'Request booking'}</button>
              <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
