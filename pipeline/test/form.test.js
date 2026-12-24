import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FEWEST, SPAN, formLine } from '../../src/form.js';

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('form is the average of the last twenty innings', () => {
  const line = formLine(many(40, (i) => ({ v: i, no: i % 4 === 0 })));
  assert.equal(line[SPAN - 2], null);
  for (let i = SPAN - 1; i < 40; i += 1) {
    const w = many(SPAN, (k) => i - k);
    const runs = w.reduce((a, b) => a + b, 0);
    assert.equal(line[i], runs / w.filter((k) => k % 4 !== 0).length);
  }
});

test('bowling form counts every innings', () => {
  assert.equal(formLine(many(30, () => ({ v: 2 })), true)[29], 2);
});

test('no line for a short career, and no value when never dismissed', () => {
  assert.equal(formLine(many(FEWEST - 1, () => ({ v: 1 }))), null);
  assert.ok(formLine(many(30, () => ({ v: 10, no: true }))).every((v) => v === null));
});
