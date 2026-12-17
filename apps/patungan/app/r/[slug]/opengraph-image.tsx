import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Undangan Patungan";

/** Link preview shown in WhatsApp and other chats. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "bill");
  return productOgImage({
    name: OG_NAME,
    kicker: snap ? "Ada patungan buat" : undefined,
    headline: snap?.room.title ?? "Urusan bayar bareng jadi jelas.",
    cta: "Cek bagianmu →",
    theme: OG_THEME,
  });
}
