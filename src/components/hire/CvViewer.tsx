'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { candidateName } from '@/lib/hire/format';
import { candidateCvHref, type CandidateCv } from '@/lib/hire/cv';

export function ViewCvButton({ candidate }: { candidate: CandidateCv }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn ghost cv-view" onClick={() => setOpen(true)}>View CV</button>
      {open && <CvModal candidate={candidate} onClose={() => setOpen(false)} />}
    </>
  );
}

export function CandidateCvName({ candidate }: { candidate: CandidateCv }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="cv-name" onClick={() => setOpen(true)}>{candidateName(candidate)}</button>
      {open && <CvModal candidate={candidate} onClose={() => setOpen(false)} />}
    </>
  );
}

function CvModal({ candidate, onClose }: { candidate: CandidateCv; onClose: () => void }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const fileHref = candidateCvHref(candidate.id);
  const downloadHref = candidateCvHref(candidate.id, true);
  const name = candidateName(candidate);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="modal-back cv-viewer-back" role="presentation" onClick={onClose}>
      <div className="modal cv-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()}>
        <div className="cv-modal-head">
          <div>
            <div className="lab" style={{ color: 'var(--hire)' }}>CV / Resume</div>
            <h2 id={titleId}>{name}</h2>
            <p>{candidate.headline || candidate.role || 'Candidate CV'}</p>
          </div>
          <button ref={closeRef} type="button" className="btn ghost" onClick={onClose}>Close</button>
        </div>
        <iframe className="cv-frame" title={`${name} CV`} src={fileHref} />
        <div className="cv-modal-actions">
          <a className="btn orange" href={fileHref} target="_blank" rel="noreferrer">Open CV</a>
          <a className="btn ghost" href={downloadHref}>Download CV</a>
        </div>
      </div>
    </div>
  );
}
