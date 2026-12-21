'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { REFERENCE_QUESTIONS, REFERENCE_RATINGS, referenceIsViewable, type ReferenceAttachment, type ReferenceSheet } from '@/lib/hire/reference-checks';

function statusText(attachment: ReferenceAttachment) {
  if (attachment.status === 'done') return `Done${attachment.summary ? ` · ${attachment.summary}` : ''}`;
  if (attachment.status === 'sent') return 'Sent · reminder going out';
  return 'Not yet given';
}

function ViewIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

export type ReferenceBrand = { companyName: string; logoUrl?: string | null; colour?: string | null };

const DEFAULT_BRAND = '#F26B1D';

function brandColour(value: string | null | undefined) {
  return /^#[0-9a-fA-F]{6}$/.test(value ?? '') ? value! : DEFAULT_BRAND;
}

function ReferenceSheetView({ sheet, brand }: { sheet: ReferenceSheet; brand: ReferenceBrand }) {
  const colour = brandColour(brand.colour);
  const company = brand.companyName || 'Company';
  return (
    <article className="ref-sheet" id="reference-check-print">
      <header className="ref-sheet-banner" style={{ borderLeftColor: colour, background: '#0F1215' }}>
        {brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <strong className="ref-sheet-company">{company}</strong>}
        <div>
          <h3>EMPLOYMENT REFERENCE CHECK</h3>
          <p>{company} · Confidential — for recruitment use only</p>
        </div>
      </header>
      <h4>CANDIDATE &amp; REFEREE DETAILS</h4>
      <table className="ref-sheet-details">
        <tbody>
          <tr><th>Candidate Name</th><td>{sheet.candidateName}</td></tr>
          <tr><th>Position Applied For</th><td>{sheet.position}</td></tr>
          <tr><th>Date Completed</th><td>{sheet.completedOn}</td></tr>
          <tr><th>Your full name</th><td>{sheet.refereeName}</td></tr>
          <tr><th>Your position</th><td>{sheet.refereePosition}</td></tr>
          <tr><th>Company</th><td>{sheet.company}</td></tr>
          <tr><th>Contact number</th><td>{sheet.contactNumber}</td></tr>
          <tr><th>Email</th><td>{sheet.email}</td></tr>
          <tr><th>Your relationship to the candidate</th><td>{sheet.relationship}</td></tr>
        </tbody>
      </table>
      <h4>REFERENCE QUESTIONS</h4>
      {REFERENCE_QUESTIONS.map((question, index) => (
        <section key={question.key} className="ref-q">
          <header style={{ background: '#F3F4F5' }}>
            <span style={{ color: colour }}>{index + 1}</span>
            <b>{question.label}</b>
          </header>
          <p>{sheet[question.key] || '—'}</p>
        </section>
      ))}
      <h4>11 · PLEASE RATE THE CANDIDATE (1 = POOR, 5 = EXCELLENT)</h4>
      <table className="ref-sheet-ratings">
        <thead>
          <tr><th>Criterion</th><th>Rating</th></tr>
        </thead>
        <tbody>
          {REFERENCE_RATINGS.map((row) => (
            <tr key={row.key}><td>{row.label}</td><td>{sheet[row.key]} / 5</td></tr>
          ))}
        </tbody>
      </table>
      <section className="ref-q">
        <header style={{ background: '#F3F4F5' }}><span style={{ color: colour }}>12</span><b>Anything else we should know about this candidate?</b></header>
        <p>{sheet.anythingElse || '—'}</p>
      </section>
      <section className="ref-q">
        <header style={{ background: '#F3F4F5' }}><span style={{ color: colour }}>13</span><b>Did the candidate leave on good terms?</b></header>
        <p>{sheet.leftOnGoodTerms || '—'}</p>
      </section>
      <section className="ref-q">
        <header style={{ background: '#F3F4F5' }}><span style={{ color: colour }}>14</span><b>If no, please give a reason (optional)</b></header>
        <p>{sheet.leaveReason || '—'}</p>
      </section>
      <section className="ref-q ref-declare">
        <header style={{ background: '#F3F4F5' }}><span style={{ color: colour }}>15</span><b>Referee declaration</b></header>
        <p>I confirm the information I have provided is true and accurate to the best of my knowledge.</p>
        <p>Confirmation: ☑ I confirm</p>
        <p>Date: {sheet.completedOn}</p>
      </section>
    </article>
  );
}

export function ShortlistReferences({ attachments, brand }: { attachments: ReferenceAttachment[]; brand: ReferenceBrand }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = attachments.find((attachment) => attachment.id === openId) ?? null;
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenId(null);
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div>
      <div className="lab">References</div>
      <div className="ref-list">
        {attachments.map((attachment) => {
          const viewable = referenceIsViewable(attachment);
          const status = statusText(attachment);
          if (!viewable) {
            return (
              <div key={attachment.id} className="ref">
                <span>{attachment.refereeLabel}</span>
                <span style={{ color: 'var(--orange)', fontWeight: 600 }}>{status}</span>
              </div>
            );
          }
          return (
            <button
              key={attachment.id}
              type="button"
              className="ref ref-attach"
              onClick={() => setOpenId(attachment.id)}
            >
              <span className="ref-attach-main">
                <span className="ref-view-icon"><ViewIcon /></span>
                <span>
                  <b>{attachment.refereeLabel}</b>
                  <small>{attachment.fileName || 'Reference check'}</small>
                </span>
              </span>
              <span className="ref-attach-side">
                <span className="ref-view-label">View</span>
                <span style={{ color: attachment.status === 'done' ? 'var(--green)' : 'var(--orange)', fontWeight: 600 }}>{status}</span>
              </span>
            </button>
          );
        })}
      </div>

      {open && (
        <div className="modal-back ref-viewer-back" role="presentation" onClick={() => setOpenId(null)}>
          <div
            className="modal ref-viewer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ref-viewer-head">
              <div>
                <div className="lab" style={{ color: 'var(--hire)' }}>Reference Check Viewer</div>
                <h2 id={titleId}>{open.refereeLabel}</h2>
              </div>
              <button ref={closeRef} type="button" className="btn ghost" onClick={() => setOpenId(null)}>Close</button>
            </div>

            {open.fileUrl ? (
              <div className="ref-file-preview">
                <iframe title={`${open.refereeLabel} reference file`} src={open.fileUrl} />
                <a className="btn orange" href={open.fileUrl} target="_blank" rel="noreferrer" download={open.fileName || undefined}>Open / Download</a>
              </div>
            ) : open.document ? (
              <>
                <ReferenceSheetView sheet={open.document} brand={brand} />
                <button type="button" className="btn orange" onClick={() => window.print()}>Print / Save PDF</button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
