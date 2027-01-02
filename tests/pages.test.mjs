import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { buildEntrances, buildSite, languages } from '../scripts/build_pages.mjs';

const site = 'https://rabrunos.github.io/poe2-almanac/';
const path = (name) => new URL('../' + name, import.meta.url);
const read = (name) => readFileSync(path(name), 'utf8');
const json = (name) => JSON.parse(read(name));
const previews = json('assets/preview/index.json');
const routes = Object.keys(previews);

test('Generated pages are up to date and cover the catalog in every language', () => {
  for (const [page, html] of buildEntrances())
    assert.ok(read(page) === html, page + ' is stale. Run scripts/build_pages.mjs');
  for (const language of Object.keys(languages)) {
    const { slug } = languages[language];
    const pages = buildSite(language);
    // One page per entry, the index and the planner.
    assert.equal(pages.size, routes.length + 2);
    for (const [page, html] of pages)
      assert.ok(read(page + 'index.html') === html, page + ' is stale. Run scripts/build_pages.mjs');
    for (const kind of ['item', 'skill', 'support', 'item-skill'])
      for (const name of readdirSync(path(slug + '/' + kind))) assert.ok(previews[kind + '/' + name]);
  }
});

test('Every page names its language, its address and a real preview image', () => {
  for (const { slug, tag } of Object.values(languages))
    for (const route of routes) {
      const html = read(slug + '/' + route + '/index.html');
      const meta = (name) => html.match(new RegExp('property="og:' + name + '" content="([^"]+)"'))?.[1];
      assert.ok(html.includes('<html lang="' + tag + '"'));
      assert.equal(meta('image'), `${site}assets/preview/${route}.jpg?v=${previews[route]}`);
      assert.equal(meta('url'), `${site}${slug}/${route}/`);
      assert.ok(meta('title') && meta('description'), route);
    }
  for (const route of routes) {
    // WhatsApp ignores large pictures.
    assert.ok(statSync(path('assets/preview/' + route + '.jpg')).size < 300_000, route);
    assert.ok(statSync(path('assets/thumb/' + route + '.webp')).size > 0, route);
  }
});

test('Preview images match the bundled artwork', () => {
  const index = json('data/art.json');
  const { resources } = json('data/catalog.json');
  const packs = new Map();
  const hashes = [...resources.items, ...resources.gems].flatMap(json).map((x) => {
    const key = x.kind === 'I' ? 'i' + x.i : x.im;
    if (!packs.has(index[key])) packs.set(index[key], json(index[key]));
    const bytes = Buffer.from(packs.get(index[key])[key].split(',')[1], 'base64');
    return createHash('sha1').update(bytes).digest('hex').slice(0, 8);
  });
  assert.deepEqual(hashes.sort(), Object.values(previews).sort());
});

test('The almanac and the planner show the same header', () => {
  const header = (page) =>
    read(page)
      .match(/<header class="site">[\s\S]*?<\/header>/)[0]
      .replace(/ on" aria-current="page/, '');
  for (const { slug } of Object.values(languages)) {
    assert.equal(header(slug + '/index.html'), header(slug + '/build/index.html'));
    assert.equal(header(slug + '/index.html'), header(slug + '/item/headhunter/index.html'));
  }
});

test('Numbered gems share one row in the index and link to each other', () => {
  const index = read('pt-br/index.html');
  assert.equal(index.match(/support\/rapid-attacks-i+\/"/g).length, 1);
  assert.match(index, /<b>Ataques Rápidos<\/b><small><i>I · II<\/i>/);
  const page = read('pt-br/support/rapid-attacks-ii/index.html');
  assert.match(page, /support\/rapid-attacks-i\/" title/);
  assert.match(page, /rapid-attacks-ii\/" aria-current="page"/);
});

test('PoE2DB links use the address of each language', () => {
  const link = (slug) => read(slug + '/item/headhunter/index.html').match(/https:\/\/poe2db\.tw\/(\w+)\//)[1];
  assert.deepEqual(['pt-br', 'en', 'es', 'fr', 'de'].map(link), ['br', 'us', 'es', 'fr', 'de']);
  assert.deepEqual(['ru', 'ja', 'ko', 'th', 'zh-tw', 'zh-cn'].map(link), ['ru', 'jp', 'kr', 'th', 'tw', 'cn']);
});

// Run the real 404 and home scripts with a fake address and browser.
function visit(page, address, { browser = ['de-AT'], chosen = null } = {}) {
  const url = new URL(address);
  let moved = null;
  const env = {
    document: { getElementById: () => ({}) },
    navigator: { languages: browser },
    localStorage: { getItem: () => chosen },
    location: { pathname: url.pathname, search: url.search, hash: url.hash, replace: (to) => (moved = to) },
  };
  runInNewContext(read(page).match(/<script>([\s\S]*?)<\/script>/)[1], env);
  return moved && new URL(moved, url).href.replace(site, '').replace('?moved=1', '');
}
test('An address without a language opens in the chosen or browser language', () => {
  assert.equal(visit('index.html', site), 'de/');
  assert.equal(visit('index.html', site, { chosen: 'pt' }), 'pt-br/');
  assert.equal(visit('index.html', site, { browser: ['pt-PT'] }), 'pt-br/');
  assert.equal(visit('index.html', site, { browser: ['nl', 'fr-CA'] }), 'fr/');
  assert.equal(visit('index.html', site, { browser: ['nl'] }), 'en/');
  assert.equal(visit('index.html', site + '#item/headhunter'), 'de/build/#item/headhunter');
  assert.equal(visit('404.html', site + 'item/headhunter/'), 'de/item/headhunter/');
});
test('Links from older releases still arrive', () => {
  assert.equal(visit('404.html', site + 'wiki/pt/item/headhunter/'), 'pt-br/item/headhunter/');
  assert.equal(visit('404.html', site + 'wiki/en/'), 'en/');
  assert.equal(visit('404.html', site + 'unknown/'), null);
  assert.equal(visit('404.html', site + 'item/gone/?moved=1'), null);
  for (const page of ['b/index.html', 'b/en/index.html']) assert.match(read(page), /#build=/);
});

test('Almanac stars use the ids that the planner stores', () => {
  const raw = json('data/catalog.json').resources.raw.flatMap(json);
  const items = new Set(json('data/items.json').map((x) => x.u + '/' + raw[x.v[0]][3]));
  const unescape = (text) => text.replace(/&#39;|&#039;/g, "'").replace(/&amp;/g, '&');
  const idOf = (route) => unescape(read('en/' + route + '/index.html').match(/class="star" data-fav="([^"]+)"/)[1]);
  const ids = new Set(routes.map(idOf));
  assert.equal(ids.size, routes.length);
  for (const route of routes)
    assert.ok(route.startsWith('item/') ? items.has(idOf(route)) : /^[GSH]:/.test(idOf(route)), route);
  // The list marks the same entries. Versions of a gem are starred inside the entry.
  const listed = [...read('en/index.html').matchAll(/<a class="entry[^>]* data-fav="([^"]+)"/g)].map((m) => unescape(m[1]));
  assert.ok(listed.length > 1200);
  for (const id of listed) assert.ok(ids.has(id), id);
  for (const { slug } of Object.values(languages))
    for (const page of ['', 'item/headhunter/'])
      assert.equal(read(slug + '/' + page + 'index.html').match(/data-words="([^"]+)"/)[1].split('|').length, 5);
});

test('Fonts arrive with the stylesheet, so the header has its final size on the first paint', () => {
  const fonts = read('css/fonts.css');
  const faces = fonts.match(/@font-face \{[\s\S]*?\n\}/g);
  assert.deepEqual(faces.map((face) => face.match(/font-family: (\w+)/)[1]), ['Inter', 'Cinzel', 'Tabler']);
  for (const face of faces) assert.match(face, /src: url\('data:font\/woff2;base64,/);
  assert.ok(fonts.length < 130_000);
  const listed = fonts.match(/\/\* Icons: ([^*]+) \*\//)[1].split(' ');
  const used = new Set();
  for (const sheet of readdirSync(path('css/')))
    for (const [, code] of read('css/' + sheet).matchAll(/content:\s*'\\([ef][0-9a-f]{3})'/g)) used.add(code);
  assert.deepEqual([...used].sort(), listed, 'Run scripts/build_fonts.py');
});
