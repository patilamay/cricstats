// Downloads with retries, for the Cricsheet files.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ATTEMPTS = 4;
const WAITS = [5, 30, 90]; // seconds before each new attempt; longer each time, in case we're being slowed down
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Throws unless the file is a complete, readable zip. Cricsheet occasionally answers
// 200 OK with something else, or the transfer is cut short.
export function checkZip(file) {
  try {
    execFileSync('unzip', ['-tqq', file], { stdio: 'ignore' });
  } catch (err) {
    if (err.code === 'ENOENT') throw err; // unzip itself is missing
    throw new Error(`not a valid zip (${fs.statSync(file).size} bytes)`);
  }
}

// When a web page arrives instead of a file, says what it was, so the log shows why.
function describe(res, buf) {
  const type = res.headers.get('content-type') || 'no type';
  const text = buf.subarray(0, 20000).toString('utf8');
  if (!/^\s*</.test(text)) return `, sent as ${type}`;
  const words = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return `, sent as ${type}, a web page saying: "${words.slice(0, 200)}"`;
}

// Saves url to dest. Returns false on a 404. Anything else that goes wrong, including
// check(dest) throwing, is retried; the last error is thrown.
export async function download(url, dest, { check, log = () => {}, fetch = globalThis.fetch, wait = sleep } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'cricstats-site-builder (+https://github.com/patilamay/cricstats)' } });
      if (res.status === 404) return false;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      try { check?.(dest); } catch (err) { err.message += describe(res, buf); throw err; }
      return true;
    } catch (err) {
      log(`  download failed (${attempt}/${ATTEMPTS}): ${err.message}`);
      if (attempt === ATTEMPTS) throw err;
      await wait(WAITS[attempt - 1] * 1000);
    }
  }
}
