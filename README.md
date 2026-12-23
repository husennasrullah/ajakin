# Barengin

**Urusan bareng, tanpa ribet.** Barengin adalah kumpulan aplikasi web kecil untuk urusan grup: buat, bagikan link, lalu semua orang ikut mengisi. Tanpa akun dan tanpa instalasi.

🌐 [barengin.web.id](https://barengin.web.id)

## Aplikasi

| Aplikasi | Kegunaan | Link |
|---|---|---|
| **Kapan Nih?** | Cari tanggal dan jam kumpul yang cocok untuk semua orang | [kapan-nih.barengin.web.id](https://kapan-nih.barengin.web.id) |
| **Sepakat** | Voting cepat | [sepakat.barengin.web.id](https://sepakat.barengin.web.id) |
| **Titip** | Daftar titipan belanja bersama | [titip.barengin.web.id](https://titip.barengin.web.id) |
| **Acakin** | Putar roda, bagi kelompok, dan tukar kado | [acakin.barengin.web.id](https://acakin.barengin.web.id) |
| **Patungan** | Bagi rata, split bill, dan urunan | [patungan.barengin.web.id](https://patungan.barengin.web.id) |
| **Ikutan** | Daftar ikut kegiatan dengan kuota dan cadangan otomatis | [ikutan.barengin.web.id](https://ikutan.barengin.web.id) |

## Cara kerja

1. Seseorang membuat room dan mendapat dua link: link publik untuk dibagikan dan link admin yang dirahasiakan.
2. Teman membuka link publik, menulis nama, lalu mengisi.
3. Hasilnya diperbarui otomatis di semua perangkat, dan admin menutup room setelah selesai.

## Teknologi

- **Next.js 16**, **React 19**, dan **Tailwind CSS 4**
- **TypeScript** dengan mode strict
- **Supabase** (Postgres), satu database untuk semua aplikasi
- **pnpm workspaces** dan **Turborepo**
- **Vitest** untuk unit test, **Vercel** untuk hosting

## Mulai cepat

Butuh Node.js 24 (lihat `.nvmrc`).

```bash
git clone https://github.com/husennasrullah/ajakin.git
cd ajakin
corepack enable pnpm
pnpm install
pnpm dev:kapan
```

Buka <http://localhost:3000>. Tanpa Supabase pun aplikasi bisa dicoba penuh karena datanya disimpan di memori, tetapi data itu hilang setiap kali server dimulai ulang.

Untuk menghubungkan Supabase atau menjalankan aplikasi lain, baca [panduan pengembangan](./docs/guides/development.md).

## Struktur repo

```
apps/
  kapan/  sepakat/  titip/  acakin/  patungan/  ikutan/
  web/          landing page
packages/
  core/         aturan bisnis, validasi, dan akses database
  app-kit/      helper API, identitas browser, dan URL situs
  ui/           komponen dan gaya bersama
supabase/       migrasi database
docs/           dokumentasi
```

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm dev:<aplikasi>` | Menjalankan satu aplikasi, misalnya `pnpm dev:titip` |
| `pnpm test` | Unit test |
| `pnpm typecheck` | Pemeriksaan tipe TypeScript |
| `pnpm build` | Build produksi semua aplikasi |

## Dokumentasi

| Topik | Isi |
|---|---|
| [Arsitektur](./docs/architecture/overview.md) | Susunan sistem, alur request, dan keputusan teknis |
| [Model data](./docs/architecture/data-model.md) | Tabel, jenis room, dan entry |
| [Keamanan](./docs/architecture/security.md) | Token, hak akses, dan pengelolaan rahasia |
| [API](./docs/api/README.md) | Semua endpoint dan Postman collection |
| [Pengembangan](./docs/guides/development.md) | Setup lokal, Supabase, dan pengujian |
| [Deployment](./docs/guides/deployment.md) | Vercel, domain, dan migrasi |
| [Desain](./docs/design/README.md) | Acuan tampilan dan panduan gaya |
| [Rencana](./PLAN.md) | Status, prioritas, dan backlog |

Aturan kerja untuk developer dan AI agent ada di [AGENTS.md](./AGENTS.md).
