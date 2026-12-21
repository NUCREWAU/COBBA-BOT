'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { activatePayrollTemplate, generateWorkerPayroll, setPayrollAdminGate } from '@/lib/hire/pay-pack-actions';
import { PAYROLL_DOC_KINDS, PAYROLL_DOC_LABELS, PAYROLL_PULL_FIELDS, type PayMasterMeta, type PayPackSend, type PayrollDocKind } from '@/lib/hire/pay-pack';
import type { AwardAssessment } from '@/lib/pay/modern-awards';

export type PayrollWorkerCard = {
  id: string;
  name: string;
  role: string;
  site: string;
  start: string;
  rate: string;
  placementConfirmed: boolean;
  astuteReady: boolean;
  ready: boolean;
  award: AwardAssessment | null;
};

function docStatus(pack: PayPackSend | undefined) {
  if (pack?.status === 'signed') return 'Signed & emailed to hello@cobbabot.com.au';
  if (pack?.status === 'sent') return 'Sent for e-sign';
  return 'Not sent';
}

export function PayrollReadyBoard(props: {
  workers: PayrollWorkerCard[];
  masters: Partial<Record<PayrollDocKind, PayMasterMeta>>;
  packs: Record<string, Partial<Record<PayrollDocKind, PayPackSend>>>;
}) {
  const router = useRouter();
  const [scan, setScan] = useState<{ kind: PayrollDocKind; note: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  async function upload(kind: PayrollDocKind, file: File) {
    setError('');
    setScan({ kind, note: 'Reading the document and detecting fields…' });
    const body = new FormData();
    body.set('kind', kind);
    body.set('file', file);
    const response = await fetch('/api/portal/pay/candidate-template', { method: 'POST', body });
    const payload = await response.json().catch(() => ({})) as { error?: string; fields?: { label: string; detected?: boolean }[] };
    if (!response.ok) {
      setScan(null);
      setError(payload.error || 'The document could not be scanned.');
      return;
    }
    const found = payload.fields?.filter((field) => field.detected).map((field) => field.label).join(', ');
    setScan({ kind, note: found ? `Detected ${found}. Save to activate this template.` : 'No labels were detected. The standard fields are still inserted. Save to activate.' });
    router.refresh();
  }

  async function save(kind: PayrollDocKind) {
    setError('');
    const form = new FormData();
    form.set('kind', kind);
    const result = await activatePayrollTemplate(form);
    if ('error' in result && result.error) {
      setError(result.error);
      return;
    }
    setScan(null);
    router.refresh();
  }

  async function generate(workerId: string) {
    setError('');
    setBusy(workerId);
    const form = new FormData();
    form.set('workerId', workerId);
    const result = await generateWorkerPayroll(form);
    setBusy('');
    if ('error' in result) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  async function toggle(workerId: string, gate: 'placementConfirmed' | 'astuteReady') {
    const form = new FormData();
    form.set('workerId', workerId);
    form.set('gate', gate);
    await setPayrollAdminGate(form);
    router.refresh();
  }

  return (
    <div className="payroll-ready">
      <section className="card">
        <div className="card-h">
          <div>Candidate e-sign documents<small style={{ display: 'block' }}>Drop a PDF or DOCX. The field scanner inserts the auto-pull fields, then Save activates the template.</small></div>
          <span className="pill orange">NUCREW ADMIN ONLY</span>
        </div>
        <ul className="doc-builder">
          {PAYROLL_DOC_KINDS.map((kind) => {
            const master = props.masters[kind];
            const active = master?.active !== false && Boolean(master);
            return (
              <li key={kind} className="doc-builder-row">
                <div>
                  <b>{PAYROLL_DOC_LABELS[kind]}</b>
                  <small>{scan?.kind === kind ? scan.note : master ? `${master.fileName} · ${active ? 'Active template' : 'Scanned — save to activate'}` : 'Drop a PDF or DOCX'}</small>
                  <div className="field-pills">
                    {PAYROLL_PULL_FIELDS.map((field) => {
                      const detected = master?.fields.some((row) => row.id === field.id && row.detected !== false);
                      return <span key={field.id} className={detected ? 'pill green' : 'pill'}>{field.id}</span>;
                    })}
                  </div>
                </div>
                <div className="doc-builder-actions">
                  <label className="btn ghost">
                    Drop / replace
                    <input
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void upload(kind, file);
                      }}
                    />
                  </label>
                  <button type="button" className="btn mint" onClick={() => void save(kind)} disabled={!master}>Save</button>
                </div>
              </li>
            );
          })}
        </ul>
        {error && <p className="pad" role="alert">{error}</p>}
      </section>

      {props.workers.map((worker) => (
        <section key={worker.id} className="card" style={{ marginTop: 14 }}>
          <div className="card-h">
            <div>{worker.name}<small style={{ display: 'block' }}>{worker.role} · {worker.site}{worker.start ? ` · start ${worker.start}` : ''}{worker.rate ? ` · ${worker.rate}` : ''}</small></div>
            <span className={worker.ready ? 'pill green' : 'pill orange'}>{worker.ready ? 'Payroll ready ✓' : 'Awaiting docs'}</span>
          </div>
          {worker.award && (
            <div className={worker.award.status === 'above' ? 'award-check ok' : 'award-check bad'}>
              <b>{worker.award.signedOff ? '✓ Above Modern Award · NUCREW signed off' : worker.award.status === 'above' ? '✓ Above Modern Award (pending NUCREW sign-off)' : '⚠ Below Modern Award minimum — review required'}</b>
              <p>{worker.award.shortName} ({worker.award.code}) · {worker.award.classification}</p>
              <a href={worker.award.url} target="_blank" rel="noopener noreferrer">View award ↗</a>
            </div>
          )}
          <ul className="doc-status">
            {PAYROLL_DOC_KINDS.map((kind) => (
              <li key={kind}>
                <b>{PAYROLL_DOC_LABELS[kind]}</b>
                <span>{docStatus(props.packs[worker.id]?.[kind])}</span>
              </li>
            ))}
          </ul>
          <div className="pad payroll-actions">
            <button type="button" className="btn mint" disabled={busy === worker.id} onClick={() => void generate(worker.id)}>{busy === worker.id ? 'Generating…' : 'Generate'}</button>
            <label className="check">
              <input type="checkbox" checked={worker.placementConfirmed} onChange={() => void toggle(worker.id, 'placementConfirmed')} />
              Placement — JobAdder confirmed
            </label>
            <label className="check">
              <input type="checkbox" checked={worker.astuteReady} onChange={() => void toggle(worker.id, 'astuteReady')} />
              Astute Payroll ready (12% Super added)
            </label>
          </div>
        </section>
      ))}
    </div>
  );
}
