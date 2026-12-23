---
sidebar_position: 2
---

# Asaas

Follow this step by step to unlock access in Mentorfy when a sale is paid in Asaas.

You need two things: the Asaas **API key** and a Mentorfy **Inbound URL**. The Asaas panel is in Portuguese, so its names appear here as they do on screen.

## 1. Generate the API key in Asaas

The sale notice from Asaas doesn't include the buyer's name or email. Mentorfy uses the API key to look them up. Without it, access isn't unlocked.

1. In Asaas, log in as an administrator, click the **account icon** in the top right corner, and open **Integrações > Chaves de API** (Integrations > API keys).

<img src="/docs/img/asaas_apikey_nav.png" alt="Asaas account menu with Integrations and the API key tab" />
<br/>

2. Generate a new key and copy it.

<img src="/docs/img/asaas_apikey.png" alt="Button to generate a new API key in Asaas" />
<br/>

:::caution The key is shown only once
Copy it before you leave the page. If you lose it, generate another one. Treat the key like a password: don't send it in messages.
:::

## 2. Create the Inbound URL in Mentorfy

This URL defines which products and categories are unlocked when Asaas confirms a charge.

1. In Mentorfy, go to **Integrations > Inbound** and click **New URL**.

2. Write a name and, in **Payment Gateway**, choose **Asaas**.

3. In the **Webhook / API Key** field, paste the API key you copied from Asaas.

4. Choose the products and/or categories, click **Create**, and copy the generated URL.

:::tip
See all the fields in [How to create an Entry URL](/docs/integracoes/intro#como-criar-uma-nova-url-de-entrada).
:::

## 3. Configure the webhook in Asaas

1. In Asaas, click the **account icon** and open **Integrações > Webhooks**.

<img src="/docs/img/asaas_webhooks.png" alt="Path to Integrations > Webhooks in Asaas" />
<br/>

2. Click **Criar Webhook** (Create Webhook).

3. **Fill in the form**:
   - Keep the webhook active
   - Name for the webhook
   - URL do Webhook (webhook URL): paste the **Inbound URL** you copied from Mentorfy
   - Email to receive error notices
   - API version: V3
   - Token de autenticação (authentication token): click **Gerar Token** (Generate Token). Don't use the API key here, [Asaas asks you not to](https://docs.asaas.com/docs/sobre-os-webhooks). You don't need to paste this token in Mentorfy
   - Turn on the synchronization queue
   - Sending type: Sequencial (sequential)

<img src="/docs/img/asaas_adicionar_webhook.png" alt="Add Webhook form in Asaas" />
<br/>

4. **Select all the Cobranças (charges) events**.

<img src="/docs/img/asaas_adicionar_webhook_eventos.png" alt="Charge events in the Asaas webhook" />
<br/>

5. **Save the settings**.

<img src="/docs/img/asaas_webhooks_salvar.png" alt="Button to save the webhook in Asaas" width="450" />
<br/>

## Notices you may see in Mentorfy

### "Asaas API key missing"

This badge appears on the **Inbound** tab, next to an active URL that has no key. Click **Edit** on the URL, paste the API key in **Webhook / API Key**, and click **Save**.

### "This is the webhook key. Paste your Asaas API key here."

You pasted the webhook token, which starts with `whsec_`. Go back to Asaas, generate the API key in **Integrações > Chaves de API**, and paste that key instead.

:::tip Do you see "Using key from Keys tab"?
Your account already has an Asaas key saved. To use a new one, click **Use another key** and paste it.
:::

## Test the integration

1. Make a test sale in Asaas.
2. Check that the customer appears in **My Clients**, in Mentorfy, with the product unlocked.

:::info Months without selling through Asaas?
Asaas disables the API key after 3 months without use and cancels it for good after 6. [See how it works in Asaas](https://docs.asaas.com/docs/chaves-de-api).
:::

If you have any questions, contact our support through the chat on the platform or by email at contato@mentorfy.io.
