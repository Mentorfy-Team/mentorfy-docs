// Artigos da GenPres num Vercel Blob privado, um JSON por artigo. O repositório é
// público, então rascunho nunca pode ser gravado nele.
const { randomUUID } = require('node:crypto');
const blob = require('@vercel/blob');

// O preview grava num prefixo próprio: um teste não aparece no site de produção.
const prefix = () => `${process.env.VERCEL_ENV === 'production' ? 'production' : 'preview'}/artigos/`;
const pathOf = (id) => `${prefix()}${id}.json`;
const VALID_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

async function readPath(pathname) {
  const found = await blob.get(pathname, { access: 'private', useCache: false });
  if (!found) return null;
  // Resposta comprimida (acima de uns 1.000 bytes) traz o ETag fraco, com W/, e o ifMatch só aceita o forte.
  const etag = found.blob.etag.replace(/^W\//, '');
  return { article: await new Response(found.stream).json(), etag };
}

const read = (id) => (VALID_ID.test(id) ? readPath(pathOf(id)) : null);

const write = (article, options) =>
  blob.put(pathOf(article.id), JSON.stringify(article), {
    access: 'private',
    contentType: 'application/json',
    ...options,
  });

// O id é o slug da criação. O Blob recusa sobrescrever, então dois envios ao mesmo
// tempo com o mesmo slug não ficam com a mesma URL. Slug, título e conteúdo iguais são o
// mesmo artigo reenviado: volta o que já existe, sem gravar nada.
async function create(slug, fields) {
  const revision = randomUUID();
  for (let n = 1; n <= 50; n += 1) {
    const article = { id: n === 1 ? slug : `${slug}-${n}`, revision, ...fields };
    try {
      const { etag } = await write(article, { allowOverwrite: false });
      return { article, etag, repeated: false };
    } catch (error) {
      const existing = await read(article.id);
      if (!existing) throw error;
      if (existing.article.revision === revision) return { ...existing, repeated: false };
      if (existing.article.title === fields.title && existing.article.content === fields.content) {
        return { ...existing, repeated: true };
      }
    }
  }
  throw new Error('Nenhum slug livre');
}

async function update(article, etag) {
  const saved = await write({ ...article, revision: randomUUID() }, { allowOverwrite: true, ifMatch: etag });
  return saved.etag;
}

const remove = (id) => blob.del(pathOf(id));

async function listPublished() {
  const paths = [];
  let cursor;
  do {
    const page = await blob.list({ prefix: prefix(), cursor });
    paths.push(...page.blobs.map(({ pathname }) => pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const articles = [];
  for (let i = 0; i < paths.length; i += 20) {
    const batch = await Promise.all(paths.slice(i, i + 20).map(readPath));
    // Artigo listado que não abre: melhor falhar o build do que tirar a página do ar.
    if (batch.includes(null)) throw new Error('[artigos] Um artigo listado voltou vazio na leitura.');
    articles.push(...batch.map(({ article }) => article));
  }
  return articles
    .filter(({ status }) => status === 'publish')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

module.exports = { isConfigured, read, create, update, remove, listPublished };
