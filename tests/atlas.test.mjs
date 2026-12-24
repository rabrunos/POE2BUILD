import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext, Script } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const json = (name) => JSON.parse(read(name));
const { resources, gemOrder, ...data } = json('data/catalog.json');
for (const [key, files] of Object.entries(resources)) {
  const parts = files.map(json);
  data[key] = Array.isArray(parts[0]) ? parts.flat() : Object.assign({}, ...parts);
}

test('Cada registro tem uma chave única e os arquivos cobrem o catálogo', () => {
  const all = [...data.items, ...data.gems];
  assert.equal(new Set(all.map((v) => v.id)).size, all.length);
  assert.deepEqual(data.gems.map((v) => v.id).sort(), gemOrder.slice().sort());
  assert.equal(data.items.length, 524);
  assert.equal(data.raw.length, 846);
  assert.equal(data.gems.length, 1068);
  assert.ok(Object.keys(data.ref).length > 1000);
  for (const item of data.items) assert.ok(data.raw[item.v[0]]);
});

test('As imagens referenciadas existem nos lotes locais', () => {
  const packs = new Map();
  for (const [key, path] of Object.entries(data.art)) {
    if (!packs.has(path)) packs.set(path, json(path));
    assert.match(packs.get(path)[key], /^data:image\/(webp|png);base64,/);
  }
  for (const x of data.items) assert.ok(data.art['i' + x.i]);
  for (const x of data.gems) if (x.im) assert.ok(data.art[x.im], x.n);
});

test('Os scripts estão presentes e são sintaticamente válidos', () => {
  for (const name of [
    'start',
    'catalog',
    'changes',
    'build',
    'damage',
    'equipment',
    'pob-reader',
    'planner',
    'skill-stats',
    'updates',
  ])
    new Script(read('src/' + name + '.js'));
});

function evaluate(expr) {
  const parts = [
    'pob-reader',
    'damage',
    'equipment',
    'skill-stats',
    'passives',
    'passive-effects',
    'damage-ui',
  ].map((k) => read('src/' + k + '.js'));
  const settings = {
    gear: { body: 'I:303', off: 'I:486' },
    supports: {},
    tuning: {},
    profile: {},
    notes: '',
  };
  const byId = new Map(
    [...data.items, ...data.gems].map((x) => [
      x.id,
      { ...x, target: new Set(x.allow), keys: Object.keys(x.s || {}) },
    ]),
  );
  return runInNewContext(parts.join('\n') + '\n' + expr, {
    data,
    build: settings,
    uiLanguage: 'pt',
    supportedLanguages: ['pt', 'en', 'es', 'fr', 'de'],
    localeText: (k) => k,
    treeSnapshot: () =>
      JSON.parse(gunzipSync(readFileSync(new URL('../data/passives/tree.bin', import.meta.url)))),
    byId,
    nativeSkills: () => new Map([['H:Enduring_Legacy', { lev: 13 }]]),
  });
}

test('Espírito do cetro é local, reserva inclui Vitalidade I', () => {
  assert.equal(evaluate('gearTotals().spirit'), 210);
  assert.equal(evaluate("statEngine(byId.get('H:Enduring_Legacy'),['S:Vitality_I']).spirit"), 80);
  assert.equal(evaluate("build.gear.body='I:216';gearTotals().spirit"), 0);
});

test('Velocidade de ataque usa aumentos aditivos e fatores multiplicativos', () => {
  assert.equal(
    evaluate(
      "build.gear={gloves:'I:231'};statEngine(byId.get('G:Cyclone'),['S:Rapid_Attacks_II','S:Heavy_Swing']).rows.some(x=>x[2]==='371,25%')",
    ),
    true,
  );
});
test('Roubo de vida acumula equipamento e suporte no ataque físico', () => {
  assert.equal(
    evaluate(
      "build.gear={gloves:'I:109',ring1:'I:22',main:'I:406'};statEngine(byId.get('G:Cyclone'),['S:Life_Leech_I']).rows.some(x=>x[0].includes('roubo de vida') && x[2]==='27%')",
    ),
    true,
  );
});

test('Spell damage uses its own range, critical weighting and action time', () => {
  const m = evaluate("statEngine(byId.get('G:Fireball'),[]).damage");
  assert.equal(m.mean, 332.5);
  assert.ok(Math.abs(m.dps - (332.5 * 1.07) / 1.2) < 1e-6);
  const n = evaluate("statEngine(byId.get('G:Fireball'),['S:Controlled_Destruction']).damage");
  assert.equal(n.chance, 0);
  assert.equal(n.mean, 432.5);
  assert.equal(evaluate("statEngine(byId.get('G:Contagion'),[]).damage.dot.value"), 93.9);
});
test('Chaos depends on the final damage sources and on the combat condition', () => {
  const run = (gear, ar, count = 0) =>
    evaluate(
      `build.gear=${JSON.stringify(gear)};build.tuning['G:Sand_Scour']={corpses:${count}};statEngine(byId.get('G:Sand_Scour'),${JSON.stringify(ar)}).damage`,
    );
  const prof = ['S:Profanity'];
  assert.equal(run({ main: 'I:407' }, prof, 1).problems.get(prof[0]), 'Chaos');
  assert.equal(run({ main: 'I:406' }, prof).problems.get(prof[0]), 'corpses');
  for (const gear of [
    { main: 'I:406' },
    { main: 'I:407', ring1: 'I:10' },
    { main: 'I:445' },
    { main: 'I:407', ring1: 'I:54' },
  ]) {
    const off = run(gear, prof),
      on = run(gear, prof, 1);
    assert.ok(on.dps > off.dps && on.types.has('Chaos'));
  }
  const both = run({ main: 'I:407' }, ['S:Chaos_Attunement', 'S:Uul-Netols_Embrace']);
  assert.ok(both.armour > 0);
  assert.ok(Math.abs(both.lines[1].total[0] / both.lines[0].total[0] - 0.6) < 1e-8);
  assert.equal(run({ main: 'I:453' }, ['S:Uul-Netols_Embrace']).types.has('Physical'), false);
  assert.equal(run({ main: 'I:407' }, ['S:Chaos_Attunement', 'S:Pure_Brutality']).types.has('Chaos'), false);
  assert.equal(run({}, prof).reason, 'weapon');
});
test('Skill conversion precedes global conversion and hit chance affects critical confirmation', () => {
  const n = evaluate(
    "const i=damageSet();i.Physical=[100,200];convertedHit(i,[{from:'Physical',to:'Cold',value:80}],[{from:'Elemental',to:'Chaos',value:100}])",
  );
  assert.deepEqual(Array.from(n.Chaos), [80, 160]);
  assert.deepEqual(Array.from(n.Physical), [20, 40]);
  const m = evaluate(
    "build.gear={main:'I:406'};build.tuning['G:Sand_Scour']={accuracy:50};statEngine(byId.get('G:Sand_Scour'),[]).damage",
  );
  assert.equal(m.chance, 0.075);
  assert.equal(m.dps, m.hit * 0.5 * m.freq);
  assert.equal(evaluate("build.gear={};statEngine(byId.get('G:Fireball'),['S:Hourglass']).damage.freq"), 0.1);
});
const treeSetup = `
  passiveData=treeSnapshot();
  passiveData.local={};
  passiveData.nodes=new Map(passiveData.nodes.map(([id,x,y,label,kind,out,variants,flags])=>[id,{id,label,kind,variants,...flags,links:new Set()}]));
  const plan={cls:'Duelist',asc:'',ids:[],attributes:{}};
  build.gear={main:'I:407'};
  const sand=byId.get('G:Sand_Scour'), fire=byId.get('G:Fireball');
  const compare=(p,n,g)=>passiveComparison(p,passiveData.nodes.get(n)).delta(g);
  const find=line=>[...passiveData.nodes.values()].find(n=>passiveText(n,plan).stats.join('')===line)?.id;
`;
test('The isolated attack node changes Sand Scour, excludes Fireball and is stable after allocation', () => {
  const [before, after, other, dps] = evaluate(
    treeSetup +
      `
    const after={...plan,ids:[59915]};
    [compare(plan,59915,sand),compare(after,59915,sand),compare(plan,59915,fire),statEngine(sand,[],gearTotals(after)).damage.dps]`,
  );
  assert.ok(before && before.from !== before.to);
  assert.deepEqual(before, after);
  assert.equal(other, null);
  assert.ok(Math.abs(dps - 44.08266) < 0.0001);
});
test('Chaos passive needs a damage source and considers the weapon and supports', () => {
  const out = evaluate(
    treeSetup +
      `
    const id=find('13% increased Chaos Damage');
    const none=compare(plan,id,sand);
    build.gear.main='I:406';
    const fromWeapon=compare({...plan},id,sand);
    build.gear.main='I:407';
    build.supports[sand.id]=['S:Chaos_Attunement'];
    const fromGem=compare({...plan},id,sand);
    build.supports[sand.id].push('S:Pure_Brutality');
    [none,fromWeapon,fromGem,compare({...plan},id,sand)]`,
  );
  assert.equal(out[0], null);
  assert.ok(out[1] && out[2]);
  assert.equal(out[3], null);
});
test('Conditional modifiers stay outside totals and sword bonuses respect the active weapon', () => {
  const out = evaluate(
    treeSetup +
      `
    const gear=gearTotals(plan);
    const add=text=>statEngine(sand,[],{...gear,scoped:passiveRules(text)}).damage.dps;
    [passiveRules('20% increased Damage if you have Killed Recently').length,statEngine(sand,[],gear).damage.dps,add('20% increased Damage with Swords'),add('20% increased Damage with Bows')]`,
  );
  assert.equal(out[0], 0);
  assert.ok(out[2] > out[1]);
  assert.equal(out[3], out[1]);
});
test('Attribute choices apply once to derived stats', () => {
  const out = evaluate(
    treeSetup +
      `
    const id=find('+5 to any Attribute');
    const a=gearTotals({...plan,ids:[id]}),b=gearTotals({...plan,ids:[id],attributes:{[id]:'int'}});
    [a.life-b.life,b.mana-a.mana]`,
  );
  assert.deepEqual([...out], [10, 10]);
});
