import React from 'react';
import Admonition from '@theme/Admonition';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

// Aqui, e não no texto da página: assim o aviso sai traduzido mesmo quando o
// idioma não tem o guia e mostra o português.
const AVISO = {
  pt: 'Esta integração ainda não está disponível para novas conexões. Fale com o suporte.',
  en: 'This integration is not yet available for new connections. Contact support.',
  es: 'Esta integración aún no está disponible para nuevas conexiones. Habla con el soporte.',
};

export default function IntegracaoIndisponivel(): JSX.Element {
  const {i18n} = useDocusaurusContext();
  return <Admonition type="warning">{AVISO[i18n.currentLocale] ?? AVISO.pt}</Admonition>;
}
