"use client";

import { useMemo, useState } from "react";

function money(value: number) {
  return value.toLocaleString("en-AU");
}

export function Calculator() {
  const [mobes, setMobes] = useState(20);
  const [salary, setSalary] = useState(118);
  const result = useMemo(() => {
    const plan = mobes <= 5 ? "Bronze" : mobes <= 20 ? "Silver" : mobes <= 30 ? "Gold" : "Enterprise";
    const people = mobes <= 5 ? 1 : mobes <= 20 ? 2 : 3;
    const price = mobes <= 5 ? 1500 : mobes <= 20 ? 3000 : 5500;
    const staff = people * salary * 1000;
    const bot = price * 12;
    return {
      plan,
      people: `${people} ${people === 1 ? "person" : "people"}`,
      staff,
      bot,
      save: Math.max(0, staff - bot),
      percent: Math.round(100 * (1 - bot / staff)),
    };
  }, [mobes, salary]);

  return (
    <div className="m-calc">
      <div className="m-panel" style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <p className="m-kicker" style={{ margin: 0, fontSize: 13 }}>
          Your numbers
        </p>
        <Slider id="cm" label="Mobilisations per 4 weeks" value={String(mobes)} min={1} max={120} onChange={setMobes} />
        <Slider id="cs" label="Cost of one admin employee, all in" value={`$${salary}k`} min={80} max={160} onChange={setSalary} />
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,.6)" }}>
          Move the sliders. Estimates only. Bronze covers 5 mobilisations per 4 weeks, Silver 20, and Gold 30. Above 30, talk to us about Enterprise.
        </p>
      </div>
      <div className="m-panel m-panel-hot" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <p className="m-kicker" style={{ margin: 0, fontSize: 13 }}>
          Your estimated saving
        </p>
        <div style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 72, lineHeight: 1, fontWeight: 300, letterSpacing: "-0.04em" }}>
          ${money(result.save)}
          <span style={{ fontSize: 22, color: "rgba(255,255,255,.6)" }}> a year</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, padding: "18px 0", borderTop: "1px solid rgba(255,255,255,.1)", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <Metric label="Your plan" value={result.plan} />
          <Metric label="Replaces" value={result.people} />
          <Metric label="Saving" value={`${result.percent}%`} hot />
        </div>
        <Line label="Staff cost a year" value={`$${money(result.staff)}`} />
        <Line label={result.plan === "Enterprise" ? "Cobba Bot a year (Gold, then Enterprise)" : `Cobba Bot a year (${result.plan})`} value={`$${money(result.bot)}`} />
        <a className="m-trial" href="/waitlist" style={{ marginTop: 6, textAlign: "center" }}>
          Join the waitlist →
        </a>
      </div>
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <label htmlFor={id} style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>
          {label}
        </label>
        <span style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 34, fontWeight: 300 }}>{value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={Number(value.replace(/[^0-9]/g, ""))}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ width: "100%", marginTop: 12, accentColor: "#F26B1D" }}
      />
    </div>
  );
}

function Metric({ label, value, hot = false }: { label: string; value: string; hot?: boolean }) {
  return (
    <div>
      <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>{label}</span>
      <b style={{ fontSize: 20, color: hot ? "#F26B1D" : "#FFFFFF" }}>{value}</b>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: "rgba(255,255,255,.74)" }}>
      <span>{label}</span>
      <b style={{ color: "#FFFFFF" }}>{value}</b>
    </div>
  );
}
