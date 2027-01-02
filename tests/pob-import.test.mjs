import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { atlas } from '../scripts/build_pages.mjs';

const root = new URL('../', import.meta.url);
const app = atlas('pt', {
  modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'pob-import', 'unique-extras', 'forge', 'rune-sockets'],
  globals: {
    ...{ atob, btoa, Blob, Response, CompressionStream, DecompressionStream, TextEncoder, TextDecoder, AbortSignal, setTimeout, clearTimeout, URLSearchParams },
    fetch: async (path) => {
      if (/^https/.test(path)) throw Error('Blocked');
      return new Response(readFileSync(new URL(path, root)));
    },
  },
  names: 'pobXML, findPob, readPobBuild, readItemText, checkedExtras, extraRows, notableTitle, items, readPlan, readXML, settledLine, byId, gearTotals, statEngine, damageValue, setBuild: (p) => { build = p; }',
});
// A build written the way Path of Building 0.28 saves it.
const xml = readFileSync(new URL('fixtures/pob2.xml', import.meta.url), 'utf8');
const code = deflateSync(xml).toString('base64url') + '==';

test('The code is found inside a message and gives the XML back', async () => {
  assert.equal(await app.findPob('minha build: ' + code + '\nvaleu'), xml);
  assert.equal(await app.findPob(xml), xml);
  assert.equal(await app.findPob('z3VQw_abc'), null);
  await assert.rejects(app.findPob('https://pobb.in/abc123'), (e) => /Abra o link/.test(e.shown));
  await assert.rejects(app.readPobBuild('<PathOfBuilding><Build level="1"/></PathOfBuilding>'), (e) => /Path of Exile 1/.test(e.shown));
});

test('Items, both weapon sets, gems, tree and jewels arrive and pass the checks of an import', async () => {
  const { file, missed, more } = await app.readPobBuild(xml);
  const plan = await app.readPlan(file);
  const name = (id) => app.byId.get(id)?.e;
  assert.equal(plan.level, 92);
  assert.equal(plan.passives.asc, 'Titan');
  assert.equal(plan.passives.ids.length, 59);
  assert.equal(Object.values(plan.passives.sets).join(), '1');
  assert.ok(['dex', 'int'].every((key) => Object.values(plan.passives.attributes).includes(key)));
  assert.match(plan.gear.main, /^M:r\|Spiked Club\|nDoom Bludgeon\|.*sIron Rune/);
  assert.equal(name(plan.weaponSets.other.main), 'Nebuloch');
  // Values of the unique item that are not the best stay with the second set.
  assert.ok(Object.entries(plan.rolls).some(([key, value]) => key.startsWith('main2.') && value === 25));
  assert.equal(plan.extras['main2.' + plan.weaponSets.other.main].runes.join(), 'Iron Rune');
  assert.ok(plan.gear.jewel5);
  assert.equal(plan.gems.map(name).join(), 'War Banner,Boneshatter');
  assert.equal(plan.supports['G:Boneshatter'].map(name).join(), 'Heavy Swing,Close Combat II');
  assert.equal(plan.weaponSets.skills['G:Boneshatter'], 1);
  assert.equal(plan.tuning['G:War_Banner'].lv, 18);
  assert.equal(plan.notes, 'Use Boneshatter\nand run');
  assert.ok(more);
  assert.ok(missed.includes('Imaginary Support'));
  app.setBuild(plan);
  const t = app.gearTotals();
  // The anointed notable counts without a point.
  assert.equal(t.anointed.size, 1);
  assert.ok(app.damageValue(app.statEngine(app.byId.get('G:Boneshatter')).damage) > 0);
});

test('Ranges of Path of Building become values', () => {
  assert.equal(app.settledLine('{range:0.5}Adds (10-20) to (30-50) Fire Damage'), 'Adds 15 to 40 Fire Damage');
  assert.equal(app.settledLine('{range:0,1}Adds (10-20) to (30-50) Fire Damage'), 'Adds 10 to 50 Fire Damage');
  assert.equal(app.readXML('<a b="1 &lt; 2"><c/>x &amp; y</a>').children[0].text, 'x & y');
});

test('Runes, corruption and an anointed notable add lines to a unique item', async () => {
  const { file } = await app.readPobBuild(xml);
  const plan = await app.readPlan(file);
  const nebuloch = plan.weaponSets.other.main;
  const base = { ...plan, gear: { main: nebuloch }, weaponSets: undefined, rolls: {}, extras: {} };
  app.setBuild(base);
  const before = app.gearTotals().items[0];
  app.setBuild({ ...base, extras: app.checkedExtras({ ['main.' + nebuloch]: { runes: ['Iron Rune', 'Unknown Rune'], enchant: 'nope', anoint: '' } }) });
  const after = app.gearTotals().items[0];
  assert.equal(after.values.length, before.values.length + app.extraRows(app.byId.get(nebuloch), 'main').length);
  assert.ok(after.local.PhysicalMax > before.local.PhysicalMax);
  assert.ok(after.labels.at(-1) && after.labels.at(-1) !== after.values.at(-1));
  const amulet = app.items.find((x) => x.t === 'Amuletos');
  app.setBuild({ ...base, gear: { neck: amulet.id }, extras: { ['neck.' + amulet.id]: { runes: [], enchant: '', anoint: app.notableTitle('Heavy Blade') } } });
  assert.equal(app.gearTotals().anointed.size, 1);
});

test('Old names of bases still find the item', () => {
  for (const [old, now] of [['Armoured Vest', 'Adorned Coat'], ['Expert Spined Bracers', 'Spined Bracers']])
    assert.equal(app.readItemText('Rarity: RARE\nTest Shell\n' + old + '\nImplicits: 0\n+50 to maximum Life').base, now);
});

test('The XML for Path of Building gives the same build back', async () => {
  const { file } = await app.readPobBuild(xml);
  const plan = await app.readPlan(file);
  app.setBuild(plan);
  const { s, w } = app.pobXML(92);
  assert.equal(w.length, 0);
  const again = await app.readPlan((await app.readPobBuild(s)).file);
  for (const key of ['gear', 'supports', 'weaponSets', 'passives', 'level', 'extras', 'rolls'])
    assert.equal(JSON.stringify(sorted(again[key])), JSON.stringify(sorted(plan[key])), key);
  assert.equal([...again.gems].sort().join(), [...plan.gems].sort().join());
});
const sorted = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
