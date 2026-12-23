---
sidebar_position: 2
---

# Asaas

Siga este passo a passo para liberar o acesso na Mentorfy quando uma venda for paga no Asaas.

Você vai precisar de duas coisas: a **Chave de API** do Asaas e uma **URL de Entrada** da Mentorfy.

## 1. Gere a Chave de API no Asaas

O aviso de venda do Asaas não traz o nome nem o e-mail de quem comprou. A Mentorfy usa a Chave de API para buscar esses dados. Sem ela, o acesso não é liberado.

1. No Asaas, entre com um usuário administrador, clique no **ícone da conta**, no canto superior direito, e abra **Integrações > Chaves de API**.

<img src="/docs/img/asaas_apikey_nav.png" alt="Menu da conta do Asaas com Integrações e a aba da Chave de API" />
<br/>

2. Gere uma nova chave e copie.

<img src="/docs/img/asaas_apikey.png" alt="Botão Gerar nova chave de API no Asaas" />
<br/>

:::caution A chave aparece uma vez só
Copie antes de sair da página. Se perder, gere outra. Trate a chave como uma senha: não mande por mensagem.
:::

## 2. Crie a URL de Entrada na Mentorfy

Essa URL define quais produtos e categorias serão liberados quando o Asaas confirmar uma cobrança.

1. Na Mentorfy, acesse **Integrações > Entrada** e clique em **Nova URL**.

2. Escreva um nome e, em **Gateway de Pagamento**, escolha **Asaas**.

3. No campo **Webhook / API Key**, cole a Chave de API que você copiou do Asaas.

4. Escolha os produtos e/ou categorias, clique em **Criar** e copie a URL gerada.

:::tip
Veja todos os campos em [Como criar uma URL de Entrada](/docs/integracoes/intro#como-criar-uma-nova-url-de-entrada).
:::

## 3. Configure o Webhook no Asaas

1. No Asaas, clique no **ícone da conta** e abra **Integrações > Webhooks**.

<img src="/docs/img/asaas_webhooks.png" alt="Navegação até Integrações > Webhooks no Asaas" />
<br/>

2. Clique em **Criar Webhook**.

3. **Preencha o formulário**:
   - Deixe o webhook ativo
   - Nome para o webhook
   - URL do Webhook: cole a **URL de Entrada** que você copiou da Mentorfy
   - E-mail para receber avisos de erro
   - Versão da API: V3
   - Token de autenticação: clique em **Gerar Token**. Não use a Chave de API aqui, [o Asaas pede para não fazer isso](https://docs.asaas.com/docs/sobre-os-webhooks). Você não precisa colar esse token na Mentorfy
   - Ative a fila de sincronização
   - Tipo de envio: Sequencial

<img src="/docs/img/asaas_adicionar_webhook.png" alt="Formulário Adicionar Webhook no Asaas" />
<br/>

4. **Selecione todos os eventos de Cobranças**.

<img src="/docs/img/asaas_adicionar_webhook_eventos.png" alt="Eventos de cobrança no webhook do Asaas" />
<br/>

5. **Salve as configurações**.

<img src="/docs/img/asaas_webhooks_salvar.png" alt="Botão para salvar o webhook no Asaas" width="450" />
<br/>

## Avisos que podem aparecer na Mentorfy

### "Falta a Chave de API do Asaas"

Esse selo aparece na aba **Entrada**, ao lado de uma URL ativa que está sem a chave. Clique em **Editar** na URL, cole a Chave de API em **Webhook / API Key** e clique em **Salvar**.

### "Essa é a chave do webhook. Cole aqui a Chave de API do Asaas."

Você colou o token do webhook, que começa com `whsec_`. Volte ao Asaas, gere a Chave de API em **Integrações > Chaves de API** e cole essa chave no lugar.

:::tip Apareceu "Usando chave da aba Chaves"?
A sua conta já tem uma chave do Asaas salva. Para usar uma nova, clique em **Outra chave** e cole.
:::

## Teste a integração

1. Faça uma venda de teste no Asaas.
2. Confira se o cliente aparece em **Meus Clientes**, na Mentorfy, com o produto liberado.

:::info Ficou meses sem vender pelo Asaas?
O Asaas desativa a Chave de API depois de 3 meses sem uso e a cancela de vez depois de 6. [Veja como funciona no Asaas](https://docs.asaas.com/docs/chaves-de-api).
:::

Em caso de dúvida, fale com o nosso suporte pelo chat na plataforma ou pelo e-mail contato@mentorfy.io.
