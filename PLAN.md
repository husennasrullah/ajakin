# Plan: Kapan Nih? → Sepakat → Titip

> **Status (11 Des 2026):** MVP Kapan Nih? sudah dibangun di `apps/kapan` dengan gaya "Playful pop". Supabase sudah terhubung. Panduan teknis: `AGENTS.md`.

Tiga aplikasi kecil yang di depan terlihat terpisah, tapi di belakangnya **satu codebase, satu database, satu "room engine"**.

| App | Fungsi | Isi room |
|---|---|---|
| **Kapan Nih?** | Cari tanggal kumpul bareng | Tanggal + ketersediaan tiap orang |
| **Sepakat** | Voting cepat tanpa login | Pilihan + suara |
| **Titip** | Daftar titipan belanja bersama | Barang + siapa yang nitip + status dibeli |

Urutan: Kapan Nih? sampai matang → Sepakat → Titip.

---

## 1. Platform: Web (PWA), bukan native mobile

Alasan:
- **Inti produknya adalah link yang dibagikan.** Teman yang diajak harus bisa langsung buka dari WhatsApp tanpa install apa pun. Kalau harus download aplikasi dulu, kebanyakan orang batal ikut.
- Pemakaiannya sesekali, bukan harian, jadi orang malas install.
- Satu codebase jalan di HP dan laptop, tanpa review Play Store / App Store.
- Biaya rendah, rilis cepat.

Tetap **mobile-first** (mayoritas dibuka dari WA di HP) dan dibuat **PWA**, supaya pembuat acara yang sering pakai bisa "Add to Home Screen".
Aplikasi native baru dipertimbangkan nanti, kalau Titip butuh push notification yang kuat.

---

## 2. Tech stack

| Bagian | Pilihan | Alasan |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | SSR untuk preview link di WA (OG image), ekosistem besar |
| Styling | Tailwind CSS + shadcn/ui | Cepat, konsisten antar 3 app |
| Database + Realtime | **Supabase** (Postgres + Realtime) | Free tier cukup, realtime bawaan, tidak perlu server sendiri |
| Monorepo | pnpm workspaces + Turborepo | Satu repo, 3 app, package bersama |
| Deploy | Vercel (1 project per app) | Gratis untuk awal, domain terpisah per app |
| OG image | `@vercel/og` | Preview link yang menarik saat dibagikan di WA |
| Analytics | Plausible / Umami | Ringan, tanpa cookie banner |

---

## 3. Struktur repo

```
when-yh/
├── apps/
│   ├── kapan/        # Kapan Nih?  (fase 1)
│   ├── sepakat/      # Sepakat     (fase 2)
│   └── titip/        # Titip       (fase 3)
├── packages/
│   ├── core/         # Room engine: tipe, tanggal, ranking (client-safe)
│   │   └── server/   # Store (memori + Supabase), validasi, token, rate limit
│   └── ui/           # (nanti, saat Sepakat mulai) komponen bersama
├── supabase/
│   └── migrations/
├── AGENTS.md
├── PLAN.md
└── turbo.json
```

Aturan: **semua logika room ada di `packages/core`**. App cuma berisi tampilan dan logika khusus jenis room-nya.

---

## 4. Room engine (bagian bersama)

### Konsep
- **Room**: satu acara / voting / daftar titipan. Punya `type`: `schedule | poll | list`.
- **Link publik**: `kapan.nih/r/x7k2pq` → siapa pun bisa ikut.
- **Link admin (rahasia)**: `kapan.nih/r/x7k2pq?admin=<token>` → untuk edit/tutup room. Tidak perlu akun.
- **Peserta**: cukup isi nama. Identitas disimpan sebagai token di `localStorage`, jadi bisa edit jawabannya sendiri kalau buka lagi dari HP yang sama.

### Skema database (draft)

```sql
rooms (
  id            uuid pk,
  slug          text unique,        -- pendek, untuk URL
  type          text,               -- 'schedule' | 'poll' | 'list'
  title         text,
  description   text,
  config        jsonb,              -- opsi khusus per type (rentang tanggal, multi-vote, dll)
  admin_token   text,               -- hash
  status        text,               -- 'open' | 'closed'
  created_at    timestamptz,
  expires_at    timestamptz         -- auto hapus, misal 60 hari setelah dibuat
)

participants (
  id            uuid pk,
  room_id       uuid fk,
  name          text,
  token_hash    text,               -- untuk edit jawaban sendiri
  created_at    timestamptz
)

entries (
  id              uuid pk,
  room_id         uuid fk,
  participant_id  uuid fk,
  kind            text,             -- 'availability' | 'vote' | 'item'
  key             text,             -- pembeda per entry, mis. tanggal; unik per (participant, kind, key)
  payload         jsonb,
  updated_at      timestamptz
)
```

Satu tabel `entries` dengan `payload` JSON dipakai oleh ketiga app:
- Kapan Nih?: `{ date: "2027-01-10", status: "yes" | "maybe" | "no" }`
- Sepakat: `{ option_id: "..." }`
- Titip: `{ name: "Indomie goreng", qty: 2, note: "...", bought: false }`

### Keamanan
- Tulis data **lewat server (Route Handlers / Server Actions)** yang memeriksa token, bukan langsung dari client ke Supabase.
- Row Level Security: client hanya boleh **baca** room berdasarkan slug.
- Rate limit pembuatan room dan entry (per IP) supaya tidak di-spam.
- Slug acak minimal 6–8 karakter supaya room tidak bisa ditebak.

---

## 5. Fase 1: Kapan Nih? (MVP)

### Alur pengguna
1. **Buat acara**: judul ("Bukber SMA 2015"), pilih rentang atau beberapa tanggal kandidat, opsional deskripsi.
2. **Bagikan**: tombol "Kirim ke WhatsApp" + salin link. Simpan link admin dan tampilkan peringatan "simpan link ini".
3. **Teman buka link**: isi nama → tap tanggal: ✅ bisa / 🤔 mungkin / ❌ tidak bisa.
4. **Hasil realtime**: heatmap tanggal, tanggal terbaik di paling atas ("7 dari 9 orang bisa"), daftar siapa yang belum bisa.
5. **Admin**: kunci tanggal final → semua yang buka link melihat "Fix: Sabtu, 10 Jan".

### Fitur MVP
- [x] Buat acara dengan tanggal kandidat (pilih di kalender)
- [x] Halaman room: isi nama + pilih ketersediaan
- [x] Edit jawaban sendiri (via token di localStorage)
- [x] Ringkasan: ranking tanggal terbaik + heatmap
- [x] Live update (polling 5 detik; Supabase Realtime menyusul)
- [x] Link admin: tetapkan tanggal final (menutup acara), buka lagi
- [ ] Link admin: edit judul/tanggal acara
- [x] Tombol share WhatsApp + OG image dinamis ("Bukber SMA 2015 — pilih tanggalmu")
- [x] Bahasa Indonesia, format tanggal lokal, mobile-first
- [x] PWA manifest + ikon
- [x] Auto-expire room lama (kolom `expires_at` + fungsi `purge_expired_rooms`, tinggal dijadwalkan pg_cron)

### Sudah selesai setelah MVP
- ✅ Pilihan jam/slot waktu (jam opsional, berlaku untuk semua tanggal, tombol "Bisa semua" per tanggal)
- ✅ Export file .ics setelah tanggal final (termasuk jam, durasi default 2 jam WIB)

### Backlog fitur berikutnya (urut prioritas)
1. **Deploy ke Vercel + uji ke 2–3 grup sungguhan.** Prioritas utama: masukan nyata lebih berharga dari fitur baru. Env Supabase yang sama dipasang di Vercel; set `NEXT_PUBLIC_SITE_URL` ke domain produksi.
2. **Admin bisa edit acara**: ganti judul, tambah/hapus tanggal dan jam setelah link tersebar. Perlu aturan untuk jawaban di slot yang dihapus (ikut terhapus) dan slot baru (kosong untuk semua).
3. **Lokasi / catatan acara**: kolom opsional "di mana" + link Google Maps, tampil di kartu acara dan di file .ics.
4. **"Vote tempat sekalian?"**: setelah tanggal fix, tombol yang membuat room Sepakat terhubung (awal dari Fase 2).
5. **Tanda "kamu sudah isi" + pengingat ringan**: tandai di halaman kalau device ini sudah menjawab; tombol share WA khusus untuk mengingatkan yang belum isi. Pengingat otomatis (email/WA) menyusul.

6. **Landing page payung (`apps/web`)**: ✅ sudah dibangun (statis, `pnpm dev:web`, port 3003), sesuai desain di `docs/design/barengin.png`. Nama payung "Barengin" (satu konstanta di `packages/ui/src/brand.ts`), domain `barengin.web.id`. Struktur: `barengin.web.id` untuk landing, lalu `kapan-nih.`, `sepakat.`, `titip.` sebagai subdomain. Badge status dan tombol pada kartu produk mengikuti env `NEXT_PUBLIC_{KAPAN,SEPAKAT,TITIP}_URL`; jika belum terisi, kartu menampilkan "Segera hadir". Tombol "Kabari saya" sudah dihapus. Sudah live di `barengin.web.id`. Desain ulang (11 Des 2026) mengikuti `docs/design/barengin.png`: gaya lebih lembut khusus landing, dengan ilustrasi hero.

   - ✅ Perapihan UI (14 Des 2026): hero HP lebih ringkas dan navigasi keyboard lebih jelas; kartu produk detail dengan header berwarna, badge, dan tombol dipertahankan.
   - ✅ Copy landing (14 Des 2026): kalimat lebih ringkas dan spesifik, klaim FAQ disesuaikan dengan perilaku aplikasi, footer menjelaskan kegunaan produk, dan skala desktop diperkecil.

**Keputusan deploy (11 Des 2026):** satu project Vercel **per app**, repo sama (bukan satu deploy dengan routing/multi-zones). Alasan: build dan rilis terpisah (Kapan bisa live duluan), satu app error tidak menjatuhkan yang lain, identitas localStorage memang per-origin, dan `packages/core` + `packages/ui` + Supabase tetap dipakai bersama.

| Project | Root Directory | Domain |
|---|---|---|
| kapan | `apps/kapan` | `kapan-nih.barengin.web.id` |
| sepakat | `apps/sepakat` | `sepakat.barengin.web.id` |
| titip | `apps/titip` | `titip.barengin.web.id` |
| web | `apps/web` | `barengin.web.id` |

- Aktifkan "Include source files outside of the Root Directory" (default aktif), supaya `packages/*` ikut ke build.
- Env kapan/sepakat/titip: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL` (URL project itu sendiri). Env web: `NEXT_PUBLIC_{KAPAN,SEPAKAT,TITIP}_URL`. Kunci diisi sendiri di dashboard Vercel.
- Urutan: deploy `kapan` + uji grup nyata → deploy `web` (isi `NEXT_PUBLIC_KAPAN_URL`) → `sepakat` dan `titip` setelah dites → isi URL-nya di `web`, redeploy.
- Nanti: "Ignored Build Step" (`npx turbo-ignore`) agar tiap push tidak membangun keempat project. Rate limiter di memori perlu dipindah ke store bersama sebelum launch. Vercel Hobby hanya untuk non-komersial.
- Belum ada commit; Vercel butuh repo di GitHub, jadi commit pertama + push dibutuhkan lebih dulu.



Catatan teknis yang juga menunggu: Supabase Realtime menggantikan polling, rate limiter bersama (bukan di memori), font Bricolage di OG image (lihat `AGENTS.md`).

### Definisi selesai fase 1
- Bisa dipakai end-to-end di HP tanpa login
- Preview link di WA tampil rapi
- Diuji ke 2–3 grup teman sungguhan; catat masukan

---

## 6. Fase 2: Sepakat

Pakai ulang ~80% dari fase 1 (room, peserta, share, polling). Komponen bersama sudah diekstrak ke `packages/ui`.

Sudah jadi (`apps/sepakat`, jalan dengan `pnpm dev:sepakat`):
- [x] Buat voting: pertanyaan + 2–12 pilihan
- [x] Mode: satu pilihan / boleh banyak pilihan
- [x] Peserta boleh menambah pilihan (opsional)
- [x] Vote, ubah suara, hasil live (polling 5 detik)
- [x] Admin: tutup voting (pemenang = suara terbanyak) dan buka lagi
- [x] Logika inti + 14 unit test di `packages/core` (`polls.ts`)

Sudah ada di core, belum di UI:
- [ ] Link per pilihan (mis. Google Maps untuk tempat)
- [ ] Sembunyikan hasil sampai voting ditutup
- [ ] Admin memilih pemenang manual saat seri
- [ ] OG image + PWA manifest
- [ ] Uji terhadap Supabase sungguhan dan deploy (butuh `apps/sepakat/.env.local`)

Belum:
- **Integrasi:** dari Kapan Nih?, setelah tanggal fix → "Vote tempat sekalian?"

---

## 7. Fase 3: Titip

Sudah jadi (`apps/titip`, jalan dengan `pnpm dev:titip`, port 3002):
- [x] Buat daftar: judul, pembeli (opsional), tempat belanja (opsional)
- [x] Siapa saja yang punya link menambah barang (nama, jumlah)
- [x] Pembeli (admin) centang "sudah dibeli", hapus barang apa pun, tutup/buka daftar
- [x] Peserta menghapus titipannya sendiri selama belum dibeli
- [x] Live update (polling 5 detik)
- [x] Logika inti + 11 unit test di `packages/core` (`lists.ts`)

Belum:
- [x] Uji alur API terhadap Supabase sungguhan (`apps/titip/.env.local` sudah ada)
- [ ] Deploy
- [ ] Catatan per barang di UI (core sudah menerima `note`)
- [ ] Harga per item → total per orang (siapa harus bayar berapa)
- [ ] Room bisa "dipakai ulang" (misal grup kos yang titip tiap minggu)
- [ ] Edit nama/jumlah barang
- [ ] OG image + PWA manifest
- [ ] Di sini notifikasi lebih penting → evaluasi Web Push (PWA)

---

## 8. Urutan kerja (checklist teknis)

**Setup**
- [x] `git init`, pnpm workspace, Turborepo
- [x] `tsconfig.base.json` bersama (eslint + preset tailwind bersama: nanti saat app kedua)
- [x] `supabase/migrations` skema awal
- [x] Project Supabase terhubung (region + migrasi awal sudah jalan)
- [ ] Generate types dari Supabase ke `packages/core`

**Core**
- [x] `packages/core`: createRoom, getRoomBySlug, joinRoom, upsertEntry, closeRoom
- [x] Generator slug + admin token (hash di DB)
- [ ] Supabase Realtime (ganti polling)
- [x] Rate limiting
- [x] Unit test untuk core

**App Kapan Nih?**
- [x] Halaman buat acara
- [x] Halaman room (isi + hasil)
- [x] Halaman/mode admin
- [x] OG image dinamis
- [x] PWA
- [ ] Deploy ke Vercel + domain

---

## 9. Pertanyaan terbuka

- **Domain**: misalnya `kapannih.id`, `sepakat.id`, `titip.in` (cek ketersediaan dan harga).
- **Monetisasi** (nanti): gratis dulu. Opsi ke depan: fitur "Pro" untuk komunitas/kantor (branding, room permanen, export), atau iklan ringan.
- **Nama repo**: `when-yh` boleh tetap, atau ganti jadi nama payung, misalnya `bareng`.
