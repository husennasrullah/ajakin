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

6. **Landing page payung (`apps/web`)**: ✅ sudah dibangun (statis, `pnpm dev:web`, port 3003), sesuai desain di `docs/design/barengin.png`. Nama payung "Barengin" (satu konstanta di `packages/ui/src/brand.ts`), domain `barengin.web.id`. Struktur: `barengin.web.id` untuk landing dan subdomain per app. Badge status dan tombol pada keenam kartu produk mengikuti env `NEXT_PUBLIC_{KAPAN,SEPAKAT,TITIP,ACAKIN,PATUNGAN,IKUTAN}_URL`; jika belum terisi di produksi, kartu menampilkan "Segera hadir". Tombol "Kabari saya" sudah dihapus. Landing sudah live di `barengin.web.id`; tiga app baru masih lokal. Desain ulang (11 Des 2026) mengikuti `docs/design/barengin.png`: gaya lebih lembut khusus landing, dengan ilustrasi hero.

   - ✅ Perapihan UI (14 Des 2026): hero HP lebih ringkas dan navigasi keyboard lebih jelas; kartu produk detail dengan header berwarna, badge, dan tombol dipertahankan.
   - ✅ Copy landing (14 Des 2026): kalimat lebih ringkas dan spesifik, klaim FAQ disesuaikan dengan perilaku aplikasi, footer menjelaskan kegunaan produk, dan skala desktop diperkecil.
   - ✅ Skala landing (14 Des 2026): hero, kartu, dan jarak bagian diperkecil untuk desktop dan HP; enam kartu menjadi tiga kolom di desktop, tombol tetap minimal 44px.
   - ✅ Landing umum untuk enam app (15 Des 2026): tombol hero dan CTA penutup jadi "Pilih aplikasi" (ke #produk), FAQ menyebut semua app, chip Patungan muat satu baris. Di HP, kartu produk jadi carousel geser dengan pemilih ikon (`components/ProductRail.tsx`); desktop tetap grid tiga kolom.
   - ✅ Maskot produk (15 Des 2026): enam karakter transparan dibuat dengan imagegen sesuai fungsi dan warna tiap app; tampil di halaman buat masing-masing app dan kartu produk landing.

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
- Nanti: "Ignored Build Step" (`npx turbo-ignore`) agar tiap push tidak membangun keempat project. Vercel Hobby hanya untuk non-komersial.
- Belum ada commit; Vercel butuh repo di GitHub, jadi commit pertama + push dibutuhkan lebih dulu.



Catatan teknis yang juga menunggu: Supabase Realtime menggantikan polling (lihat `AGENTS.md`).

### Sudah selesai: penguatan keamanan (17 Des 2026)

- [x] Next.js dinaikkan ke `16.5.2` di semua app dan paket terkait.
- [x] Link admin baru Kapan Nih?, Sepakat, dan Titip memakai fragmen `#admin=`; link lama `?admin=` tetap diterima.
- [x] Rate limit penulisan memakai fungsi Supabase atomik yang dibagi semua instance Vercel. Migrasi `supabase/migrations/20261217000000_shared_rate_limit.sql` diterapkan ke database live pada 17 Des 2026; alur create → jawab → edit → finalisasi diuji dan room uji dihapus. Penjadwalan pembersihan masih menyusul seperti komentar di file SQL.

### Sudah selesai: preview link, SEO, dan header (17 Des 2026)

- [x] `og:image` landing sempat menunjuk `http://localhost:3003` karena `NEXT_PUBLIC_SITE_URL` kosong di Vercel. `siteUrl()` sekarang jatuh ke domain produksi kalau env kosong (landing dan keenam app).
- [x] Keenam app punya gambar OG halaman depan (maskot + warna app, `@bareng/ui/og`) dan gambar OG per room dengan judul room (Kapan Nih? tetap pakai gambarnya sendiri); `og:title`/`og:description` room ikut judul room.
- [x] `robots.txt`, `sitemap.xml`, dan canonical halaman depan untuk landing dan keenam app (`/api/` di-disallow; room tetap `noindex`).
- [x] Header keamanan di semua project: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- [x] Halaman 404 landing sendiri (bahasa Indonesia, tombol ke beranda), plus `favicon.ico`, `apple-icon.png`, dan web manifest landing.
- [x] Gambar OG memakai font Bricolage Grotesque (TTF statis di `packages/ui/fonts`, lisensi OFL).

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
- [x] Admin memilih pemenang manual saat seri
- [x] OG image
- [ ] PWA manifest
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
- [x] Admin menandai barang "Nggak ada" kalau tidak ketemu di toko (juga setelah daftar ditutup)

Belum:
- [x] Uji alur API terhadap Supabase sungguhan (`apps/titip/.env.local` sudah ada)
- [ ] Deploy
- [ ] Catatan per barang di UI (core sudah menerima `note`)
- [ ] Harga per item → total per orang (siapa harus bayar berapa)
- [ ] Room bisa "dipakai ulang" (misal grup kos yang titip tiap minggu)
- [ ] Edit nama/jumlah barang
- [x] OG image
- [ ] PWA manifest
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

---

## 10. Fase 4–6: tiga app baru (RENCANA)

> Ditulis 14 Des 2026. Acakin, Patungan, dan Ikutan sudah punya MVP lokal. Migrasi dan deployment app baru belum dilakukan.

| App | Fungsi | `rooms.type` | Port | Subdomain |
|---|---|---|---|---|
| **Acakin** | Roda, bagi kelompok, tukar kado | `draw` | 3004 | `acakin.` |
| **Patungan** | Bagi rata, split bill, urunan | `bill` | 3005 | `patungan.` |
| **Ikutan** | Daftar ikut dengan kuota + cadangan | `signup` | 3006 | `ikutan.` |

Urutan yang disarankan: **fondasi → Acakin → Patungan → Ikutan.** Acakin duluan karena tukar kado ramai di akhir tahun dan logikanya paling kecil. Kalau momen itu tidak dikejar, Patungan boleh duluan karena dipakai sepanjang tahun.

Keenam app jadi satu alur: Kapan Nih? (tanggal) → Sepakat (tempat) → Ikutan (siapa yang ikut) → Acakin (bagi tim) → Titip (belanja) → Patungan (bayar).

### 10.1 Fondasi (sebelum app pertama)

- [ ] **Migrasi baru** (satu file untuk ketiga app, dijalankan di Supabase SQL Editor): izinkan tipe `draw`, `bill`, `signup` di `rooms.type`. Tidak perlu tabel baru.
- [ ] **Perbaiki API room lintas app** (wajib sebelum tukar kado live): lihat rinciannya di 10.1a.
- [x] **Keluarkan salinan `lib/{api,local,site}.ts`** ke `packages/app-kit`. Kunci localStorage lama (`titip:me:…` dst.) tetap sama supaya identitas pengguna tidak hilang.
- [x] **Satu helper pembuat room** di core (slug unik + token admin), dipakai jadwal, voting, dan daftar.
- [x] **Samakan urutan entry di kedua store.** `putEntry` di store memori sekarang mempertahankan posisi entry saat diperbarui, seperti Supabase. Ini penting untuk antrean Ikutan.
- [x] **Konsep anggota**: Acakin dan Patungan memakai entry `member`; Ikutan memakai `seat` karena setiap nama butuh posisi antrean. Nama bisa dihapus tanpa menulis ulang `config`.

Fondasi lokal: migrasi untuk tiga tipe baru dan penggantian entry rahasia secara atomik sudah disiapkan di `supabase/migrations/20261214000000_add_new_room_types.sql`, tetapi belum diterapkan ke database live. Rancangan Acakin disetujui dan berada di `docs/design/acakin.html`; app lokalnya ada di `apps/acakin/`.

### 10.1a Perbaikan: API room tidak memeriksa tipe

**Masalah.** Semua app memakai database yang sama, tapi sebagian kode core tidak memeriksa `rooms.type`. Siapa pun yang punya slug bisa membaca room Titip lewat API Kapan Nih?. Dampaknya sekarang kecil, karena slug itu memang sudah membuka isi yang sama di app asalnya. Dampaknya jadi serius begitu ada data rahasia seperti hasil tukar kado.

| Titik | Sebelum perbaikan |
|---|---|
| `getRoomSnapshot` → `GET /api/rooms/[slug]` (kapan, sepakat, titip) | Mengembalikan room tipe apa pun |
| `getRoomSnapshot` → `opengraph-image.tsx` (kapan) | Tidak memeriksa tipe sebelum membuat gambar preview |
| `isRoomAdmin` → `POST /api/rooms/[slug]/admin` (ketiganya) | Menjawab "admin" untuk room app lain (tetap butuh token admin yang benar) |
| `finalizeSchedule` dengan `slot: null` | Bisa membuka lagi dan menghapus hasil room tipe lain (tetap butuh token admin yang benar) |

Yang sudah aman: halaman `/r/[slug]`, kirim jawaban jadwal, dan semua fungsi tulis voting dan daftar.

**Perbaikan**
- [x] `getRoomSnapshot` dan `isRoomAdmin` menerima tipe room sebagai parameter **wajib**, supaya TypeScript menolak pemanggil yang lupa. Tipe tidak cocok = dianggap tidak ditemukan (404 / bukan admin).
- [x] `finalizeSchedule` menolak room selain `schedule`.
- [x] Sesuaikan semua pemanggil: route, halaman, dan gambar OG di ketiga app.
- [x] Siapkan daftar jenis entry rahasia di core (mis. `gift`) yang selalu dibuang dari snapshot, termasuk untuk admin.
- [x] Unit test: tiap tipe room dibaca dengan tipe yang salah → ditolak; entry rahasia tidak pernah muncul di snapshot.
- [x] Uji `curl`: buat room Titip, buka lewat API Kapan Nih? dan Sepakat → 404; lewat Titip tetap normal. Room tes dihapus setelahnya.
- [ ] **Deploy ulang kapan, sepakat, dan titip.** Selama salah satunya masih memakai kode lama, celahnya masih terbuka. Tukar kado baru boleh live setelah ini.

Tidak butuh migrasi, dan link yang sudah tersebar tetap jalan.

### 10.2 Acakin

- [x] Percepat pembuatan room dengan banyak nama awal: simpan peserta dan entry dalam dua batch database, bukan beberapa query per nama.
- [x] Tampilkan indikator loading bersama saat aksi pengguna memakan waktu di keenam app.
- [x] Jelaskan ketika roda berisi lebih dari 24 nama dan sediakan tautan ke daftar lengkap; label di irisan terlalu rapat untuk dibaca.
- [x] Bedakan judul, penjelasan, dan contoh isian form Acakin untuk mode roda, bagi kelompok, dan tukar kado.

Pembeda dari situs roda biasa: **hasil diacak di server dan tercatat**, jadi satu grup melihat hasil yang sama, dan kocok ulang ketahuan ("Kocokan ke-3").

**MVP**
- [x] **Roda (lokal)**: isi nama/pilihan, putar, satu hasil. Opsi "keluarkan yang sudah kena" (cocok untuk kocok arisan).
- [x] **Bagi kelompok (lokal)**: tentukan jumlah kelompok *atau* orang per kelompok; sisa dibagi serata mungkin.
- [x] **Tukar kado (lokal)**: peserta gabung sendiri lewat link, isi nama + wishlist; admin isi budget + tanggal, lalu kocok. Minimal 3 orang.
- [x] Riwayat kocokan + share hasil ke WA (roda dan kelompok saja).

MVP Acakin sudah dibuat dan diuji dengan store memori, tetapi belum diuji terhadap Supabase karena migrasi belum diterapkan. Kartu Acakin sudah ada di landing dengan status "Segera hadir" sampai URL live dikonfigurasi. Belum ada project Vercel atau subdomain untuk Acakin.

**Menyusul**
- Urutan/giliran (piket, presentasi), pasangan yang tidak boleh saling dapat, pemisahan kapten/skill di kelompok.

**Aturan tukar kado**
- Acak daftar lalu sambungkan melingkar: tidak ada yang dapat diri sendiri dan semua pasti kebagian.
- Tiap orang hanya bisa melihat targetnya sendiri lewat endpoint khusus yang memeriksa token peserta. **Admin juga tidak bisa melihat.** (Pemilik database secara teknis tetap bisa.)
- Setelah dikocok, pendaftaran terkunci. Kalau ada yang batal, kocok ulang semuanya.
- Identitas ada di localStorage, dan bisa hilang kalau ganti HP atau pindah dari browser bawaan WA. Karena itu setiap peserta mendapat **link pribadi** untuk disimpan.

**Data**: config `{ mode, groupBy?, removeWinner?, budget?, date? }`; entries `member`, `draw` (riwayat), `gift` (rahasia).

**Perlu pengecualian desain**: aturan gerak di `AGENTS.md` melarang animasi besar. Putaran roda butuh satu animasi ±3 detik, dan langsung tampil hasil jika `prefers-reduced-motion` aktif.

### 10.3 Patungan

MVP lokal ada di `apps/patungan/`, dengan referensi tiga layar di `docs/design/patungan.html`. Kartu landing sudah ditambahkan dengan status "Segera hadir" sampai URL produksi diisi. Belum diuji terhadap Supabase atau dipasang di Vercel.

- [x] Bagi rata dengan pembulatan rupiah yang jumlahnya tetap persis.
- [x] Split bill: pesanan dapat dipilih bersama, pajak/servis/diskon dibagi proporsional.
- [x] Urunan: target, nominal bebas atau tetap, dan progres pembayaran diterima.
- [x] Info rekening opsional, tanda transfer peserta, konfirmasi admin, dan pengingat WA.
- [x] Logika inti dan unit test di `packages/core`.
- [ ] Uji terhadap Supabase dan pasang di Vercel setelah migrasi diterapkan.
- [ ] Kunci tagihan secara atomik terhadap pendaftaran serentak sebelum dibuka untuk publik.

Semua mode MVP punya **satu penerima uang** (admin), sehingga layar hasilnya sama: daftar orang × nominal × status bayar.

| Mode | Contoh | Cara hitung |
|---|---|---|
| **Bagi rata** (MVP) | Sewa lapangan, bensin | Total ÷ jumlah orang |
| **Split bill** (MVP) | Makan bareng | Tiap orang pilih pesanannya; item bisa dibagi berdua; pajak, servis, dan diskon dibagi proporsional |
| **Urunan** (MVP) | Kado, sumbangan | Ada target + progres; nominal bebas atau dipatok |
| **Trip** (menyusul) | Liburan, banyak yang nalangin | Banyak pengeluaran → siapa transfer ke siapa, transaksi sesedikit mungkin |
| **Kas rutin** (ide) | Kas kelas, iuran kos | Tagihan per bulan; butuh room lebih lama dari 90 hari |

**Fitur MVP lain**
- [x] Info rekening / e-wallet penerima + tombol salin (opsional).
- [x] Peserta menandai "Sudah transfer" → admin menandai "Sudah diterima".
- [x] Tombol "Colek via WA" berisi daftar yang belum bayar.

**Aturan**
- Uang disimpan sebagai rupiah bulat. Sisa pembagian disebar Rp1-an supaya jumlahnya **selalu persis sama** dengan total.
- Tagihan harus dikunci admin sebelum orang bisa bayar; nominal disalin ke `final` supaya tidak berubah di tengah jalan. Split bill tidak bisa dikunci selama masih ada pesanan yang belum diambil.
- Kita hanya mencatat, **tidak memegang uang**. "Sudah transfer" adalah pengakuan peserta, bukan bukti bayar.
- Nomor rekening terlihat oleh siapa pun yang punya link; beri tahu admin saat mengisinya.

**Tidak dibuat dulu**: scan struk, payment gateway, unggah bukti transfer.

**Data**: config `{ mode, total?, target?, fees?, payTo? }`; entries `member`, `bill_item`, `claim`, `payment`.

### 10.4 Ikutan

MVP lokal ada di `apps/ikutan/`, dengan referensi tiga layar di `docs/design/ikutan.html`. Kartu landing sudah ditambahkan dengan status "Segera hadir" sampai URL produksi diisi. Belum diuji terhadap Supabase atau dipasang di Vercel.

Dipilih 14 Des 2026 dari beberapa ide berikut; sisanya disimpan sebagai cadangan.

| Ide | Isi | Penilaian |
|---|---|---|
| **Ikutan** (dipilih) | Daftar ikut futsal, trip, kelas, dengan kuota | Menggantikan kebiasaan copas "List futsal: 1. Budi 2. …" di grup WA yang sering saling timpa. Dipakai mingguan. |
| **Ucapin** | Kartu ucapan rame-rame untuk ultah, perpisahan, wisuda | Gampang menyebar dan berkesan. Lebih jarang dipakai, dan nanti butuh penyimpanan foto + moderasi. Cadangan terkuat. |
| **Bawa Apa** | Bagi tugas bawa barang untuk piknik/potluck | Berguna, tapi lebih cocok jadi mode di Titip. |
| **Tebak Siapa** | Kuis "seberapa kenal kamu sama aku?" | Seru dan viral, tapi sekali pakai dan melenceng dari "urusan bareng". |

**MVP Ikutan**
- [x] Buat daftar: judul, kuota, dan opsional tanggal, jam, tempat, biaya per orang.
- [x] Satu tombol "Ikut"; boleh mendaftarkan teman (+1).
- [x] Kuota penuh → otomatis masuk **cadangan**. Ada yang batal → cadangan teratas naik.
- [x] Admin bisa hapus nama, ubah kuota, tutup pendaftaran.
- [x] "Salin sebagai teks": daftar bernomor siap tempel ke WA.
- [ ] Uji terhadap Supabase dan pasang di Vercel setelah migrasi diterapkan.

**Aturan**: status inti/cadangan **dihitung dari urutan daftar**, tidak disimpan. Jadi dua orang yang daftar bersamaan tidak bisa membuat kuota jebol.

**Data**: config `{ quota, date?, time?, place?, fee? }`; entries `seat` (satu entry per nama).

### 10.5 Tema warna (usulan)

Kontras teks sudah dihitung, semuanya di atas 4,5:1.

| App | Ground | Primary (teks) | Accent |
|---|---|---|---|
| Acakin | pink muda `#FFEEF6` | magenta `#C2186B` (putih) | lime `#B8F04A` |
| Patungan | krem `#FFF8DC` | kuning madu `#FFB31A` (**ink**) | lavender `#B9A5FF` |
| Ikutan | biru muda `#EAF4FF` | biru `#1D5FD1` (putih) | oranye `#FFA24C` |

### 10.6 Langkah per app

1. README di `apps/<app>/` + desain 3 layar (buat, isi, hasil) di `docs/design/` → **disetujui dulu**.
2. Logika + unit test di `packages/core`.
3. Route API dan layar, dicek di lebar 390px.
4. Uji alur terhadap Supabase, lalu hapus data tes.
5. Kartu di landing page, project Vercel, subdomain, env.
6. Coba di 1–2 grup sungguhan sebelum lanjut ke app berikutnya.

**Setelah ketiganya jadi: sambungan antar-app**, misalnya Ikutan → "Bagi tim" (Acakin) atau "Tagih patungan" (Patungan) dengan nama yang sudah terisi. Nama dikirim lewat fragment URL (`#nama=…`) supaya tidak masuk log server.

### 10.7 Yang perlu diputuskan

- [x] App ketiga: **Ikutan**.
- [x] Urutan: **Acakin dulu**. Desain Acakin disetujui dan MVP lokal dikerjakan lebih dulu.
