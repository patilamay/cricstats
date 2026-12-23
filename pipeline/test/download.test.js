import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkZip, download } from '../download.js';

// A valid zip holding one stored file, a.json, containing "{}".
const ZIP = Buffer.from('UEsDBAoAAAAAAAAAIQBDv6ajAgAAAAIAAAAGAAAAYS5qc29ue31QSwECFAAKAAAAAAAAACEAQ7+mowIAAAACAAAABgAAAAAAAAAAAAAAAAAAAAAAYS5qc29uUEsFBgAAAAABAAEANAAAACYAAAAAAA==', 'base64');

// Runs download() against canned responses, without the real waits between attempts.
async function run(t, responses, check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cricstats-dl-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dest = path.join(dir, 'x.zip');
  let calls = 0;
  const fetch = async () => responses[Math.min(calls++, responses.length - 1)]();
  let ok, error;
  try { ok = await download('https://example.test/x.zip', dest, { check, fetch, wait: async () => {} }); } catch (e) { error = e; }
  return { ok, error, calls, dest };
}
const reply = (body, status = 200) => () => new Response(body, { status });

test('a 200 response that is not a zip is downloaded again', async (t) => {
  const r = await run(t, [reply('<html>busy</html>'), reply(ZIP)], checkZip);
  assert.equal(r.error, undefined);
  assert.equal(r.ok, true);
  assert.equal(r.calls, 2);
  assert.deepEqual(fs.readFileSync(r.dest), ZIP);
});

test('a truncated zip is downloaded again', async (t) => {
  const r = await run(t, [reply(ZIP.subarray(0, 60)), reply(ZIP)], checkZip);
  assert.equal(r.ok, true);
  assert.equal(r.calls, 2);
});

test('gives up with an error after four bad zips', async (t) => {
  const r = await run(t, [reply('junk')], checkZip);
  assert.match(r.error.message, /not a valid zip/);
  assert.equal(r.calls, 4);
});

test('the error says what a web page sent instead of a zip said', async (t) => {
  const r = await run(t, [reply('<html><style>a{}</style><title>Too many requests</title><p>Slow down</p></html>')], checkZip);
  assert.match(r.error.message, /a web page saying: "Too many requests Slow down"/);
});

test('HTTP errors are retried; a 404 is not', async (t) => {
  const busy = await run(t, [reply('', 503), reply('a,b')]);
  assert.equal(busy.ok, true);
  assert.equal(busy.calls, 2);
  const missing = await run(t, [reply('', 404)], checkZip);
  assert.equal(missing.ok, false);
  assert.equal(missing.calls, 1);
});
