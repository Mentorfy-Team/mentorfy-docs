---
sidebar_position: 2
---

# Asaas

Sigue este paso a paso para habilitar el acceso en Mentorfy cuando una venta se pague en Asaas.

Necesitas dos cosas: la **clave de API** de Asaas y una **URL entrante** de Mentorfy. El panel de Asaas está en portugués, por eso sus nombres aparecen aquí como en la pantalla.

## 1. Genera la clave de API en Asaas

El aviso de venta de Asaas no trae el nombre ni el correo de quien compró. Mentorfy usa la clave de API para buscar esos datos. Sin ella, el acceso no se habilita.

1. En Asaas, entra con un usuario administrador, haz clic en el **ícono de la cuenta**, en la esquina superior derecha, y abre **Integrações > Chaves de API** (Integraciones > Claves de API).

<img src="/docs/img/asaas_apikey_nav.png" alt="Menú de la cuenta de Asaas con Integraciones y la pestaña de la clave de API" />
<br/>

2. Genera una nueva clave y cópiala.

<img src="/docs/img/asaas_apikey.png" alt="Botón para generar una nueva clave de API en Asaas" />
<br/>

:::caution La clave aparece una sola vez
Cópiala antes de salir de la página. Si la pierdes, genera otra. Trata la clave como una contraseña: no la envíes por mensaje.
:::

## 2. Crea la URL entrante en Mentorfy

Esta URL define qué productos y categorías se habilitan cuando Asaas confirma un cobro.

1. En Mentorfy, ve a **Integraciones > entrante** y haz clic en **Nueva URL**.

2. Escribe un nombre y, en **Pasarela de pago**, elige **Asaas**.

3. En el campo **Webhook/clave API**, pega la clave de API que copiaste de Asaas.

4. Elige los productos y/o categorías, haz clic en **crear** y copia la URL generada.

:::tip
Consulta todos los campos en [Cómo crear una URL de Entrada](/docs/integracoes/intro#como-criar-uma-nova-url-de-entrada).
:::

## 3. Configura el webhook en Asaas

1. En Asaas, haz clic en el **ícono de la cuenta** y abre **Integrações > Webhooks**.

<img src="/docs/img/asaas_webhooks.png" alt="Ruta hasta Integraciones > Webhooks en Asaas" />
<br/>

2. Haz clic en **Criar Webhook** (Crear Webhook).

3. **Completa el formulario**:
   - Deja el webhook activo
   - Nombre para el webhook
   - URL do Webhook (URL del webhook): pega la **URL entrante** que copiaste de Mentorfy
   - Correo para recibir avisos de error
   - Versión de la API: V3
   - Token de autenticação (token de autenticación): haz clic en **Gerar Token** (Generar token). No uses la clave de API aquí, [Asaas pide no hacerlo](https://docs.asaas.com/docs/sobre-os-webhooks). No necesitas pegar ese token en Mentorfy
   - Activa la cola de sincronización
   - Tipo de envío: Sequencial (secuencial)

<img src="/docs/img/asaas_adicionar_webhook.png" alt="Formulario Agregar Webhook en Asaas" />
<br/>

4. **Selecciona todos los eventos de Cobranças (cobros)**.

<img src="/docs/img/asaas_adicionar_webhook_eventos.png" alt="Eventos de cobro en el webhook de Asaas" />
<br/>

5. **Guarda la configuración**.

<img src="/docs/img/asaas_webhooks_salvar.png" alt="Botón para guardar el webhook en Asaas" width="450" />
<br/>

## Avisos que pueden aparecer en Mentorfy

### "Falta la clave de API de Asaas"

Esta etiqueta aparece en la pestaña **entrante**, al lado de una URL activa que no tiene la clave. Haz clic en **Editar** en la URL, pega la clave de API en **Webhook/clave API** y haz clic en **Guardar**.

### "Esta es la clave del webhook. Pega aquí la clave de API de Asaas."

Pegaste el token del webhook, que empieza con `whsec_`. Vuelve a Asaas, genera la clave de API en **Integrações > Chaves de API** y pega esa clave en su lugar.

:::tip ¿Aparece "Usando la clave de la pestaña Claves"?
Tu cuenta ya tiene una clave de Asaas guardada. Para usar una nueva, haz clic en **usa otra llave** y pégala.
:::

## Prueba la integración

1. Haz una venta de prueba en Asaas.
2. Revisa que el cliente aparezca en **Mis clientes**, en Mentorfy, con el producto habilitado.

:::info ¿Meses sin vender por Asaas?
Asaas desactiva la clave de API después de 3 meses sin uso y la cancela definitivamente después de 6. [Mira cómo funciona en Asaas](https://docs.asaas.com/docs/chaves-de-api).
:::

Si tienes alguna duda, habla con nuestro soporte por el chat de la plataforma o por correo a contato@mentorfy.io.
