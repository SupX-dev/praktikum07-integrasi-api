const { buildSchema, graphql, parse, visit, GraphQLError } = require('graphql');
const books = require('./books.cjs');
const { HttpError } = require('./errors.cjs');

const schemaText = `
type Buku { id: ID!, judul: String!, tersedia: Boolean! }
input BukuInput { judul: String!, tersedia: Boolean! }
type Query {
  buku(q: String): [Buku!]!
  detailBuku(id: ID!): Buku
}
type Mutation {
  tambahBuku(input: BukuInput!): Buku!
  ubahBuku(id: ID!, input: BukuInput!): Buku!
  hapusBuku(id: ID!): Boolean!
}
`;
const schema = buildSchema(schemaText);

function asGraphError(error) {
  if (error instanceof GraphQLError) return error;
  if (error instanceof HttpError) {
    return new GraphQLError(error.message, { extensions: { code: error.code } });
  }
  return new GraphQLError('Kesalahan internal.', { extensions: { code: 'INTERNAL_ERROR' } });
}

function resolveSafe(action) {
  try { return action(); }
  catch (error) { throw asGraphError(error); }
}

function onlyAdmin(context) {
  if (context.user?.role !== 'admin') {
    throw new GraphQLError('Hanya admin dapat mengubah katalog.', {
      extensions: { code: 'FORBIDDEN' }
    });
  }
}

const root = {
  buku: ({ q }) => resolveSafe(() => books.list(q ?? '')),
  detailBuku: ({ id }) => resolveSafe(() => {
    try { return books.detail(id); }
    catch (error) {
      if (error.code === 'BOOK_NOT_FOUND') return null;
      throw error;
    }
  }),
  tambahBuku: ({ input }, context) => resolveSafe(() => {
    onlyAdmin(context);
    return books.create(input);
  }),
  ubahBuku: ({ id, input }, context) => resolveSafe(() => {
    onlyAdmin(context);
    return books.update(id, input);
  }),
  hapusBuku: ({ id }, context) => resolveSafe(() => {
    onlyAdmin(context);
    return books.remove(id);
  })
};

async function handler(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      typeof body.query !== 'string' || body.query.length > 2000 ||
      (body.variables !== undefined &&
        (!body.variables || typeof body.variables !== 'object' || Array.isArray(body.variables)))) {
    throw new HttpError(400, 'INVALID_GRAPHQL_REQUEST', 'Body GraphQL tidak valid.');
  }

  let document;
  try { document = parse(body.query); }
  catch {
    return res.status(400).json({ errors: [{ message: 'Sintaks GraphQL salah.' }] });
  }

  // Batasi jumlah field dan kedalaman untuk latihan agar query tidak berlebihan.
  let fieldCount = 0;
  let maxDepth = 0;
  let depth = 0;
  visit(document, {
    Field: {
      enter() { fieldCount += 1; depth += 1; maxDepth = Math.max(maxDepth, depth); },
      leave() { depth -= 1; }
    }
  });
  if (fieldCount > 25 || maxDepth > 5) {
    throw new HttpError(400, 'QUERY_TOO_COMPLEX', 'Query melampaui batas kelas.');
  }

  const result = await graphql({
    schema, source: body.query, rootValue: root,
    variableValues: body.variables, operationName: body.operationName,
    contextValue: { user: req.user }
  });

  if (result.errors) {
    result.errors = result.errors.map((error) => ({
      message: error.extensions?.code === 'INTERNAL_ERROR' ? 'Kesalahan internal.' : error.message,
      locations: error.locations, path: error.path,
      extensions: { code: error.extensions?.code || 'GRAPHQL_ERROR' }
    }));
  }
  // Untuk application/json: kesalahan validasi dokumen => 400; kesalahan resolver => 200 + errors[].
  const requestError = result.errors?.length && result.errors.every((error) => !error.path);
  res.status(requestError ? 400 : 200).json(result);
}

module.exports = { handler, schemaText };
