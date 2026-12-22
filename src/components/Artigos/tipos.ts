export type ResumoArtigo = {
  id: string;
  title: string;
  excerpt: string;
  image: string | null;
  publishedAt: string;
};

export type ArtigoCompleto = ResumoArtigo & {
  html: string;
  jsonLd: string[];
  updatedAt: string;
};

export const formatarData = (iso: string): string =>
  new Date(iso).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });
