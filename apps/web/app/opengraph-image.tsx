import { ImageResponse } from "next/og";
import { OG_FONT, ogFonts } from "@bareng/ui/og";
import { BRAND_NAME } from "@bareng/ui";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND_NAME}: urusan bareng, tanpa ribet`;

/** Link preview for the landing page. */
export default async function OgImage() {
  const dot = (left: number, top: number, background: string) => (
    <div
      style={{ position: "absolute", left, top, width: 78, height: 78, borderRadius: 9999, background, border: "6px solid #1B1736", display: "flex" }}
    />
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFF8EA", padding: 56, position: "relative", fontFamily: OG_FONT }}>
        <div style={{ position: "absolute", top: -140, right: -100, width: 460, height: 460, borderRadius: 9999, background: "#FFD23F", display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ position: "relative", width: 130, height: 92, display: "flex" }}>
              {dot(0, 10, "#5B3DF5")}
              {dot(28, 0, "#FF7A59")}
              {dot(52, 14, "#7FE0C2")}
            </div>
            <span style={{ fontSize: 48, fontWeight: 800, color: "#1B1736" }}>{BRAND_NAME}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <span style={{ fontSize: 112, fontWeight: 800, lineHeight: 1, color: "#1B1736", letterSpacing: -4 }}>
              Urusan bareng, tanpa ribet.
            </span>
            <span style={{ fontSize: 34, fontWeight: 700, color: "#4A4566" }}>
              Tanggal kumpul · voting · titip belanja
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
