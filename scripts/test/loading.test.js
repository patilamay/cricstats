import test from 'node:test';
import assert from 'node:assert/strict';
import { getJson } from '../../src/data.js';
import { snapshotFor, takeSnapshot } from '../../src/snapshot.js';

const replies = (...list) => {
  let calls = 0;
  const fetcher = async () => {
    const r = list[calls++];
    if (r instanceof Error) throw r;
    return { ok: r === 200, status: r, json: async () => ({ fine: true }) };
  };
  return { fetcher, waits: [0, 0], calls: () => calls };
};

test('a dropped connection or server error is tried again', async () => {
  const r = replies(new TypeError('Failed to fetch'), 503, 200);
  assert.deepEqual(await getJson('x', r), { fine: true });
  assert.equal(r.calls(), 3);
});

test('gives up after three tries, and at once when the file does not exist or is refused', async () => {
  const down = replies(500, 502, 503);
  await assert.rejects(getJson('x', down), /HTTP 503/);
  const missing = replies(404, 200);
  await assert.rejects(getJson('x', missing), /not-found/);
  assert.equal(missing.calls(), 1);
  const refused = replies(403, 200);
  await assert.rejects(getJson('x', refused), /HTTP 403/);
  assert.equal(refused.calls(), 1);
});

test('the plain summary is kept only for the address it came with', () => {
  const h1 = { outerHTML: '<h1>MS Dhoni</h1>' };
  const el = { innerHTML: '<h1>MS Dhoni</h1><p>Runs</p>', querySelector: () => h1 };
  const snap = takeSnapshot({ querySelector: () => el }, '/player/1/');
  assert.equal(snapshotFor('/player/1', snap).body, '<p>Runs</p>');
  assert.equal(snapshotFor('/player/2', snap), null);
  assert.equal(takeSnapshot({ querySelector: () => null }, '/'), null); // the 404 page has none
});
