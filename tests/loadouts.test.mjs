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
  names:
    'items, gems, byId, swapLoadout, withLoadout, loadView, loadCount, copyPiece, copyPlanned, ownedPiece, plannedFirst, otherDamage, swapHands, buildCode, readBuildCode, readPlan, planKey, liveSkills, statEngine, damageValue, gearTotals, levelOf, emptyPlan, setBuild: (p) => (build = p), getBuild: () => build',
});
const maces = app.items.filter((x) => x.t === 'Maças de Uma Mão');
const skill = app.gems.find((g) => g.e === 'Boneshatter' && g.kind === 'G');
const ring = app.items.find((x) => x.t === 'Anéis');
const start = () =>
  app.setBuild({ ...app.emptyPlan('a'), gear: { main: maces[0].id, ring1: ring.id }, gems: [skill.id], supports: {}, rolls: { ['main.' + maces[0].id + '.0.0']: 1 }, level: 80 });

test('The current equipment starts empty, with the level of the plan, and the plan stays as it was', () => {
  const build = start();
  const before = JSON.stringify(build.gear);
  app.swapLoadout(build, 'now');
  assert.equal(app.loadView(), 'now');
  assert.equal(Object.keys(build.gear).length, 0);
  assert.equal(app.levelOf(), 80);
  build.level = 60;
  build.gear = { main: maces[1].id };
  assert.equal(app.loadCount('plan'), 2);
  app.swapLoadout(build, 'plan');
  assert.equal(JSON.stringify(build.gear), before);
  assert.equal(app.levelOf(), 80);
  assert.equal(Object.keys(build.rolls).length, 1);
  assert.equal(app.loadCount('now'), 1);
});

test('Both damages come from one build, without changing it', () => {
  const build = start();
  app.swapLoadout(build, 'now');
  build.gear = { main: maces[1].id };
  app.swapLoadout(build, 'plan');
  const whole = JSON.stringify(build);
  const other = app.otherDamage(skill);
  assert.equal(other.view, 'now');
  assert.ok(other.value > 0);
  assert.equal(JSON.stringify(app.getBuild()), whole);
  app.swapLoadout(build, 'now');
  assert.equal(app.damageValue(app.statEngine(skill).damage), other.value);
});

test('A planned piece goes to the current equipment with its values', () => {
  const build = start();
  assert.equal(app.ownedPiece(maces[0].id), false);
  app.copyPiece('main', 'now');
  assert.ok(app.ownedPiece(maces[0].id));
  assert.equal(app.loadView(), 'plan');
  assert.equal(app.loadCount('plan'), 2);
  app.swapLoadout(build, 'now');
  assert.equal(build.rolls['main.' + maces[0].id + '.0.0'], 1);
  // The same ring twice takes the free finger.
  app.copyPiece('ring1', 'now');
  app.copyPiece('ring1', 'now');
  assert.deepEqual(Object.keys(app.getBuild().gear).sort().join(), 'main,ring1,ring2');
  app.copyPlanned();
  assert.equal(app.loadCount('now'), 2);
});

test('The weapon set changes in both, and skills of items of either one stay linked', () => {
  const build = start();
  app.swapLoadout(build, 'now');
  build.gear = { main: maces[1].id };
  app.swapHands(build, 2);
  assert.equal(build.gear.main, undefined);
  app.swapLoadout(build, 'plan');
  assert.equal(build.gear.main, undefined);
  assert.equal(build.weaponSets.other.main, maces[0].id);
  app.swapHands(build, 1);
  assert.equal(build.gear.main, maces[0].id);
  assert.equal(build.loadouts.other.gear.main, maces[1].id);
  const sceptre = app.items.find((x) => x.t === 'Cetros' && x.keys.length);
  build.loadouts = { view: 'plan', other: { gear: { main: sceptre.id }, hands: {} } };
  assert.ok([...app.liveSkills(build)].some((id) => id.startsWith('H:')));
});

test('Codes carry both, with the plan in front, or only the plan', async () => {
  const build = start();
  app.copyPiece('ring1', 'now');
  app.swapLoadout(build, 'now');
  const back = await app.readPlan(await app.readBuildCode(await app.buildCode(build)));
  assert.equal(back.loadouts.view, 'plan');
  assert.equal(back.gear.main, maces[0].id);
  assert.equal(back.loadouts.other.gear.ring1, ring.id);
  assert.equal(app.planKey(back), app.planKey(build));
  const alone = await app.readPlan(await app.readBuildCode(await app.buildCode(build, true, false)));
  assert.equal(alone.loadouts, undefined);
  // A damaged current equipment never blocks the plan.
  const file = { format: 'atlas-poe2-build-1', plan: { ...app.plannedFirst(build), loadouts: { view: 'x', other: { gear: { main: 'I:none', helm: ring.id } } } } };
  assert.equal(JSON.stringify((await app.readPlan(file)).loadouts.other.gear), '{}');
});
