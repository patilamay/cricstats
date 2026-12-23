#!/usr/bin/env node
// Asks the live Ask service one real question, start to finish, and fails if it can't answer.
// Run daily by .github/workflows/check-ask.yml; costs a fraction of a cent.

import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// The address the site itself uses (src/config.js can't be imported here: it needs Vite).
const ASK_URL = /VITE_ASK_URL \?\? '([^']+)'/.exec(fs.readFileSync(new URL('../src/config.js', import.meta.url), 'utf8'))[1];
const ORIGIN = 'https://askcricstats.com';
const QUESTION = 'Who scored the most T20I runs in 2024?';

async function post(route, body, fetch) {
  const res = await fetch(`${ASK_URL}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  if (!res.ok) throw new Error(`${route} returned ${res.status}: ${data.detail || data.error || text.slice(0, 200)}`);
  // Browsers refuse the answer without this header, even though the request itself worked.
  if (res.headers.get('access-control-allow-origin') !== ORIGIN) throw new Error(`${route} does not accept requests from ${ORIGIN}`);
  return data;
}

export async function checkOnce({ fetch = globalThis.fetch } = {}) {
  const q = await post('/sql', { question: QUESTION }, fetch);
  if (!q.sql) throw new Error(`no query for "${QUESTION}": ${q.note || 'no reason given'}`);
  const a = await post('/answer', { question: q.standalone || QUESTION, sql: q.sql, columns: ['player', 'runs'], rows: [['Player A', 900], ['Player B', 800]] }, fetch);
  if (!a.answer) throw new Error('no written answer');
  return a.answer;
}

// A passing hiccup shouldn't send an email, so it has to fail three times over several minutes.
export async function checkAsk({ fetch, tries = 3, wait = (n) => new Promise((r) => setTimeout(r, n * 90000)), log = console.log } = {}) {
  for (let n = 1; ; n++) {
    try { return await checkOnce({ fetch }); } catch (err) {
      log(`Attempt ${n} of ${tries} failed: ${err.message}`);
      if (n === tries) throw err;
      await wait(n);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await checkAsk();
    console.log('Ask is working.');
  } catch (err) {
    console.log(`::error title=Ask is not working::${err.message.replace(/\n/g, ' ')}`);
    process.exit(1);
  }
}
