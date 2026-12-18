"use client";

import { useEffect, useState, type CSSProperties } from "react";

const STATES = ["CHECKING", "CHASING", "FILING", "BOOKING"];

export function HeroVisual() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => value + 1), 1100);
    return () => window.clearInterval(timer);
  }, []);
  const percent = 52 + (step % 48);
  const state = STATES[step % STATES.length];
  return (
    <div className="m-visual" aria-hidden="true">
      <svg width="100%" height="100%" viewBox="-20 -20 600 600" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD2B0" />
            <stop offset="35%" stopColor="#F26B1D" />
            <stop offset="100%" stopColor="#F26B1D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="280" cy="280" r="250" fill="none" stroke="rgba(255,255,255,.06)" />
        <g className="m-ring1">
          <ellipse cx="280" cy="280" rx="200" ry="184" fill="none" stroke="rgba(242,107,29,.35)" strokeDasharray="2 10" />
        </g>
        <g className="m-ring2">
          <ellipse cx="280" cy="280" rx="150" ry="138" fill="none" stroke="rgba(255,255,255,.14)" strokeDasharray="40 14" />
        </g>
        <g className="m-ring1">
          <ellipse cx="280" cy="280" rx="100" ry="92" fill="none" stroke="rgba(242,107,29,.5)" />
        </g>
        <g className="m-ring3">
          <Orbit x={480} y={280} label="DoT" />
          <Orbit x={380} y={439} label="VEVO" />
          <Orbit x={127} y={398} label="NPC" />
          <Orbit x={116} y={174} label="MED" />
          <Orbit x={348} y={107} label="D&A" />
          <Orbit x={410} y={349} label="REF 1" />
          <Orbit x={139} y={233} label="REF 2" />
          <Orbit x={229} y={410} label="FORMS" />
          <Orbit x={306} y={144} label="site access form" />
          <Orbit x={297} y={371} label="SIGN" />
          <Orbit x={246} y={194} label="PAY" />
        </g>
        <circle cx="280" cy="280" r="120" fill="url(#core)" opacity="0.55" />
      </svg>
      <div
        className="m-float"
        style={{
          position: "absolute",
          left: "38%",
          top: "39%",
          width: 140,
          height: 104,
          borderRadius: 34,
          background: "#F2F2F2",
          boxShadow: "0 0 80px rgba(242,107,29,.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: 112, height: 72, borderRadius: 22, background: "#050505", position: "relative" }}>
          <span data-eye="L" style={eyeStyle(22)} />
          <span data-eye="R" style={eyeStyle(74)} />
        </div>
      </div>
      <div
        className="m-live"
        style={{
          position: "absolute",
          right: 8,
          top: 36,
          width: 268,
          padding: 16,
          borderRadius: 18,
          background: "rgba(255,255,255,.06)",
          border: "1px solid rgba(255,255,255,.14)",
          backdropFilter: "blur(14px)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 9, letterSpacing: "0.12em", color: "rgba(255,255,255,.74)" }}>
          <span style={{ whiteSpace: "nowrap" }}>ONBOARDING PACK · LIVE DEMO</span>
          <span style={{ color: "#F26B1D", whiteSpace: "nowrap" }}>● {state}</span>
        </div>
        <div style={{ marginTop: 10, fontSize: 15, fontWeight: 600, color: "#FFFFFF" }}>Jake Morrison</div>
        <div style={{ fontSize: 12, lineHeight: 1.35, color: "rgba(255,255,255,.65)" }}>Loader operator · Client A, Site A</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 10 }}>
          <span style={{ fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: 40, fontWeight: 300, color: "#FFFFFF" }}>{percent}</span>
          <span style={{ color: "rgba(255,255,255,.74)" }}>%</span>
        </div>
        <div style={{ height: 3, background: "rgba(255,255,255,.12)", borderRadius: 2 }}>
          <div style={{ height: 3, width: `${percent}%`, background: "#F26B1D", borderRadius: 2, transition: "width .6s" }} />
        </div>
      </div>
    </div>
  );
}

function eyeStyle(left: number): CSSProperties {
  return {
    position: "absolute",
    left,
    top: 23,
    width: 16,
    height: 26,
    borderRadius: 8,
    background: "#F26B1D",
    boxShadow: "0 0 16px #F26B1D",
    transition: "left .15s, top .15s",
  };
}

function Orbit({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="3.5" fill="#F26B1D" />
      <text x={x + 8} y={y - 6} fontFamily="ui-monospace, Menlo, monospace" fontSize="10" letterSpacing="1" fill="rgba(255,255,255,.65)">
        {label}
      </text>
    </g>
  );
}
