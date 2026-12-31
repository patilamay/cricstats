import test from 'node:test';
import assert from 'node:assert/strict';
import { spareIds } from '../one-each.js';

const wiki = (o) => new Map(Object.entries(o).map(([cid, title]) => [cid, { title }]));

test('the id with matches keeps the article, whichever comes first', () => {
  const people = new Map([['aa', { n: 'SR Waugh' }]]);
  assert.deepEqual([...spareIds(wiki({ 1088623: 'Steve Waugh', 8192: 'Steve Waugh' }), new Map([['8192', 'aa']]), people)], ['1088623']);
  assert.deepEqual([...spareIds(wiki({ 5: 'M Irfan', 900: 'M Irfan' }), new Map([['900', 'aa']]), people)], ['5']);
});

test('two players claiming one article: the name decides', () => {
  const people = new Map([['a', { n: 'Shukhtara Rahman' }], ['b', { n: 'Ayasha Rahman' }]]);
  assert.deepEqual([...spareIds(wiki({ 1: 'Ayasha Rahman', 2: 'Ayasha Rahman' }), new Map([['1', 'a'], ['2', 'b']]), people)], ['1']);
});

test('nobody has matches: the oldest id; namesakes with their own articles are left alone', () => {
  assert.deepEqual([...spareIds(wiki({ 38581: 'Herbert Sutcliffe', 20413: 'Herbert Sutcliffe', 1: 'Jack Russell (cricketer, born 1887)', 2: 'Jack Russell (cricketer, born 1963)' }), new Map(), new Map())], ['38581']);
});
