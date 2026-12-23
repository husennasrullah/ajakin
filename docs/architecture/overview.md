# Gambaran sistem

Keenam aplikasi Barengin terlihat terpisah, tetapi memakai satu codebase, satu database, dan satu *room engine*. Sebuah **room** adalah satu acara, voting, daftar titipan, acakan, tagihan, atau daftar ikut.

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| A["Aplikasi Next.js<br/>apps/*"]
  A --> K["packages/app-kit<br/>rate limit, JSON, error"]
  A --> C["packages/core/server<br/>validasi dan aturan"]
  K --> C
  C --> S{RoomStore}
  S -->|produksi| D[(Supabase Postgres)]
  S -->|development tanpa env| M[(Memori)]
```

Landing page (`apps/web`) bersifat statis: tidak memakai `core` maupun database.

## Tanggung jawab tiap bagian

| Bagian | Tanggung jawab |
|---|---|
| `apps/<aplikasi>` | Halaman, route API yang tipis, dan tema |
| `packages/core` | Tipe, tanggal WIB, dan perhitungan yang aman dipakai di browser |
| `packages/core/src/server` | Validasi, aturan bisnis, token, rate limit, dan penyimpanan. Khusus server |
| `packages/app-kit` | Helper route API, identitas di localStorage, dan URL situs |
| `packages/ui` | Komponen, ikon, gaya bersama, dan gambar preview link |

Modul aturan bisnis per jenis room:

| Aplikasi | `rooms.type` | Aturan di server | Perhitungan |
|---|---|---|---|
| Kapan Nih? | `schedule` | `rooms.ts` | `schedule.ts`, `slots.ts` |
| Sepakat | `poll` | `polls.ts` | `poll.ts` |
| Titip | `list` | `lists.ts` | `list.ts` |
| Acakin | `draw` | `draws.ts` | `draw.ts` |
| Patungan | `bill` | `bills.ts` | `bill.ts` |
| Ikutan | `signup` | `signups.ts` | `signup.ts` |

## Alur request tulis

1. Route memeriksa rate limit.
2. `readJson` memastikan isi request berupa objek JSON.
3. Modul di `core` memvalidasi input, memeriksa jenis room dan token, lalu menyimpan lewat `RoomStore`.
4. `RoomError` diubah menjadi status HTTP dengan pesan yang aman ditampilkan. Error lain dicatat di server dan dibalas dengan pesan umum.

## Pembaruan langsung

Halaman room meminta snapshot terbaru setiap 5 detik. Supabase Realtime belum dipakai karena RLS menutup semua akses langsung dari browser.

## Penyimpanan

`getStore()` memilih adapter dari environment:

- `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` terisi: Supabase.
- Kosong saat development: memori, data hilang saat server dimulai ulang.
- Kosong saat produksi: semua request yang butuh data gagal, kecuali `ALLOW_MEMORY_STORE=1`.

Kedua adapter harus berperilaku sama. Unit test memakai adapter memori.

## Keputusan teknis

| Keputusan | Alasan |
|---|---|
| Web, bukan aplikasi native | Inti produk adalah link yang langsung bisa dibuka dari WhatsApp |
| Tanpa akun | Pemakaian sesekali; harus mendaftar dulu membuat orang batal ikut |
| Satu tabel `entries` untuk semua aplikasi | Aplikasi baru cukup menambah jenis room, tanpa tabel baru |
| Satu project Vercel per aplikasi | Rilis terpisah, dan error di satu aplikasi tidak menjatuhkan yang lain |
| Acakan dihitung di server | Semua orang melihat hasil yang sama dan pengulangan tercatat |
| Uang disimpan sebagai rupiah bulat | Jumlah bagian selalu persis sama dengan total |
