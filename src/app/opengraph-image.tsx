import { ImageResponse } from "next/og";

export const alt = "Cobba Bot. Your back office, on autopilot.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#050505",
          color: "#ffffff",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 8, color: "#F26B1D" }}>COBBA BOT</div>
        <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 24, maxWidth: 900 }}>
          Your back office, on autopilot.
        </div>
        <div style={{ fontSize: 28, marginTop: 28, color: "rgba(255,255,255,0.72)" }}>
          AI mobilisation software. Your data stays in Australia.
        </div>
      </div>
    ),
    { ...size },
  );
}
