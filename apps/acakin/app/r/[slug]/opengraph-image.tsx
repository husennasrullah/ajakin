import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Undangan Acakin";

/** Link preview shown in WhatsApp and other chats. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "draw");
  return productOgImage({
    name: OG_NAME,
    kicker: snap ? "Kamu diajak ikut acakan" : undefined,
    headline: snap?.room.title ?? "Putar roda, bagi kelompok, tukar kado.",
    cta: "Lihat acakan →",
    theme: OG_THEME,
  });
}
