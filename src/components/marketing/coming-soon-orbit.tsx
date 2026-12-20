import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/logo";

const INNER_CAPABILITIES = ["SMS", "Email", "Mobe Pack", "Inductions"] as const;

const OUTER_CAPABILITIES = [
  "AI assistant",
  "E-signatures",
  "Smart forms",
  "Background checks",
  "Right to work",
  "Licence checks",
  "Reference checks",
  "Medical bookings",
] as const;

const MOBILE_INNER_CAPABILITIES = [
  "SMS",
  "AI assistant",
  "Email",
  "Smart forms",
  "Inductions",
  "Mobe Pack",
] as const;

const MOBILE_OUTER_CAPABILITIES = [
  "Background checks",
  "Right to work",
  "Reference checks",
  "E-signatures",
  "Medical bookings",
  "Licence checks",
] as const;

const STARS = [
  [8, 14, 1.4, 0],
  [18, 72, 1.1, 0.6],
  [27, 28, 1.6, 1.2],
  [36, 86, 1.2, 0.3],
  [44, 12, 1.5, 1.8],
  [52, 64, 1.1, 0.9],
  [61, 22, 1.7, 1.5],
  [69, 78, 1.2, 0.4],
  [76, 38, 1.4, 2.1],
  [84, 16, 1.1, 1.1],
  [91, 58, 1.6, 0.7],
  [12, 46, 1.2, 1.6],
  [23, 91, 1.5, 0.2],
  [33, 8, 1.1, 1.4],
  [48, 93, 1.3, 0.8],
  [57, 6, 1.6, 1.9],
  [66, 48, 1.1, 0.5],
  [73, 90, 1.4, 1.3],
  [81, 70, 1.2, 2.2],
  [88, 32, 1.5, 0.1],
  [15, 60, 1.1, 1.7],
  [39, 41, 1.3, 0.35],
  [94, 84, 1.2, 1.05],
  [6, 82, 1.4, 0.75],
] as const;

function OrbitRing({
  labels,
  ring,
  duration,
  reverse = false,
  offset = 0,
}: {
  labels: readonly string[];
  ring: "inner" | "outer";
  duration: number;
  reverse?: boolean;
  offset?: number;
}) {
  return (
    <ul
      className={`cs-orbit cs-orbit-${ring}${reverse ? " is-reverse" : ""}`}
      style={{ "--orbit-duration": `${duration}s` } as CSSProperties}
    >
      {labels.map((label, index) => {
        const angle = (360 / labels.length) * index - 90 + offset;
        const turn = ((angle % 360) + 360) % 360;
        return (
          <li
            key={label}
            className="cs-slot"
            style={{ "--a": `${angle}deg`, "--d": `${(turn / 360) * 100}%` } as CSSProperties}
          >
            <span className="cs-pill">
              <i />
              {label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function ComingSoonOrbit() {
  return (
    <div className="cs-stage" aria-label="What Cobba Bot handles">
      <div className="cs-stars" aria-hidden="true">
        {STARS.map(([x, y, size, delay], index) => (
          <i
            key={index}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              animationDelay: `${delay}s`,
            }}
          />
        ))}
      </div>
      <span className="cs-glow" aria-hidden="true" />
      <span className="cs-beam cs-beam-a" aria-hidden="true" />
      <span className="cs-beam cs-beam-b" aria-hidden="true" />
      <span className="cs-sweep" aria-hidden="true" />
      <span className="cs-ring cs-ring-dash" aria-hidden="true" />
      <span className="cs-ring cs-ring-dash cs-ring-dash-rev" aria-hidden="true" />
      <span className="cs-ring cs-ring-inner" aria-hidden="true" />
      <span className="cs-ring cs-ring-outer" aria-hidden="true" />
      <div className="cs-rings cs-rings-desktop">
        <OrbitRing labels={INNER_CAPABILITIES} ring="inner" duration={44} reverse />
        <OrbitRing labels={OUTER_CAPABILITIES} ring="outer" duration={64} />
      </div>
      <div className="cs-rings cs-rings-mobile">
        <OrbitRing labels={MOBILE_INNER_CAPABILITIES} ring="inner" duration={56} offset={27} />
        <OrbitRing labels={MOBILE_OUTER_CAPABILITIES} ring="outer" duration={56} />
      </div>
      <div className="cs-core">
        <Logo size={132} />
      </div>
    </div>
  );
}
