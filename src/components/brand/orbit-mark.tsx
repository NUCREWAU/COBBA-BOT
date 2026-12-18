import type { CSSProperties } from "react";
import { BotFace } from "@/components/brand/bot-face";

const NODES = [
  { label: "MOBE PACK", angle: -90, tone: "warm" },
  { label: "REF 1", angle: -30, tone: "white" },
  { label: "VEVO", angle: 30, tone: "orange" },
  { label: "DoT", angle: 90, tone: "white" },
  { label: "MEDICAL", angle: 150, tone: "orange" },
  { label: "FORMS", angle: 210, tone: "orange" },
] as const;

export function OrbitMark({ size = 148 }: { size?: number }) {
  return (
    <div className="orbit-mark">
      <span className="orbit-glow" />
      <span className="orbit-ring orbit-ring-inner" />
      <div className="orbit-spin">
        <span className="orbit-ring orbit-ring-outer" />
        {NODES.map((node) => (
          <span
            key={node.label}
            className={`orbit-node ${node.tone}`}
            style={{ ["--orbit-a" as string]: `${node.angle}deg` } as CSSProperties}
          >
            <span className="orbit-label">
              <i />
              {node.label}
            </span>
          </span>
        ))}
      </div>
      <BotFace size={size} />
    </div>
  );
}
