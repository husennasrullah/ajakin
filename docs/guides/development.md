# Pengembangan lokal

## Persiapan

Butuh Node.js 24 (lihat `.nvmrc`).

```bash
corepack enable pnpm
pnpm install
```

## Menjalankan aplikasi

| Aplikasi | Perintah | Alamat |
|---|---|---|
| Kapan Nih? | `pnpm dev:kapan` | <http://localhost:3000> |
| Sepakat | `pnpm dev:sepakat` | <http://localhost:3001> |
| Titip | `pnpm dev:titip` | <http://localhost:3002> |
| Landing page | `pnpm dev:web` | <http://localhost:3003> |
| Acakin | `pnpm dev:acakin` | <http://localhost:3004> |
| Patungan | `pnpm dev:patungan` | <http://localhost:3005> |
| Ikutan | `pnpm dev:ikutan` | <http://localhost:3006> |

`pnpm dev` menjalankan semuanya. Next.js hanya mengizinkan satu `next dev` per folder aplikasi.

## Environment variable

Salin `.env.example` di folder aplikasi menjadi `.env.local`.

| Variabel | Dipakai oleh | Kegunaan |
|---|---|---|
| `SUPABASE_URL` | Keenam aplikasi | URL project Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Keenam aplikasi | **Rahasia**, khusus server |
| `NEXT_PUBLIC_SITE_URL` | Semua | URL dasar untuk link dan metadata. Di produksi, jika kosong, memakai domain asli |
| `ALLOW_MEMORY_STORE` | Keenam aplikasi | `1` mengizinkan produksi tanpa Supabase, khusus uji coba |
| `NEXT_PUBLIC_<APLIKASI>_URL` | Landing page | Mengganti link produk. Jika kosong, memakai port lokal atau domain produksi |

Tanpa kedua variabel Supabase, aplikasi memakai penyimpanan memori.

Untuk sementara mengabaikan `.env.local` dan memakai memori:

```bash
cd apps/titip
SUPABASE_URL= SUPABASE_SERVICE_ROLE_KEY= pnpm dev
```

## Menghubungkan Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Jalankan semua file di `supabase/migrations/` secara berurutan lewat **SQL Editor**, atau pakai `supabase db push`.
3. Isi `.env.local` dengan Project URL dan secret key dari halaman API Keys. Key lama `service_role` juga bisa dipakai.
4. Mulai ulang server.

Keenam aplikasi memakai nilai Supabase yang sama.

## Pengujian

```bash
pnpm test        # unit test core dan app-kit
pnpm typecheck
pnpm build       # jangan dijalankan selagi next dev aktif
```

- Alur API: jalankan [Postman collection](../api/README.md#postman) dalam mode memori.
- Tampilan: periksa pada lebar 390px, dan pastikan tetap rapi di 320px.
- Data uji di Supabase asli diberi judul `TES … - hapus`, lalu dihapus setelah selesai.

## Menambah aplikasi baru

1. Tulis README di `apps/<aplikasi>/` dan siapkan desain di `docs/design/<aplikasi>/`.
2. Tambahkan nilai baru untuk `rooms.type` lewat migrasi, lalu perbarui `RoomType`.
3. Tulis aturan bisnis dan unit test di `packages/core`.
4. Buat route API dan halaman. Contoh paling ringkas ada di `apps/ikutan`.
5. Tambahkan perintah `dev:<aplikasi>`, produk di `apps/web/lib/products.ts`, dan folder di Postman collection.
6. Ikuti [panduan deployment](./deployment.md).
