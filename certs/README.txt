Sertifikat self-signed localhost untuk pengujian lokal Praktikum 07.
- localhost.crt : sertifikat TLS (SAN DNS:localhost dan IP:127.0.0.1)
- localhost.key : private key TLS yang cocok dengan sertifikat.
Masa berlaku sertifikat: 7 hari sejak dibuat.
Jangan gunakan untuk server publik/produksi. Jangan unggah private key ke repositori.
Paket ini merupakan paket praktikum lokal agar pengguna dapat menguji server tanpa membuat sertifikat ulang.
Sesuai modul, hapus folder certs/ dan file .env dari salinan yang akan dikumpulkan jika dosen meminta keduanya tidak disertakan.
