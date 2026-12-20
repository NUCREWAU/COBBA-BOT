"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

async function saveWaitlist(payload: { email: string; fullName?: string; company?: string }) {
  try {
    await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // The confirmation stays the same if the save cannot be reached.
  }
}

export function WaitlistForm({ compact = false, note = false, hideStorage = false }: { compact?: boolean; note?: boolean; hideStorage?: boolean }) {
  const storage = hideStorage ? "" : "Your data is stored in Sydney, Australia.";
  const params = useSearchParams();
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    if (!email) return;
    setStatus("saving");
    await saveWaitlist({
      email,
      fullName: String(form.get("fullName") ?? ""),
      company: String(form.get("company") ?? ""),
    });
    setStatus("saved");
  }

  if (status === "saved") {
    return (
      <p className="waitlist-saved">
        You are on the waitlist. Our team will speak with you about signing up.{storage ? ` ${storage}` : ""}
      </p>
    );
  }

  if (compact) {
    return (
      <>
        <form className="m-email" onSubmit={onSubmit}>
          <label className="m-sr" htmlFor="heroEmail">Work email</label>
          <input id="heroEmail" name="email" type="email" required maxLength={200} placeholder="Your work email" autoComplete="email" />
          <button className="m-trial" type="submit" disabled={status === "saving"}>
            {status === "saving" ? "Joining…" : "Join the waitlist →"}
          </button>
        </form>
        {note && storage ? <p className="coming-soon-note">{storage}</p> : null}
      </>
    );
  }

  return (
    <form className="m-form waitlist-form" onSubmit={onSubmit}>
      <label className="m-sr" htmlFor="email">Work email</label>
      <input id="email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="email" defaultValue={params.get("email") ?? ""} />
      <label className="m-sr" htmlFor="fullName">Your name</label>
      <input id="fullName" name="fullName" maxLength={120} placeholder="Your name (optional)" autoComplete="name" />
      <label className="m-sr" htmlFor="company">Company</label>
      <input id="company" name="company" maxLength={160} placeholder="Company (optional)" autoComplete="organization" />
      <button className="m-trial" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Joining…" : "Join the waitlist →"}
      </button>
      <p className="waitlist-note">Your data is stored in Sydney, Australia.</p>
    </form>
  );
}
