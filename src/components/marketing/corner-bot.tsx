"use client";

import { useState } from "react";

const TIPS = [
  "G'day! I'm COBBA BOT. Poke me for a tip.",
  "I never clock off. 168 hours a week.",
  "Most Mobe Packs go out within 24 hours of the documents arriving.",
  "My server is in Sydney, Australia.",
  "Try me free for 7 days. No charge till day 8.",
];

export function CornerBot() {
  const [tip, setTip] = useState(0);
  return (
    <div className="cb-bot">
      <div className="cb-tip">
        <span style={{ display: "block", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 9, letterSpacing: "0.16em", color: "#F26B1D", marginBottom: 4 }}>
          COBBA BOT
        </span>
        {TIPS[tip % TIPS.length]}
      </div>
      <button
        type="button"
        className="cb-poke"
        aria-label="COBBA BOT: tap for a tip"
        onClick={() => setTip((value) => value + 1)}
      >
        <svg className="botbob" width="60" height="66" viewBox="0 0 80 88" aria-hidden="true">
          <path d="M40 8v8" stroke="#F2F2F2" strokeWidth="2.5" />
          <circle cx="40" cy="6" r="4" fill="#F26B1D" />
          <rect x="8" y="16" width="64" height="48" rx="16" fill="#F2F2F2" />
          <rect x="15" y="23" width="50" height="34" rx="11" fill="#050505" />
          <rect className="bblink" x="25" y="33" width="9" height="14" rx="4.5" fill="#F26B1D" />
          <rect className="bblink" x="46" y="33" width="9" height="14" rx="4.5" fill="#F26B1D" />
          <rect x="2" y="32" width="7" height="14" rx="3.5" fill="#F26B1D" />
          <rect x="71" y="32" width="7" height="14" rx="3.5" fill="#F26B1D" />
          <rect x="26" y="66" width="28" height="18" rx="7" fill="#2A2A2E" />
        </svg>
      </button>
    </div>
  );
}
