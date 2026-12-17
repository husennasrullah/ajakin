import type { MetadataRoute } from "next";
import { BRAND_NAME } from "@bareng/ui";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} — urusan bareng, tanpa ribet`,
    short_name: BRAND_NAME,
    description: "Atur jadwal, voting, titipan, acakan, patungan, dan pendaftaran lewat satu link.",
    start_url: "/",
    display: "standalone",
    background_color: "#fdfcff",
    theme_color: "#fdfcff",
    lang: "id",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
