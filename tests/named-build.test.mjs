import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { atlas, site } from '../scripts/build_pages.mjs';
import { buildGuide, example } from '../scripts/build_guide.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const app = atlas('en', {
  modules: ['skill-stats', 'planner', 'passives', 'named-build'],
  globals: {
    ...{ AbortSignal, Response, DecompressionStream, URLSearchParams },
    fetch: async (path) => new Response(readFileSync(new URL(path, root))),
  },
  names: 'readNamedBuild, namedBuild, readPlan, emptyPlan, handsFor, plainName, treeLimits, passiveText, passives: () => passiveData',
});
const open = async (link) => {
  const { file, issues, cost } = await app.readNamedBuild(link);
  return { plan: await app.readPlan(file), issues, cost };
};
const count = (issues) => Object.values(issues).flat().length;
const named = (plan) => plan.passives.ids.map((id) => app.passiveText(app.passives().nodes.get(id), plan.passives).english);

test('The example of the guide opens whole, in both weapon sets and within the points', async () => {
  const { plan, issues, cost } = await open('#' + example);
  assert.equal(count(issues), 0, JSON.stringify(issues));
  for (const n of [1, 2])
    for (const id of Object.values(app.handsFor(plan, n))) assert.match(app.byId.get(id).et, /One Hand Mace/);
  assert.equal(plan.weaponSets.skills['G:Rolling_Slam'], 1);
  assert.equal(plan.weaponSets.skills['G:Boneshatter'], 2);
  assert.ok(!('G:Leap_Slam' in plan.weaponSets.skills));
  assert.deepEqual([...plan.supports['G:Boneshatter']].length, 5);
  assert.ok(cost.total <= app.treeLimits.points && cost.asc <= app.treeLimits.asc);
  assert.ok(read('llms.txt').includes(site + 'en/build/#' + example));
});

test('Writing a build with names and opening it again gives the same build', async () => {
  const { plan } = await open('#' + example);
  const again = await open('#' + app.namedBuild(plan));
  assert.equal(count(again.issues), 0);
  for (const key of ['gear', 'gems', 'supports', 'weaponSets']) assert.deepEqual(again.plan[key], plan[key], key);
  assert.deepEqual([...again.plan.passives.ids].sort(), [...plan.passives.ids].sort());
});

test('Wrong names, places and supports are left out and reported', async () => {
  const { plan, issues } = await open(
    '#plan&class=Warrior&weapon1=Brynhand_Mark&offhand1=Headhunter&body=No_Such_Armour&skill=Boneshatter:Stun,Stun_I,Spell_Echo_Of_Nothing&tree=Brutal,Not_A_Notable',
  );
  assert.equal(app.byId.get(plan.gear.main).e, "Brynhand's Mark");
  assert.equal(issues.guessed.length, 1);
  assert.equal(issues.place.length, 1);
  assert.deepEqual([...issues.unknown], ['No Such Armour', 'Spell Echo Of Nothing', 'Not A Notable']);
  assert.equal(issues.support.length, 1);
  assert.ok(named(plan).includes('Brutal'));
});

test('The points run out from the end of the list, and sets share what is common', async () => {
  const few = await open('#plan&class=Warrior&level=11&tree=Brutal,Smash,Resolute_Technique,Chaos_Inoculation');
  assert.ok(few.cost.total <= 12);
  assert.ok(named(few.plan).includes('Smash') && !named(few.plan).includes('Chaos Inoculation'));
  assert.equal(few.issues.limit.length, 2)
;
  const split = await open('#plan&class=Warrior&tree1=Smash&tree2=Sturdy_Metal&tree=Brutal');
  assert.ok(split.cost.one > 0 && split.cost.two > 0 && split.cost.shared > 0);
});

test('The guide is up to date and every name in its lists opens', async () => {
  const { files } = await buildGuide();
  for (const [path, text] of files) assert.equal(read(path), text, path + ' is old. Run node scripts/build_pages.mjs');
  for (const [, url] of files.get('llms.txt').matchAll(/\]\((https:[^)]+)\)/g))
    assert.ok(existsSync(new URL(url.replace(site, ''), root)), url);
  const names = (path) => [...files.get(path).matchAll(/^- (\w+)/gm)].map((m) => m[1]);
  const supports = names('ai/skill/boneshatter.txt').filter((n) => n !== 'Initial' && n !== 'Shockwave');
  for (let i = 0; i < supports.length; i += 5) {
    const { issues } = await open('#plan&skill=Boneshatter:' + supports.slice(i, i + 5));
    assert.equal(issues.unknown.length + issues.guessed.length, 0, JSON.stringify(issues));
  }
  for (const cls of ['warrior', 'witch']) {
    const { issues } = await open(`#plan&class=${cls}&tree=` + names(`ai/tree-${cls}.txt`).slice(40, 90));
    assert.equal(issues.unknown.length + issues.guessed.length + issues.path.length, 0, cls + JSON.stringify(issues));
  }
  // Plain text that a chat can read in one go.
  for (const [path, text] of files) assert.ok(text.length < 90000, path + ' ' + text.length);
});
