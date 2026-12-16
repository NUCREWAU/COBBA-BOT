"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";

export function InterestForm({
  kicker,
  title,
  accent,
  body,
  submitLabel,
}: {
  kicker: string;
  title: string;
  accent: string;
  body: string;
  submitLabel: string;
}) {
  const [saved, setSaved] = useState(false);
  const [titleStart, titleEnd] = title.split(accent);
  return (
    <main className="paper-page">
      <div className="cb-wrap" style={{ paddingTop: 28, paddingBottom: 80, maxWidth: 760 }}>
        <Link href="/" aria-label="COBBA BOT home">
          <LogoLockup size={42} tone="ink" />
        </Link>
        <p className="cb-kicker" style={{ marginTop: 36 }}>{kicker}</p>
        <h1 className="cb-h2" style={{ color: "#0B0B0C" }}>
          {titleStart}<span className="accent">{accent}</span>{titleEnd}
        </h1>
        <p style={{ maxWidth: 520, lineHeight: 1.6, color: "#4A4A4A" }}>{body}</p>
        {saved ? (
          <p style={{ padding: 18, borderRadius: 20, background: "#fff", border: "1px solid #E6E4DE" }}>
            Saved on this page only. No email was sent.
          </p>
        ) : (
          <form
            className="paper-form"
            style={{ display: "grid", gap: 12, maxWidth: 480 }}
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(true);
            }}
          >
            <input required name="name" placeholder="Your name" aria-label="Your name" />
            <input required type="email" name="email" placeholder="Work email" aria-label="Work email" />
            <input required name="company" placeholder="Company" aria-label="Company" />
            <input name="mobes" inputMode="numeric" placeholder="Active mobes a month" aria-label="Active mobes a month" />
            <button className="cb-trial" type="submit" style={{ border: 0, cursor: "pointer" }}>{submitLabel}</button>
          </form>
        )}
      </div>
    </main>
  );
}
