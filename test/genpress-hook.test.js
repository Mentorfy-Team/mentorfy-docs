const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHandler } = require('../lib/genpress/handler');

test('espera o hook por mais de 20 s e desiste antes dos 60 s da GenPres', async (t) => {
  let now = 0;
  const timeouts = [];
  process.env.GENPRES_API_TOKEN = 'a'.repeat(64);
  process.env.GENPRES_DEPLOY_HOOK_URL = 'https://hook.test/deploy';
  t.mock.method(Date, 'now', () => now);
  t.mock.method(console, 'error', () => {});
  t.mock.method(AbortSignal, 'timeout', (ms) => {
    timeouts.push(ms);
    return new AbortController().signal;
  });
  // Um hook que nunca responde gasta o limite inteiro de cada tentativa.
  t.mock.method(globalThis, 'fetch', async () => {
    now += timeouts.at(-1);
    throw new DOMException('tempo esgotado', 'TimeoutError');
  });
  const handle = createHandler({
    create: async (id, fields) => ({ article: { id, ...fields }, etag: 'e', repeated: false }),
    remove: async () => {},
  });
  const response = await handle(
    new Request(`https://docs.mentorfy.io/api/genpress?token=${'a'.repeat(64)}`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Oi', content: '<p>Oi</p>' }),
    }),
  );
  assert.equal(response.status, 500);
  assert.ok(timeouts[0] > 20_000);
  assert.ok(now <= 45_000);
});
