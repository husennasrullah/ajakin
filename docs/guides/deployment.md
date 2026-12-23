# Deployment

Setiap aplikasi adalah satu project Vercel yang terhubung ke repo yang sama.

| Root Directory | Domain |
|---|---|
| `apps/web` | `barengin.web.id` |
| `apps/kapan` | `kapan-nih.barengin.web.id` |
| `apps/sepakat` | `sepakat.barengin.web.id` |
| `apps/titip` | `titip.barengin.web.id` |
| `apps/acakin` | `acakin.barengin.web.id` |
| `apps/patungan` | `patungan.barengin.web.id` |
| `apps/ikutan` | `ikutan.barengin.web.id` |

## Membuat project

1. Impor repo di Vercel, lalu pilih **Root Directory** sesuai tabel dan preset **Next.js**.
2. Aktifkan **Include source files outside of the Root Directory** supaya `packages/*` ikut di-build.
3. Isi environment variable:
   - Aplikasi: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `NEXT_PUBLIC_SITE_URL`.
   - Landing page: `NEXT_PUBLIC_SITE_URL`. `NEXT_PUBLIC_<APLIKASI>_URL` hanya perlu diisi jika domainnya berbeda dari bawaan.
4. Pasang domain dan aktifkan Web Analytics.

Variabel `NEXT_PUBLIC_*` ditanam saat build, jadi perubahannya butuh deploy ulang.

## Migrasi database

Terapkan migrasi **sebelum** merilis kode yang membutuhkannya, dengan menempelkan isi file ke Supabase SQL Editor sesuai urutan nama:

| File | Isi |
|---|---|
| `20261211000000_init.sql` | Tabel utama dan fungsi dasar |
| `20261214000000_add_new_room_types.sql` | Jenis room Acakin, Patungan, dan Ikutan |
| `20261217000000_shared_rate_limit.sql` | Rate limit bersama. Tanpa ini, semua penulisan dibalas 503 |

Ketiganya sudah diterapkan ke database produksi.

## Pembersihan terjadwal

Aktifkan pg_cron di Supabase, lalu jalankan sekali:

```sql
select cron.schedule('purge-expired-rooms', '0 3 * * *', 'select public.purge_expired_rooms()');
select cron.schedule('purge-expired-rate-limits', '0 4 * * *', 'select public.purge_expired_rate_limits()');
```

Tanpa jadwal ini, room kedaluwarsa tetap tidak bisa dibuka, tetapi datanya masih tersimpan.

## Setelah deploy

- Buka halaman depan dan pastikan `robots.txt` serta `sitemap.xml` memakai domain produksi.
- Coba bagikan satu link untuk memeriksa gambar preview.
- Room uji diberi judul `TES … - hapus`, lalu dihapus dari database.
