/** The one Cobba Bot logo: white head, black visor, two orange eyes. No antenna. */
export function BotMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <rect width="30" height="30" rx="9" fill="#F5F5F5" />
      <rect x="5" y="9" width="20" height="12" rx="4" fill="#050505" />
      <rect x="10" y="12.5" width="4" height="5" rx="2" fill="#F26B1D" />
      <rect x="16" y="12.5" width="4" height="5" rx="2" fill="#F26B1D" />
    </svg>
  );
}
