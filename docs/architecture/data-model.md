# Model data

Sumber kebenarannya adalah [`supabase/migrations`](../../supabase/migrations). Semua aplikasi memakai database yang sama.

```mermaid
erDiagram
  rooms ||--o{ participants : "punya"
  rooms ||--o{ entries : "punya"
  participants ||--o{ entries : "mengisi"
  rooms {
    uuid id PK
    text slug UK
    text type
    text title
    text description
    jsonb config
    text admin_token_hash
    text status
    jsonb final
    timestamptz created_at
    timestamptz expires_at
  }
  participants {
    uuid id PK
    uuid room_id FK
    text name
    text token_hash
    timestamptz created_at
  }
  entries {
    uuid id PK
    uuid room_id FK
    uuid participant_id FK
    text kind
    text key
    jsonb payload
    timestamptz updated_at
  }
```

- `status` bernilai `open` atau `closed`. `final` menyimpan hasil akhir.
- Room kedaluwarsa 90 hari setelah dibuat. Room yang kedaluwarsa dianggap tidak ada, dan peserta serta entry-nya ikut terhapus saat room dihapus.
- Peserta unik per `(room_id, token_hash)`; entry unik per `(participant_id, kind, key)`.
- Entry dibaca berurutan menurut `updated_at`, lalu `key`. Antrean Ikutan bergantung pada urutan ini.
- Tabel `rate_limits` terpisah dari room: satu penghitung per hash IP dan jenis aksi.

## `config` dan `final` per jenis room

| `type` | `config` | `final` |
|---|---|---|
| `schedule` | `dates`, `times?` | `{ slot }` |
| `poll` | `options[] { id, label, url? }`, `multi`, `allowAdd`, `hideResultsUntilClosed` | `{ optionId, tiedWith? }` |
| `list` | `store?`, `shopper?` | tidak dipakai |
| `draw` | `mode`, `groupBy?`, `removeWinner?`, `selfJoin?`, `budget?`, `date?` | `{ number, winnerId?, winnerName?, groups? }` |
| `bill` | `mode`, `total?`, `target?`, `fixedAmount?`, `taxPercent?`, `servicePercent?`, `discount?`, `payTo?` | `{ amounts, total, target? }` |
| `signup` | `quota`, `date?`, `time?`, `place?`, `fee?` | tidak dipakai |

Room Patungan lama bisa memakai `tax` dan `service` dalam rupiah tetap, bukan persen.

## Jenis entry

| Aplikasi | `kind` | `key` | `payload` |
|---|---|---|---|
| Kapan Nih? | `availability` | tanggal atau tanggal + jam | `{ status: yes \| maybe \| no }` |
| Sepakat | `vote` | id pilihan | `{}` |
| Titip | `item` | id barang | `{ name, qty, note?, bought, unavailable? }` |
| Acakin | `member` | id nama | `{ name, wishlist? }` |
| Acakin | `draw` | nomor acakan | hasil acakan |
| Acakin | `gift` (**rahasia**) | id nama pemberi | `{ targetId }` |
| Patungan | `member` | id peserta | `{ name, amount?, payer? }` |
| Patungan | `bill_item` | id pesanan | `{ name, price, qty }` |
| Patungan | `claim` | `<id peserta>:<id pesanan>` | `{ itemId }` |
| Patungan | `payment` | id peserta | `{ status: pending \| transferred \| received }` |
| Ikutan | `seat` | `<id peserta>:0-self` atau `:1-friend` | `{ name, self }` |

Status inti atau cadangan di Ikutan dihitung dari urutan, tidak pernah disimpan.

## Fungsi database

| Fungsi | Kegunaan |
|---|---|
| `replace_entries` | Mengganti entry satu peserta dalam satu transaksi |
| `replace_room_entries` | Mengganti satu jenis entry untuk seluruh room |
| `consume_rate_limit` | Menambah dan memeriksa penghitung rate limit secara atomik |
| `purge_expired_rooms` | Menghapus room kedaluwarsa |
| `purge_expired_rate_limits` | Menghapus penghitung lama |

Dua fungsi `purge_*` perlu dijadwalkan sendiri lewat pg_cron; lihat [panduan deployment](../guides/deployment.md#pembersihan-terjadwal).

## Mengubah skema

Tambahkan file baru di `supabase/migrations/`; jangan mengubah migrasi yang sudah diterapkan. Jika `RoomStore` berubah, perbarui adapter memori dan Supabase sekaligus.
