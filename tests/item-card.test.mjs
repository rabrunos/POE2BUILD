import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { atlas } from '../scripts/build_pages.mjs';

const json = async (path) => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
async function app(language) {
  const loaded = atlas(language, {
    modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'pob-import', 'unique-extras', 'forge', 'rune-sockets'],
    names: 'items, itemCard, uniqueKinds, cardLine, readItemText, writeMade, itemAsText, craftItem, setCrafting, build',
  });
  loaded.setCrafting(await json('data/crafting.json'), language === 'pt' ? await json('locales/pt/crafting.json') : {});
  return loaded;
}
const pt = await app('pt');
const en = await app('en');
const rows = (html) => [...html.matchAll(/<li(?: class="([^"]*)")?[^>]*><span>(.*?)<\/span>(?:<em>(.*?)<\/em>)?/g)].map(([, mark = '', text, tag = '']) => [text.replace(/<[^>]+>/g, ''), tag, mark]);

test('a unique item shows its rarity, its numbers and the origin of each line', () => {
  const maul = pt.items.find((x) => x.e === 'Marohi Erqi');
  assert.equal(pt.uniqueKinds(maul).join(), ['implicit', ...Array(6).fill('explicit')].join());
  const html = pt.itemCard(maul);
  assert.match(html, /^<div class="itemCard rarity-u">/);
  assert.match(html, /<strong translate="no">Único<\/strong> · Maças de Duas Mãos/);
  // The same numbers as the game: 71 to 96 with 700% and 20% quality.
  assert.match(html, /<dt>Dano físico<\/dt><dd class="changed">682–922<\/dd>/);
  assert.match(html, /<dt>Chance de crítico<\/dt><dd>5%<\/dd>/);
  const list = rows(html);
  assert.equal(list.length, 7);
  assert.equal(list[0][1], 'Implícito');
  assert.equal(list[2][0], 'Dano físico aumentado em 700%(600–700)');
  assert.equal(list[3][0], '-200(-300 – -200) de precisão');
});

test('belts and rings tell their implicit lines from the lines of the unique', () => {
  const kinds = (name) => en.uniqueKinds(en.items.find((x) => x.e === name)).filter((kind) => kind === 'implicit').length;
  assert.equal(kinds('Headhunter'), 2);
  assert.equal(kinds('Andvarius'), 1);
  assert.equal(kinds('Astramentis'), 1);
});

test('a rare item copied in the game keeps its values and marks', () => {
  const text = [
    'Raridade: Raro', 'Véu da Devastação', 'Placas de Pele', '--------', 'Armadura: 86', '--------', 'Requer: Nível 6, 10 For', '--------',
    '+20 de armadura', '+21 de vida máxima (fractured)', '+7% à resistência a dano de fogo', '+16 à resistência-limite a atordoamento',
  ].join('\n');
  const plan = pt.readItemText(text);
  assert.equal(plan.custom.length, 0);
  assert.equal(plan.mods.filter((mod) => mod.fractured).length, 1);
  const id = pt.writeMade(plan);
  assert.match(id, /\|fIncreasedLife/);
  const x = pt.byId.get(id);
  assert.match(pt.itemAsText(x), /\{fractured\}\+21 to maximum Life/);
  const html = pt.itemCard(x);
  assert.match(html, /rarity-r/);
  assert.match(html, /<dt>Armadura<\/dt><dd class="changed">86<\/dd>/);
  const list = rows(html);
  assert.equal(list.length, 4);
  // The range and the tier of the modifier come with it.
  const [line, tag, mark] = list.find(([text]) => text.includes('vida'));
  assert.match(line, /^\+21\(\d+–\d+\) de vida máxima$/);
  assert.match(tag, /^Fraturado · Prefixo T\d+$/);
  assert.equal(mark, 'mark-fractured');
});

test('a desecrated line of a copied item is looked up among the desecrated ones first', () => {
  const text = ['Rarity: Rare', 'Grip', 'Stocky Mitts', '--------', '+15% to Lightning and Chaos Resistances (desecrated)'].join('\n');
  const plan = en.readItemText(text);
  assert.match(plan.mods[0].id, /^Abyss/);
  const [, tag, mark] = rows(en.itemCard(en.byId.get(en.writeMade(plan))))[0];
  assert.match(tag, /^Desecrated · Suffix/);
  assert.equal(mark, 'mark-desecrated');
});
