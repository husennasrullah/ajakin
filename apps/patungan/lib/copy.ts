import type { BillMode } from "@bareng/core";

/** Mode-specific wording, so a split bill never reads like a generic "patungan". */
export const MODE_COPY: Record<BillMode, {
  label: string;
  heading: string;
  intro: string;
  titleLabel: string;
  titlePlaceholder: string;
  createButton: string;
  joinButton: string;
  readyLabel: string;
  linkLabel: string;
  adminNote: string;
  lockButton: string;
  lockedStatus: string;
  openStatus: string;
  invite: (title: string, link: string) => string;
  done: (title: string, link: string) => string;
  reminder: (title: string) => string;
}> = {
  equal: {
    label: "Bagi rata",
    heading: "Bagi rata, beres.",
    intro: "Masukkan totalnya, bagikan link, semua kebagian sama rata.",
    titleLabel: "Judul tagihan",
    titlePlaceholder: "Contoh: Sewa lapangan Sabtu",
    createButton: "Buat tagihan & bagikan link",
    joinButton: "Ikut bagi rata",
    readyLabel: "Tagihan siap!",
    linkLabel: "link tagihan",
    adminNote: "Simpan link ini untuk mengunci tagihan dan menandai pembayaran diterima.",
    lockButton: "Kunci tagihan",
    lockedStatus: "tagihan terkunci",
    openStatus: "menunggu tagihan",
    invite: (title, link) => `Ikut bagi rata "${title}" di sini: ${link}`,
    done: (title, link) => `Tagihan "${title}" sudah dikunci. Cek bagianmu di ${link}`,
    reminder: (title) => `Pengingat tagihan "${title}":`,
  },
  split: {
    label: "Split bill",
    heading: "Bayar sesuai pesanan.",
    intro: "Masukkan pesanan dari struk, tiap orang pilih yang dia makan.",
    titleLabel: "Judul split bill",
    titlePlaceholder: "Contoh: Makan malam Jumat",
    createButton: "Buat split bill & bagikan link",
    joinButton: "Ikut split bill",
    readyLabel: "Split bill siap!",
    linkLabel: "link split bill",
    adminNote: "Simpan link ini untuk mengatur pesanan, mengunci tagihan, dan menandai pembayaran diterima.",
    lockButton: "Kunci tagihan",
    lockedStatus: "tagihan terkunci",
    openStatus: "lagi pilih pesanan",
    invite: (title, link) => `Pilih pesananmu buat split bill "${title}" di sini: ${link}`,
    done: (title, link) => `Split bill "${title}" sudah dikunci. Cek bagianmu di ${link}`,
    reminder: (title) => `Pengingat split bill "${title}":`,
  },
  fund: {
    label: "Urunan",
    heading: "Urunan bareng, kelihatan progresnya.",
    intro: "Tentukan target, teman ikut urun, pantau yang sudah masuk.",
    titleLabel: "Judul urunan",
    titlePlaceholder: "Contoh: Kado nikahan Dimas",
    createButton: "Buat urunan & bagikan link",
    joinButton: "Ikut urunan",
    readyLabel: "Urunan siap!",
    linkLabel: "link urunan",
    adminNote: "Simpan link ini untuk menutup urunan dan menandai uang diterima.",
    lockButton: "Tutup urunan",
    lockedStatus: "urunan ditutup",
    openStatus: "urunan masih dibuka",
    invite: (title, link) => `Ikut urunan "${title}" di sini: ${link}`,
    done: (title, link) => `Urunan "${title}" sudah ditutup. Cek bagianmu di ${link}`,
    reminder: (title) => `Pengingat urunan "${title}":`,
  },
};
