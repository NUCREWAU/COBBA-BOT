import type { CSSProperties } from "react";
import { BotFace } from "@/components/brand/bot-face";

const CAPABILITIES = [
  { label: "Driver Licence Checks", angle: "-90deg", anchor: "above", tone: "warm" },
  { label: "Working Rights", angle: "-50deg", anchor: "end", tone: "orange" },
  { label: "Headshots", angle: "-8deg", anchor: "end", tone: "white" },
  { label: "Reference Checks", angle: "32deg", anchor: "end", tone: "orange" },
  { label: "Custom Forms", angle: "74deg", anchor: "below", tone: "warm" },
  { label: "E-Signatures", angle: "118deg", anchor: "start", tone: "white" },
  { label: "Medical Bookings", angle: "162deg", anchor: "start", tone: "orange" },
  { label: "Built-in SMS & Email", angle: "204deg", anchor: "start", tone: "warm" },
  { label: "White-Label Software", angle: "246deg", anchor: "start", tone: "white" },
] as const;

export function ComingSoonOrbit() {
  return (
    <div className="cs-showcase">
      <div className="cs-orbit" aria-hidden="true">
        <span className="cs-glow" />
        <span className="cs-ring cs-ring-inner" />
        <span className="cs-ring cs-ring-mid" />
        <span className="cs-spin cs-spin-outer">
          <span className="cs-ring cs-ring-outer" />
          <i className="cs-sat cs-sat-a" />
          <i className="cs-sat cs-sat-b" />
        </span>
        <span className="cs-spin cs-spin-inner">
          <i className="cs-sat cs-sat-c" />
        </span>
        <BotFace size={132} />
      </div>
      <ul className="cs-caps">
        {CAPABILITIES.map((item) => (
          <li
            key={item.label}
            className={`cs-cap cs-cap-${item.tone}`}
            data-anchor={item.anchor}
            style={{ "--cs-a": item.angle } as CSSProperties}
          >
            <i />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
