const { createHash, timingSafeEqual } = require('node:crypto');
const { ApiError, parsePayload } = require('./payload');

const SITE = 'https://docs.mentorfy.io';
const MIN_TOKEN = 32;
// O hook da Vercel leva uns 9 s para responder. O total cabe nos 60 s que a GenPres espera.
const HOOK_TIMEOUT = 25_000;
const HOOK_BUDGET = 45_000;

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
  const deadline = Date.now() + HOOK_BUDGET;
  let failure;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      const response = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(Math.min(HOOK_TIMEOUT, remaining)) });
      if (response.ok) return;
      failure = `HTTP ${response.status}`;
    } catch (error) {
      // Só o nome: a mensagem do fetch pode trazer a URL do hook, que vale como senha.
      failure = error?.name;
    }
  }
  throw new Error(`Deploy hook falhou (${failure})`);
}

// Grava com buildPending antes do hook e só tira a marca quando ele aceita. Se o hook
// falhar, o reenvio ainda sabe que falta um build, mesmo que o artigo já seja rascunho.
async function saveArticle(store, { article: before, etag }, fields, now) {
  const isPublic = fields.status === 'publish';
  const buildPending = isPublic || before.status === 'publish' || Boolean(before.buildPending);
  // A URL continua a da criação mesmo que o slug mude: não quebra link já indexado.
  const article = {
    ...before,
    ...fields,
    updatedAt: now,
    publishedAt: before.publishedAt ?? (isPublic ? now : null),
    buildPending,
  };
  const savedEtag = await store.update(article, etag);
  if (buildPending) {
    await rebuildSite();
    await clearPending(store, article, savedEtag);
  }
  return article;
}

async function clearPending(store, article, etag) {
  try {
    await store.update({ ...article, buildPending: false }, etag);
  } catch (error) {
    // O build já foi pedido. A marca que sobra só causa um build a mais no próximo envio.
    console.warn('[genpress] marca de build não removida', error?.name);
  }
}

async function createArticle(store, slug, fields, now) {
  const isPublic = fields.status === 'publish';
  const { article, etag, repeated } = await store.create(slug, {
    ...fields,
    createdAt: now,
    updatedAt: now,
    publishedAt: isPublic ? now : null,
    buildPending: isPublic,
  });
  if (repeated) {
    // Reenvio do mesmo artigo. Um create atrasado nunca tira do ar o que já foi publicado.
    const status = article.status === 'publish' ? 'publish' : fields.status;
    return { created: false, article: await saveArticle(store, { article, etag }, { ...fields, status }, now) };
  }
  if (isPublic) {
    try {
      await rebuildSite();
    } catch (error) {
      // Sem build não há página: desfaz, para um reenvio com outro texto não duplicar o artigo.
      await store.remove(article.id);
      throw error;
    }
    await clearPending(store, article, etag);
  }
  return { created: true, article };
}

async function updateArticle(store, id, fields, now) {
  const current = await store.read(id);
  if (!current) throw new ApiError(404, 'post_not_found', `Post ${id} não encontrado.`);
  return { created: false, article: await saveArticle(store, current, fields, now) };
}

function createHandler(store) {
  return async function handle(request) {
    try {
      if (request.method !== 'POST') {
        return json(405, { success: false, error_code: 'method_not_allowed', message: 'Use POST.' }, { Allow: 'POST' });
      }
      if (!isAuthorized(request)) throw new ApiError(401, 'unauthorized', 'Token inválido');

      const { postId, slug, article: fields } = parsePayload(await readJson(request));
      const now = new Date().toISOString();
      const { created, article } = postId
        ? await updateArticle(store, postId, fields, now)
        : await createArticle(store, slug, fields, now);

      return json(created ? 201 : 200, {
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
