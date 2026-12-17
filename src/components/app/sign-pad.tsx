"use client";

import { useRef, useState } from "react";
import { CONSENT_TEXT, type SignField, type SignPage } from "@/lib/signing/types";

type Document = {
  itemId: string;
  title: string;
  pages: SignPage[];
  fields: SignField[];
  known: Record<string, string>;
};

function canvasPng(canvas: HTMLCanvasElement | null) {
  if (!canvas) return "";
  const blank = document.createElement("canvas");
  blank.width = canvas.width;
  blank.height = canvas.height;
  if (canvas.toDataURL() === blank.toDataURL()) return "";
  return canvas.toDataURL("image/png");
}

export function SignPad({ token, documents }: { token: string; documents: Document[] }) {
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typed, setTyped] = useState("");
  const [initials, setInitials] = useState("");
  const [values, setValues] = useState<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    for (const doc of documents) {
      for (const field of doc.fields) {
        if (field.kind === "signature" || field.kind === "initials" || field.kind === "checkbox") continue;
        next[field.id] = field.map ? doc.known[field.map] ?? "" : "";
      }
    }
    return next;
  });
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const drawRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  function drawStart(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = drawRef.current;
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawing.current = true;
    ctx.strokeStyle = "#14120f";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(((event.clientX - box.left) / box.width) * canvas.width, ((event.clientY - box.top) / box.height) * canvas.height);
    canvas.setPointerCapture(event.pointerId);
  }

  function drawMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const canvas = drawRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const box = canvas.getBoundingClientRect();
    ctx.lineTo(((event.clientX - box.left) / box.width) * canvas.width, ((event.clientY - box.top) / box.height) * canvas.height);
    ctx.stroke();
  }

  async function submit(itemId: string) {
    setPending(true);
    setMessage("");
    const body = new FormData();
    body.set("itemId", itemId);
    body.set("consent", consent ? "yes" : "");
    body.set("signatureText", typed);
    body.set("initialsText", initials);
    body.set("signaturePng", mode === "draw" ? canvasPng(drawRef.current) : "");
    const payload = { ...values };
    for (const [key, on] of Object.entries(checks)) payload[key] = on ? "Yes" : "";
    body.set("values", JSON.stringify(payload));
    const response = await fetch(`/api/track/${token}/sign`, { method: "POST", body });
    const result = (await response.json()) as { ok?: boolean; message?: string };
    setPending(false);
    if (result.ok) {
      window.location.reload();
      return;
    }
    setMessage(result.message || "That signature could not be saved.");
  }

  return (
    <div className="sign-pad">
      {documents.map((doc) => (
        <article key={doc.itemId}>
          <h2>{doc.title}</h2>
          {doc.pages.map((page, index) => (
            <div className="sign-page" key={`${doc.itemId}-${index}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/track/${token}/sign/${doc.itemId}/page/${index}`} alt={`${doc.title}, page ${index + 1}`} />
              {doc.fields.filter((field) => field.page === index).map((field) => (
                <label
                  key={field.id}
                  className="sign-hot"
                  style={{
                    left: `${(field.x / page.width) * 100}%`,
                    top: `${(field.y / page.height) * 100}%`,
                    width: `${(field.w / page.width) * 100}%`,
                    height: `${(field.h / page.height) * 100}%`,
                  }}
                >
                  {field.kind === "checkbox" ? (
                    <input type="checkbox" checked={Boolean(checks[field.id])} aria-label={field.label} onChange={(event) => setChecks((current) => ({ ...current, [field.id]: event.target.checked }))} />
                  ) : field.kind === "signature" || field.kind === "initials" ? (
                    <span>{field.label}</span>
                  ) : (
                    <input aria-label={field.label} value={values[field.id] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} />
                  )}
                </label>
              ))}
            </div>
          ))}
          <div className="sign-tools">
            <button className={mode === "draw" ? "desk-button" : "text-button"} type="button" onClick={() => setMode("draw")}>Draw</button>
            <button className={mode === "type" ? "desk-button" : "text-button"} type="button" onClick={() => setMode("type")}>Type</button>
          </div>
          {mode === "draw" ? (
            <canvas
              ref={drawRef}
              className="sign-canvas"
              width={640}
              height={160}
              aria-label="Draw your signature"
              onPointerDown={drawStart}
              onPointerMove={drawMove}
              onPointerUp={() => { drawing.current = false; }}
            />
          ) : (
            <label className="desk-form">
              Type your signature
              <input value={typed} maxLength={120} onChange={(event) => setTyped(event.target.value)} />
            </label>
          )}
          <label className="desk-form">
            Initials, if this document asks for them
            <input value={initials} maxLength={12} onChange={(event) => setInitials(event.target.value)} />
          </label>
          <label className="sign-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>{CONSENT_TEXT}</span>
          </label>
          {message ? <p className="form-note">{message}</p> : null}
          <button className="desk-button" type="button" disabled={pending || !consent} onClick={() => submit(doc.itemId)}>
            {pending ? "Signing…" : "Sign & Submit"}
          </button>
        </article>
      ))}
    </div>
  );
}
