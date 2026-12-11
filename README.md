# Bareng

Aplikasi web kecil tanpa login: buat, bagikan link, semua orang ikut isi.

- **Kapan Nih?**: cari tanggal dan jam kumpul bareng (`apps/kapan`) — MVP sudah jadi
- **Sepakat**: voting cepat (`apps/sepakat`) — direncanakan
- **Titip**: daftar titipan belanja bersama (`apps/titip`) — direncanakan
- **Landing page** payung "Barengin" (`barengin.web.id`) (`apps/web`) — desain sudah jadi

## Struktur

```
apps/
  kapan/      Kapan Nih? (Next.js)          ← sudah jalan
  web/        landing page                   ← rencana (README)
  sepakat/    Sepakat                        ← rencana (README)
  titip/      Titip                          ← rencana (README)
packages/
  core/       logika room, database, validasi (dipakai semua app)
  ui/         komponen & tema bersama        ← rencana (README)
supabase/     migrasi database (satu database untuk semua app)
docs/design/  desain final (acuan tampilan)
```

Roadmap lengkap ada di [`PLAN.md`](./PLAN.md), panduan untuk developer dan AI agent ada di [`AGENTS.md`](./AGENTS.md).

## Menjalankan secara lokal

Butuh Node 24 (ada `.nvmrc`). Aktifkan pnpm sekali lewat corepack: `corepack enable pnpm`.

```bash
pnpm install
pnpm dev:kapan
```

Buka http://localhost:3000. Tanpa konfigurasi Supabase, app memakai penyimpanan memori: bisa dicoba penuh, tapi data hilang setiap server restart.

## Menghubungkan Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Jalankan isi `supabase/migrations/20261211000000_init.sql` di **SQL Editor** (atau `supabase db push` kalau memakai Supabase CLI).
3. Salin `apps/kapan/.env.example` menjadi `apps/kapan/.env.local`, lalu isi:
   - `SUPABASE_URL`: tombol **Connect** di dashboard, atau Project Settings → Data API → Project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Project Settings → API Keys → **Secret key** (`sb_secret_...`) atau tab Legacy → `service_role` (**rahasia**, hanya untuk server, jangan di-commit)
4. Restart `pnpm dev:kapan`.
5. Opsional: jadwalkan pembersihan acara kedaluwarsa dengan pg_cron (perintahnya ada di komentar file migrasi).

## Perintah lain

```bash
pnpm test        # unit test
pnpm typecheck   # cek tipe TypeScript
pnpm build       # build produksi
```
