import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyticsTag } from '../../src/analytics.js';

test('no counter without a token, and a wrong token is refused', () => {
  assert.equal(analyticsTag(''), '');
  assert.throws(() => analyticsTag('not-a-token'), /32-character/);
});

test('the counter snippet carries the token', () => {
  const token = '0123456789abcdef0123456789abcdef';
  const json = /data-cf-beacon='([^']+)'/.exec(analyticsTag(token))[1];
  assert.deepEqual(JSON.parse(json), { token });
});
