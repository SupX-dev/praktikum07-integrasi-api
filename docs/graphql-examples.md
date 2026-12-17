# Dokumentasi GraphQL

Endpoint GraphQL: `POST https://localhost:3543/graphql`

Header yang diperlukan:

```http
Authorization: Bearer <TOKEN_LOGIN>
Content-Type: application/json
```

## Query daftar buku

```json
{
  "query": "query Katalog($q: String) { buku(q: $q) { id judul tersedia } }",
  "variables": { "q": "Kotlin" }
}
```

## Query detail buku

```json
{
  "query": "query Detail($id: ID!) { detailBuku(id: $id) { id judul tersedia } }",
  "variables": { "id": "1" }
}
```

## Mutation tambah buku (admin)

```json
{
  "query": "mutation Tambah($input: BukuInput!) { tambahBuku(input: $input) { id judul tersedia } }",
  "variables": { "input": { "judul": "Integrasi Frontend", "tersedia": true } }
}
```

Mutation `ubahBuku` dan `hapusBuku` juga hanya dapat dipanggil oleh role `admin`. Kesalahan eksekusi resolver dapat menghasilkan HTTP 200 dengan elemen `errors[]`; periksa `errors[].extensions.code`.
