"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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

export function UploadForm({
  itemId,
  endpoint = "/api/documents",
  label = "Photo, scan or PDF",
}: {
  itemId: string;
  endpoint?: string;
  label?: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const chosen = new FormData(form).getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
    if (chosen.length < 1) {
      setMessage("Choose a photo, scan or PDF.");
      return;
    }
    setPending(true);
    setMessage("");
    const body = new FormData();
    body.set("itemId", itemId);
    for (const file of chosen) {
      body.append("files", file.type === "application/pdf" ? file : await shrinkImage(file));
    }
    const response = await fetch(endpoint, { method: "POST", body });
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    setPending(false);
    if (!response.ok) {
      setMessage(payload?.message ?? "The file could not be stored.");
      return;
    }
    form.reset();
    setMessage(payload?.message ?? "Stored in Sydney.");
    router.refresh();
  }

  return (
    <form className="desk-form" onSubmit={onSubmit}>
      <label htmlFor={`file-${itemId}`}>{label}</label>
      <input id={`file-${itemId}`} name="files" type="file" required multiple accept="image/jpeg,image/png,image/webp,application/pdf" />
      <p className="form-note">Front and back go on one page. Cobba Bot crops, straightens and names the PDF.</p>
      {message ? <p className="form-note">{message}</p> : null}
      <button className="desk-button" type="submit" disabled={pending}>
        {pending ? "Cleaning…" : "Send"}
      </button>
    </form>
  );
}
