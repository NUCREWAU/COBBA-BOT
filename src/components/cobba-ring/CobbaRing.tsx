'use client';

/**
 * CobbaRing — the spinning "Meet Cobba Bot" ring (Option B, cycling).
 *
 * - The ring turns slowly around the Cobba Bot; chips counter-rotate so text stays upright.
 * - It shows one pillar at a time (Hire → Onboard → Pay) and switches every `intervalMs`.
 * - Tapping a pillar tab jumps to it and stops the auto-cycle (the visitor has taken control).
 * - Hovering or focusing the ring pauses the cycle; leaving resumes it (unless a tab was tapped).
 * - prefers-reduced-motion: no spin, no auto-cycle; tabs still work.
 * - Fully responsive: the ring is a square that scales to its container (max set by `size`).
 */

import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import styles from './CobbaRing.module.css';
import { PILLARS, PILLAR_ORDER, type PillarKey } from './cobbaFeatures';

type Size = 'lg' | 'md' | 'sm'; // lg = landing desktop, md = login desktop, sm = phones

interface Props {
  size?: Size;
  intervalMs?: number;
  className?: string;
}

const RADIUS = 38; // % of the ring box
const POSITIONS = Array.from({ length: 8 }, (_, i) => {
  const a = ((-90 + i * 45) * Math.PI) / 180;
  return { x: 50 + RADIUS * Math.cos(a), y: 50 + RADIUS * Math.sin(a) };
});

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduce;
}

export default function CobbaRing({ size = 'lg', intervalMs = 4500, className }: Props) {
  const [active, setActive] = useState<PillarKey>('hire');
  const [userPicked, setUserPicked] = useState(false);
  const [hovering, setHovering] = useState(false);
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (reduce || userPicked || hovering) return;
    const t = window.setInterval(() => {
      setActive((k) => PILLAR_ORDER[(PILLAR_ORDER.indexOf(k) + 1) % PILLAR_ORDER.length]);
    }, intervalMs);
    return () => window.clearInterval(t);
  }, [reduce, userPicked, hovering, intervalMs]);

  const pillar = PILLARS[active];
  const vars = useMemo(() => ({ '--pillar': pillar.color } as CSSProperties), [pillar.color]);

  const pick = (key: PillarKey) => {
    setUserPicked(true);
    setActive(key);
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = PILLAR_ORDER.indexOf(active);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = PILLAR_ORDER[(i + (e.key === 'ArrowRight' ? 1 : PILLAR_ORDER.length - 1)) % PILLAR_ORDER.length];
      pick(next);
      document.getElementById(`cobba-tab-${next}`)?.focus();
    }
  };

  return (
    <div
      className={[styles.wrap, styles[size], className].filter(Boolean).join(' ')}
      style={vars}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
    >
      <div className={styles.ring} id="cobba-ring-panel" role="tabpanel" aria-labelledby={`cobba-tab-${active}`}>
        <div className={styles.glow} aria-hidden="true" />
        <div className={`${styles.circle} ${styles.c1}`} aria-hidden="true" />
        <div className={`${styles.circle} ${styles.c2}`} aria-hidden="true" />
        <div className={`${styles.circle} ${styles.c3}`} aria-hidden="true" />
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={styles.spoke} style={{ transform: `rotate(${i * 45 + 22.5}deg)` }} aria-hidden="true" />
        ))}

        {/* key forces a quick fade-in when the pillar changes */}
        <ul key={active} className={styles.spin} aria-label={`Cobba ${pillar.name} features`}>
          {pillar.items.map((label, i) => (
            <li key={label} className={styles.slot} style={{ left: `${POSITIONS[i].x}%`, top: `${POSITIONS[i].y}%` }}>
              <span className={styles.chip}>
                <span className={styles.dot} aria-hidden="true" />
                {label}
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.core} aria-hidden="true">
          <svg viewBox="0 0 34 34">
            <rect x="3" y="5" width="28" height="24" rx="8" fill="#F5F5F5" />
            <rect x="7" y="11" width="20" height="11" rx="5" fill="#050505" />
            <circle cx="13" cy="16.5" r="2.4" fill="#F26B1D" />
            <circle cx="21" cy="16.5" r="2.4" fill="#F26B1D" />
          </svg>
        </div>
      </div>

      <p className={styles.caption} aria-live="polite">
        COBBA {pillar.name} · {pillar.verb}
      </p>

      <div className={styles.tabs} role="tablist" aria-label="Cobba products">
        {PILLAR_ORDER.map((key) => {
          const p = PILLARS[key];
          const selected = key === active;
          return (
            <button
              key={key}
              id={`cobba-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="cobba-ring-panel"
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              data-selected={selected}
              style={{ '--tab': p.color } as CSSProperties}
              onClick={() => pick(key)}
              onKeyDown={onTabKey}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.logo} alt="" className={styles.tabLogo} />
              COBBA <span className={styles.tabName}>{p.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
