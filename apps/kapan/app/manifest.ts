import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kapan Nih? — cari tanggal kumpul bareng",
    short_name: "Kapan Nih?",
    description: "Pilih tanggal kandidat, kirim link, biar temen-temen yang milih.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1edff",
    theme_color: "#f1edff",
    lang: "id",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
