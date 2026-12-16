/**
 * Stand-in wordmarks. The original partner PNGs were not in the project upload.
 */
export function Wordmark({ name }: { name: string }) {
  const width = Math.max(120, name.length * 11);
  return (
    <svg viewBox={`0 0 ${width} 28`} role="img" aria-label={name} height="28" width={width}>
      <text
        x="0"
        y="20"
        fill="currentColor"
        fontFamily="Space Grotesk, sans-serif"
        fontSize="18"
        fontWeight="600"
      >
        {name}
      </text>
    </svg>
  );
}

export const PARTNERS = [
  { name: "DocuSign", use: "E-signatures" },
  { name: "Twilio", use: "SMS" },
  { name: "Kinatico CVCheck", use: "Police checks" },
  { name: "Checked.com.au", use: "Background checks" },
  { name: "Knight Health", use: "Medicals, D&A" },
  { name: "Redimed", use: "Medicals, D&A" },
  { name: "Sonic HealthPlus", use: "Medicals, D&A" },
] as const;
