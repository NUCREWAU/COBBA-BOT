export function MarketingLockup({ size = 36 }: { size?: number }) {
  const height = Math.round(size * 0.87);
  return (
    <span className="m-lockup">
      {/* The approved no-antenna Cobba Bot mark from the landing pack. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/cobba-bot.svg" alt="" width={size} height={height} />
      <span className="m-word" style={{ color: "#FFFFFF", fontSize: Math.round(size * 0.56) }}>
        Cobba Bot
      </span>
    </span>
  );
}
