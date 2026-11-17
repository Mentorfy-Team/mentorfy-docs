---
sidebar_position: 6
---

# EasyFlow

Siga este passo a passo para integrar seu fluxo de vendas ao fluxo de entrega Mentorfy usando a EasyFlow.

Antes de configurar o webhook, crie uma **URL de Entrada** na Mentorfy. Essa URL define quais produtos, categorias ou turmas serão liberados quando a EasyFlow confirmar uma compra.

## Na Mentorfy

1. Acesse **Integrações > Entrada** e clique em **+ Nova URL**.

2. Preencha a URL com um nome descritivo, selecione **EasyFlow** como gateway de pagamento e escolha os produtos e/ou categorias que devem ser liberados. Depois, clique em **Criar** e copie a URL gerada.

:::tip
Veja o passo a passo completo em [Como criar uma URL de Entrada](/docs/integracoes/intro#como-criar-uma-nova-url-de-entrada).
:::

:::warning
A EasyFlow não assina o conteúdo enviado: quem garante que a venda veio mesmo da sua conta é a própria URL de Entrada. Trate-a como uma senha e não a compartilhe.
:::

## Na EasyFlow

3. Com a URL copiada, abra a sua conta da EasyFlow e vá em **Integrações**. Copie a **API Key** e a **API Secret** — elas servem apenas para autenticar as chamadas à API da EasyFlow. Você **não** precisa colar nenhuma das duas na Mentorfy.

4. Cadastre o webhook em **POST /webhooks**, usando um *dispatcher* do tipo **http**, com método **POST**, apontando para a URL de Entrada que você copiou da Mentorfy.

5. Marque os eventos que a EasyFlow deve enviar:

| Evento | Para que serve |
| --- | --- |
| `order.created` | Pedido criado — libera o acesso apenas se já nascer pago |
| `order.updated` | Mudança de estado do pedido |
| `order.paid` | Pagamento aprovado — **libera o acesso** |
| `order.partiallyPaid` | Pagamento parcial — o acesso fica pendente |
| `order.canceled` | Pedido cancelado |
| `order.refunded` | Pedido reembolsado — **revoga o acesso** |
| `order.chargeback` | Chargeback — **revoga o acesso** |
| `subscription.activated` | Assinatura ativada — **libera o acesso** |
| `subscription.updated` | Mudança de estado da assinatura (inclui a renovação) |
| `subscription.canceled` | Assinatura cancelada — revoga o acesso |
| `subscription.deactivated` | Assinatura desativada — revoga o acesso |
| `subscription.inactivated` | Assinatura inativada — revoga o acesso |
| `subscription.expired` | Assinatura expirada — revoga o acesso |

:::info
Os eventos de recorrência (`subscriptionRecurrence.*`) e de pagamento (`payment.*`) **não** precisam ser marcados: eles não trazem o e-mail do aluno e são descartados pela Mentorfy. A renovação da assinatura já chega pelos eventos `subscription.*`.
:::

## Como a Mentorfy trata cada venda

- **Compra avulsa** (eventos `order.*`): o aluno é identificado pelos dados do comprador do pedido.
- **Assinatura** (eventos `subscription.*`): o aluno é identificado pelos dados do cliente da assinatura, e a data de expiração da assinatura passa a valer como prazo do acesso.
- **Checkout abandonado:** a EasyFlow emite cancelamento para todo checkout que não foi concluído. A Mentorfy ignora o cancelamento de pedidos que nunca chegaram a ser pagos, para não derrubar o acesso de um aluno que comprou por outro pedido.

## Testando a integração

Após configurar o webhook na EasyFlow e a URL de Entrada na Mentorfy:

1. Faça uma venda de teste na EasyFlow.
2. Verifique se o evento é recebido corretamente na Mentorfy, em **Integrações > Entrada**.
3. Confirme se o cliente aparece na jornada e na lista de clientes da Mentorfy.

## Conclusão

Ao finalizar esses passos, a integração estará completa e você poderá ver seus clientes na jornada e em sua lista de clientes na Mentorfy.

Em caso de dúvida, entre em contato com nosso suporte pelo chat na plataforma ou pelo e-mail contato@mentorfy.io
