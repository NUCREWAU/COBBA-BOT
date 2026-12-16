"use client";

import { useEffect, useState } from "react";

const STATES = ["CHECKING", "CHASING", "FILING", "BOOKING"];

export function HeroVisual() {
  const [step, setStep] = useState(0);
  const [eyes, setEyes] = useState({ x: 0, y: 0 });
  const pct = 52 + (step % 48);

  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => value + 1), 1100);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const dx = Math.max(-8, Math.min(8, (event.clientX - window.innerWidth * 0.78) / 40));
      const dy = Math.max(-6, Math.min(6, (event.clientY - window.innerHeight * 0.45) / 40));
      setEyes({ x: dx, y: dy });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div className="cb-stage">
      <svg className="cb-orb" viewBox="-20 -20 600 600" aria-hidden="true">
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD2B0" />
            <stop offset="35%" stopColor="#F26B1D" />
            <stop offset="100%" stopColor="#F26B1D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="280" cy="280" r="250" fill="none" stroke="rgba(255,255,255,.06)" />
        <g className="ring1">
          <ellipse cx="280" cy="280" rx="200" ry="184" fill="none" stroke="rgba(242,107,29,.35)" strokeDasharray="2 10" />
        </g>
        <g className="ring2">
          <ellipse cx="280" cy="280" rx="150" ry="138" fill="none" stroke="rgba(255,255,255,.14)" strokeDasharray="40 14" />
        </g>
        <g className="ring1">
          <ellipse cx="280" cy="280" rx="100" ry="92" fill="none" stroke="rgba(242,107,29,.5)" />
        </g>
        <g className="ring3">
          {[
            ["DoT", 480, 280],
            ["VEVO", 380, 439],
            ["NPC", 127, 398],
            ["MED", 116, 174],
            ["D&A", 348, 107],
            ["REF 1", 410, 349],
            ["REF 2", 139, 233],
            ["FORMS", 229, 410],
            ["site access form", 306, 144],
            ["SIGN", 297, 371],
            ["PAY", 246, 194],
          ].map(([label, x, y]) => (
            <g key={label}>
              <circle cx={Number(x)} cy={Number(y)} r="3.5" fill="#F26B1D" />
              <text x={Number(x) + 8} y={Number(y) - 6} fontFamily="ui-monospace, Menlo, monospace" fontSize="10" letterSpacing="1" fill="rgba(255,255,255,.65)">
                {label}
              </text>
            </g>
          ))}
        </g>
        <circle cx="280" cy="280" r="120" fill="url(#core)" opacity="0.55" />
      </svg>
      <div className="cb-face">
        <div className="cb-eyes">
          <span className="cb-eye" style={{ left: `calc(18% + ${eyes.x}px)`, top: `calc(28% + ${eyes.y}px)` }} />
          <span className="cb-eye" style={{ left: `calc(64% + ${eyes.x}px)`, top: `calc(28% + ${eyes.y}px)` }} />
        </div>
      </div>
      <aside className="cb-live" aria-label="Live mobilisation demo">
        <div className="cb-live-top">
          <span>MOBE PACK · LIVE DEMO</span>
          <span>● {STATES[step % STATES.length]}</span>
        </div>
        <h2>Jake Morrison</h2>
        <p>Loader operator · Client A, Site A</p>
        <div className="cb-pct">
          {pct}
          <small>%</small>
        </div>
        <div className="cb-bar">
          <span style={{ width: `${pct}%` }} />
        </div>
      </aside>
    </div>
  );
}
