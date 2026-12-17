import { OG_SIZE, productOgImage } from "@bareng/ui/og";
import { OG_NAME, OG_THEME } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Kapan Nih?: Cari tanggal kumpul yang paling banyak bisa.";

/** Link preview for the home page (and any route without its own image). */
export default function OgImage() {
  return productOgImage({ name: OG_NAME, headline: "Cari tanggal kumpul yang paling banyak bisa.", cta: "Buat jadwal", theme: OG_THEME });
}
