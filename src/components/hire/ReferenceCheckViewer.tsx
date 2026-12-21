'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { referenceIsViewable, type ReferenceAttachment } from '@/lib/hire/reference-checks';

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

export function ShortlistReferences({ attachments }: { attachments: ReferenceAttachment[] }) {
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
                <article className="ref-doc" id="reference-check-print">
                  <header>
                    <p className="ref-doc-kicker">COBBA BOT · Reference check</p>
                    <h3>Reference Check</h3>
                  </header>
                  <dl>
                    <div><dt>Candidate</dt><dd>{open.document.candidateName}</dd></div>
                    <div><dt>Role</dt><dd>{open.document.role}</dd></div>
                    <div><dt>Referee</dt><dd>{open.document.refereeName}</dd></div>
                    <div><dt>Title and company</dt><dd>{open.document.refereeTitle}</dd></div>
                    <div><dt>Relationship</dt><dd>{open.document.relationship}</dd></div>
                    <div><dt>Employment dates confirmed</dt><dd>{open.document.employmentDates}</dd></div>
                    <div><dt>Verification date</dt><dd>{open.document.verifiedOn}</dd></div>
                  </dl>
                  <h4>Assessment</h4>
                  <ul>
                    {open.document.assessments.map((item) => (
                      <li key={item.label}><b>{item.label}</b><span>{item.value}</span></li>
                    ))}
                  </ul>
                  <h4>Referee notes</h4>
                  <p>{open.document.notes}</p>
                </article>
                <button type="button" className="btn orange" onClick={() => window.print()}>Print / Save PDF</button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
