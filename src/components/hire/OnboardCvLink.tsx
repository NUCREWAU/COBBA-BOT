'use client';

import { useEffect, useId, useRef, useState } from 'react';

export function OnboardCvLink({ personId, name }: { personId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const fileHref = `/api/portal/onboard/cv?person=${encodeURIComponent(personId)}`;
  const downloadHref = `${fileHref}&download=1`;

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button type="button" className="btn ghost cv-view" onClick={() => setOpen(true)}>View CV</button>
      {open && (
        <div className="modal-back cv-viewer-back" role="presentation" onClick={() => setOpen(false)}>
          <div className="modal cv-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()}>
            <div className="cv-modal-head">
              <div>
                <div className="lab" style={{ color: 'var(--onboard)' }}>CV / Resume</div>
                <h2 id={titleId}>{name}</h2>
                <p>Uploaded with this hire</p>
              </div>
              <button ref={closeRef} type="button" className="btn ghost" onClick={() => setOpen(false)}>Close</button>
            </div>
            <iframe className="cv-frame" title={`${name} CV`} src={fileHref} />
            <div className="cv-modal-actions">
              <a className="btn orange" href={fileHref} target="_blank" rel="noreferrer">Open CV</a>
              <a className="btn ghost" href={downloadHref}>Download CV</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
