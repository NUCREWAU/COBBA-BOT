"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

type Kind = "trial" | "demo";

export function LeadForm({ kind }: { kind: Kind }) {
  const params = useSearchParams();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const mobesRaw = String(form.get("mobes") ?? "").trim();
    const payload = {
      kind,
      fullName: String(form.get("fullName") ?? ""),
      email: String(form.get("email") ?? ""),
      company: String(form.get("company") ?? ""),
      phone: String(form.get("phone") ?? ""),
      mobes: mobesRaw === "" ? null : Number(mobesRaw),
      plan: kind === "trial" ? String(form.get("plan") ?? "") : null,
      note: String(form.get("note") ?? ""),
    };
    setStatus("saving");
    setMessage("");
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    if (!response.ok) {
      setStatus("error");
      setMessage(body?.message ?? "The enquiry could not be saved.");
      return;
    }
    setStatus("saved");
  }

  if (status === "saved") {
    return (
      <p style={{ padding: 22, borderRadius: 20, border: "1px solid rgba(255,255,255,.16)", background: "rgba(255,255,255,.04)", maxWidth: 520 }}>
        Saved. Your details are stored in Sydney. The team will be in touch. No card has been charged.
      </p>
    );
  }

  return (
    <form className="m-form" onSubmit={onSubmit}>
      <label className="m-sr" htmlFor="fullName">Your name</label>
      <input id="fullName" name="fullName" required maxLength={120} placeholder="Your name" autoComplete="name" />
      <label className="m-sr" htmlFor="email">Work email</label>
      <input id="email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="email" defaultValue={params.get("email") ?? ""} />
      <label className="m-sr" htmlFor="company">Company</label>
      <input id="company" name="company" required maxLength={160} placeholder="Company" autoComplete="organization" />
      <label className="m-sr" htmlFor="phone">Phone</label>
      <input id="phone" name="phone" maxLength={40} placeholder="Phone (optional)" autoComplete="tel" />
      <label className="m-sr" htmlFor="mobes">Active onboardings a month</label>
      <input id="mobes" name="mobes" inputMode="numeric" min={0} max={10000} placeholder="Active onboardings a month" />
      {kind === "trial" ? (
        <>
          <label className="m-sr" htmlFor="plan">Plan</label>
          <select id="plan" name="plan" defaultValue="silver" required>
            <option value="bronze">Bronze · $1,490 / month</option>
            <option value="silver">Silver · $2,990 / month</option>
            <option value="gold">Gold · $4,990 / month</option>
          </select>
        </>
      ) : (
        <>
          <label className="m-sr" htmlFor="note">What do you want to see?</label>
          <textarea id="note" name="note" maxLength={2000} rows={4} placeholder="What do you want to see?" />
        </>
      )}
      {status === "error" ? <p style={{ margin: 0, color: "#FFB68A" }}>{message}</p> : null}
      <button className="m-trial" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : kind === "trial" ? "Start 7-day trial" : "Request a demo"}
      </button>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "rgba(255,255,255,.6)" }}>
        Stored in Sydney. Card billing is not switched on, so nothing is charged. A person reads this and replies.
      </p>
    </form>
  );
}
