'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PAY_PACK_KINDS, PAY_PACK_LABELS, type PayMasterMeta, type PayPackKind } from '@/lib/hire/pay-pack';

const SCAN_STEPS = ['Reading document structure', 'Detecting fillable fields', 'Checking wet-ink signature requirements'];

export function PayMasterBoard({ nucrew, masters }: { nucrew: string; masters: Partial<Record<PayPackKind, PayMasterMeta>> }) {
  const router = useRouter();
  const [scan, setScan] = useState<{ kind: PayPackKind; step: number } | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  async function upload(kind: PayPackKind, file: File) {
    setError('');
    setNote('');
    setScan({ kind, step: 0 });
    const timer = window.setInterval(() => {
      setScan((current) => current ? { ...current, step: Math.min(current.step + 1, SCAN_STEPS.length - 1) } : current);
    }, 700);
    const body = new FormData();
    body.set('kind', kind);
    body.set('nucrew', nucrew);
    body.set('file', file);
    const response = await fetch('/api/portal/pay/master', { method: 'POST', body });
    const payload = await response.json().catch(() => ({})) as { error?: string; fileName?: string; fields?: { label: string }[] };
    window.clearInterval(timer);
    setScan(null);
    if (!response.ok) {
      setError(payload.error || 'The master could not be scanned.');
      return;
    }
    setNote(`${PAY_PACK_LABELS[kind]} scanned. ${payload.fields?.length ?? 0} fields ready for e-sign.`);
    router.refresh();
  }

  return (
    <section className="card" style={{ marginTop: 14 }}>
      <div className="card-h">
        <div>Master e-sign templates<small style={{ display: 'block' }}>Upload once. The same AI field scanner as Cobba Onboard reads each master.</small></div>
        <span className="pill orange">NUCREW ADMIN ONLY</span>
      </div>
      <div className="pay-masters">
        {PAY_PACK_KINDS.map((kind) => {
          const master = masters[kind];
          const scanning = scan?.kind === kind;
          return (
            <label key={kind} className="pay-master">
              <b>{PAY_PACK_LABELS[kind]}</b>
              <small>{scanning ? SCAN_STEPS[scan.step] : master ? `${master.fileName} · ${master.fields.length} fields` : 'Drop a PDF or DOCX master'}</small>
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={Boolean(scan)}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void upload(kind, file);
                }}
              />
            </label>
          );
        })}
      </div>
      {error && <p className="pad" role="alert">{error}</p>}
      {note && <p className="pad" role="status">{note}</p>}
    </section>
  );
}
