'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { generateAndSendPayPack, savePayCandidateEmail } from '@/lib/hire/pay-pack-actions';
import { PAY_PACK_KINDS, PAY_PACK_LABELS, type PayMasterMeta, type PayPackKind, type PayPackSend } from '@/lib/hire/pay-pack';

export function PayPackSend({
  workerId,
  workerName,
  email,
  nucrew,
  masters,
  packs,
  checklist,
}: {
  workerId: string;
  workerName: string;
  email: string | null;
  nucrew: string;
  masters: Partial<Record<PayPackKind, PayMasterMeta>>;
  packs: Partial<Record<PayPackKind, PayPackSend>>;
  checklist: Record<PayPackKind, boolean>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const ready = PAY_PACK_KINDS.filter((kind) => masters[kind]).length;

  async function send(kind: PayPackKind | 'pack') {
    setBusy(kind);
    setError('');
    setNote('');
    const form = new FormData();
    form.set('workerId', workerId);
    form.set('kind', kind);
    form.set('nucrew', nucrew);
    const result = await generateAndSendPayPack(form);
    setBusy('');
    if ('error' in result && result.error) {
      setError(result.error);
      return;
    }
    setNote('message' in result && result.message ? result.message : 'E-sign pack sent.');
    router.refresh();
  }

  async function saveEmail(form: FormData) {
    setError('');
    const result = await savePayCandidateEmail(form);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="pay-pack">
      <div className="check-row">
        <div className="grow">
          <b>E-sign pack</b>
          <small>{email ? `Sends to ${email}` : `Add ${workerName}'s email before sending.`} {ready ? `${ready} master${ready === 1 ? '' : 's'} ready.` : 'Upload the master templates first.'}</small>
        </div>
        <button type="button" className="btn orange" disabled={Boolean(busy) || ready === 0} onClick={() => void send('pack')}>
          {busy === 'pack' ? 'Generating…' : 'Generate & Send'}
        </button>
      </div>
      {!email && (
        <form action={saveEmail} className="check-row">
          <input type="hidden" name="workerId" value={workerId} />
          <input type="hidden" name="nucrew" value={nucrew} />
          <label className="fld grow"><span>Candidate email</span><input name="email" type="email" required placeholder="candidate@example.com" /></label>
          <button type="submit" className="btn ghost">Save email</button>
        </form>
      )}
      {PAY_PACK_KINDS.map((kind, index) => {
        const pack = packs[kind];
        const done = checklist[kind] || pack?.status === 'signed';
        const status = done ? 'Signed' : pack?.status === 'sent' ? `Sent to ${pack.to}` : masters[kind] ? 'Ready to generate' : 'Upload the master first';
        return (
          <div key={kind} className="check-row">
            <div className="grow">
              <b>{index + 2}. {PAY_PACK_LABELS[kind]}</b>
              <small>{status}{pack?.token ? <> · <a href={`/pay/sign/${pack.token}`}>Open signing link</a></> : null}</small>
            </div>
            <button type="button" className={done ? 'btn mint' : 'btn ghost'} disabled={Boolean(busy) || !masters[kind]} onClick={() => void send(kind)}>
              {busy === kind ? 'Generating…' : done ? 'Send again' : 'Generate & Send'}
            </button>
          </div>
        );
      })}
      {error && <p className="pad" role="alert">{error}</p>}
      {note && <p className="pad" role="status">{note}</p>}
    </div>
  );
}
