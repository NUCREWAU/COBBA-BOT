'use client';

import { useRef, useState } from 'react';

function canvasPng(canvas: HTMLCanvasElement | null) {
  if (!canvas) return '';
  const blank = document.createElement('canvas');
  blank.width = canvas.width;
  blank.height = canvas.height;
  if (canvas.toDataURL() === blank.toDataURL()) return '';
  return canvas.toDataURL('image/png');
}

export function SignaturePad({ disabled }: { disabled?: boolean }) {
  const [mode, setMode] = useState<'typed' | 'drawn'>('typed');
  const [typed, setTyped] = useState('');
  const drawRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [drawn, setDrawn] = useState('');

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = drawRef.current;
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  }

  return (
    <div className="sign-block">
      <input type="hidden" name="signatureKind" value={mode} />
      <input type="hidden" name="signatureText" value={typed} />
      <input type="hidden" name="signaturePng" value={mode === 'drawn' ? drawn : ''} />
      <div className="setup-actions">
        <button type="button" className={mode === 'typed' ? 'btn orange' : 'btn ghost'} onClick={() => setMode('typed')} disabled={disabled}>Type signature</button>
        <button type="button" className={mode === 'drawn' ? 'btn orange' : 'btn ghost'} onClick={() => setMode('drawn')} disabled={disabled}>Draw signature</button>
      </div>
      {mode === 'typed' ? (
        <label className="fld"><span>Typed signature</span><input value={typed} onChange={(event) => setTyped(event.target.value)} disabled={disabled} autoComplete="name" /></label>
      ) : (
        <div className="fld">
          <span>Draw signature</span>
          <canvas
            ref={drawRef}
            className="setup-sign-canvas"
            width={640}
            height={160}
            aria-label="Draw your signature"
            onPointerDown={(event) => {
              const canvas = drawRef.current;
              const ctx = canvas?.getContext('2d');
              const start = point(event);
              if (!canvas || !ctx || !start || disabled) return;
              drawing.current = true;
              canvas.setPointerCapture(event.pointerId);
              ctx.strokeStyle = '#f5f5f5';
              ctx.lineWidth = 2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(start.x, start.y);
            }}
            onPointerMove={(event) => {
              if (!drawing.current) return;
              const ctx = drawRef.current?.getContext('2d');
              const next = point(event);
              if (!ctx || !next) return;
              ctx.lineTo(next.x, next.y);
              ctx.stroke();
            }}
            onPointerUp={() => {
              drawing.current = false;
              setDrawn(canvasPng(drawRef.current));
            }}
          />
          <button type="button" className="btn ghost" disabled={disabled} onClick={() => {
            const canvas = drawRef.current;
            const ctx = canvas?.getContext('2d');
            if (!canvas || !ctx) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            setDrawn('');
          }}>Clear signature</button>
        </div>
      )}
    </div>
  );
}
