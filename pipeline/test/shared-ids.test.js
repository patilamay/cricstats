import test from 'node:test';
import assert from 'node:assert/strict';
import { idSplitter } from '../shared-ids.js';

const match = (gender, people, players = Object.keys(people)) => ({ info: { gender, players: { A: players }, registry: { people: { ...people } } } });

test('a man and a woman sharing an id become two players, everyone else is left alone', () => {
  const { fix, split } = idSplitter();
  assert.deepEqual(fix(match('male', { X: 'aa', Y: 'bb' })).info.registry.people, { X: 'aa', Y: 'bb' });
  assert.deepEqual(fix(match('female', { X: 'aa', Z: 'cc' })).info.registry.people, { X: 'aa-w', Z: 'cc' });
  assert.deepEqual(fix(match('male', { X: 'aa' })).info.registry.people, { X: 'aa' });
  assert.deepEqual([...split], ['aa-w']);
});

test('umpires stand in both men’s and women’s matches', () => {
  const { fix, split } = idSplitter();
  fix(match('male', { X: 'aa', Ump: 'uu' }, ['X']));
  assert.equal(fix(match('female', { Z: 'cc', Ump: 'uu' }, ['Z'])).info.registry.people.Ump, 'uu');
  assert.equal(split.size, 0);
});
