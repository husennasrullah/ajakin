import { ImageResponse } from "next/og";
import { OG_FONT, ogFonts } from "@bareng/ui/og";
import { getRoomSnapshot, getStore } from "@bareng/core/server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Undangan Kapan Nih?";

/** Link preview shown in WhatsApp and other chats. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "schedule");
  const title = snap?.room.title ?? "Kapan Nih?";
  const count = snap?.participants.length ?? 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#F1EDFF", padding: 56, position: "relative", fontFamily: OG_FONT }}>
        <div style={{ position: "absolute", top: -140, right: -100, width: 460, height: 460, borderRadius: 9999, background: "#FFD23F", display: "flex" }} />
        <div style={{ position: "absolute", top: 210, right: 90, width: 90, height: 90, borderRadius: 24, background: "#FF7A59", border: "6px solid #1B1736", transform: "rotate(18deg)", display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: "#5B3DF5", border: "6px solid #1B1736", boxShadow: "6px 6px 0 #1B1736", display: "flex" }} />
            <span style={{ fontSize: 44, fontWeight: 800, color: "#1B1736" }}>Kapan Nih?</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900 }}>
            <span style={{ fontSize: 32, fontWeight: 700, color: "#4A4566" }}>Kamu diajak ke</span>
            <span style={{ fontSize: title.length > 28 ? 72 : 96, fontWeight: 800, lineHeight: 1, color: "#1B1736", letterSpacing: -3 }}>{title}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", background: "#5B3DF5", color: "#fff", border: "6px solid #1B1736", boxShadow: "8px 8px 0 #1B1736", borderRadius: 28, padding: "18px 34px", fontSize: 38, fontWeight: 800 }}>
              Pilih tanggalmu →
            </div>
            {count > 0 && <span style={{ fontSize: 30, fontWeight: 700, color: "#1B1736" }}>{count} orang sudah isi</span>}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
