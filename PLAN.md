# Rencana Barengin

> Diperbarui 23 Desember 2026. Cara kerja sistem ada di [`docs/`](./docs/README.md), aturan kerja ada di [`AGENTS.md`](./AGENTS.md).

## Status

Keenam aplikasi dan landing page sudah live. Semua migrasi sudah diterapkan ke database produksi.

| Aplikasi | Yang sudah bisa |
|---|---|
| Kapan Nih? | Tanggal dan jam, ranking hasil, fix-kan, ekspor `.ics`, PWA |
| Sepakat | Satu atau banyak pilihan, tambah pilihan, admin memilih pemenang saat seri |
| Titip | Tambah barang, tandai dibeli atau nggak ada, tutup dan buka daftar |
| Acakin | Roda, bagi kelompok, tukar kado rahasia, riwayat acakan |
| Patungan | Bagi rata, split bill, urunan, status bayar |
| Ikutan | Kuota, cadangan otomatis, daftarkan teman, salin sebagai teks |

## Prioritas

- [ ] **Uji ke 2–3 grup sungguhan.** Masukan nyata lebih berharga daripada fitur baru.
- [ ] **Kunci tagihan Patungan secara atomik**, supaya tidak berbenturan dengan orang yang baru bergabung.
- [ ] **Jadwalkan pembersihan** room dan rate limit lewat pg_cron ([caranya](./docs/guides/deployment.md#pembersihan-terjadwal)).

## Backlog fitur

**Kapan Nih?**
- [ ] Admin mengubah judul, tanggal, dan jam. Jawaban di slot yang dihapus ikut terhapus; slot baru mulai kosong.
- [ ] Lokasi atau catatan acara, tampil juga di file `.ics`
- [ ] Tanda "kamu sudah isi" dan tombol pengingat untuk yang belum mengisi
- [ ] "Vote tempat sekalian?" setelah tanggal fix, tersambung ke Sepakat

**Sepakat**
- [ ] Link per pilihan (sudah didukung `core`, belum ada di API dan UI)
- [ ] Sembunyikan hasil sampai voting ditutup (sudah didukung `core`, belum ada di API dan UI)

**Titip**
- [ ] Catatan per barang di UI (API sudah menerima)
- [ ] Harga per barang dan total per orang
- [ ] Ubah nama dan jumlah barang
- [ ] Daftar yang bisa dipakai ulang
- [ ] Evaluasi notifikasi lewat Web Push

**Acakin**
- [ ] Urutan atau giliran, misalnya piket dan presentasi
- [ ] Pasangan yang tidak boleh saling dapat
- [ ] Pemisahan kapten atau skill saat bagi kelompok

**Patungan**
- [ ] Mode trip: banyak penalang, transfer sesedikit mungkin
- [ ] Kas rutin. Butuh room yang bertahan lebih dari 90 hari

**Lintas aplikasi**
- [ ] Bawa daftar nama ke aplikasi lain, misalnya Ikutan → Acakin atau Patungan, lewat fragmen URL supaya tidak masuk log server
- [ ] PWA manifest untuk Sepakat, Titip, Acakin, Patungan, dan Ikutan

## Backlog teknis

- [ ] Supabase Realtime menggantikan polling 5 detik
- [ ] Cegah nomor acakan kembar di Acakin
- [ ] Cegah pilihan Sepakat hilang saat ditambahkan bersamaan
- [ ] Cabut hak `execute` publik dari `replace_room_entries`
- [ ] Generate tipe database dari Supabase
- [ ] Ignored Build Step di Vercel, supaya tiap push tidak membangun semua project

## Di luar rencana saat ini

- Patungan: scan struk, payment gateway, dan unggah bukti transfer
- Aplikasi native, kecuali kebutuhan notifikasi benar-benar kuat

## Ide cadangan

- **Ucapin**: kartu ucapan bareng. Kandidat terkuat, tetapi butuh penyimpanan foto dan moderasi.
- **Bawa Apa**: bagi tugas membawa barang. Lebih cocok menjadi mode di Titip.
- **Tebak Siapa**: kuis pertemanan. Seru, tetapi sekali pakai dan melenceng dari "urusan bareng".

## Pertanyaan terbuka

- **Monetisasi**: gratis dulu. Opsi nanti: fitur Pro untuk komunitas atau iklan ringan. Vercel Hobby hanya untuk pemakaian nonkomersial.

## Sudah selesai

- **17 Des 2026**: penguatan keamanan link dan rate limit bersama, SEO dan preview link, analytics, mode gelap landing page, pemenang manual saat seri di Sepakat, status "nggak ada" di Titip.
- **14–15 Des 2026**: Acakin, Patungan, dan Ikutan; pemeriksaan jenis room lintas aplikasi; package `app-kit`; maskot.
- **11 Des 2026**: Kapan Nih?, Sepakat, Titip, landing page, dan package `ui`.
