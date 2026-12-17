export function Logo({ size = 54 }: { size?: number }) {
  const height = Math.round(size * 1.07);
  return (
    <svg
      className="m-bob"
      width={size}
      height={height}
      viewBox="0 0 80 86"
      aria-hidden="true"
    >
      <path d="M40 6v10" stroke="#F2F2F2" strokeWidth="3" />
      <circle className="m-pulse" cx="40" cy="5" r="5" fill="#F26B1D" />
      <rect x="6" y="16" width="68" height="52" rx="18" fill="#F2F2F2" />
      <rect x="14" y="24" width="52" height="36" rx="12" fill="#050505" />
      <rect className="m-blink" data-beye="L" x="25" y="33" width="10" height="16" rx="5" fill="#F26B1D" />
      <rect className="m-blink" data-beye="R" x="46" y="33" width="10" height="16" rx="5" fill="#F26B1D" />
      <rect x="0" y="34" width="7" height="16" rx="3.5" fill="#F26B1D" />
      <rect x="73" y="34" width="7" height="16" rx="3.5" fill="#F26B1D" />
    </svg>
  );
}

export function LogoLockup({ size = 54, tone = "light" }: { size?: number; tone?: "light" | "ink" }) {
  const color = tone === "ink" ? "#0B0B0C" : "#FFFFFF";
  return (
    <span className="m-lockup">
      <Logo size={size} />
      <span className="m-word" style={{ color, fontSize: Math.round(size * 0.56) }}>
        Cobba Bot
      </span>
    </span>
  );
}
