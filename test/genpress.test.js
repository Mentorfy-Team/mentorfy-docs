const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

// O store roda de verdade, sobre um Blob em memória que respeita allowOverwrite e ifMatch.
let files;
let etagCount = 0;
const blobPath = require.resolve('@vercel/blob');
require.cache[blobPath] = {
  id: blobPath,
  filename: blobPath,
  loaded: true,
  exports: {
    get: async (path) => {
      const file = files.get(path);
      return file?.body ? { stream: new Response(file.body).body, blob: { etag: file.etag } } : null;
    },
    put: async (path, body, { allowOverwrite, ifMatch }) => {
      const file = files.get(path);
      if (file && !allowOverwrite) throw new Error('já existe');
      if (ifMatch && file?.etag !== ifMatch) throw new Error('etag diferente');
      const etag = `e${(etagCount += 1)}`;
      files.set(path, { body, etag });
      return { etag };
    },
    del: async (path) => files.delete(path),
    list: async () => ({ blobs: [...files.keys()].map((pathname) => ({ pathname })), hasMore: false }),
  },
};

const { createHandler } = require('../lib/genpress/handler');
const store = require('../lib/genpress/store');
const { sanitizeArticle } = require('../lib/genpress/sanitize');

const TOKEN = 'a'.repeat(64);
const HOOK = 'https://hook.test/deploy';
let hookCalls;
let hookStatus;

const pathOf = (id) => `preview/artigos/${id}.json`;
const post = (id) => JSON.parse(files.get(pathOf(id)).body);
const handle = createHandler(store);

const payload = (extra) => ({
  action: 'create',
  post_id: null,
  title: 'Olá, Mundo',
  slug: 'ola-mundo',
  excerpt: 'Resumo',
  content: '<h1>Olá, Mundo</h1><p>Texto</p>',
  status: 'publish',
  featured_image_url: null,
  ...extra,
});

async function send(body, { token = TOKEN, method = 'POST' } = {}) {
  const response = await handle(
    new Request(`https://docs.mentorfy.io/api/genpress?token=${token}`, {
      method,
      body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    }),
  );
  return { status: response.status, body: await response.json() };
}

beforeEach(() => {
  files = new Map();
  delete process.env.VERCEL_ENV;
  hookCalls = 0;
  hookStatus = 201;
  process.env.GENPRES_API_TOKEN = TOKEN;
  process.env.GENPRES_DEPLOY_HOOK_URL = HOOK;
  globalThis.fetch = async (url) => {
    assert.equal(url, HOOK);
    hookCalls += 1;
    return new Response(null, { status: hookStatus });
  };
});

test('cria com 201 e pede o build', async () => {
  const { status, body } = await send(payload());
  assert.equal(status, 201);
  assert.deepEqual(body, {
    success: true,
    post_id: 'ola-mundo',
    post_url: 'https://docs.mentorfy.io/artigos/ola-mundo',
    status: 'publish',
  });
  assert.match(post('ola-mundo').content, /<p>Texto<\/p>/);
  assert.equal(hookCalls, 1);
});

test('atualiza com 200, sem duplicar e sem mudar a URL', async () => {
  await send(payload());
  const { status, body } = await send(
    payload({ action: 'update', post_id: 'ola-mundo', slug: 'outro', title: 'Novo' }),
  );
  assert.equal(status, 200);
  assert.equal(body.post_id, 'ola-mundo');
  assert.equal(files.size, 1);
  assert.equal(post('ola-mundo').title, 'Novo');
});

test('mesmo slug com outro conteúdo ganha sufixo, sem tocar no primeiro', async () => {
  await send(payload());
  const { status, body } = await send(payload({ content: '<p>Outro</p>' }));
  assert.equal(status, 201);
  assert.equal(body.post_id, 'ola-mundo-2');
  assert.match(post('ola-mundo').content, /Texto/);
});

test('create repetido devolve o mesmo post_id com 200 e pede o build de novo', async () => {
  await send(payload({ content: '<p>Primeiro</p>' }));
  await send(payload());
  const { status, body } = await send(payload());
  assert.equal(status, 200);
  assert.equal(body.post_id, 'ola-mundo-2');
  assert.equal(files.size, 2);
  assert.equal(hookCalls, 3);
});

test('create repetido publica um rascunho, mas não despublica', async () => {
  await send(payload({ status: 'draft' }));
  assert.equal((await send(payload())).body.status, 'publish');
  assert.equal((await send(payload({ status: 'draft' }))).body.status, 'publish');
  assert.equal(post('ola-mundo').status, 'publish');
});

test('create repetido com hook falhando não apaga o artigo que já está no ar', async () => {
  await send(payload());
  hookStatus = 500;
  assert.equal((await send(payload())).status, 500);
  assert.equal(post('ola-mundo').status, 'publish');
});

test('update sem post_id cria com 201', async () => {
  for (const [i, postId] of [null, '', undefined].entries()) {
    const { status } = await send(payload({ action: 'update', post_id: postId, slug: `p-${i}` }));
    assert.equal(status, 201);
  }
  assert.equal(files.size, 3);
});

test('despublicar com hook falhando: o reenvio pede o build que faltou', async () => {
  await send(payload());
  const unpublish = payload({ action: 'update', post_id: 'ola-mundo', status: 'draft' });
  hookStatus = 500;
  assert.equal((await send(unpublish)).status, 500);
  assert.equal(post('ola-mundo').buildPending, true);
  hookStatus = 201;
  hookCalls = 0;
  assert.equal((await send(unpublish)).status, 200);
  assert.equal(hookCalls, 1);
  assert.equal(post('ola-mundo').buildPending, false);
  await send(unpublish);
  assert.equal(hookCalls, 1);
});

test('erro do hook não leva a URL dele para o log', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  globalThis.fetch = async (url) => {
    throw new TypeError(`Failed to parse URL from ${url}`);
  };
  assert.equal((await send(payload())).status, 500);
  assert.equal(logged.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(logged.mock.calls[0].arguments), /hook\.test/);
});

test('build só lista publicados e falha se um artigo não abrir', async () => {
  await send(payload());
  await send(payload({ slug: 'rascunho', status: 'draft' }));
  assert.deepEqual((await store.listPublished()).map(({ id }) => id), ['ola-mundo']);
  files.set(pathOf('vazio'), { body: null, etag: 'x' });
  await assert.rejects(store.listPublished(), /voltou vazio/);
});

test('rascunho não pede build; despublicar pede', async () => {
  await send(payload({ status: 'draft' }));
  assert.equal(hookCalls, 0);
  assert.equal(post('ola-mundo').publishedAt, null);
  await send(payload({ action: 'update', post_id: 'ola-mundo' }));
  assert.equal(hookCalls, 1);
  const { body } = await send(payload({ action: 'update', post_id: 'ola-mundo', status: 'draft' }));
  assert.equal(body.status, 'draft');
  assert.equal(hookCalls, 2);
});

test('token ausente, errado ou fraco no servidor: 401', async () => {
  assert.equal((await send(payload(), { token: '' })).status, 401);
  const wrong = await send(payload(), { token: 'b'.repeat(64) });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error_code, 'unauthorized');
  process.env.GENPRES_API_TOKEN = '';
  assert.equal((await send(payload(), { token: '' })).status, 401);
});

test('erros de validação, 404 e 405', async () => {
  assert.equal((await send('{')).status, 400);
  assert.equal((await send([])).status, 400);
  for (const extra of [
    { title: ' ' }, { content: '' }, { content: '<script>x</script>' },
    { action: 'delete' }, { status: 'x' },
  ]) {
    const { status, body } = await send(payload(extra));
    assert.equal(status, 422);
    assert.equal(body.error_code, 'invalid_payload');
    assert.ok(body.message);
  }
  const missing = await send(payload({ action: 'update', post_id: '../segredo' }));
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error_code, 'post_not_found');
  assert.equal((await send(null, { method: 'GET' })).status, 405);
});

test('build que não dispara: 500 sem detalhe e sem artigo órfão', async () => {
  hookStatus = 500;
  const { status, body } = await send(payload());
  assert.equal(status, 500);
  assert.equal(body.error_code, 'internal_error');
  assert.doesNotMatch(JSON.stringify(body), /hook/i);
  assert.equal(files.size, 0);
  assert.equal(hookCalls, 3);
});

test('resumo é cortado em 160', async () => {
  await send(payload({ excerpt: 'á'.repeat(300) }));
  assert.equal([...post('ola-mundo').excerpt].length, 160);
});

test('limpa o HTML e preserva imagem e JSON-LD', () => {
  const { html, jsonLd } = sanitizeArticle(
    `<style>p{}</style><h1>T &amp; U</h1><p onclick="x()" style="color:red">a<script>alert(1)</script></p>
     <h1>Outro</h1><img src="http://x.com/a.png" onerror="x()"><img src="javascript:x">
     <a href="javascript:x">b</a><a href="https://x.com">c</a><iframe src="https://x.com"></iframe>
     <script type="application/ld+json">{"@type":"Article","name":"</p><b>"}</script>
     <script type='application/ld+json'>{quebrado</script>`,
    'T & U',
  );
  assert.doesNotMatch(html, /script|onclick|onerror|style|iframe|javascript|T &amp; U|<h1/);
  assert.match(html, /<h2>Outro<\/h2>/);
  assert.match(html, /<img src="https:\/\/x\.com\/a\.png" alt="" loading="lazy" \/>/);
  assert.match(html, /<a href="https:\/\/x\.com" target="_blank" rel="noopener">c<\/a>/);
  assert.equal(jsonLd.length, 1);
  assert.doesNotMatch(jsonLd[0], /</);
  assert.deepEqual(JSON.parse(jsonLd[0]), { '@type': 'Article', name: '</p><b>' });
});
