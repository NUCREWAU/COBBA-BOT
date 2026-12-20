import { ImageResponse } from "next/og";

export const neutralIconSize = { width: 32, height: 32 };
export const neutralIconType = "image/png";

export function neutralIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0F1215",
        }}
      />
    ),
    neutralIconSize,
  );
}
