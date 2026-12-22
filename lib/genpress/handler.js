const { createHash, timingSafeEqual } = require('node:crypto');
const { ApiError, parsePayload } = require('./payload');

const SITE = 'https://docs.mentorfy.io';
const MIN_TOKEN = 32;

const json = (status, body, headers) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const sha256 = (value) => createHash('sha256').update(value).digest();

function isAuthorized(request) {
  const expected = process.env.GENPRES_API_TOKEN ?? '';
  const received = new URL(request.url, SITE).searchParams.get('token') ?? '';
  // Sem token forte configurado, ninguém entra.
  if (expected.length < MIN_TOKEN) return false;
  return timingSafeEqual(sha256(received), sha256(expected));
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, 'invalid_payload', 'O corpo não é um JSON válido.');
  }
}

// O site é estático: o que muda no ar depende de um build novo da main.
async function rebuildSite() {
  const hook = process.env.GENPRES_DEPLOY_HOOK_URL;
  if (!hook) {
    if (process.env.VERCEL_ENV === 'production') throw new Error('Deploy hook não configurado');
    return;
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(8000) });
      if (response.ok) return;
      throw new Error(`Deploy hook respondeu ${response.status}`);
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

async function createArticle(store, slug, fields, now) {
  const isPublic = fields.status === 'publish';
  const article = await store.create(slug, {
    ...fields,
    createdAt: now,
    updatedAt: now,
    publishedAt: isPublic ? now : null,
  });
  if (isPublic) {
    try {
      await rebuildSite();
    } catch (error) {
      // Sem build não há página: desfaz, para a nova tentativa não duplicar o artigo.
      await store.remove(article.id);
      throw error;
    }
  }
  return article;
}

async function updateArticle(store, id, fields, now) {
  const current = await store.read(id);
  if (!current) throw new ApiError(404, 'post_not_found', `Post ${id} não encontrado.`);
  const before = current.article;
  const isPublic = fields.status === 'publish';
  // A URL continua a da criação mesmo que o slug mude: não quebra link já indexado.
  const article = {
    ...before,
    ...fields,
    updatedAt: now,
    publishedAt: before.publishedAt ?? (isPublic ? now : null),
  };
  await store.update(article, current.etag);
  if (isPublic || before.status === 'publish') await rebuildSite();
  return article;
}

function createHandler(store) {
  return async function handle(request) {
    try {
      if (request.method !== 'POST') {
        return json(405, { success: false, error_code: 'method_not_allowed', message: 'Use POST.' }, { Allow: 'POST' });
      }
      if (!isAuthorized(request)) throw new ApiError(401, 'unauthorized', 'Token inválido');

      const { action, postId, slug, article: fields } = parsePayload(await readJson(request));
      const now = new Date().toISOString();
      const article =
        action === 'update'
          ? await updateArticle(store, postId, fields, now)
          : await createArticle(store, slug, fields, now);

      return json(action === 'update' ? 200 : 201, {
        success: true,
        post_id: article.id,
        post_url: `${SITE}/artigos/${article.id}`,
        status: article.status,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        return json(error.status, { success: false, error_code: error.code, message: error.message });
      }
      // Só nome e mensagem: a URL da requisição leva o token e não pode ir para o log.
      console.error('[genpress]', error?.name, error?.message);
      return json(500, { success: false, error_code: 'internal_error', message: 'Erro interno. Tente de novo.' });
    }
  };
}

module.exports = { createHandler };
