import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atlas } from '../scripts/build_pages.mjs';

const root = new URL('../', import.meta.url);
const app = atlas('pt', {
  modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'pob-import', 'unique-extras', 'forge', 'rune-sockets'],
  globals: {
    ...{ atob, btoa, Blob, Response, CompressionStream, DecompressionStream, TextEncoder, TextDecoder, AbortSignal, setTimeout, clearTimeout, URLSearchParams },
    fetch: async (path) => new Response(readFileSync(new URL(path, root))),
  },
  names: `items, gems, emptyPlan, plannedFirst, swapLoadout, loadCount, buildCode, buildFile, importText, sameBuild, planKey,
    saved, open: (i) => (build = saved.list[(saved.index = i)]), getBuild: () => build,
    stub: (answer, seen) => {
      savePlan = () => {};
      say = () => {};
      syncTree = () => {};
      undoNotice = (text, undo) => (seen.undo = undo);
      askImport = async (known) => ((seen.asked = known.name), answer);
    }`,
});
const maces = app.items.filter((x) => x.t === 'Maças de Uma Mão');
const ring = app.items.find((x) => x.t === 'Anéis');
const skill = app.gems.find((g) => g.e === 'Boneshatter' && g.kind === 'G');

function start(answer) {
  const seen = {};
  app.stub(answer, seen);
  const plan = { ...app.emptyPlan('Titã'), gear: { main: maces[0].id }, gems: [skill.id], notes: 'minhas notas', level: 80 };
  app.saved.list.splice(0, Infinity, app.emptyPlan('outra'), plan);
  app.open(1);
  return { seen, plan };
}
// What a friend or another device sends back: the same build with another weapon and nothing else.
function newer(plan, change = {}) {
  return { format: 'atlas-poe2-build-1', plan: { uid: plan.uid, name: 'Titã', notes: '', gear: { main: maces[1].id }, gems: [skill.id], supports: {}, ...change } };
}

test('The text of a JSON export is accepted, alone or inside a message', async () => {
  for (const wrap of [(s) => s, (s) => 'olha a build:\n```json\n' + s + '\n```\nvaleu']) {
    const { seen } = start('new');
    const text = JSON.stringify(app.buildFile());
    app.saved.list.splice(1, 1);
    app.open(0);
    assert.equal(await app.importText(wrap(text)), true);
    assert.equal(seen.asked, undefined);
    assert.equal(app.saved.list.length, 2);
    assert.equal(app.getBuild().gear.main, maces[0].id);
    assert.equal(app.getBuild().notes, 'minhas notas');
  }
});

test('The same build asks first, and updating keeps one entry with what did not come', async () => {
  const { seen, plan } = start('update');
  app.swapLoadout(plan, 'now');
  plan.gear = { ring1: ring.id };
  app.swapLoadout(plan, 'plan');
  const before = JSON.stringify(plan);
  assert.equal(await app.importText(JSON.stringify(newer(plan))), true);
  assert.equal(seen.asked, 'Titã');
  assert.equal(app.saved.list.length, 2);
  const now = app.getBuild();
  assert.equal(now.uid, plan.uid);
  assert.equal(now.gear.main, maces[1].id);
  assert.equal(now.notes, 'minhas notas');
  assert.equal(now.level, 80);
  assert.equal(app.loadCount('now'), 1);
  seen.undo();
  assert.equal(JSON.stringify(app.getBuild()), before);
});

test('The view of the current items stays open after an update', async () => {
  const { plan } = start('update');
  app.swapLoadout(plan, 'now');
  plan.gear = { ring1: ring.id };
  await app.importText(JSON.stringify(newer(plan)));
  assert.equal(app.getBuild().loadouts.view, 'now');
  assert.equal(app.getBuild().gear.ring1, ring.id);
  assert.equal(app.plannedFirst(app.getBuild()).gear.main, maces[1].id);
});

test('A new one gets its own name and number, and closing the question changes nothing', async () => {
  const { plan } = start('new');
  await app.importText(JSON.stringify(newer(plan)));
  assert.equal(app.saved.list.length, 3);
  assert.equal(app.getBuild().name, 'Titã (2)');
  assert.notEqual(app.getBuild().uid, plan.uid);
  assert.equal(plan.gear.main, maces[0].id);
  const again = start(null);
  assert.equal(await app.importText(JSON.stringify(newer(again.plan))), false);
  assert.equal(app.saved.list.length, 2);
  assert.equal(app.getBuild().gear.main, maces[0].id);
});

test('A build is found by its number after a new name, or by its name when it has no number', async () => {
  const { plan } = start('update');
  assert.equal(app.sameBuild({ uid: plan.uid, name: 'Titã de duas maças' }), 1);
  assert.equal(app.sameBuild({ name: 'tita' }), 1);
  assert.equal(app.sameBuild({ uid: 'abcdefghij', name: 'Bruxa' }), -1);
  await app.importText(JSON.stringify(newer(plan, { name: 'Titã de duas maças' })));
  assert.equal(app.getBuild().name, 'Titã de duas maças');
});

test('The open build can be updated from anything, keeping its name and notes', async () => {
  const { seen, plan } = start('new');
  await app.importText(JSON.stringify(newer(plan, { uid: undefined, name: 'Titan · Boneshatter', notes: 'de outro lugar' })), 'update');
  assert.equal(seen.asked, undefined);
  assert.equal(app.saved.list.length, 2);
  assert.equal(app.getBuild().name, 'Titã');
  assert.equal(app.getBuild().notes, 'minhas notas');
  assert.equal(app.getBuild().gear.main, maces[1].id);
});

test('The number travels in the code and does not make two equal builds different', async () => {
  const { plan } = start('new');
  const code = await app.buildCode(plan);
  assert.equal(await app.importText(code), true);
  assert.equal(app.saved.list.length, 2);
  assert.equal(app.planKey(plan), app.planKey({ ...plan, uid: 'outronumero' }));
  plan.gear.main = maces[2].id;
  app.open(0);
  plan.name = 'Renomeada';
  const before = plan.uid;
  await app.importText(code);
  assert.notEqual(app.getBuild().uid, before);
});
