# Keamanan

## Identitas dan hak akses

Tidak ada akun. Hak akses ditentukan oleh token acak 24 byte:

| Pemegang | Didapat dari | Bisa apa |
|---|---|---|
| Siapa pun dengan link publik | Slug 8 karakter | Melihat room dan ikut mengisi |
| Peserta | Respons saat pertama kali mengisi | Mengubah isiannya sendiri |
| Admin | Respons saat membuat room | Mengatur, menutup, dan membuka room |

- Database hanya menyimpan hash SHA-256 dari token. Hash tidak pernah dikirim ke browser.
- Token disimpan di localStorage dan dibagikan lewat fragmen URL (`#admin=…`, `#me=…`), yang tidak ikut terkirim ke server saat halaman dibuka. Kapan Nih?, Sepakat, dan Titip masih menerima link lama `?admin=…`.
- Token yang hilang tidak bisa dipulihkan. Siapa pun yang memegang link admin adalah admin.
- Isi room, termasuk info rekening di Patungan, terlihat oleh semua orang yang punya link.

## Perlindungan di server

- Browser tidak pernah mengakses Supabase langsung. RLS aktif tanpa policy, dan server memakai service-role key.
- Snapshot dan pemeriksaan admin selalu mencocokkan jenis room, sehingga room satu aplikasi tidak bisa dibuka dari aplikasi lain.
- Hasil tukar kado (`gift`) dibuang dari semua snapshot, termasuk untuk admin. Hanya endpoint `/gift` dengan token peserta yang dapat membacanya. Pemilik database secara teknis tetap bisa melihatnya.
- Pembuatan room dibatasi 10 kali per jam dan penulisan 60 kali per menit untuk tiap IP. IP disimpan dalam bentuk hash.
- Semua aplikasi mengirim `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, dan `Permissions-Policy`.
- Halaman room diberi `noindex`.

## Rahasia

`SUPABASE_SERVICE_ROLE_KEY` memberi akses penuh ke database.

- Simpan hanya di `.env.local` dan environment variable Vercel.
- Jangan pernah memberinya awalan `NEXT_PUBLIC_`, karena nilainya akan ikut terkirim ke browser.
- Git mengabaikan semua file `.env*` kecuali `.env.example`, juga file environment Postman.

Memeriksa apakah ada file rahasia yang ikut terlacak:

```bash
git ls-files | grep -E '\.env' | grep -v '\.env\.example$'   # harus kosong
```

Jika key terlanjur ter-push, **ganti key di Supabase terlebih dahulu**, lalu perbarui Vercel dan `.env.local`. Menghapus file atau riwayat git saja tidak cukup.

## Keterbatasan yang diketahui

- Penguncian tagihan Patungan dan pendaftaran peserta adalah dua penulisan terpisah, sehingga bisa berbenturan jika terjadi bersamaan.
- Nomor acakan Acakin bisa kembar jika dua perangkat admin mengacak pada saat yang sama.
- Dua orang yang menambah pilihan Sepakat pada saat yang sama bisa membuat salah satunya hilang.
- Fungsi `replace_room_entries` tidak mencabut hak `execute` dari peran publik, berbeda dari fungsi lain. RLS seharusnya tetap menahan aksesnya, tetapi haknya sebaiknya dicabut lewat migrasi baru.
