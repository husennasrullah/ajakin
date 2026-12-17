import { getRoomSnapshot, getStore } from "@bareng/core/server";
import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Undangan Sepakat";

/** Link preview shown in WhatsApp and other chats. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await getRoomSnapshot(getStore(), slug, "poll");
  return productOgImage({
    name: OG_NAME,
    kicker: snap ? "Ayo voting" : undefined,
    headline: snap?.room.title ?? "Bingung milih? Voting aja.",
    cta: "Kasih suaramu →",
    theme: OG_THEME,
  });
}
