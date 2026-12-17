const BASE = `https://localhost:${process.env.PORT || 3543}`;
const checks = [];

async function send(method, endpoint, token, body, contentType = 'application/json') {
  const response = await fetch(BASE + endpoint, {
    method,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': contentType } : {})
    },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(5000)
  });
  const raw = await response.text();
  let data = null;
  try { if (raw) data = JSON.parse(raw); } catch { data = raw; }
  return { status: response.status, data };
}

function check(name, actual, expected) {
  const passed = actual === expected;
  checks.push(passed);
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}: ${String(actual)} (harapan ${String(expected)})`);
}

async function main() {
  check('health', (await send('GET', '/health')).status, 200);
  check('REST tanpa token', (await send('GET', '/api/buku')).status, 401);
  check('GraphQL tanpa token', (await send('POST', '/graphql', null, { query: '{ buku { id } }' })).status, 401);

  const badLogin = await send('POST', '/auth/login', null, { username: 'pembaca', password: 'salah' });
  check('Login dengan password salah', badLogin.status, 401);
  const reader = await send('POST', '/auth/login', null, { username: 'pembaca', password: process.env.READER_PASSWORD });
  check('Login pembaca', reader.status, 200);
  const readerToken = reader.data.data.access_token;
  check('Token reader bertipe Bearer', reader.data.data.token_type, 'Bearer');
  check('REST baca reader', (await send('GET', '/api/buku', readerToken)).status, 200);
  check('REST tulis reader ditolak', (await send('POST', '/api/buku', readerToken, { judul: 'Tidak diizinkan', tersedia: true })).status, 403);

  const readerQuery = await send('POST', '/graphql', readerToken, { query: 'query { buku { id judul tersedia } }' });
  check('GraphQL query reader', readerQuery.status, 200);
  check('GraphQL menghasilkan array buku', Array.isArray(readerQuery.data?.data?.buku), true);
  const readerMutation = await send('POST', '/graphql', readerToken, { query: 'mutation { tambahBuku(input:{judul:"Ditolak", tersedia:true}) { id } }' });
  check('GraphQL mutation reader ditolak', readerMutation.data?.errors?.[0]?.extensions?.code, 'FORBIDDEN');

  const admin = await send('POST', '/auth/login', null, { username: 'admin', password: process.env.ADMIN_PASSWORD });
  check('Login admin', admin.status, 200);
  const adminToken = admin.data.data.access_token;
  const created = await send('POST', '/graphql', adminToken, {
    query: 'mutation ($input: BukuInput!) { tambahBuku(input:$input) { id judul tersedia } }',
    variables: { input: { judul: 'Buku Uji GraphQL', tersedia: true } }
  });
  check('Admin menambah buku lewat GraphQL', created.status, 200);
  const id = created.data?.data?.tambahBuku?.id;
  check('ID buku baru tersedia', Boolean(id), true);
  check('REST membaca hasil GraphQL', (await send('GET', `/api/buku/${id}`, readerToken)).status, 200);

  const updated = await send('PUT', `/api/buku/${id}`, adminToken, { judul: 'Buku Uji Diperbarui', tersedia: false });
  check('Admin mengubah buku lewat REST', updated.status, 200);
  check('GraphQL membaca perubahan REST', (await send('POST', '/graphql', readerToken, { query: `query { detailBuku(id: "${id}") { judul tersedia } }` })).data?.data?.detailBuku?.judul, 'Buku Uji Diperbarui');
  check('Admin menghapus buku lewat REST', (await send('DELETE', `/api/buku/${id}`, adminToken)).status, 204);

  const invalidVariable = await send('POST', '/graphql', adminToken, { query: 'query($x: Int!) { buku { id } }', variables: { x: 'salah' } });
  check('GraphQL variable tidak sesuai ditolak', invalidVariable.status, 400);
  const invalidBook = await send('POST', '/api/buku', adminToken, { judul: '   ', tersedia: 'true' });
  check('Validasi buku menolak input salah', invalidBook.status, 400);
  check('Logout admin', (await send('POST', '/auth/logout', adminToken)).status, 204);
  check('Token admin dicabut setelah logout', (await send('GET', '/api/buku', adminToken)).status, 401);

  const docs = await send('GET', '/openapi.json');
  check('Dokumentasi OpenAPI tersedia', docs.status, 200);
  check('OpenAPI menggunakan versi 3.1.0', docs.data?.openapi, '3.1.0');
  const schema = await send('GET', '/graphql-schema');
  check('Schema GraphQL tersedia', schema.status, 200);

  const passed = checks.filter(Boolean).length;
  console.log(`HASIL AKHIR: ${passed}/${checks.length} PASS`);
  if (passed !== checks.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error('ERROR PENGUJIAN:', error.message);
  process.exitCode = 1;
});
