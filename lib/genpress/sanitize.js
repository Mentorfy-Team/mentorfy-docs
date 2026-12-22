// Roda no build, não na função: o runtime da Vercel não carrega o htmlparser2 (ESM) via
// require. De quebra, um ajuste aqui vale também para os artigos já gravados.
const sanitizeHtml = require('sanitize-html');

const JSON_LD =
  /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi;

// Só sai daqui JSON válido, reserializado: "<" vira \u003c para não fechar o <script>.
function extractJsonLd(html) {
  const blocks = [];
  for (const [, body] of html.matchAll(JSON_LD)) {
    try {
      const data = JSON.parse(body.trim());
      if (data && typeof data === 'object') {
        blocks.push(JSON.stringify(data).replace(/</g, '\\u003c'));
      }
    } catch {
      // JSON-LD quebrado não ajuda ninguém: o artigo segue sem ele.
    }
  }
  return blocks;
}

const OPTIONS = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'div', 'span', 'section',
    'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup', 'abbr',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'q', 'cite', 'pre', 'code', 'kbd',
    'a', 'img', 'figure', 'figcaption', 'time', 'details', 'summary',
    'table', 'caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    h2: ['id'], h3: ['id'], h4: ['id'],
    ol: ['start', 'reversed', 'type'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
    col: ['span'], colgroup: ['span'],
    time: ['datetime'], abbr: ['title'],
  },
  allowedSchemes: ['https', 'http', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['https'] },
  allowProtocolRelative: false,
  nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'title', 'iframe', 'object', 'svg', 'math'],
  transformTags: {
    a(tagName, { href, title }) {
      const attribs = {};
      if (href) attribs.href = href;
      if (title) attribs.title = title;
      if (/^https?:/i.test(href ?? '') && !/^https?:\/\/([\w-]+\.)*mentorfy\.(io|me)([/?#]|$)/i.test(href)) {
        attribs.target = '_blank';
        attribs.rel = 'noopener';
      }
      return { tagName, attribs };
    },
    img: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        src: (attribs.src ?? '').replace(/^http:/i, 'https:'),
        alt: attribs.alt ?? '',
        loading: 'lazy',
      },
    }),
  },
  exclusiveFilter: ({ tag, attribs }) => tag === 'img' && !attribs.src,
};

const comparable = (html) =>
  sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// O título já é o <h1> da página: o primeiro <h1> igual a ele sai, e os outros viram <h2>.
function dropTitleHeading(html, title) {
  return html
    .replace(/<h1>([\s\S]*?)<\/h1>/, (whole, inner) =>
      comparable(inner) === comparable(escapeText(title)) ? '' : whole,
    )
    .replace(/<(\/?)h1>/g, '<$1h2>')
    .trim();
}

function sanitizeArticle(rawHtml, title) {
  const jsonLd = extractJsonLd(rawHtml);
  return { html: dropTitleHeading(sanitizeHtml(rawHtml, OPTIONS), title), jsonLd };
}

module.exports = { sanitizeArticle };
