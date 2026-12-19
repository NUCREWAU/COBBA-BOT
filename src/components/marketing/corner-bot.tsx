"use client";

import { useState } from "react";

const TIPS = [
  "G'day! I'm Cobba Bot. Poke me for a tip.",
  "I never clock off. 24/7, 365 days of the year. It never sleeps.",
  "Most onboarding packs go out within 24 hours of the documents arriving.",
  "My server is in Sydney, Australia.",
  "Join the waitlist and our team will speak with you about signing up.",
];

export function CornerBot() {
  const [tip, setTip] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <div className={open ? "m-bot is-open" : "m-bot"}>
      <div className="m-bubble">
        <span
          style={{
            display: "block",
            fontFamily: "ui-monospace, Menlo, monospace",
            fontSize: 9,
            letterSpacing: "0.16em",
            color: "#F26B1D",
            marginBottom: 4,
          }}
        >
          COBBA BOT
        </span>
        <span>{TIPS[tip % TIPS.length]}</span>
      </div>
      <button
        type="button"
        className="m-botbtn"
        aria-label="Cobba Bot: tap for a tip"
        onClick={() => {
          setOpen(true);
          setTip((value) => (open ? value + 1 : 0));
        }}
        style={{ pointerEvents: "auto", background: "none", border: 0, padding: 0, cursor: "pointer", width: 60, height: 66 }}
      >
        <svg className="m-bob" width="60" height="66" viewBox="0 0 80 88" aria-hidden="true">
          <path d="M40 8v8" stroke="#F2F2F2" strokeWidth="2.5" />
          <circle cx="40" cy="6" r="4" fill="#F26B1D" />
          <rect x="8" y="16" width="64" height="48" rx="16" fill="#F2F2F2" />
          <rect x="15" y="23" width="50" height="34" rx="11" fill="#050505" />
          <rect className="m-blink" data-beye="L" x="25" y="33" width="9" height="14" rx="4.5" fill="#F26B1D" />
          <rect className="m-blink" data-beye="R" x="46" y="33" width="9" height="14" rx="4.5" fill="#F26B1D" />
          <rect x="2" y="32" width="7" height="14" rx="3.5" fill="#F26B1D" />
          <rect x="71" y="32" width="7" height="14" rx="3.5" fill="#F26B1D" />
          <rect x="26" y="66" width="28" height="18" rx="7" fill="#2A2A2E" />
        </svg>
      </button>
    </div>
  );
}
