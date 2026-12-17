"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Crop = { x: number; y: number; w: number; h: number };
type Edit = { rotation: number; crop: Crop };

const FULL: Edit = { rotation: 0, crop: { x: 0, y: 0, w: 1, h: 1 } };

function asEdit(value: unknown): Edit {
  if (!value || typeof value !== "object") return FULL;
  const row = value as { rotation?: unknown; crop?: { x?: unknown; y?: unknown; w?: unknown; h?: unknown } };
  const crop = row.crop ?? {};
  return {
    rotation: typeof row.rotation === "number" ? row.rotation : 0,
    crop: {
      x: typeof crop.x === "number" ? crop.x : 0,
      y: typeof crop.y === "number" ? crop.y : 0,
      w: typeof crop.w === "number" ? crop.w : 1,
      h: typeof crop.h === "number" ? crop.h : 1,
    },
  };
}

function rotatedSize(width: number, height: number, rotation: number) {
  const rad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  return {
    width: Math.max(1, Math.ceil(width * cos + height * sin)),
    height: Math.max(1, Math.ceil(width * sin + height * cos)),
  };
}

export function PageEditor({ documentId }: { documentId: string }) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<ImageBitmap | null>(null);
  const drag = useRef<{ mode: "move" | "resize"; x: number; y: number; crop: Crop } | null>(null);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(0);
  const [edits, setEdits] = useState<Edit[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const edit = edits[page] ?? FULL;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/documents/${documentId}/edit`)
      .then((response) => response.json())
      .then((payload: { pages?: number; edits?: unknown[] }) => {
        if (cancelled) return;
        const count = payload.pages ?? 0;
        setPages(count);
        setEdits(Array.from({ length: count }, (_, index) => asEdit(payload.edits?.[index])));
      })
      .catch(() => {
        if (!cancelled) setMessage("The crop editor could not be opened.");
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    if (pages < 1) return;
    let cancelled = false;
    fetch(`/api/documents/${documentId}/source/${page}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("missing");
        return createImageBitmap(await response.blob());
      })
      .then((bitmap) => {
        if (cancelled) {
          bitmap.close();
          return;
        }
        imageRef.current?.close();
        imageRef.current = bitmap;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setMessage("The original photo is not available to adjust.");
      });
    return () => {
      cancelled = true;
    };
  }, [documentId, page, pages]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const bitmap = imageRef.current;
    if (!canvas || !bitmap || !ready) return;
    const size = rotatedSize(bitmap.width, bitmap.height, edit.rotation);
    const fit = Math.min(1, 480 / size.width);
    canvas.width = Math.max(1, Math.round(size.width * fit));
    canvas.height = Math.max(1, Math.round(size.height * fit));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((edit.rotation * Math.PI) / 180);
    context.drawImage(bitmap, (-bitmap.width * fit) / 2, (-bitmap.height * fit) / 2, bitmap.width * fit, bitmap.height * fit);
    context.restore();
    const x = edit.crop.x * canvas.width;
    const y = edit.crop.y * canvas.height;
    const w = edit.crop.w * canvas.width;
    const h = edit.crop.h * canvas.height;
    context.fillStyle = "rgba(0, 0, 0, 0.45)";
    context.fillRect(0, 0, canvas.width, y);
    context.fillRect(0, y, x, h);
    context.fillRect(x + w, y, canvas.width - x - w, h);
    context.fillRect(0, y + h, canvas.width, canvas.height - y - h);
    context.strokeStyle = "#f26b1d";
    context.lineWidth = 2;
    context.strokeRect(x, y, w, h);
  }, [edit, ready, page]);

  function update(next: Edit) {
    setEdits((current) => current.map((row, index) => (index === page ? next : row)));
  }

  function pointer(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  }

  async function save() {
    setPending(true);
    setMessage("");
    const response = await fetch(`/api/documents/${documentId}/edit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pages: edits }),
    });
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    setPending(false);
    setMessage(payload?.message ?? (response.ok ? "Saved." : "The file could not be stored."));
    if (response.ok) router.refresh();
  }

  if (pages < 1) return message ? <p className="form-note">{message}</p> : null;
  return (
    <div className="page-editor">
      <p className="form-note">Optional. Cobba Bot already crops each side. Change one only if you need to.</p>
      {pages > 1 ? (
        <label>
          Side
          <select value={page} onChange={(event) => setPage(Number(event.target.value))}>
            {edits.map((_, index) => (
              <option key={index} value={index}>
                {edits.length === 2 ? (index === 0 ? "Front" : "Back") : `Side ${index + 1}`}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <canvas
        ref={canvasRef}
        className="crop-stage"
        onPointerDown={(event) => {
          const point = pointer(event);
          const corner = point.x > edit.crop.x + edit.crop.w - 0.06 && point.y > edit.crop.y + edit.crop.h - 0.06;
          const inside = point.x >= edit.crop.x && point.y >= edit.crop.y && point.x <= edit.crop.x + edit.crop.w && point.y <= edit.crop.y + edit.crop.h;
          if (!inside) return;
          drag.current = { mode: corner ? "resize" : "move", x: point.x, y: point.y, crop: edit.crop };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (!active) return;
          const point = pointer(event);
          const dx = point.x - active.x;
          const dy = point.y - active.y;
          if (active.mode === "move") {
            update({
              ...edit,
              crop: {
                ...active.crop,
                x: Math.min(0.95, Math.max(0, active.crop.x + dx)),
                y: Math.min(0.95, Math.max(0, active.crop.y + dy)),
              },
            });
          } else {
            update({
              ...edit,
              crop: {
                ...active.crop,
                w: Math.min(1 - active.crop.x, Math.max(0.05, active.crop.w + dx)),
                h: Math.min(1 - active.crop.y, Math.max(0.05, active.crop.h + dy)),
              },
            });
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      />
      <div className="row-actions">
        <button type="button" onClick={() => update({ ...edit, rotation: edit.rotation - 90 })}>Rotate left</button>
        <button type="button" onClick={() => update({ ...edit, rotation: edit.rotation + 90 })}>Rotate right</button>
        <button type="button" onClick={() => update({ ...edit, rotation: Math.round((edit.rotation - 0.5) * 2) / 2 })}>Tilt left</button>
        <button type="button" onClick={() => update({ ...edit, rotation: Math.round((edit.rotation + 0.5) * 2) / 2 })}>Tilt right</button>
        <button type="button" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save crop"}</button>
      </div>
      {message ? <p className="form-note">{message}</p> : null}
    </div>
  );
}
