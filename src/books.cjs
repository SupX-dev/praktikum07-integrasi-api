const { HttpError, parseId, validateBook } = require('./errors.cjs');

// Repository/service sederhana dengan penyimpanan dalam memori.
let books = [
  { id: 1, judul: 'Dasar Pemrograman Kotlin', tersedia: true },
  { id: 2, judul: 'Dasar Web Service', tersedia: false }
];
let nextId = 3;

function detail(id) {
  const book = books.find((item) => item.id === parseId(id));
  if (!book) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan.');
  return { ...book };
}

module.exports = {
  list(q = '') {
    if (typeof q !== 'string' || q.length > 80) {
      throw new HttpError(400, 'INVALID_QUERY', 'q maksimal 80 karakter.');
    }
    const keyword = q.trim().toLocaleLowerCase('id-ID');
    return books
      .filter((item) => item.judul.toLocaleLowerCase('id-ID').includes(keyword))
      .map((item) => ({ ...item }));
  },
  detail,
  create(body) {
    const item = { id: nextId++, ...validateBook(body) };
    books.push(item);
    return { ...item };
  },
  update(id, body) {
    const current = books.find((item) => item.id === parseId(id));
    if (!current) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan.');
    const data = validateBook(body);
    Object.assign(current, data);
    return { ...current };
  },
  remove(id) {
    const numericId = parseId(id);
    const current = books.find((item) => item.id === numericId);
    if (!current) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan.');
    books = books.filter((item) => item.id !== numericId);
    return true;
  }
};
