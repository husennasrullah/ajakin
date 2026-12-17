import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Undangan Titip";

/** Link preview shown in WhatsApp and other chats. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "list");
  return productOgImage({
    name: OG_NAME,
    kicker: snap ? "Mau titip apa?" : undefined,
    headline: snap?.room.title ?? "Satu daftar buat semua titipan.",
    cta: "Tulis titipanmu →",
    theme: OG_THEME,
  });
}
