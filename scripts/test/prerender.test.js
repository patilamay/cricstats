import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prerender, renderPage } from '../prerender.js';
import { completeSeasons, matchSeo, playerSeo, playerTotals, seriesSeo, statsSeo, statsTabs } from '../../src/seo.js';

const SITE_URL = 'https://example.test/cricstats';
const COMPS = [{ id: 'test-m', name: "Men's Tests", alltime: true, to: '2026-01-05' }, { id: 'ipl', name: 'Indian Premier League', to: '2025-06-01' }];
// The template is the site's real index.html, so a change there that breaks the build fails here first.
const TEMPLATE = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8').replaceAll('href="/', 'href="/cricstats/');

const PLAYER = {
  n: 'A O\'Test', fn: 'Ann <O\'Test>', country: 'India', recent: [{ d: '2026-01-01', c: 'test-m', mid: '9', vs: 'England', bat: '10' }],
  career: { 'test-m': { m: 100, r: 5000, avg: 50, wk: 1, bavg: 30, ct: 7 } },
  comps: { 'test-m': { m: 60, b: { r: 3000, avg: 48 } }, ipl: { m: 10, b: { r: 200, avg: 20 }, f: { ct: 2 } } },
};
const MATCH = {
  id: '9', c: 'test-m', date: '2026-01-01', endDate: '2026-01-05', teams: ['India', 'England'], venue: 'Lord\'s', event: 'Tour & Cup', result: 'India won by 1 run',
  innings: [{ team: 'India', runs: 300, wkts: 10, overs: '90', batting: [{ id: 'aa1', name: 'A O\'Test', runs: 10 }] }, { team: 'England', runs: 299, wkts: 9, declared: true }],
};

function build(t, files, moved) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cricstats-pre-'));
  t.after(() => fs.rmSync(dist, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dist, 'index.html'), TEMPLATE);
  fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow:\n');
  for (const [f, v] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dist, 'data', f)), { recursive: true });
    fs.writeFileSync(path.join(dist, 'data', f), JSON.stringify(v));
  }
  prerender({ dist, siteUrl: SITE_URL, log: () => {}, moved });
  return (f) => fs.readFileSync(path.join(dist, f), 'utf8');
}
const DATA = {
  'meta.json': { updatedAt: '2026-01-06T06:00:00Z', competitions: COMPS },
  'recent.json': [MATCH],
  'players/index.json': [['aa1', 'Ann', 'India', 110]],
  'players/aa.json': { aa1: PLAYER },
  'alltime/test-m.json': [{ id: 'aa1', n: 'Ann', r: 5000, wk: 1, ct: 7 }],
  'match/9.json': MATCH,
  'results/series.json': [{ id: 'tour-2026', n: 'Tour & Cup', s: '2026', from: '2026-01-01', to: '2026-01-05', m: 1, c: ['test-m'], t: ['India', 'England'], nt: 2, major: 1 }],
  'results/years.json': [[2026, 1]],
  'results/2026.json': [{ ...MATCH, sid: 'tour-2026' }],
};

test('totals use the full career where there is one', () => {
  assert.deepEqual(playerTotals(PLAYER), { matches: 110, runs: 5200, wickets: 1, catches: 9 });
});

test('titles and descriptions say what the page is about', () => {
  const p = playerSeo('aa1', { ...PLAYER, fn: 'Ann Test' }, COMPS);
  assert.equal(p.title, 'Ann Test (India) career stats | CricStats');
  assert.equal(p.description, "Ann Test: 110 matches, 5,200 runs and 1 wicket. Men's Tests: 100 matches, 5,000 runs at 50.00, 1 wicket at 30.00. Indian Premier League: 10 matches, 200 runs at 20.00.");
  const m = matchSeo(MATCH, COMPS[0]);
  assert.equal(m.title, "India v England scorecard, Men's Tests, 1 Jan 2026 | CricStats");
  assert.match(m.description, /^India won by 1 run\. India 300 \(90 ov\), England 299\/9d\./);
  assert.equal(statsSeo(COMPS[1], 'batting').path, '/stats/ipl');
});

test('each page gets its own escaped tags, summary and canonical address', (t) => {
  const read = build(t, DATA);
  const html = read('player/aa1.html');
  assert.match(html, /<title>Ann &lt;O&#39;Test&gt; \(India\) career stats \| CricStats<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/example\.test\/cricstats\/player\/aa1" \/>/);
  assert.match(html, /<h1>Ann &lt;O&#39;Test&gt;<\/h1>/);
  assert.match(html, /href="\/cricstats\/match\/9"/);
  assert.doesNotMatch(html, /<O'Test>/);
  assert.match(read('match/9.html'), /href="\/cricstats\/player\/aa1"/);
  assert.match(read('match/9.html'), /href="\/cricstats\/series\/tour-2026"/);
  assert.match(read('series/tour-2026.html'), /href="\/cricstats\/match\/9"/);
  assert.match(read('stats/test-m.html'), /Ann<\/a>: 5,000 runs/);
  assert.match(read('stats/test-m/batting.html'), /canonical" href="https:\/\/example\.test\/cricstats\/stats\/test-m"/);
});

test('sitemaps list every page once, with the date it last changed', (t) => {
  const read = build(t, DATA);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/example\.test\/cricstats\/sitemap-players\.xml<\/loc>/);
  assert.match(read('sitemap-players.xml'), /<loc>https:\/\/example\.test\/cricstats\/player\/aa1<\/loc><lastmod>2026-01-01<\/lastmod>/);
  assert.match(read('sitemap-matches.xml'), /match\/9<\/loc><lastmod>2026-01-05</);
  assert.doesNotMatch(read('sitemap-pages.xml'), /\/batting</);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/example\.test\/cricstats\/sitemap\.xml$/m);
});

test('the 404 page is marked noindex; a build without data still works', (t) => {
  const read = build(t, {});
  assert.match(read('404.html'), /<meta name="robots" content="noindex" \/>/);
  assert.doesNotMatch(read('404.html'), /canonical/);
  assert.match(read('404.html'), /<div id="root"><\/div>/);
});

test('a changed index.html fails loudly instead of publishing the wrong tags', () => {
  assert.throws(() => renderPage('<html></html>', { title: 'x', description: 'y', path: '/' }, '', SITE_URL), /no longer matches/);
});

test('season tables are hidden where matches lack full player data', (t) => {
  const tests = { ...COMPS[0], histMatches: 1705 };
  const has = (c) => statsTabs(c).some(([tab]) => tab === 'seasons');
  assert.ok(!has(tests));
  assert.ok(has(COMPS[1]));
  assert.deepEqual(completeSeasons({ id: 'wbbl' }, [{ key: '2018/19' }, { key: '2015/16' }]).map((x) => x.key), ['2018/19']);
  const read = build(t, { ...DATA, 'meta.json': { ...DATA['meta.json'], competitions: [tests, COMPS[1]] } });
  assert.match(read('stats/test-m/seasons.html'), /rel="canonical" href="https:\/\/example\.test\/cricstats\/stats\/test-m"/); // it was public once
  assert.doesNotMatch(read('sitemap-pages.xml'), /test-m\/seasons/);
  assert.doesNotMatch(read('stats/test-m.html'), /test-m\/seasons/);
  assert.match(read('stats/ipl.html'), /ipl\/seasons/);
});

test('addresses that moved, and a trailing slash, forward to the real page', (t) => {
  const read = build(t, DATA);
  const to = (file) => /http-equiv="refresh" content="0; url=([^"]+)"/.exec(read(file))?.[1];
  assert.equal(to('stats.html'), `${SITE_URL}/stats/test-m`);
  assert.equal(to('stats/index.html'), `${SITE_URL}/stats/test-m`);
  assert.equal(to('glossary/index.html'), `${SITE_URL}/glossary`);
  assert.equal(to('stats/ipl/index.html'), `${SITE_URL}/stats/ipl`);
  assert.equal(to('stats/ipl/seasons.html'), undefined); // a real page
  assert.equal(to('index.html'), undefined);
  assert.doesNotMatch(read('sitemap-pages.xml'), /index\.html|glossary\/|\/stats</); // forwarding pages aren't listed
});

test('merged series, players and matches forward to where they are now', (t) => {
  const read = build(t, DATA, { series: { 'tour-odi-series-2026': 'tour-2026', lost: 'gone' }, player: { w1: 'aa1' }, match: { h9: '9' } });
  assert.match(read('series/tour-odi-series-2026.html'), /url=https:\/\/example\.test\/cricstats\/series\/tour-2026"/);
  assert.match(read('player/w1.html'), /\/player\/aa1"/);
  assert.match(read('match/h9.html'), /\/match\/9"/);
  assert.throws(() => read('series/lost.html'), /ENOENT/); // nowhere to go
  assert.doesNotMatch(read('sitemap-series.xml'), /odi-series/);
});

test('a match count, team tables and lowest totals only appear where every match is known', () => {
  const s = { ...DATA['results/series.json'][0], m: 3 };
  assert.match(seriesSeo(s).description, /3 matches/);
  assert.doesNotMatch(seriesSeo({ ...s, x: 1 }).description, /3 matches/);
  assert.doesNotMatch(seriesSeo({ ...s, nt: 10 }).description, /3 matches/);
  assert.match(seriesSeo({ ...s, nt: 10, g: 'Leagues' }).description, /3 matches/);
  const teams = (c) => statsTabs(c).some(([tab]) => tab === 'teams');
  assert.deepEqual([teams({ id: 'odi-m', histMatches: 5 }), teams({ id: 'ipl' })], [false, true]);
});
