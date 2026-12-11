export type ProductKey = "kapan" | "sepakat" | "titip";

export interface Product {
  key: ProductKey;
  name: string;
  /** What it does, in two words (the card title on the landing page). */
  job: string;
  /** One-line summary for the product card. */
  short: string;
  desc: string;
  /** "Cocok buat" chips. */
  uses: string[];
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
    desc: "Cari tanggal dan jam kumpul yang paling banyak bisa. Tanggal terbaik langsung ketahuan.",
    uses: ["Bukber", "Reuni", "Rapat"],
    url: urls.kapan,
  },
  {
    key: "sepakat",
    name: "Sepakat",
    job: "Voting Tempat",
    short: "Pilih tempat makan, liburan, atau aktivitas bareng.",
    desc: "Voting cepat tanpa login. Tempat makan, tujuan liburan, atau apa pun yang perlu disepakati.",
    uses: ["Tempat makan", "Liburan", "Kegiatan"],
    url: urls.sepakat,
  },
  {
    key: "titip",
    name: "Titip",
    job: "Titip Belanja",
    short: "Kumpulkan daftar belanjaan dengan mudah.",
    desc: "Daftar titipan belanja bersama. Semua tambah sendiri, yang belanja tinggal centang.",
    uses: ["Anak kos", "Keluarga", "Kantor"],
    url: urls.titip,
  },
];

/** The product the hero and final call-to-action lead with. */
export const MAIN_PRODUCT = PRODUCTS[0]!;
