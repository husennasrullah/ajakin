import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Ikutan: Daftar ikut kegiatan lewat satu link.";

/** Link preview for the home page (and any route without its own image). */
export default function OgImage() {
  return productOgImage({ name: OG_NAME, headline: "Daftar ikut kegiatan lewat satu link.", cta: "Buka pendaftaran", theme: OG_THEME });
}
