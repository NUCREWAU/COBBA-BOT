"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ShownSection } from "@/lib/forms/compose";

async function shrinkImage(file: File) {
  if (file.type === "application/pdf") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function MobilisationForm({
  token,
  sections,
  signedOn,
}: {
  token: string;
  sections: ShownSection[];
  signedOn: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    setPending(true);
    setMessage("");
    for (const [key, value] of [...body.entries()]) {
      if (!(value instanceof File) || value.size === 0) continue;
      body.set(key, value.type === "application/pdf" ? value : await shrinkImage(value));
    }
    const response = await fetch(`/api/track/${token}/form`, { method: "POST", body });
    const payload = (await response.json().catch(() => null)) as { message?: string; saved?: boolean } | null;
    setPending(false);
    setMessage(payload?.message ?? "The form could not be saved.");
    if (payload?.saved) router.refresh();
  }

  return (
    <form className="mobe-form" onSubmit={onSubmit}>
      {sections.map((section, index) => (
        <fieldset key={section.key}>
          {section.sectionLabel && section.sectionLabel !== sections[index - 1]?.sectionLabel ? (
            <p className="form-note">{section.sectionLabel}</p>
          ) : null}
          <legend>{section.title}</legend>
          {section.fields.map((field) => {
            const name = field.kind === "file" ? `file:${section.key}:${field.key}` : `a:${section.key}:${field.key}`;
            const id = `${section.key}-${field.key}`;
            if (field.kind === "note") {
              return (
                <label key={field.key} className="mobe-check" htmlFor={id}>
                  <input id={id} name={name} type="checkbox" value="Yes" required={field.required} />
                  <span>{field.label}</span>
                </label>
              );
            }
            return (
              <label key={field.key} htmlFor={id}>
                {field.label}
                {field.kind === "choice" || field.kind === "yesno" ? (
                  <select id={id} name={name} required={field.required} defaultValue="">
                    <option value="" disabled>{field.required ? "Choose" : "Optional"}</option>
                    {(field.kind === "yesno" ? ["Yes", "No"] : field.options ?? []).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : null}
                {field.kind === "text" || field.kind === "signature" ? (
                  <input id={id} name={name} required={field.required} maxLength={field.kind === "signature" ? 120 : 400} autoComplete="on" />
                ) : null}
                {field.kind === "date" ? (
                  <input id={id} name={name} type="date" required={field.required} defaultValue={field.key === "signed_on" ? signedOn : undefined} />
                ) : null}
                {field.kind === "file" ? (
                  <input id={id} name={name} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required={field.required} />
                ) : null}
              </label>
            );
          })}
        </fieldset>
      ))}
      {message ? <p className="form-note">{message}</p> : null}
      <button className="desk-button" type="submit" disabled={pending}>{pending ? "Saving…" : "Save this form"}</button>
    </form>
  );
}
