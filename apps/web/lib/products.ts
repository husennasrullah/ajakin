export type ProductKey = "kapan" | "sepakat" | "titip" | "acakin" | "patungan" | "ikutan";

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

/** Ensure URLs have protocol (https:// or http://) so browser doesn't treat them as relative paths. */
function normalizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("localhost")) return `http://${trimmed}`;
  return `https://${trimmed}`;
}

// Each NEXT_PUBLIC_* var is read literally so Next.js can inline it at build time.
// In development an unset URL falls back to the local dev port.
const urls: Record<ProductKey, string | null> = {
  kapan: normalizeUrl(process.env.NEXT_PUBLIC_KAPAN_URL || (dev ? "http://localhost:3000" : "https://kapan-nih.barengin.web.id")),
  sepakat: normalizeUrl(process.env.NEXT_PUBLIC_SEPAKAT_URL || (dev ? "http://localhost:3001" : "https://sepakat.barengin.web.id")),
  titip: normalizeUrl(process.env.NEXT_PUBLIC_TITIP_URL || (dev ? "http://localhost:3002" : "https://titip.barengin.web.id")),
  acakin: normalizeUrl(process.env.NEXT_PUBLIC_ACAKIN_URL || (dev ? "http://localhost:3004" : "https://acakin.barengin.web.id")),
  patungan: normalizeUrl(process.env.NEXT_PUBLIC_PATUNGAN_URL || (dev ? "http://localhost:3005" : "https://patungan.barengin.web.id")),
  ikutan: normalizeUrl(process.env.NEXT_PUBLIC_IKUTAN_URL || (dev ? "http://localhost:3006" : "https://ikutan.barengin.web.id")),
};

export const PRODUCTS: Product[] = [
  {
    key: "kapan",
    name: "Kapan Nih?",
    job: "Jadwal Kumpul",
    short: "Cari tanggal saat paling banyak teman bisa.",
    desc: "Cari tanggal dan jam saat paling banyak teman bisa. Lihat jawabannya sebelum menetapkan jadwal.",
    uses: ["Bukber", "Reuni", "Rapat"],
    url: urls.kapan,
  },
  {
    key: "sepakat",
    name: "Sepakat",
    job: "Voting Tempat",
    short: "Kumpulkan suara untuk memilih tempat atau rencana.",
    desc: "Kumpulkan suara untuk memilih tempat makan, tujuan liburan, atau rencana lain bersama.",
    uses: ["Tempat makan", "Liburan", "Kegiatan"],
    url: urls.sepakat,
  },
  {
    key: "titip",
    name: "Titip",
    job: "Titip Belanja",
    short: "Catat titipan teman, lalu centang yang sudah dibeli.",
    desc: "Catat titipan belanja bersama. Teman menambah barang sendiri, pembeli tinggal centang.",
    uses: ["Anak kos", "Keluarga", "Kantor"],
    url: urls.titip,
  },
  {
    key: "acakin",
    name: "Acakin",
    job: "Acak Bareng",
    short: "Putar roda, bagi kelompok, atau tukar kado bersama.",
    desc: "Putar roda, bagi kelompok, atau tukar kado. Hasil kocokan tercatat dan bisa dibagikan ke grup.",
    uses: ["Arisan", "Bagi tim", "Tukar kado"],
    url: urls.acakin,
  },
  {
    key: "patungan",
    name: "Patungan",
    job: "Bayar Bareng",
    short: "Bagi tagihan dan pantau siapa yang sudah bayar.",
    desc: "Bagi rata, split bill, atau urunan lewat satu link. Tiap orang tahu nominal dan status bayarnya.",
    uses: ["Makan bareng", "Sewa lapangan", "Urunan kado"],
    url: urls.patungan,
  },
  {
    key: "ikutan",
    name: "Ikutan",
    job: "Daftar Ikut",
    short: "Daftar kegiatan dengan kuota dan cadangan otomatis.",
    desc: "Buka pendaftaran lewat satu link. Kuota dan antrean cadangan tertata otomatis, tanpa daftar yang saling timpa.",
    uses: ["Futsal", "Trip", "Kelas"],
    url: urls.ikutan,
  },
];

/** The product the hero and final call-to-action lead with. */
export const MAIN_PRODUCT = PRODUCTS[0]!;
