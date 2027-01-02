import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { atlas } from '../scripts/build_pages.mjs';

const app = atlas('pt', {
  modules: ['skill-stats', 'planner', 'passives', 'passive-effects', 'damage-ui', 'inventory', 'crafting-ui', 'item-text'],
  globals: { setTimeout, clearTimeout },
  names:
    'english, gems, items, grammarRules, supportRules, buffRules, ownRules, effectLines, statEngine, gearTotals, damageValue, accepted, cleanCombat, flat, tally, tallyText, setPlan: (p) => { build = { ...emptyPlan("a"), gear: {}, ...p }; }',
});
app.english.details = JSON.parse(readFileSync(new URL('../locales/en/details.json', import.meta.url)));
const plain = (x) => JSON.parse(JSON.stringify(x));
const rules = (line) => plain(app.grammarRules(app.flat(line)));
const gem = (name, kind = 'G') => app.gems.find((g) => g.e === name && g.kind === kind);
const mace = app.items.find((x) => x.t === 'Maças de Uma Mão');

test('The grammar reads who, how much, which stat, and when', () => {
  assert.deepEqual(rules('20% more Damage while on Low Ward'), [{ key: 'damage', value: 20, more: true, when: 'x:while on low ward' }]);
  assert.deepEqual(rules('2% increased Attack Speed per 20 Dexterity'), [{ key: 'attack', value: 2, per: { step: 20, of: 'dexterity' } }]);
  assert.deepEqual(rules('5% more Damage per Stage, up to 40%')[0].per, { step: 1, of: 'stage', cap: 40 });
  assert.equal(rules('Triggered Spells deal 30% increased Spell Damage')[0].scope, 'trigger+spell');
  assert.deepEqual(rules('Cannot be Frozen'), []);
});

test('A condition never counts before it is ticked', () => {
  const skill = gem('Boneshatter'),
    support = gem('Close Combat II', 'S');
  const plan = { gear: { main: mace.id }, gems: [skill.id], supports: { [skill.id]: [support.id] } };
  app.setPlan(plan);
  const off = app.statEngine(skill);
  assert.equal(off.waiting.length, 1);
  const [phrase] = [...off.conditions.keys()];
  app.setPlan({ ...plan, combat: app.cleanCombat({ on: [phrase] }) });
  const on = app.statEngine(skill);
  assert.equal(on.waiting.length, 0);
  assert.ok(Math.abs(app.damageValue(on.damage) / app.damageValue(off.damage) - 1.3) < 0.02);
});

test('Supports read in English keep their own numbers in Portuguese', () => {
  // The two languages list the lines of this gem in another order.
  const lines = app.effectLines(gem('Pursuit II', 'S'));
  assert.ok(lines.every(({ line, text }) => line[1].match(/\d+/g).join() === text.match(/\d+/g).join()));
  assert.equal(app.supportRules('Supported Skills deal 15% more Cold and Lightning Damage if you have a Fire Infusion').length, 2);
  assert.equal(app.supportRules('Ignites from Supported Skills deal Damage 30% faster')[0].key, 'igniteFast');
  assert.deepEqual(plain(app.supportRules('Supported Skills have 50% more Knockback Distance')), []);
});

test('Buffs of the build reach the whole character', () => {
  const skill = gem('Boneshatter'),
    banner = gem('War Banner'),
    berserk = gem('Berserk');
  const plan = { gear: { main: mace.id }, gems: [skill.id, banner.id, berserk.id] };
  app.setPlan(plan);
  const off = app.gearTotals(),
    before = app.damageValue(app.statEngine(skill).damage);
  assert.ok(off.rageInc > 0);
  assert.ok(off.conditions.has('war banner active'));
  app.setPlan({ ...plan, combat: { on: ['war banner active'] } });
  assert.ok(app.damageValue(app.statEngine(skill).damage) > before * 1.4);
  app.setPlan({ ...plan, tuning: { [berserk.id]: { enabled: false } } });
  assert.ok(!app.gearTotals().rageInc);
});

test('Curses lower the resistance of the target', () => {
  const fire = gem('Fireball'),
    curse = gem('Elemental Weakness');
  const plan = { gems: [fire.id, curse.id], combat: { Fire: 40 } };
  app.setPlan(plan);
  const before = app.statEngine(fire).damage.hit;
  app.setPlan({ ...plan, combat: { Fire: 40, on: ['elemental weakness active'] } });
  const after = app.statEngine(fire).damage.hit;
  assert.ok(Math.abs(after / before - (0.6 - app.gearTotals().enemyFire / 100) / 0.6) < 0.001);
});

test('Skill lines with an amount ask for it', () => {
  const blast = gem('Flameblast');
  app.setPlan({ gems: [blast.id] });
  const m = app.statEngine(blast),
    [name] = [...m.counts.keys()];
  assert.equal(name, 'flameblast, stage');
  app.setPlan({ gems: [blast.id], combat: app.cleanCombat({ count: { [name]: 4 } }) });
  assert.ok(Math.abs(app.statEngine(blast).damage.hit / m.damage.hit - 4) < 0.05);
});

test('Lines without a calculation add up by their words', () => {
  const t = { tallies: new Map() };
  assert.ok(app.tally(t, '10% increased Curse Duration', 'Duração de maldição aumentada em 10%'));
  assert.ok(app.tally(t, '15% increased Curse Duration', 'Duração de maldição aumentada em 15%'));
  assert.equal(app.tallyText([...t.tallies.values()][0]), 'Duração de maldição aumentada em 25%');
  assert.equal(app.tally(t, '20% more Curse Duration', ''), false);
});
