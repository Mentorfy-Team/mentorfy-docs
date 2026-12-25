const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ids = require('../src/data/integracoes-indisponiveis');

const raiz = path.join(__dirname, '..');
const traduzidos = ['en', 'es'].map((l) => path.join(raiz, 'i18n', l, 'docusaurus-plugin-content-docs/current'));

test('todo guia indisponível continua no ar, fora do menu e com o aviso', () => {
  for (const id of ids) {
    const pt = path.join(raiz, 'docs', `${id}.md`);
    assert.ok(fs.existsSync(pt), id);
    for (const arquivo of [pt, ...traduzidos.map((d) => path.join(d, `${id}.md`))].filter(fs.existsSync)) {
      const texto = fs.readFileSync(arquivo, 'utf8');
      assert.match(texto, /^displayed_sidebar: tutorialSidebar$/m, arquivo);
      assert.match(texto, /^<IntegracaoIndisponivel \/>$/m, arquivo);
    }
  }
});
