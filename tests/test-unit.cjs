const assert = require('node:assert/strict');
const books = require('../src/books.cjs');
const { parseId, validateBook, HttpError } = require('../src/errors.cjs');
let passed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log(`PASS ${name}`); }
  catch (error) { console.error(`FAIL ${name}: ${error.message}`); process.exitCode = 1; }
}
check('data awal berisi dua buku', () => assert.equal(books.list().length, 2));
check('pencarian judul tidak peka kapital', () => assert.equal(books.list('kotlin').length, 1));
check('ID positif diparsing', () => assert.equal(parseId('2'), 2));
check('ID dengan nol di depan ditolak', () => assert.throws(() => parseId('01'), HttpError));
check('validasi buku merapikan judul', () => assert.deepEqual(validateBook({judul:'  Buku Uji  ', tersedia:true}), {judul:'Buku Uji', tersedia:true}));
check('validasi menolak tersedia berupa string', () => assert.throws(() => validateBook({judul:'Buku', tersedia:'true'}), HttpError));
check('tambah buku menghasilkan ID baru', () => { const b=books.create({judul:'Unit Test Baru', tersedia:true}); assert.equal(b.id,3); });
check('ubah buku memperbarui data', () => { const b=books.update(3,{judul:'Unit Test Edit', tersedia:false}); assert.equal(b.judul,'Unit Test Edit'); assert.equal(b.tersedia,false); });
check('detail buku mengambil data terbaru', () => assert.equal(books.detail(3).judul,'Unit Test Edit'));
check('hapus buku menghapus data', () => { assert.equal(books.remove(3),true); assert.throws(() => books.detail(3), HttpError); });
console.log(`HASIL UNIT: ${passed}/10 PASS`);
