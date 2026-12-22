import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

import {formatarData, type ResumoArtigo} from './tipos';
import styles from './styles.module.css';

export default function Lista({artigos}: {artigos: ResumoArtigo[]}): ReactNode {
  return (
    <Layout title="Artigos" description="Artigos da Mentorfy para quem vive de mentoria.">
      {artigos.length === 0 && (
        <Head>
          <meta name="robots" content="noindex" />
        </Head>
      )}
      <main className={styles.lista}>
        <h1>Artigos</h1>
        {artigos.length === 0 && <p>Ainda não há artigos publicados.</p>}
        <div className={styles.grade}>
          {artigos.map(({id, title, excerpt, image, publishedAt}) => (
            <Link key={id} to={`/artigos/${id}`} className={styles.cartao}>
              {image && <img src={image} alt="" loading="lazy" className={styles.capa} />}
              <div className={styles.texto}>
                <time dateTime={publishedAt}>{formatarData(publishedAt)}</time>
                <h2>{title}</h2>
                {excerpt && <p>{excerpt}</p>}
              </div>
            </Link>
          ))}
        </div>
      </main>
    </Layout>
  );
}
