"use client";

import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/app/action-form";
import { redetectSignFields, saveSignFields } from "@/lib/signing/actions";
import { SIGN_KINDS, SIGN_MAPS, type SignField, type SignKind, type SignMap, type SignPage } from "@/lib/signing/types";

function fieldId() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return `f${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

const KIND_LABEL: Record<SignKind, string> = {
  signature: "Signature",
  initials: "Initials",
  name: "Full name",
  date: "Date signed",
  text: "Text",
  checkbox: "Checkbox",
};

export function SignEditor({
  id,
  templateId = "",
  name,
  countLabel,
  pages,
  initialFields,
  pageSrc,
}: {
  id: string;
  templateId?: string;
  name: string;
  countLabel: string;
  pages: SignPage[];
  initialFields: SignField[];
  pageSrc: (index: number) => string;
}) {
  const [fields, setFields] = useState(initialFields);
  const [selected, setSelected] = useState("");
  const drag = useRef<{ id: string; mode: "move" | "resize"; x: number; y: number; field: SignField; width: number; height: number } | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!selected) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      event.preventDefault();
      setFields((current) => current.filter((field) => field.id !== selected));
      setSelected("");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  function update(idToChange: string, patch: Partial<SignField>) {
    setFields((current) => current.map((field) => (field.id === idToChange ? { ...field, ...patch } : field)));
  }

  function add(kind: SignKind) {
    const page = pages[0] ?? { width: 612, height: 792 };
    const field: SignField = {
      id: fieldId(),
      kind,
      label: KIND_LABEL[kind],
      page: 0,
      x: Math.max(24, page.width / 2 - 80),
      y: Math.max(24, page.height / 2 - 16),
      w: kind === "checkbox" ? 16 : kind === "initials" ? 72 : kind === "signature" ? 180 : 170,
      h: kind === "checkbox" ? 16 : kind === "signature" ? 36 : 18,
      required: kind === "signature" || kind === "name",
      map: kind === "name" ? "full_name" : kind === "date" ? "today" : "",
    };
    setFields((current) => [...current, field]);
    setSelected(field.id);
  }

  function pointerDown(event: React.PointerEvent, field: SignField, mode: "move" | "resize") {
    const frame = (event.currentTarget as HTMLElement).closest(".sign-page")?.querySelector("img");
    if (!frame) return;
    const box = frame.getBoundingClientRect();
    drag.current = { id: field.id, mode, x: event.clientX, y: event.clientY, field: { ...field }, width: box.width, height: box.height };
    setSelected(field.id);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  function pointerMove(event: React.PointerEvent, page: SignPage) {
    const current = drag.current;
    if (!current) return;
    const dx = ((event.clientX - current.x) / Math.max(1, current.width)) * page.width;
    const dy = ((event.clientY - current.y) / Math.max(1, current.height)) * page.height;
    if (current.mode === "move") {
      update(current.id, {
        x: Math.max(0, Math.min(page.width - current.field.w, current.field.x + dx)),
        y: Math.max(0, Math.min(page.height - current.field.h, current.field.y + dy)),
      });
      return;
    }
    update(current.id, {
      w: Math.max(12, Math.min(page.width - current.field.x, current.field.w + dx)),
      h: Math.max(12, Math.min(page.height - current.field.y, current.field.h + dy)),
    });
  }

  const active = fields.find((field) => field.id === selected) ?? null;
  return (
    <div className="sign-studio">
      <div className="sign-tools">
        <p className="form-note">{countLabel}</p>
        <div className="sign-palette">
          {SIGN_KINDS.map((kind) => (
            <button key={kind} className="text-button" type="button" onClick={() => add(kind)}>
              {KIND_LABEL[kind]}
            </button>
          ))}
        </div>
        <button className="text-button" type="button" onClick={() => { setFields([]); setSelected(""); }}>
          Clear all
        </button>
        <ActionForm action={redetectSignFields} submit="Re-detect fields" className="inline-form" buttonClass="text-button">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="templateId" value={templateId} />
        </ActionForm>
        <ActionForm action={saveSignFields} submit="Save fields">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="fields" value={JSON.stringify(fields)} />
        </ActionForm>
      </div>
      <div className="sign-pages">
        {pages.map((page, index) => (
          <div className="sign-page" key={`${name}-${index}`} onPointerMove={(event) => pointerMove(event, page)} onPointerUp={() => { drag.current = null; }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pageSrc(index)} alt={`${name}, page ${index + 1}`} draggable={false} />
            {fields.filter((field) => field.page === index).map((field) => (
              <button
                key={field.id}
                type="button"
                className={field.id === selected ? "sign-field is-on" : "sign-field"}
                style={{
                  left: `${(field.x / page.width) * 100}%`,
                  top: `${(field.y / page.height) * 100}%`,
                  width: `${(field.w / page.width) * 100}%`,
                  height: `${(field.h / page.height) * 100}%`,
                }}
                onPointerDown={(event) => pointerDown(event, field, "move")}
                onClick={() => setSelected(field.id)}
              >
                <span>{field.label}</span>
                {field.id === selected ? (
                  <i
                    aria-label="Resize field"
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      pointerDown(event, field, "resize");
                    }}
                  />
                ) : null}
              </button>
            ))}
          </div>
        ))}
      </div>
      {active ? (
        <form className="desk-form sign-inspector" onSubmit={(event) => event.preventDefault()}>
          <p className="sheet-kicker">{KIND_LABEL[active.kind]}</p>
          <label htmlFor="field-label">Label</label>
          <input id="field-label" value={active.label} maxLength={80} onChange={(event) => update(active.id, { label: event.target.value })} />
          <label htmlFor="field-map">Fill from the mobilisation</label>
          <select id="field-map" value={active.map} onChange={(event) => update(active.id, { map: event.target.value as SignMap })}>
            {SIGN_MAPS.map((map) => (
              <option key={map || "none"} value={map}>{map ? map.replaceAll("_", " ") : "Leave blank"}</option>
            ))}
          </select>
          <label>
            <input type="checkbox" checked={active.required} onChange={(event) => update(active.id, { required: event.target.checked })} /> Required
          </label>
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setFields((current) => current.filter((field) => field.id !== active.id));
              setSelected("");
            }}
          >
            Delete field
          </button>
        </form>
      ) : (
        <p className="form-note">Click a field to move it. Press Delete to remove it.</p>
      )}
    </div>
  );
}
