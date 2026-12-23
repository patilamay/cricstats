#!/usr/bin/env node
// Decides which dated backups to delete from the "backups" release. Reads the file names, one per
// line, and prints the ones to delete:
//
//   gh release view backups --json assets --jq '.assets[].name' | node pipeline/backups.js
//
// Kept: the 7 newest dates, plus the first backup of each of the 12 newest months. It counts backups,
// not days, so a refresh that has been failing for weeks never leads to good copies being deleted.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DAYS = 7;
const MONTHS = 12;
const NAME = /^(\d{4}-\d{2}-\d{2})-(site|raw)\.zip$/; // anything else in the release is left alone

export function toDelete(names) {
  const dates = [...new Set(names.map((n) => NAME.exec(n)?.[1]).filter(Boolean))].sort().reverse();
  const firstOfMonth = new Map(); // newest month first; later (older) dates overwrite, leaving the first
  for (const d of dates) firstOfMonth.set(d.slice(0, 7), d);
  const keep = new Set([...dates.slice(0, DAYS), ...[...firstOfMonth.values()].slice(0, MONTHS)]);
  return names.filter((n) => NAME.test(n) && !keep.has(NAME.exec(n)[1]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  for (const n of toDelete(input.split('\n').filter(Boolean))) console.log(n);
}
