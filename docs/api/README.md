# Referensi API

Setiap aplikasi punya API sendiri di `/api/rooms`. API ini dibuat untuk halaman aplikasinya sendiri dan belum berversi, jadi bentuknya bisa berubah.

## Postman

1. Jalankan aplikasi yang ingin dicoba, misalnya `pnpm dev:kapan`.
2. Impor [`barengin.postman_collection.json`](./barengin.postman_collection.json).
3. Jalankan satu folder dari atas ke bawah. Slug, token, dan tanggal contoh terisi otomatis.

Lewat terminal: `npx newman run docs/api/barengin.postman_collection.json --folder "Titip"`.

> **Hati-hati:** collection mengarah ke server lokal. Jika `.env.local` aplikasi berisi Supabase, room uji masuk ke database itu. API tidak punya endpoint hapus room, jadi pakai mode memori untuk mencoba.

| Aplikasi | Variabel | Lokal | Produksi |
|---|---|---|---|
| Kapan Nih? | `kapanUrl` | `http://localhost:3000` | `https://kapan-nih.barengin.web.id` |
| Sepakat | `sepakatUrl` | `http://localhost:3001` | `https://sepakat.barengin.web.id` |
| Titip | `titipUrl` | `http://localhost:3002` | `https://titip.barengin.web.id` |
| Acakin | `acakinUrl` | `http://localhost:3004` | `https://acakin.barengin.web.id` |
| Patungan | `patunganUrl` | `http://localhost:3005` | `https://patungan.barengin.web.id` |
| Ikutan | `ikutanUrl` | `http://localhost:3006` | `https://ikutan.barengin.web.id` |

## Aturan umum

- Isi request dan respons berupa JSON. Request `DELETE` juga membawa JSON.
- Token dikirim di isi request (`adminToken`, `participantToken`), bukan di header.
- Saat pertama kali mengisi, peserta tidak mengirim token. Simpan `participantToken` dari respons untuk mengubah isian nanti.
- Tanggal memakai `YYYY-MM-DD` dan jam `HH:MM` WIB. Uang berupa rupiah bulat.
- Judul maksimal 80 karakter, nama 40, dan satu room maksimal 200 peserta.

### Error

```json
{ "error": "Acara ini sudah ditutup.", "code": "closed" }
```

| Status | `code` | Arti |
|---|---|---|
| 400 | `invalid` | Input salah |
| 403 | `forbidden` | Token salah atau tidak berhak |
| 404 | `not_found` | Room atau data tidak ada, kedaluwarsa, atau milik aplikasi lain |
| 409 | `closed` | Status room tidak mengizinkan aksi ini |
| 409 | `full` | Batas jumlah tercapai |
| 429 | – | Terlalu banyak permintaan |
| 500 | – | Kesalahan server |
| 503 | – | Rate limiter tidak tersedia |

Respons `GET` 404, 429, 500, dan 503 tidak memuat `code`.

### Rate limit

Dihitung per IP: 10 pembuatan room per jam dan 60 penulisan per menit. Dengan Supabase, hitungannya dipakai bersama oleh keenam aplikasi. `GET` tidak dibatasi.

## Endpoint di semua aplikasi

| Method | Path | Isi | Respons |
|---|---|---|---|
| POST | `/api/rooms` | berbeda tiap aplikasi | 201 `{ slug, adminToken }` |
| GET | `/api/rooms/:slug` | – | `{ room, participants, entries }` |
| POST | `/api/rooms/:slug/admin` | `adminToken` | `{ admin: boolean }` |

`adminToken` hanya diberikan sekali, yaitu saat room dibuat. Bentuk `config`, `final`, dan `entries` dijelaskan di [model data](../architecture/data-model.md).

Pada tabel berikut, path ditulis setelah `/api/rooms/:slug`, tanda `?` berarti opsional, dan respons yang tidak disebut adalah `{ "ok": true }`.

## Kapan Nih?

Buat room: `title`, `dates[]` (1–31, tidak boleh lewat), `description?`, `times[]?` (maksimal 6). Total kombinasi tanggal dan jam maksimal 62.

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/answers` | Peserta | `name`, `answers`, `participantToken?` | Mengganti semua jawaban lama. Respons `{ participantId, participantToken }` |
| POST | `/finalize` | Admin | `adminToken`, `slot` | `slot: null` membuka room lagi |

`answers` memetakan slot ke `yes`, `maybe`, atau `no`:

```json
{ "name": "Budi", "answers": { "2027-01-16T19:00": "yes" } }
```

## Sepakat

Buat room: `title`, `options[]` (2–12, label maksimal 60 karakter), `multi?`, `allowAdd?`.

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/votes` | Peserta | `name`, `optionIds[]`, `participantToken?` | Mengganti suara lama. Respons `{ participantId, participantToken }` |
| POST | `/options` | Peserta jika `allowAdd`, selain itu admin | `label`, `adminToken?` | 201 `{ id, label }` |
| POST | `/finalize` | Admin | `adminToken`, `optionId?`, `reopen?` | Tanpa `optionId`, pilihan teratas menang. `reopen: true` membuka lagi |

## Titip

Buat room: `title`, `shopper?`, `store?` (maksimal 40 karakter).

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/items` | Peserta | `name`, `item`, `qty?` (1–99), `note?`, `participantToken?` | 201 `{ participantId, participantToken, itemId }`. Maksimal 100 barang |
| PATCH | `/items/:itemId` | Admin | `adminToken`, `bought` atau `unavailable` | Keduanya saling membatalkan |
| DELETE | `/items/:itemId` | Pemilik atau admin | `participantToken` atau `adminToken` | Pemilik hanya bisa sebelum dibeli |
| POST | `/status` | Admin | `adminToken`, `closed` | Menutup atau membuka daftar |

## Acakin

Buat room: `title`, `mode`, dan isian sesuai mode:

| Mode | Isian |
|---|---|
| `wheel` | `names[]?` (maksimal 100), `removeWinner?`, `selfJoin?` |
| `groups` | `groupBy { by: "groups" \| "size", value: 2–100 }`, `names[]?`, `selfJoin?` |
| `gift` | `budget?`, `date?` |

Lewat API, `selfJoin` aktif kecuali dikirim `false`.

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/members` | Peserta atau admin | `name`, `wishlist?`, `participantToken?` atau `adminToken` | 201 `{ participantId, memberId, participantToken? }`. Admin tidak bisa menambah peserta tukar kado |
| DELETE | `/members/:memberId` | Pemilik atau admin | `participantToken` atau `adminToken` | Membatalkan hasil tukar kado yang sudah diacak |
| POST | `/me` | Peserta | `participantToken` | `{ participantId, memberId, name, wishlist? }` |
| POST | `/draw` | Admin | `adminToken` | `{ number, winnerId?, winnerName?, groups? }`. Minimal 2 nama, atau 3 untuk tukar kado |
| POST | `/gift` | Peserta | `participantToken` | `{ number, target: { name, wishlist? } }` |

## Patungan

Buat room: `title`, `mode`, `payTo?` (maksimal 160 karakter), dan isian sesuai mode:

| Mode | Isian |
|---|---|
| `equal` | `total`, `adminName?` |
| `split` | `taxPercent?`, `servicePercent?`, `discount?`, `adminName?` |
| `fund` | `target`, `fixedAmount?` |

`adminName` mendaftarkan admin sebagai penalang; respons lalu memuat `participantId`. Tanpa `taxPercent` maupun `servicePercent`, API masih menerima `tax` dan `service` dalam rupiah tetap.

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/members` | Peserta | `name`, `amount?`, `participantToken?` | 201 `{ participantId, participantToken }`. `amount` wajib untuk urunan bebas |
| POST | `/members` | Admin | `adminToken`, `name`, `amount?`, `self?` | 201 `{ participantId }`. `self: true` untuk penalang |
| DELETE | `/members/:participantId` | Admin | `adminToken` | Penalang tidak bisa dihapus |
| POST | `/me` | Peserta | `participantToken` | `{ participantId, name }` |
| POST | `/items` | Peserta atau admin | token, `name`, `price`, `qty?` (1–99) | 201 `{ itemId }`. Split bill saja, maksimal 100 |
| DELETE | `/items/:itemId` | Pembuat pesanan atau admin | token | Pilihan atas pesanan itu ikut terhapus |
| POST | `/claims` | Peserta atau admin | token, `itemId`, `claimed`, `forParticipantId?` | `forParticipantId` khusus admin |
| POST | `/settings` | Admin | `adminToken`, `total?`, `target?`, `taxPercent?`, `servicePercent?`, `discount?`, `payTo?` | Kirim kedua persen bersamaan: yang tidak dikirim menjadi 0 |
| POST | `/lock` | Admin | `adminToken` | `{ amounts, total, target? }`. Semua pesanan harus sudah dipilih |
| POST | `/reopen` | Admin | `adminToken` | Status pembayaran di-reset |
| POST | `/payments` | Peserta | `participantToken`, `status` | `transferred` atau `pending` |
| POST | `/payments` | Admin | `adminToken`, `participantId`, `status` | `received` atau `pending` |

Pembayaran baru bisa dicatat setelah tagihan dikunci; perubahan lain hanya bisa sebelum dikunci.

## Ikutan

Buat room: `title`, `quota` (1–200), `date?`, `time?`, `place?` (maksimal 120 karakter), `fee?`.

| Method | Path | Akses | Isi | Catatan |
|---|---|---|---|---|
| POST | `/seats` | Peserta | `name`, `friendName?`, `participantToken?` | 201 `{ participantId, participantToken, seatIds[] }`. Maksimal satu teman |
| DELETE | `/seats/:seatId` | Pemilik atau admin | `participantToken` atau `adminToken` | Tetap bisa setelah pendaftaran ditutup |
| POST | `/me` | Peserta | `participantToken` | `{ participantId, name }` |
| POST | `/settings` | Admin | `adminToken`, `quota?`, `closed?` | Isi minimal salah satu |
