# Praktikum 07 - Web Service dengan Backend, Frontend, dan GraphQL

Studi kasus: layanan katalog buku perpustakaan kampus. Proyek menerapkan dua antarmuka API (REST dan GraphQL) pada backend yang sama. Keduanya memakai fungsi bisnis `src/books.cjs` yang sama.

## 1. Teknologi dan persyaratan

- Node.js 24 LTS dan npm.
- Express 5 dan GraphQL.js 16.
- OpenSSL untuk sertifikat HTTPS localhost.
- VS Code dan browser modern.

> Proyek ini merupakan praktikum lokal. Data dan sesi disimpan di memori; sertifikat dibuat sendiri (self-signed). Jangan dipublikasikan sebagai layanan produksi tanpa pengamanan lanjutan.

## 2. Instalasi

Buka Command Prompt pada folder proyek, lalu jalankan:

```bat
npm install
copy .env.example .env
```

Pada paket uji lokal ini, file `.env` sudah disediakan dengan password latihan sementara. Untuk kebutuhan praktikum, Anda boleh mengganti `ADMIN_PASSWORD` serta `READER_PASSWORD` dengan password latihan berbeda minimal 12 karakter. Jangan menggunakan password akun pribadi. File `.env` tidak boleh diunggah ke repositori atau disertakan pada pengumpulan akhir.

`package-lock.json` pada arsip ini adalah file awal. Jalankan `npm install` pada komputer yang terhubung ke registry npm agar dependency Express dan GraphQL terpasang dan lockfile dilengkapi. Setelah lockfile lengkap, pemasangan ulang dapat dilakukan dengan `npm ci`.

## 3. Membuat sertifikat localhost

Folder `certs` pada paket uji lokal ini sudah berisi `localhost.crt` dan `localhost.key`, sehingga Anda tidak perlu menjalankan perintah pembuatan sertifikat lagi. Jika sertifikat hilang atau kedaluwarsa, buat ulang dengan perintah berikut di Command Prompt (OpenSSL harus tersedia di PATH):

```bat
openssl req -x509 -newkey rsa:2048 -sha256 -days 7 -nodes ^
  -keyout certs/localhost.key -out certs/localhost.crt ^
  -subj "/CN=localhost" ^
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

Sertifikat self-signed tidak otomatis dipercaya browser. Gunakan prosedur trust lokal yang diizinkan laboratorium. Jangan menonaktifkan verifikasi TLS secara global.

## 4. Membuat dokumentasi dan menjalankan server

```bat
npm run docs
npm start
```

Buka `https://localhost:3543/`. Jika sertifikat dipercaya browser, halaman katalog akan tampil. Akun latihan: `admin` (role admin) dan `pembaca` (role reader); password dibaca dari `.env`.

## 5. Menjalankan pengujian unit dan integrasi

Jalankan pemeriksaan sintaks dan unit untuk validasi serta operasi data buku:

```bat
npm run check
npm run testunit
```

## 6. Menjalankan pengujian integrasi otomatis

Biarkan server tetap aktif. Buka terminal Command Prompt kedua pada folder proyek, lalu jalankan:

```bat
set NODE_EXTRA_CA_CERTS=%CD%\certs\localhost.crt
npm run testapi
```

Variabel `NODE_EXTRA_CA_CERTS` hanya dipakai pada terminal pengujian tersebut untuk mempercayai sertifikat latihan. Jangan menggunakan `NODE_TLS_REJECT_UNAUTHORIZED=0`.

## 7. Endpoint

| Metode | Endpoint | Keterangan | Hak akses |
|---|---|---|---|
| GET | `/health` | Status server | Publik |
| POST | `/auth/login` | Login dan memperoleh Bearer token | Publik |
| POST | `/auth/logout` | Mencabut sesi | Login |
| GET | `/api/buku` | Daftar buku, mendukung query `q` | Reader/Admin |
| GET | `/api/buku/:id` | Detail buku | Reader/Admin |
| POST | `/api/buku` | Tambah buku | Admin |
| PUT | `/api/buku/:id` | Ubah judul dan ketersediaan | Admin |
| DELETE | `/api/buku/:id` | Hapus buku | Admin |
| POST | `/graphql` | Query dan mutation GraphQL | Login; mutation admin |
| GET | `/openapi.json` | Spesifikasi REST OpenAPI 3.1 | Publik |
| GET | `/graphql-schema` | Schema GraphQL SDL | Publik |

## 8. Akun, token, dan validasi

- Password diolah dengan `scrypt` dan salt acak saat server dimulai.
- Token acak 32 byte (64 karakter heksadesimal); server hanya menyimpan hash SHA-256 token.
- Masa berlaku token 15 menit. Logout menghapus sesi terkait.
- Reader hanya boleh membaca. Admin boleh membaca dan mengubah katalog.
- Judul buku wajib string setelah `trim`, panjang 1-120 karakter; `tersedia` wajib boolean. Field tambahan ditolak.
- Pencarian `q` maksimal 80 karakter; ID buku harus integer positif.
- Request JSON dibatasi 10 KB. Query GraphQL dibatasi panjang 2.000 karakter, 25 field, dan kedalaman 5.

## 9. Dokumentasi GraphQL

Schema: `https://localhost:3543/graphql-schema`
Contoh query dan mutation tersedia pada `docs/graphql-examples.md`. GraphQL memakai body JSON dengan properti `query` dan opsional `variables`. Kesalahan eksekusi resolver dapat dikirim HTTP 200 dengan `errors[]`; lihat `errors[].extensions.code`.

## 10. Struktur proyek

```text
praktikum07-integrasi-api/
├── app.cjs
├── server.cjs
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── src/
│   ├── errors.cjs
│   ├── books.cjs
│   ├── auth.cjs
│   └── graphql.cjs
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── scripts/generate-openapi.cjs
├── tests/test-api.cjs dan test-unit.cjs
├── docs/
│   ├── openapi.json
│   ├── graphql-examples.md
│   └── arsitektur.mmd
└── certs/ (berisi localhost.crt dan localhost.key untuk pengujian lokal)
```

## 11. Batas implementasi

Penyimpanan data dan sesi berbasis `Map`/array memori sehingga seluruh perubahan hilang saat server restart. Login rate limit berjalan pada satu proses. Sertifikat self-signed hanya untuk latihan lokal. Proyek belum memakai database, sistem refresh token, manajemen pengguna persisten, atau konfigurasi produksi.

## 12. Pengumpulan

Sertakan `package.json`, `package-lock.json`, folder `src`, `public`, `docs`, `tests`, `scripts`, `app.cjs`, `server.cjs`, `.env.example`, `.gitignore`, dan README. Jangan sertakan `node_modules`, `.env`, `certs/*.key`, atau `certs/*.crt`. Pada komputer lain buat `.env` dan sertifikat baru, jalankan `npm install`, `npm run docs`, `npm start`, lalu `npm run testapi`.
