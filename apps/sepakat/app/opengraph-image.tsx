import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Sepakat: Bingung milih? Voting aja.";

/** Link preview for the home page (and any route without its own image). */
export default function OgImage() {
  return productOgImage({ name: OG_NAME, headline: "Bingung milih? Voting aja.", cta: "Buat voting", theme: OG_THEME });
}
