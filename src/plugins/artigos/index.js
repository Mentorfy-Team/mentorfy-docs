const store = require('../../../lib/genpress/store');
const { sanitizeArticle } = require('../../../lib/genpress/sanitize');

// Gera /artigos e /artigos/<id> com o que a GenPres publicou. Só em português.
module.exports = function artigosPlugin({ i18n }) {
  const isDefaultLocale = i18n.currentLocale === i18n.defaultLocale;
  return {
    name: 'mentorfy-artigos',

    async loadContent() {
      if (!isDefaultLocale) return [];
      if (store.isConfigured()) {
        const published = await store.listPublished();
        // O HTML cru fica de fora: só o limpo pode chegar à página.
        return published.map(({ content, revision, buildPending, ...article }) => ({
          ...article,
          ...sanitizeArticle(content, article.title),
        }));
      }
      // Em produção, seguir sem o Blob tiraria todos os artigos do ar.
      if (process.env.VERCEL_ENV === 'production') {
        throw new Error('[artigos] Blob não configurado: build de produção interrompido.');
      }
      console.warn('[artigos] Blob não configurado: site gerado sem artigos.');
      return [];
    },

    async contentLoaded({ content, actions: { addRoute, createData } }) {
      if (!isDefaultLocale) return;
      const summaries = content.map(({ id, title, excerpt, image, publishedAt }) => ({
        id, title, excerpt, image, publishedAt,
      }));
      addRoute({
        path: '/artigos',
        component: '@site/src/components/Artigos/Lista.tsx',
        modules: { artigos: await createData('lista.json', summaries) },
        exact: true,
      });
      for (const article of content) {
        addRoute({
          path: `/artigos/${article.id}`,
          component: '@site/src/components/Artigos/Artigo.tsx',
          modules: { artigo: await createData(`artigo-${article.id}.json`, article) },
          exact: true,
        });
      }
    },
  };
};
