import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Acakin: Putar roda, bagi kelompok, tukar kado.";

/** Link preview for the home page (and any route without its own image). */
export default function OgImage() {
  return productOgImage({ name: OG_NAME, headline: "Putar roda, bagi kelompok, tukar kado.", cta: "Mulai acak", theme: OG_THEME });
}
