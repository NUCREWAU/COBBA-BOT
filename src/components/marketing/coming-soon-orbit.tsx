import { BotFace } from "@/components/brand/bot-face";

const CAPABILITIES = [
  "Driver Licence Checks",
  "Working Rights",
  "Headshots",
  "Reference Checks",
  "Custom Forms",
  "E-Signatures",
  "Medical Bookings",
  "Built-in SMS & Email",
  "White-Label Software",
] as const;

export function ComingSoonOrbit() {
  return (
    <article className="cs-card">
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
        <BotFace size={108} />
      </div>
      <h2>
        Meet <em>Cobba Bot.</em>
      </h2>
      <ul className="cs-caps">
        {CAPABILITIES.map((label) => (
          <li key={label}>
            <i />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
