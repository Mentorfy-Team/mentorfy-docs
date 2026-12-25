import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// O Docusaurus carrega este arquivo uma vez por idioma e diz qual em
// DOCUSAURUS_CURRENT_LOCALE. O footer.json de en/es só traduz o rótulo,
// não o link: por isso o href dos links legais sai daqui.
const currentLocale = process.env.DOCUSAURUS_CURRENT_LOCALE ?? 'pt';
const legalLinks =
  currentLocale === 'pt'
    ? {
        terms: 'https://mentorfy.io/docs/termos-de-uso',
        privacy: 'https://mentorfy.io/docs/politica-de-privacidade',
      }
    : {
        terms: 'https://mentorfy.io/docs/terms-of-use',
        privacy: 'https://mentorfy.io/docs/privacy-policy',
      };

const indisponiveis: string[] = require('./src/data/integracoes-indisponiveis');

const config: Config = {
  title: 'Documentação Mentorfy',
  tagline: 'De mentores para mentores.',
  favicon: 'img/favicon.ico',

  scripts: [
    {
      src: '/js/force-dark.js',
      async: false,
    },
  ],

  // Set the production url of your site here
  url: 'https://docs.mentorfy.io',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'facebook', // Usually your GitHub org/user name.
  projectName: 'docusaurus', // Usually your repo name.

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en', 'es'],
    localeConfigs: {
      pt: { label: 'Português', htmlLang: 'pt-BR' },
      en: { label: 'English', htmlLang: 'en-US' },
      es: { label: 'Español', htmlLang: 'es-ES' },
    },
  },

  plugins: [
    require.resolve('./src/plugins/search-index-plugin'),
    require.resolve('./src/plugins/artigos'),
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Old guide URLs (the app links to some of them) -> the page that replaced them.
        redirects: [
          {from: '/docs/intro', to: '/docs/comece/bem-vindo'},
          {from: '/docs/suporte', to: '/docs/conta/suporte'},
          {from: ['/docs/area-de-membros/intro', '/docs/area-de-membros/dimensoes-imagens'], to: '/docs/cursos/area-de-membros'},
          {from: '/docs/vitrine/intro', to: '/docs/cursos/vitrine'},
          {from: '/docs/vitrine/turmas', to: '/docs/grupos-e-equipe/grupos'},
          {from: '/docs/vitrine/brand-studio', to: '/docs/marca-e-ia/brand-studio'},
          {from: '/docs/vitrine/ai-studio', to: '/docs/marca-e-ia/ai-studio'},
          {from: '/docs/vitrine/copiloto', to: '/docs/marca-e-ia/copiloto'},
          {from: '/docs/meus-clientes/clientes', to: '/docs/alunos/cadastrar-aluno'},
          {from: '/docs/meus-clientes/times', to: '/docs/grupos-e-equipe/meu-time'},
          {from: '/docs/meus-clientes/comentarios', to: '/docs/alunos/comentarios'},
          {from: '/docs/category/área-de-membros', to: '/docs/cursos/area-de-membros'},
          {from: '/docs/category/área-do-mentor', to: '/docs/cursos'},
          {from: '/docs/category/clientes', to: '/docs/alunos'},
        ],
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          // Tira do menu (e da lista da categoria) os guias de plataforma indisponível.
          async sidebarItemsGenerator({defaultSidebarItemsGenerator, ...args}) {
            const items = await defaultSidebarItemsGenerator(args);
            const visiveis = (lista: typeof items): typeof items =>
              lista
                .filter((i) => !(i.type === 'doc' && indisponiveis.includes(i.id)))
                .map((i) => (i.type === 'category' ? {...i, items: visiveis(i.items as typeof items)} : i));
            return visiveis(items);
          },
          sidebarCollapsible: true,
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          // editUrl:
          //   'https://github.com/facebook/docusaurus/tree/main/packages/create-docusaurus/templates/shared/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],



  themeConfig: {
    docs: {
      sidebar: {
        hideable: true,
        // One open block at a time: a long open sidebar is a wall of choices.
        autoCollapseCategories: true,
      },
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 4,
    },
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: true,
      respectPrefersColorScheme: false,
    },
    // Replace with your project's social card
    image: 'img/mfdocs.jpg',
    navbar: {
      title: 'Mentorfy Docs',
      logo: {
        alt: 'Mentorfy Logo',
        src: 'img/mfdocs.png',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Guia do Mentor',
        },
        {
          type: 'localeDropdown',
          position: 'right',
        },
        {
          type: 'html',
          position: 'right',
          value:
            '<a href="https://app.mentorfy.io" target="_blank" rel="noopener noreferrer" class="navbar-app-cta">Ir para o App</a>',
        },
      ],
    },
    footer: {
      style: 'light', // Changed to light for a cleaner look, CSS will override background
      links: [
        {
          title: 'Documentação',
          items: [
            {
              label: 'Guia do Mentor',
              to: '/docs/comece/bem-vindo',
            },
            {
              label: 'Todas as aulas em vídeo',
              to: '/docs/comece/todas-as-aulas',
            },
            // Os artigos só existem em português.
            ...(currentLocale === 'pt' ? [{ label: 'Artigos', to: '/artigos' }] : []),
          ],
        },
        {
          title: 'Suporte',
          items: [
            {
              label: 'Support (English)',
              href: 'https://mentorfy.io/support',
            },
            {
              label: 'Suporte (Português)',
              href: 'https://mentorfy.io/suporte',
            },
            {
              label: 'Documentation',
              href: 'https://docs.mentorfy.io/en/docs/suporte',
            },
            {
              label: 'Fale Conosco',
              href: 'mailto:suporte@mentorfy.io',
            },
          ],
        },
        {
          title: 'Legal',
          items: [
            {
              label: 'Termos de Uso',
              href: legalLinks.terms,
            },
            {
              label: 'Privacidade',
              href: legalLinks.privacy,
            },
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Mentorfy. Todos os direitos reservados.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
