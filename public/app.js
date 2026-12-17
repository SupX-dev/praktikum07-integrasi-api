let token = null;
let role = null;
const $ = (id) => document.getElementById(id);

function setStatus(message) { $('status').textContent = message; }
function updateApiExplainer() {
  $('apiExplainer').textContent = $('mode').value === 'rest'
    ? 'GET /api/buku?q=...  ·  POST /api/buku'
    : 'POST /graphql  ·  query buku / mutation tambahBuku';
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let body = null;
  try { if (raw) body = JSON.parse(raw); }
  catch { throw new Error('Respons server bukan JSON yang valid.'); }
  if (!response.ok) throw new Error(body?.error?.message || `HTTP ${response.status}`);
  return body;
}

function renderBooks(items) {
  $('books').replaceChildren();
  $('emptyState').hidden = items.length > 0;
  if (items.length === 0) {
    setStatus('Tidak ada buku yang cocok dengan kata kunci.');
    return;
  }
  for (const book of items) {
    const item = document.createElement('li');
    item.className = 'book-item';
    const number = document.createElement('span');
    number.className = 'book-number';
    number.textContent = String(book.id).padStart(2, '0');
    const info = document.createElement('span');
    info.className = 'book-info';
    const title = document.createElement('span');
    title.className = 'book-title';
    title.textContent = book.judul;
    const id = document.createElement('span');
    id.className = 'book-id';
    id.textContent = `ID buku #${book.id}`;
    info.append(title, id);
    const available = document.createElement('span');
    available.className = `availability${book.tersedia ? '' : ' unavailable'}`;
    available.textContent = book.tersedia ? 'Tersedia' : 'Tidak tersedia';
    item.append(number, info, available);
    $('books').appendChild(item);
  }
  setStatus(`${items.length} buku ditemukan melalui ${$('mode').value.toUpperCase()}.`);
}

async function loadBooks() {
  if (!token) return;
  setStatus('Menghubungkan ke backend...');
  $('load').disabled = true;
  try {
    const keyword = $('search').value.trim();
    let items;
    if ($('mode').value === 'rest') {
      const result = await api(`/api/buku?q=${encodeURIComponent(keyword)}`);
      items = result.data;
    } else {
      const query = 'query Katalog($q: String) { buku(q: $q) { id judul tersedia } }';
      const result = await api('/graphql', {
        method: 'POST', body: JSON.stringify({ query, variables: { q: keyword } })
      });
      if (result.errors?.length) throw new Error(result.errors[0].message);
      items = result.data.buku;
    }
    if (!Array.isArray(items)) throw new Error('Struktur data dari API tidak sesuai.');
    renderBooks(items);
  } catch (error) {
    $('emptyState').hidden = false;
    setStatus(`Gagal memuat data: ${error.message}`);
  } finally {
    $('load').disabled = !token;
  }
}

$('login').addEventListener('click', async () => {
  $('login').disabled = true;
  try {
    const result = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: $('username').value, password: $('password').value })
    });
    token = result.data.access_token;
    role = result.data.role;
    $('password').value = '';
    $('account').textContent = `Login sebagai ${$('username').value} (${role})`;
    $('account').classList.add('logged');
    $('logout').disabled = false;
    $('load').disabled = false;
    $('adminPanel').hidden = role !== 'admin';
    await loadBooks();
  } catch (error) {
    $('account').textContent = `Login gagal: ${error.message}`;
    $('account').classList.remove('logged');
  } finally {
    $('login').disabled = false;
  }
});

$('logout').addEventListener('click', async () => {
  try { if (token) await api('/auth/logout', { method: 'POST' }); }
  catch { /* Kredensial lokal tetap dihapus saat server tidak dapat dijangkau. */ }
  token = null; role = null;
  $('logout').disabled = true;
  $('load').disabled = true;
  $('adminPanel').hidden = true;
  $('books').replaceChildren();
  $('emptyState').hidden = false;
  $('account').textContent = 'Belum login';
  $('account').classList.remove('logged');
  setStatus('Login untuk memulai dan membaca katalog.');
});

$('load').addEventListener('click', loadBooks);
$('search').addEventListener('keydown', (event) => { if (event.key === 'Enter') loadBooks(); });
$('mode').addEventListener('change', () => { updateApiExplainer(); if (token) loadBooks(); });
$('add').addEventListener('click', async () => {
  if (role !== 'admin') return;
  const input = { judul: $('judul').value, tersedia: $('tersedia').checked };
  try {
    if ($('mode').value === 'rest') {
      await api('/api/buku', { method: 'POST', body: JSON.stringify(input) });
    } else {
      const query = 'mutation Tambah($input: BukuInput!) { tambahBuku(input: $input) { id judul } }';
      const result = await api('/graphql', {
        method: 'POST', body: JSON.stringify({ query, variables: { input } })
      });
      if (result.errors?.length) throw new Error(result.errors[0].message);
    }
    $('judul').value = '';
    setStatus('Buku berhasil ditambahkan. Memuat katalog terbaru...');
    await loadBooks();
  } catch (error) {
    setStatus(`Gagal menambah buku: ${error.message}`);
  }
});

updateApiExplainer();
