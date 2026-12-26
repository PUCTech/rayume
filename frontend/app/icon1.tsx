import { ImageResponse } from "next/og";
import { Mark, accent } from "./banner";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// The favicon as a large PNG, for what doesn't read the SVG: Google's favicon service, which Claude's directory uses.
// The manta is bigger than on apple-icon.tsx, since these show it at 28px. Square corners: they round them.
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: accent }}>
        <Mark height={440} color="#fff" />
      </div>
    ),
    size,
  );
}
