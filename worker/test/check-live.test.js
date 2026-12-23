import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAsk } from '../check-live.js';

const OK = { 'access-control-allow-origin': 'https://askcricstats.com' };
const reply = (body, status = 200, headers = OK) => new Response(JSON.stringify(body), { status, headers });
const good = async (url) => reply(url.endsWith('/sql') ? { sql: 'SELECT 1', standalone: 'q' } : { answer: 'Player A, with 900.' });
const run = (fetch) => { let waits = 0; return checkAsk({ fetch, wait: async () => { waits += 1; }, log: () => {} }).then((answer) => ({ answer, waits })); };

test('passes when Ask answers', async () => {
  assert.deepEqual(await run(good), { answer: 'Player A, with 900.', waits: 0 });
});

test('a passing hiccup is retried', async () => {
  let n = 0;
  assert.equal((await run(async (url) => (n++ === 0 ? reply({ error: 'busy' }, 502) : good(url)))).waits, 1);
});

test('fails with the real reason when the key is rejected', async () => {
  await assert.rejects(run(async () => reply({ error: 'Try again shortly.', detail: 'Anthropic API 401: invalid x-api-key' }, 502)), /502: Anthropic API 401: invalid x-api-key/);
});

test('fails when the site is not allowed, or there is no query', async () => {
  await assert.rejects(run(async () => reply({ sql: 'SELECT 1' }, 200, {})), /does not accept requests/);
  await assert.rejects(run(async () => reply({ sql: null, note: 'Cannot be answered' })), /no query/);
});
