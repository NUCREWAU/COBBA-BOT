/**
 * Visual tokens taken from the COBBA BOT home page (cobba-home.html).
 * Tailwind's theme in src/app/globals.css mirrors these values.
 * The product name is always COBBA BOT, in capitals.
 */
export const tokens = {
  color: {
    background: "#050505",
    text: "#FFFFFF",
    textSoft: "rgba(255,255,255,0.66)",
    textMuted: "rgba(255,255,255,0.74)",
    line: "rgba(255,255,255,0.10)",
    glass: "rgba(255,255,255,0.035)",
    glassStrong: "rgba(255,255,255,0.06)",
    accent: "#F26B1D",
    accentSoft: "#FFB68A",
    accentDeep: "#E0560F",
    danger: "#FF5A4E",
    yes: "#E2B340",
    na: "#1D6FB8",
    paper: "#FAFAF8",
    ink: "#0B0B0C",
    inkMuted: "#4A4A4A",
    paperLine: "#E6E4DE",
    footer: "#08080A",
  },
  radius: {
    card: "20px",
    pill: "999px",
    control: "10px",
  },
  grid: "96px",
  font: {
    display: "Space Grotesk, sans-serif",
    body: "Inter, system-ui, sans-serif",
    accent: "Instrument Serif, serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
  },
  shadow: {
    glow: "0 0 40px rgba(242,107,29,0.45)",
    cardHover:
      "0 0 0 1px rgba(242,107,29,0.4), 0 18px 50px rgba(242,107,29,0.15)",
  },
} as const;

export const motion = {
  float: "float 3s ease-in-out infinite",
  blink: "blink 4s infinite",
  pulse: "pulse 1.4s ease-in-out infinite",
  grid: "gridmove 4s linear infinite",
  scan: "scan 6s linear infinite",
  caret: "caret 1s step-end infinite",
  marquee: "marquee 60s linear infinite",
  ring: "rot 60s linear infinite",
  ringReverse: "rotr 40s linear infinite",
  ringSlow: "rot 90s linear infinite",
} as const;
