"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function UploadForm({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setMessage("");
    const response = await fetch("/api/documents", { method: "POST", body: new FormData(form) });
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
      <input type="hidden" name="itemId" value={itemId} />
      <label htmlFor={`file-${itemId}`}>Upload a file</label>
      <input id={`file-${itemId}`} name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp" />
      {message ? <p className="form-note">{message}</p> : null}
      <button className="desk-button" type="submit" disabled={pending}>
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
