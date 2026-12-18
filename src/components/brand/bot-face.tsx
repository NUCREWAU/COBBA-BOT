export function BotFace({ size = 128 }: { size?: number }) {
  const height = Math.round(size * 0.82);
  return (
    <span className="bot-face" style={{ width: size, height }} aria-hidden="true">
      <span className="bot-face-screen">
        <i />
        <i />
      </span>
    </span>
  );
}
