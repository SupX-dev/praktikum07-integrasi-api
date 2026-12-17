const fs = require('node:fs');
const book = {
  type: 'object', required: ['id', 'judul', 'tersedia'],
  properties: { id: { type: 'integer' }, judul: { type: 'string' }, tersedia: { type: 'boolean' } }
};
const input = {
  type: 'object', additionalProperties: false, required: ['judul', 'tersedia'],
  properties: { judul: { type: 'string', minLength: 1, maxLength: 120 }, tersedia: { type: 'boolean' } }
};
const errorResponse = { description: 'Kesalahan dengan struktur success:false dan objek error.' };
const security = [{ bearerAuth: [] }];
const idParameter = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }];
const requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/BukuInput' } } } };
const doc = {
  openapi: '3.1.0',
  info: { title: 'Katalog Perpustakaan Kampus REST - Praktikum 07', version: '1.0.0', description: 'API REST lokal; GraphQL dijelaskan melalui schema SDL dan README.' },
  servers: [{ url: 'https://localhost:3543' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'opaque token' } },
    schemas: { Buku: book, BukuInput: input, Error: { type: 'object', properties: { success: { type: 'boolean', const: false }, error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } } } } } }
  },
  paths: {
    '/health': { get: { summary: 'Memeriksa status server', responses: { '200': { description: 'Server aktif' } } } },
    '/auth/login': { post: { summary: 'Login menggunakan username dan password', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['username', 'password'], properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } } } } } }, responses: { '200': { description: 'Bearer token dan role' }, '400': errorResponse, '401': errorResponse, '429': errorResponse } } },
    '/auth/logout': { post: { summary: 'Mencabut sesi aktif', security, responses: { '204': { description: 'Sesi dihapus' }, '401': errorResponse } } },
    '/api/buku': {
      get: { summary: 'Mengambil daftar buku', security, parameters: [{ name: 'q', in: 'query', schema: { type: 'string', maxLength: 80 } }], responses: { '200': { description: 'Daftar buku' }, '400': errorResponse, '401': errorResponse } },
      post: { summary: 'Menambah buku (admin)', security, requestBody, responses: { '201': { description: 'Buku dibuat dan lokasi resource dikembalikan' }, '400': errorResponse, '401': errorResponse, '403': errorResponse, '415': errorResponse } }
    },
    '/api/buku/{id}': {
      get: { summary: 'Mengambil detail buku', security, parameters: idParameter, responses: { '200': { description: 'Detail buku' }, '400': errorResponse, '401': errorResponse, '404': errorResponse } },
      put: { summary: 'Mengubah buku (admin)', security, parameters: idParameter, requestBody, responses: { '200': { description: 'Buku diperbarui' }, '400': errorResponse, '401': errorResponse, '403': errorResponse, '404': errorResponse } },
      delete: { summary: 'Menghapus buku (admin)', security, parameters: idParameter, responses: { '204': { description: 'Buku dihapus' }, '400': errorResponse, '401': errorResponse, '403': errorResponse, '404': errorResponse } }
    }
  }
};
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/openapi.json', JSON.stringify(doc, null, 2) + '\n');
console.log('OK: docs/openapi.json (OpenAPI 3.1.0)');
