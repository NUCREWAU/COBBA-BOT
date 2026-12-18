"use client";

import { useEffect, useState } from "react";

const START = 48;
const END = 100;

function statusFor(percent: number) {
  if (percent >= 100) return "PACK READY";
  if (percent >= 86) return "VERIFIED";
  if (percent >= 68) return "FILING";
  return "CHECKING";
}

export function MobePackDemo() {
  const [percent, setPercent] = useState(START);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPercent(END);
      return;
    }
    let frame = 0;
    let started = performance.now();
    const tick = (now: number) => {
      const elapsed = now - started;
      const climb = 7200;
      const hold = 1400;
      const cycle = climb + hold;
      const t = elapsed % cycle;
      if (t >= climb) setPercent(END);
      else setPercent(Math.round(START + (END - START) * (t / climb)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <article className="lean-card live-card mobe-demo" aria-label="Mobe Pack live demo">
      <div className="mobe-demo-top">
        <p>MOBE PACK · LIVE DEMO</p>
        <span><i className="mobe-demo-dot" /> {statusFor(percent)}</span>
      </div>
      <strong>Jake Morrison</strong>
      <em>Loader operator · Client A, Site A</em>
      <b>{percent}%</b>
      <span className="mobe-demo-bar" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
    </article>
  );
}
