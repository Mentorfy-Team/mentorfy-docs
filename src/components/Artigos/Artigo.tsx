import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

import {formatarData, type ArtigoCompleto} from './tipos';
import styles from './styles.module.css';

export default function Artigo({artigo}: {artigo: ArtigoCompleto}): ReactNode {
  const {title, excerpt, image, html, jsonLd, publishedAt, updatedAt} = artigo;
  return (
    <Layout title={title} description={excerpt || undefined}>
      <Head>
        <meta property="og:type" content="article" />
        <meta property="article:published_time" content={publishedAt} />
        <meta property="article:modified_time" content={updatedAt} />
        {image && <meta property="og:image" content={image} />}
        {image && <meta name="twitter:image" content={image} />}
        {jsonLd.map((bloco, i) => (
          <script key={i} type="application/ld+json">
            {bloco}
          </script>
        ))}
      </Head>
      <main className={styles.artigo}>
        <Link to="/artigos">← Artigos</Link>
        <article>
          <header>
            <h1>{title}</h1>
            <time dateTime={publishedAt}>{formatarData(publishedAt)}</time>
          </header>
          {/* HTML já limpo em lib/genpress/sanitize.js antes de ser gravado. */}
          <div className="markdown" dangerouslySetInnerHTML={{__html: html}} />
        </article>
      </main>
    </Layout>
  );
}
