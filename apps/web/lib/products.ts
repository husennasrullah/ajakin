export type ProductKey = "kapan" | "sepakat" | "titip";

export interface Product {
  key: ProductKey;
  name: string;
  /** What it does, in two words (the card title on the landing page). */
  job: string;
  /** One-line summary for the product card. */
  short: string;
  /** Where the product lives; absent = not published yet. */
  url: string | null;
}

const dev = process.env.NODE_ENV !== "production";

// Each NEXT_PUBLIC_* var is read literally so Next.js can inline it at build time.
// In development an unset URL falls back to the local dev port.
const urls: Record<ProductKey, string | null> = {
  kapan: process.env.NEXT_PUBLIC_KAPAN_URL || (dev ? "http://localhost:3000" : null),
  sepakat: process.env.NEXT_PUBLIC_SEPAKAT_URL || (dev ? "http://localhost:3001" : null),
  titip: process.env.NEXT_PUBLIC_TITIP_URL || (dev ? "http://localhost:3002" : null),
};

export const PRODUCTS: Product[] = [
  {
    key: "kapan",
    name: "Kapan Nih?",
    job: "Jadwal Kumpul",
    short: "Cari tanggal yang cocok untuk semua.",
    url: urls.kapan,
  },
  {
    key: "sepakat",
    name: "Sepakat",
    job: "Voting Tempat",
    short: "Pilih tempat makan, liburan, atau aktivitas bareng.",
    url: urls.sepakat,
  },
  {
    key: "titip",
    name: "Titip",
    job: "Titip Belanja",
    short: "Kumpulkan daftar belanjaan dengan mudah.",
    url: urls.titip,
  },
];

/** The product the hero and final call-to-action lead with. */
export const MAIN_PRODUCT = PRODUCTS[0]!;
