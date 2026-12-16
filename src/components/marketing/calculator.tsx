"use client";

import { useMemo, useState } from "react";

function money(value: number) {
  return Math.max(0, Math.round(value)).toLocaleString("en-AU");
}

export function Calculator() {
  const [mobes, setMobes] = useState(20);
  const [salaryK, setSalaryK] = useState(118);
  const result = useMemo(() => {
    const plan = mobes <= 15 ? "Bronze" : mobes <= 49 ? "Silver" : "Gold";
    const people = mobes <= 15 ? 1 : mobes <= 49 ? 2 : 3;
    const price = mobes <= 15 ? 1490 : mobes <= 49 ? 2990 : 4990;
    const staff = people * salaryK * 1000;
    const bot = price * 12;
    const save = Math.max(0, staff - bot);
    const pct = staff === 0 ? 0 : Math.round(100 * (1 - bot / staff));
    return { plan, people, staff, bot, save, pct };
  }, [mobes, salaryK]);

  return (
    <div className="cb-calc">
      <div className="cb-glass" style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <p className="cb-kicker" style={{ margin: 0, fontSize: 13 }}>Your numbers</p>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <label htmlFor="cm" style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>
              ACTIVE MOBES A MONTH
            </label>
            <span style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 34, fontWeight: 300 }}>{mobes}</span>
          </div>
          <input id="cm" className="cb-range" type="range" min={1} max={120} value={mobes} onChange={(event) => setMobes(Number(event.target.value))} />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <label htmlFor="cs" style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>
              COST OF ONE ADMIN EMPLOYEE, ALL IN
            </label>
            <span style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 34, fontWeight: 300 }}>${salaryK}k</span>
          </div>
          <input id="cs" className="cb-range" type="range" min={80} max={160} value={salaryK} onChange={(event) => setSalaryK(Number(event.target.value))} />
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,.6)" }}>
          Move the sliders. Estimates only, based on COBBA BOT replacing up to 1, 2 or 3 admin roles by plan.
        </p>
      </div>
      <div className="cb-glass cb-glass-hot" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <p className="cb-kicker" style={{ margin: 0, fontSize: 13 }}>Your estimated saving</p>
        <div className="cb-save">
          ${money(result.save)}
          <span> a year</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, padding: "18px 0", borderTop: "1px solid rgba(255,255,255,.1)", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          <div>
            <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>YOUR PLAN</span>
            <b style={{ fontSize: 20 }}>{result.plan}</b>
          </div>
          <div>
            <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>REPLACES</span>
            <b style={{ fontSize: 20 }}>{result.people} {result.people === 1 ? "person" : "people"}</b>
          </div>
          <div>
            <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, letterSpacing: "0.16em", color: "rgba(255,255,255,.6)" }}>SAVING</span>
            <b style={{ fontSize: 20, color: "#F26B1D" }}>{result.pct}%</b>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: "rgba(255,255,255,.74)" }}>
          <span>Staff cost a year</span>
          <b>${money(result.staff)}</b>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: "rgba(255,255,255,.74)" }}>
          <span>COBBA BOT a year ({result.plan})</span>
          <b>${money(result.bot)}</b>
        </div>
        <a href="/start-trial" className="cb-trial" style={{ marginTop: 6, textAlign: "center" }}>
          Start 7-day trial on {result.plan} →
        </a>
      </div>
    </div>
  );
}
