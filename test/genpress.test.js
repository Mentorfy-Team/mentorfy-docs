const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createHandler } = require('../lib/genpress/handler');
const { sanitizeArticle } = require('../lib/genpress/sanitize');

const TOKEN = 'a'.repeat(64);
const HOOK = 'https://hook.test/deploy';
let posts;
let hookCalls;
let hookStatus;

const store = {
  read: async (id) => (posts.has(id) ? { article: posts.get(id), etag: 'e' } : null),
  create: async (slug, fields) => {
    let id = slug;
    for (let n = 2; posts.has(id); n += 1) id = `${slug}-${n}`;
    const article = { id, ...fields };
    posts.set(id, article);
    return article;
  },
  update: async (article) => posts.set(article.id, article),
  remove: async (id) => posts.delete(id),
};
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
  posts = new Map();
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
  assert.match(posts.get('ola-mundo').content, /<p>Texto<\/p>/);
  assert.equal(hookCalls, 1);
});

test('atualiza com 200, sem duplicar e sem mudar a URL', async () => {
  await send(payload());
  const { status, body } = await send(
    payload({ action: 'update', post_id: 'ola-mundo', slug: 'outro', title: 'Novo' }),
  );
  assert.equal(status, 200);
  assert.equal(body.post_id, 'ola-mundo');
  assert.equal(posts.size, 1);
  assert.equal(posts.get('ola-mundo').title, 'Novo');
});

test('slug repetido ganha sufixo', async () => {
  await send(payload());
  assert.equal((await send(payload())).body.post_id, 'ola-mundo-2');
});

test('rascunho não pede build; despublicar pede', async () => {
  await send(payload({ status: 'draft' }));
  assert.equal(hookCalls, 0);
  assert.equal(posts.get('ola-mundo').publishedAt, null);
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
    { action: 'delete' }, { status: 'x' }, { action: 'update', post_id: null },
  ]) {
    const { status, body } = await send(payload(extra));
    assert.equal(status, 422);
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
  assert.equal(posts.size, 0);
  assert.equal(hookCalls, 3);
});

test('resumo é cortado em 160', async () => {
  await send(payload({ excerpt: 'á'.repeat(300) }));
  assert.equal([...posts.get('ola-mundo').excerpt].length, 160);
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
