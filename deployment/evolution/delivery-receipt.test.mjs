import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { sendChatwootDeliveryReceipt } = require('./src/api/integrations/chatbot/chatwoot/delivery-receipt.ts');

test('updates the mapped Chatwoot message to delivered', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'delivered' }));

  await sendChatwootDeliveryReceipt('https://chat.example/', 'test-token', '1', 42, 123);

  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://chat.example/api/v1/accounts/1/conversations/42/messages/123');
  assert.equal(options.method, 'PATCH');
  assert.deepEqual(options.headers, {
    api_access_token: 'test-token',
    'Content-Type': 'application/json',
  });
  assert.deepEqual(JSON.parse(options.body), { status: 'delivered' });
  assert.equal(options.redirect, 'error');
  assert.ok(options.signal instanceof AbortSignal);
});

test('surfaces a rejected receipt update without resending the message', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('Forbidden', { status: 403 }));

  await assert.rejects(
    sendChatwootDeliveryReceipt('https://chat.example', 'test-token', '1', 42, 123),
    { message: 'Chatwoot returned HTTP 403' },
  );
  assert.equal(fetch.mock.callCount(), 1);
});
