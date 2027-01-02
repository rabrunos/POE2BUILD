import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { atlas } from '../scripts/build_pages.mjs';

const app = atlas('en', {
  globals: { btoa },
  modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'pob-import', 'unique-extras', 'forge', 'rune-sockets'],
  names: 'items, build, setCrafting, writeMade, withRune, ringsHTML, socketRings, socketMost, socketUsual, runeListHTML, inventoryHTML, runeGives, runeHint, runePlaceName, runes: () => crafting.runes',
});
app.setCrafting(JSON.parse(await readFile(new URL('../data/crafting.json', import.meta.url), 'utf8')));
const rings = (html) => [...html.matchAll(/class="runeSocket(?: ([^"]*))?"/g)].map(([, kind]) => kind || 'empty').join();
const unique = (name) => app.items.find((x) => x.e === name);

test('each type of item starts with its usual sockets', () => {
  const usual = (x) => app.socketUsual(app.socketMost(x));
  assert.equal(usual(unique("Kaom's Heart")), 2);
  assert.equal(usual(unique('Marohi Erqi')), 2);
  assert.equal(usual(unique("Atziri's Disdain")), 1);
  assert.equal(usual(unique('Headhunter')), 0);
  assert.equal(usual(app.byId.get(app.writeMade({ rarity: 'n', base: 'Fur Plate', mods: [], enchants: [], runes: [], custom: [] }))), 2);
});

test('a full item offers the extra sockets one by one, up to the limit', () => {
  assert.equal(rings(app.ringsHTML([], 4)), 'empty,empty');
  assert.equal(rings(app.ringsHTML(['Iron Rune'], 4, () => '', true)), 'filled,empty');
  assert.equal(rings(app.ringsHTML(['Iron Rune', 'Iron Rune'], 4, () => '', true)), 'filled,filled,more');
  assert.equal(rings(app.ringsHTML(['Iron Rune', 'Iron Rune'], 4, () => '')), 'filled,filled');
  assert.equal(rings(app.ringsHTML(Array(4).fill('Iron Rune'), 4, () => '', true)), 'filled,filled,filled,filled');
  assert.equal(app.ringsHTML([], 0), '');
});

test('runes go in, change places and come out', () => {
  assert.equal(app.withRune([], 1, 'A').join(), 'A');
  assert.equal(app.withRune(['A', 'B'], 0, 'C').join(), 'C,B');
  assert.equal(app.withRune(['A', 'B'], 0, '').join(), 'B');
  assert.equal(app.withRune(['A'], undefined, 'B').join(), 'A,B');
});

test('the equipment draws the runes of a unique item', () => {
  const maul = unique('Marohi Erqi');
  app.build.gear = { main: maul.id };
  app.build.extras = { ['main.' + maul.id]: { runes: ['Iron Rune'], enchant: '', anoint: '' } };
  assert.equal(rings(app.socketRings(maul, 'main')), 'filled,empty');
  assert.match(app.inventoryHTML(false), /data-rune-slot="main" data-rune-at="1"/);
});

test('the bubble of a rune says what it gives here and then in the other items', () => {
  const x = app.byId.get(app.writeMade({ rarity: 'n', base: 'Fur Plate', mods: [], enchants: [], runes: ['Body Rune', 'Body Rune'], custom: [] }));
  const gives = app.runeGives(x, 'body', 'Body Rune');
  assert.equal(gives.join(), '+60 to maximum Life');
  const html = app.runeHint({ dataset: { rune: 'Body Rune', gives: gives.join('\n') } });
  assert.match(html, /^<strong>Body Rune<\/strong><p class="gives">\+60 to maximum Life<\/p>/);
  assert.match(html, /<dt>Weapons<\/dt><dd>Leeches 6%/);
  assert.match(html, /<dt>Wands, Staves<\/dt><dd>\+45 to maximum Energy Shield/);
  assert.equal(html.split('to maximum Life').length, 2);
  const places = new Set(app.runes().flatMap((rune) => Object.keys(rune[3])));
  for (const place of places) assert.ok(app.runePlaceName(place), place);
});
