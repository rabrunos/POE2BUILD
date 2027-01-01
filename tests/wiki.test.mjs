import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWiki, wikiLanguages } from '../scripts/build_wiki.mjs';

const path = (name) => new URL('../' + name, import.meta.url);
const read = (name) => readFileSync(path(name), 'utf8');
const json = (name) => JSON.parse(read(name));
const art = json('wiki/art.json');

test('Wiki pages are up to date and cover the catalog', () => {
  for (const language of wikiLanguages) {
    const pages = buildWiki(language);
    assert.equal(pages.size, Object.keys(art).length + 1);
    for (const [page, html] of pages)
      assert.ok(read('wiki/' + page + 'index.html') === html, page + ' is stale. Run scripts/build_wiki.mjs');
    for (const kind of ['item', 'skill', 'support', 'item-skill'])
      for (const name of readdirSync(path('wiki/' + language + '/' + kind))) assert.ok(art[kind + '/' + name]);
  }
});

test('Every page names a real preview image that chat apps accept', () => {
  for (const language of wikiLanguages)
    for (const route of Object.keys(art)) {
      const html = read('wiki/' + language + '/' + route + '/index.html');
      const tag = (name) => html.match(new RegExp('<meta property="og:' + name + '" content="([^"]+)"'))?.[1];
      assert.equal(tag('image'), `https://rabrunos.github.io/POE2BUILD/wiki/img/${route}.jpg?v=${art[route]}`);
      assert.equal(tag('url'), `https://rabrunos.github.io/POE2BUILD/wiki/${language}/${route}/`);
      assert.ok(tag('title') && tag('description'), route);
    }
  for (const route of Object.keys(art)) {
    // WhatsApp ignores large pictures.
    assert.ok(statSync(path('wiki/img/' + route + '.jpg')).size < 300_000, route);
    assert.ok(statSync(path('wiki/thumb/' + route + '.webp')).size > 0, route);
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
  assert.deepEqual(hashes.sort(), Object.values(art).sort());
});
