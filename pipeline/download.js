// Downloads with retries, for the Cricsheet files.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ATTEMPTS = 4;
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
      check?.(dest);
      return true;
    } catch (err) {
      log(`  download failed (${attempt}/${ATTEMPTS}): ${err.message}`);
      if (attempt === ATTEMPTS) throw err;
      await wait(attempt * 5000);
    }
  }
}
