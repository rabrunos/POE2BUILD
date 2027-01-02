import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atlas } from '../scripts/build_pages.mjs';

const root = new URL('../', import.meta.url);
const app = atlas('en', {
  modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'pob-import', 'unique-extras', 'forge', 'rune-sockets'],
  globals: {
    ...{ atob, btoa, Blob, Response, CompressionStream, DecompressionStream, TextEncoder, TextDecoder, AbortSignal, setTimeout, clearTimeout, URLSearchParams },
    fetch: async (path) => new Response(readFileSync(new URL(path, root))),
  },
  names: 'items, emptyPlan, setCrafting, forgeWays, forgeLines, forgeSummary, forgeNeeds, forgeInText, gearTotals, checkedExtras, cardLines, itemCard, buildCode, readBuildCode, readPlan, setBuild: (p) => (build = p), getBuild: () => build',
});
app.setCrafting(JSON.parse(readFileSync(new URL('data/crafting.json', root))));
const unique = (name) => app.items.find((x) => x.e === name);
const wear = (slot, name, forge) => {
  const x = unique(name);
  app.setBuild({ ...app.emptyPlan('a'), gear: { [slot]: x.id }, quality: { [slot + '.' + x.id]: 0 }, extras: forge ? { [slot + '.' + x.id]: { runes: [], enchant: '', anoint: '', forge } } : {} });
  return app.gearTotals().items[0];
};

test('the versions made for unique items take the place of the common one', () => {
  const titles = (name) => app.forgeWays(unique(name)).map((way) => way.title);
  assert.equal(titles('Svalinn').join(), Array(4).fill('Runemastered Crucible Tower Shield').join());
  assert.equal(titles('Lightning Coil').join(), 'Runemastered Ancestral Mail');
  assert.equal(titles('Headhunter').length, 0);
  assert.equal(titles('Waistgate').length, 4);
  assert.equal(titles("Kaom's Heart").length > 0, true);
});

test('a forged item has the numbers of the new base and keeps its own lines', () => {
  const plain = wear('off', 'Svalinn'),
    forged = wear('off', 'Svalinn', '1');
  assert.equal(plain.base.Armour, 145);
  assert.equal(plain.base.Ward, undefined);
  assert.equal(forged.base.Armour, undefined);
  assert.equal(forged.base.Ward, 250);
  assert.ok(forged.defences.Ward >= 250);
  assert.equal(forged.values.filter(Boolean).length, plain.values.length);
});

test('implicit lines change with the base', () => {
  const coat = unique("Hyrri's Ire"),
    [way] = app.forgeWays(coat);
  const { gone, added } = app.forgeLines(coat, way);
  assert.equal([...gone].map((i) => coat.en[i]).join(), 'You are Immune to Bleeding');
  assert.equal(added.join(), '40% increased Elemental Ailment Threshold');
  wear('body', "Hyrri's Ire", '1');
  const lines = app.cardLines(coat, 'body').map((line) => line.text);
  assert.ok(!lines.includes('You are Immune to Bleeding'));
  assert.ok(lines.includes('40% increased Elemental Ailment Threshold'));
  assert.match(app.itemCard(coat, { slot: 'body' }), /Runemastered Adorned Coat/);
  assert.ok(app.forgeSummary(coat, way).includes('Evasion 451 → 361'), app.forgeSummary(coat, way).join());
});

test('the choice travels in the code, and an unknown one is left out', async () => {
  wear('off', 'Svalinn', '3');
  const { plan } = await app.readBuildCode(await app.buildCode(app.getBuild()));
  const key = 'off.' + unique('Svalinn').id;
  assert.equal(plan.extras[key].forge, '3');
  assert.equal(app.checkedExtras(plan.extras)[key].forge, '3');
  assert.equal(JSON.stringify(app.checkedExtras({ [key]: { runes: [], forge: '9' } })), '{}');
});

test('the text of an item says how it was forged', () => {
  const x = unique('Svalinn');
  const text = (...lines) => ['Svalinn', 'Runemastered Crucible Tower Shield', ...lines];
  assert.equal(app.forgeInText(x, text('Recover 20 Runic Ward when you Block')), '2');
  assert.equal(app.forgeInText(x, text('18% of Damage is taken from Mana before Life')), '4');
  assert.equal(app.forgeInText(x, ['Svalinn', 'Crucible Tower Shield']), '');
});

test('every forged base has a readable summary', () => {
  for (const x of app.items)
    for (const way of app.forgeWays(x)) {
      const lines = app.forgeSummary(x, way);
      assert.doesNotMatch(lines.join(), /undefined|NaN/, x.e);
    }
});
