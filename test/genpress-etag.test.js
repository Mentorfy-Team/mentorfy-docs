const { test } = require('node:test');
const assert = require('node:assert/strict');

// Acima de uns 1.000 bytes o Blob responde comprimido e devolve o ETag fraco (W/"..."),
// mas o ifMatch da gravação só aceita o forte.
let file;
const blobPath = require.resolve('@vercel/blob');
require.cache[blobPath] = {
  id: blobPath,
  filename: blobPath,
  loaded: true,
  exports: {
    get: async () => ({ stream: new Response(file.body).body, blob: { etag: `W/${file.etag}` } }),
    put: async (path, body, { ifMatch }) => {
      if (ifMatch && ifMatch !== file.etag) throw new Error('ETag mismatch');
      file = { body, etag: '"novo"' };
      return { etag: file.etag };
    },
  },
};

const store = require('../lib/genpress/store');

test('atualiza um artigo lido com ETag fraco', async () => {
  file = { body: JSON.stringify({ id: 'artigo', status: 'publish' }), etag: '"antigo"' };
  const { article, etag } = await store.read('artigo');
  await store.update({ ...article, status: 'draft' }, etag);
  assert.equal(JSON.parse(file.body).status, 'draft');
});
