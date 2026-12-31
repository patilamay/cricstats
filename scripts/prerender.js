// Runs after `vite build`. Writes a real HTML file for every player, match, series and stats table,
// plus the sitemaps, so search engines get a normal page instead of the "404" fallback.
// GitHub Pages serves player/abc.html at /player/abc, so no address changes.
//
// Each file is the app's index.html with that page's own title, description and a plain-HTML
// summary inside #root, which the app replaces as soon as it starts.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { date, num } from '../src/format.js';
import {
  DEFAULT_SITE_URL, NOT_FOUND, PAGES, STATS_TABS, inningsLine, matchInnings, matchSeo, pageSeo,
  playerLines, playerName, playerSeo, seriesName, seriesSeo, statsSeo, statsTabs,
} from '../src/seo.js';

const MOVED = JSON.parse(fs.readFileSync(new URL('../pipeline/data/moved.json', import.meta.url), 'utf8'));
const MAX_URLS = 45000; // sitemaps may hold 50,000 addresses each
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function swap(html, re, text) {
  if (!re.test(html)) throw new Error(`index.html no longer matches ${re}`);
  return html.replace(re, () => text);
}

// index.html with one page's tags and summary filled in.
export function renderPage(template, seo, body, siteUrl) {
  const url = seo.noindex ? null : esc(siteUrl + seo.path);
  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${esc(seo.title)}</title>`);
  html = swap(html, /<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(seo.description)}"`);
  html = swap(html, /<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${esc(seo.title)}"`);
  html = swap(html, /<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${esc(seo.description)}"`);
  html = swap(html, /<meta property="og:url" content="[^"]*" \/>/, url ? `<meta property="og:url" content="${url}" />\n    <link rel="canonical" href="${url}" />` : '<meta name="robots" content="noindex" />');
  html = swap(html, /<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${esc(siteUrl)}/og-image.png"`);
  return swap(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>`);
}

// GitHub Pages can't redirect, but search engines treat a page that forwards at once, with a canonical
// link, as a permanent redirect. Used for addresses that moved, so they aren't reported as "Not found".
export function forwardPage(to) {
  const url = esc(to);
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<title>This page has moved | CricStats</title>\n<link rel="canonical" href="${url}" />\n<meta http-equiv="refresh" content="0; url=${url}" />\n</head>\n<body><p>This page has moved to <a href="${url}">${url}</a>.</p></body>\n</html>\n`;
}

export function prerender({ dist, siteUrl = DEFAULT_SITE_URL, log = console.log, moved = MOVED }) {
  const site = siteUrl.replace(/\/$/, '');
  const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const base = (template.match(/href="([^"]*)favicon\.svg"/) || [, '/'])[1]; // "/cricstats/" on GitHub Pages
  const link = (to, text) => `<a href="${esc(base + to.slice(1))}">${esc(text)}</a>`;
  const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '');
  const view = (h1, ...parts) => `<div class="page prerendered"><h1>${esc(h1)}</h1>${parts.filter(Boolean).join('')}</div>`;
  const p = (text) => (text ? `<p>${esc(text)}</p>` : '');

  const maps = { pages: [], players: [], matches: [], series: [] };
  const write = (file, seo, body) => {
    const dest = path.join(dist, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, renderPage(template, seo, body, site));
  };
  const page = (map, seo, body, lastmod) => {
    write(seo.path === '/' ? 'index.html' : `${seo.path.slice(1)}.html`, seo, body);
    maps[map].push([site + seo.path, lastmod]);
  };

  const forward = (from, to) => {
    const dest = path.join(dist, from);
    if (fs.existsSync(dest)) return; // a real page always wins
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, forwardPage(site + to));
  };

  // Unknown addresses: still the app (it may know better), but marked as not a page.
  write('404.html', NOT_FOUND, '');

  const data = path.join(dist, 'data');
  if (!fs.existsSync(path.join(data, 'meta.json'))) {
    log('prerender: no data in this build, so only 404.html was written');
    return maps;
  }
  const read = (f) => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8'));
  const tryRead = (f) => (fs.existsSync(path.join(data, f)) ? read(f) : null);

  const { competitions, updatedAt } = read('meta.json');
  const compById = Object.fromEntries(competitions.map((c) => [c.id, c]));
  const matchText = (m) => `${m.teams.join(' v ')}, ${date(m.date)}${m.result ? `: ${m.result}` : ''}`;
  const matchLink = (m) => link(`/match/${m.id}`, matchText(m));
  const recent = read('recent.json').slice(0, 30);
  const seriesList = tryRead('results/series.json') || [];
  const compLinks = competitions.map((c) => link(`/stats/${c.id}`, `${c.name} stats`));

  // Fixed pages
  const topPlayers = read('players/index.json').slice(0, 100);
  const bodies = {
    '/': [`<h2>Stats</h2>${list(compLinks)}<h2>Latest results</h2>${list(recent.map(matchLink))}`],
    '/players': [list(topPlayers.map(([id, name]) => link(`/player/${id}`, name)))],
    '/results': [list(recent.map(matchLink))],
    '/series': [list(seriesList.filter((s) => s.major).slice(0, 100).map((s) => link(`/series/${s.id}`, seriesName(s))))],
  };
  for (const route of Object.keys(PAGES)) {
    const seo = pageSeo(route);
    const fresh = ['/', '/players', '/results', '/series'].includes(route) ? updatedAt.slice(0, 10) : null;
    page('pages', seo, view(seo.title.replace(/ \| CricStats$/, ''), p(seo.description), ...(bodies[route] || [])), fresh);
  }

  // Stats tables
  const LEADERS = {
    batting: [(r) => (r.b ? r.b.r : r.r), 'runs'],
    bowling: [(r) => (r.w ? r.w.wk : r.wk), 'wickets'],
    fielding: [(r) => (r.f ? r.f.ct : r.ct), 'catches'],
  };
  for (const c of competitions) {
    const rows = (c.alltime && tryRead(`alltime/${c.id}.json`)) || tryRead(`comp/${c.id}/stats.json`) || [];
    const nav = list(statsTabs(c).map(([t, label]) => link(statsSeo(c, t).path, `${c.name}: ${label}`)));
    for (const [tab] of statsTabs(c)) {
      const seo = statsSeo(c, tab);
      let main = '';
      if (LEADERS[tab]) {
        const [value, unit] = LEADERS[tab];
        const top = rows.map((r) => [r, value(r) || 0]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 50);
        main = list(top.map(([r, v]) => `${link(`/player/${r.id}`, r.n)}: ${num(v)} ${unit}`));
      } else if (tab === 'results') {
        main = list((tryRead(`comp/${c.id}/results.json`) || []).slice(0, 50).map(matchLink));
      }
      page('pages', seo, view(c.name, p(seo.description), main, nav), c.to);
      // The app also links to /stats/x/batting; its canonical tag points back to /stats/x.
      if (tab === 'batting') write(`stats/${c.id}/batting.html`, seo, view(c.name, p(seo.description), main, nav));
    }
  }

  // Addresses that moved. A stats tab can be hidden after search engines have seen it, as Seasons was for internationals.
  for (const from of ['stats.html', 'stats/index.html']) forward(from, `/stats/${competitions[0].id}`);
  for (const c of competitions) for (const [tab] of STATS_TABS) forward(`stats/${c.id}/${tab}.html`, `/stats/${c.id}`);
  // "/glossary/" is "/glossary". Only for these pages: people don't type the others by hand.
  for (const [url] of maps.pages) {
    const to = url.slice(site.length);
    if (to !== '/') forward(`${to.slice(1)}/index.html`, to);
  }

  // Players
  for (const f of fs.readdirSync(path.join(data, 'players'))) {
    if (f === 'index.json') continue;
    for (const [id, pl] of Object.entries(read(`players/${f}`))) {
      const seo = playerSeo(id, pl, competitions);
      const last = pl.recent || [];
      page('players', seo, view(playerName(pl), p(seo.title.replace(/ \| CricStats$/, '')),
        list(playerLines(pl, competitions).map((l) => `${link(`/stats/${l.comp.id}`, l.comp.name)}: ${esc(l.text)}`)),
        last.length ? `<h2>Recent matches</h2>${list(last.map((r) => link(`/match/${r.mid}`, `${date(r.d)} v ${r.vs}${r.bat ? `: ${r.bat}` : ''}`)))}` : ''),
      last.length ? last.map((r) => r.d).sort().at(-1) : null);
    }
  }

  // Series, with their matches from the year files; each match remembers its series for a link back.
  const bySeries = new Map();
  const seriesOf = new Map();
  for (const [year] of tryRead('results/years.json') || []) {
    for (const m of read(`results/${year}.json`)) {
      if (!m.sid) continue;
      if (!bySeries.has(m.sid)) bySeries.set(m.sid, []);
      bySeries.get(m.sid).push(m);
      seriesOf.set(String(m.id), m.sid);
    }
  }
  const seriesById = new Map(seriesList.map((s) => [s.id, s]));
  for (const s of seriesList) {
    const seo = seriesSeo(s);
    const matches = (bySeries.get(s.id) || []).sort((a, b) => a.date.localeCompare(b.date));
    page('series', seo, view(seriesName(s), p(seo.description), list(matches.map(matchLink))), s.to);
  }

  // Matches
  for (const f of fs.readdirSync(path.join(data, 'match'))) {
    const m = read(`match/${f}`);
    const comp = compById[m.c];
    const seo = matchSeo(m, comp);
    const series = seriesById.get(seriesOf.get(String(m.id)));
    const innings = matchInnings(m).map((i) => {
      const bat = (i.batting || i.bat || []).filter((b) => b.name);
      const names = bat.map((b) => `${b.id ? link(`/player/${b.id}`, b.name) : esc(b.name)}${b.runs != null ? ` ${b.runs}` : ''}`);
      return `<h2>${esc(inningsLine(i))}</h2>${names.length ? `<p>${names.join(', ')}</p>` : ''}`;
    });
    page('matches', seo, view(m.teams.join(' v '), p(seo.description), ...innings,
      list([series && link(`/series/${series.id}`, seriesName(series)), comp && link(`/stats/${comp.id}`, `${comp.name} stats`)].filter(Boolean))),
    m.endDate || m.date);
  }

  // Series that were joined to another (one tour filed under two names), players who were listed twice, and matches
  // whose date was wrong.
  for (const [kind, ids] of Object.entries(moved)) {
    for (const [from, to] of Object.entries(ids)) {
      const page = to.includes('/') ? to : `${kind}/${to}`;
      if (fs.existsSync(path.join(dist, `${page}.html`))) forward(`${kind}/${from}.html`, `/${page}`);
    }
  }

  // Sitemaps: one per kind of page, listed in sitemap.xml
  const files = [];
  for (const [kind, urls] of Object.entries(maps)) {
    for (let i = 0; i < urls.length; i += MAX_URLS) {
      const name = `sitemap-${kind}${i ? `-${i / MAX_URLS + 1}` : ''}.xml`;
      const rows = urls.slice(i, i + MAX_URLS).map(([u, d]) => `<url><loc>${esc(u)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`);
      fs.writeFileSync(path.join(dist, name), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`);
      files.push(name);
    }
  }
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `<sitemap><loc>${esc(`${site}/${f}`)}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`);
  // Crawlers only read robots.txt at the root of a domain, so this line starts working with a custom domain.
  fs.appendFileSync(path.join(dist, 'robots.txt'), `\nSitemap: ${site}/sitemap.xml\n`);

  log(`prerender: ${Object.entries(maps).map(([k, v]) => `${num(v.length)} ${k}`).join(', ')}`);
  return maps;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = path.resolve('dist');
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
  prerender({ dist, siteUrl: process.env.VITE_SITE_URL || DEFAULT_SITE_URL });
}
