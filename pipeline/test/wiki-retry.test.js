import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { getJson } from '../wiki.js';

// Serves each body in turn (the last one repeats) and counts the requests.
async function serving(bodies, run) {
  let n = 0;
  const server = http.createServer((req, res) => res.end(bodies[Math.min(n++, bodies.length - 1)]));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try { await run(`http://127.0.0.1:${server.address().port}/`, () => n); } finally { server.close(); server.closeAllConnections(); }
}

test('a reply cut off part way is fetched again', () => serving(['{"a": "unfinis', '{"a": 1}'], async (url, n) => {
  assert.deepEqual(await getJson(url, {}, 3, 1), { a: 1 });
  assert.equal(n(), 2);
}));

test('a reply that is cut off every time is an error', () => serving(['{"a": "unfinis'], async (url, n) => {
  await assert.rejects(getJson(url, {}, 3, 1), SyntaxError);
  assert.equal(n(), 3);
}));
