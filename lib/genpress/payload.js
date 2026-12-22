const EXCERPT_MAX = 160;
const SLUG_MAX = 100;

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const invalid = (message) => new ApiError(422, 'validation_error', message);

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, '');
}

function shorten(text) {
  const clean = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const chars = [...clean];
  return chars.length <= EXCERPT_MAX ? clean : `${chars.slice(0, EXCERPT_MAX - 1).join('').trimEnd()}…`;
}

function imageUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim().replace(/^http:/i, 'https:'));
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

// A limpeza de verdade é no build (sanitize.js). Aqui só recusa o que não tem nada a mostrar.
const hasContent = (html) =>
  /<img\b/i.test(html) ||
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<[^>]*>|&nbsp;/g, '')
    .trim() !== '';

function parsePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'invalid_payload', 'O corpo precisa ser um objeto JSON.');
  }
  const { action = 'create', post_id: postId = null, status = 'publish' } = body;
  if (!['create', 'update'].includes(action)) throw invalid('action precisa ser "create" ou "update".');
  if (!['publish', 'draft'].includes(status)) throw invalid('status precisa ser "publish" ou "draft".');

  const title = typeof body.title === 'string' ? body.title.replace(/\s+/g, ' ').trim() : '';
  if (!title) throw invalid('title é obrigatório.');
  if (typeof body.content !== 'string' || !hasContent(body.content)) throw invalid('content é obrigatório.');
  for (const field of ['slug', 'excerpt']) {
    if (body[field] != null && typeof body[field] !== 'string') throw invalid(`${field} precisa ser texto.`);
  }
  if (action === 'update' && (postId === null || String(postId).trim() === '')) {
    throw invalid('post_id é obrigatório quando action é "update".');
  }

  const slug = slugify(body.slug ?? '') || slugify(title);
  if (!slug) throw invalid('slug ou title precisa ter letras ou números.');

  return {
    action,
    postId: action === 'update' ? String(postId).trim() : null,
    slug,
    article: {
      title,
      excerpt: shorten(body.excerpt ?? ''),
      status,
      image: imageUrl(body.featured_image_url),
      content: body.content,
    },
  };
}

module.exports = { ApiError, parsePayload, slugify };
