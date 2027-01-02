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
    'combat',
    'actors',
    'equipment',
    'item-card',
    'hints',
    'prices',
    'pob-reader',
    'planner',
    'skill-stats',
    'updates',
    'share',
    'codec',
    'build-code',
    'almanac',
    'header',
    'tree-search',
  ])
    new Script(read('src/' + name + '.js'));
});

test('App scripts share one scope without repeating a name', () => {
  const start = read('src/start.js');
  const names = [...start.match(/const appScripts = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  // A repeated const or let is a syntax error once the files are joined.
  new Script([start, ...['language', ...names].map((name) => read('src/' + name + '.js'))].join('\n'));
});

function evaluate(expr) {
  const parts = [
    'pob-reader',
    'damage',
    'combat',
    'actors',
    'equipment',
    'item-card',
    'prices',
    'skill-stats',
    'passives',
    'effect-grammar',
    'skill-effects',
    'passive-effects',
    'damage-ui',
  ].map((k) => read('src/' + k + '.js'));
  const settings = {
    gear: { body: 'I:303', off: 'I:486' },
    supports: {},
    tuning: {},
    level: 90,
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
    uiTag: 'pt-BR',
    wording: (row) => (typeof row === 'string' ? row.split('|') : row)[0],
    localeText: (k) => k,
    displayMods: (x) => x.m,
    english: {},
    translateLabel: (k) => k,
    treeSnapshot: () =>
      JSON.parse(gunzipSync(readFileSync(new URL('../data/passives/1.0/tree.bin', import.meta.url)))),
    byId,
    nativeSkills: () => new Map([['H:Enduring_Legacy', { lev: 13 }]]),
  });
}

test('Espírito do cetro é local, reserva inclui Vitalidade I', () => {
  assert.equal(evaluate('gearTotals().spirit'), 335);
  assert.equal(evaluate("statEngine(byId.get('H:Enduring_Legacy'),['S:Vitality_I']).spirit"), 80);
  assert.equal(evaluate("build.gear.body='I:216';gearTotals().spirit"), 0);
});

test('Life, mana, accuracy and Spirit come from the level, the class and the campaign', () => {
  const at = (level, cls) =>
    evaluate(
      `build.gear={};build.level=${level};build.passives=${cls ? `{cls:'${cls}'}` : 'null'};const t=gearTotals();({life:t.life,mana:t.mana,acc:t.acc,spirit:t.spirit,str:t.str})`,
    );
  // Path of Building: 16 + 12 per level plus 2 per Strength, 30 + 4 per level plus 2 per Intelligence.
  assert.deepEqual({ ...at(1, '') }, { life: 28, mana: 34, acc: 0, spirit: 0, str: 0 });
  assert.equal(evaluate("JSON.stringify(baseStats({level:90,passives:{cls:'Warrior'}}))").includes('"str":15'), true);
  assert.equal(at(100, '').life, 1216);
  assert.deepEqual([10, 11, 39, 40, 58].map((level) => evaluate(`campaignSpirit(${level})`)), [0, 30, 30, 60, 100]);
  assert.deepEqual([1, 64, 100].map((level) => evaluate(`passivePoints(${level})`)), [0, 87, 123]);
});

test('Item values start at the best roll and can be lowered', () => {
  const armour = (set) => evaluate(`build.gear={belt:'I:${data.items.find((x) => x.e === 'Goregirdle').id.slice(2)}'};${set};gearTotals().items[0].parts.map(p=>[p.lo,p.hi,p.val,p.best])`);
  for (const [lo, hi, val, best] of armour('')) assert.ok(val === best && lo <= hi);
  const key = evaluate(`build.gear={belt:'I:${data.items.find((x) => x.e === 'Goregirdle').id.slice(2)}'};gearTotals().items[0].parts[0].k`);
  assert.equal(armour(`build.rolls={'${key}':-1e9}`)[0][2], armour('')[0][0]);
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
  assert.equal(m.chance, 0.1);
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
  assert.ok(Math.abs(dps - 59.23608) < 0.0001, String(dps));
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
    [passiveRules('20% increased Damage if you have Killed Recently').every((r) => !r.when || meetsCondition(r.when)),statEngine(sand,[],gear).damage.dps,add('20% increased Damage with Swords'),add('20% increased Damage with Bows')]`,
  );
  assert.equal(out[0], false);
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
test('Armour mitigates physical hits separately and penetration stops at zero', () => {
  const out = evaluate(`build.combat={armour:1000,Fire:40,Cold:-20};[
 targetFactor('Physical',100,{},[]),targetFactor('Physical',1,{},[]),targetFactor('Physical',1,{},[],true),
 targetFactor('Fire',50,{penFire:55},[]),targetFactor('Fire',50,{penFire:20},[],true),targetFactor('Cold',80,{penElemental:30},[])]`);
  assert.deepEqual([...out], [0.5, 0.25, 1, 1, 0.6, 1.2]);
});
test('Conditional bonuses, keystones and skill costs use the active build', () => {
  const result = evaluate(
    treeSetup +
      `
 const run=(g,...ids)=>statEngine(g,[],gearTotals({...plan,ids}));
 const a=run(sand,4364).damage.dps;
 build.combat={moving:true};
 const b=run(sand,4364).damage.dps;
 const blood=run(fire,51749);
 const node=run(fire,42680).damage;
 const avatar=run(sand,18684).damage;
 const noCrit=run(sand,44017).damage;
 [a,b,blood.rows.find(r=>r[0]==='Custo de vida')[2],blood.rows.find(r=>r[0]==='Custo de mana')[2],
 [...node.types].join(),[...avatar.types].join(),noCrit.chance,gearTotals({...plan,ids:[56349]}).life]`,
  );
  assert.ok(result[1] > result[0]);
  assert.deepEqual([...result].slice(2), ['104', '0', 'Chaos', 'Fire', 0, 1]);
});
test('Simulation input validation, penetration and Rage', () => {
  const vals = evaluate(
    treeSetup +
      `
 const original=statEngine(fire).damage.dps;
 build.combat=cleanCombat({Fire:50,Cold:500,armour:-1,other:90,moving:1});
 const reduced=statEngine(fire,['S:Elemental_Penetration']).damage.dps;
 const attack=statEngine(sand).damage.dps;
 build.combat.rage=50;
 [original,reduced,attack,statEngine(sand).damage.dps,gearTotals().rage,build.combat.Cold,build.combat.armour,build.combat.other,build.combat.moving]`,
  );
  assert.ok(Math.abs(vals[1] / vals[0] - 0.8) < 0.00001);
  assert.ok(vals[3] > vals[2]);
  assert.deepEqual([...vals].slice(4), [30, 75, 0, undefined, undefined]);
});
test('Ailment damage uses one pre-mitigation hit and ignores hit penetration', () => {
  const vals = evaluate(
    treeSetup +
      `
 const raw=statEngine(fire,[]).damage;
 build.combat={Fire:50};
 const pen=statEngine(fire,['S:Elemental_Penetration']).damage;
 build.tuning[sand.id]={poison:true,bleeding:true};
 const physical=statEngine(sand,[]).damage;
 const disabled=statEngine(sand,[],gearTotals({...plan,ids:[59451]})).damage;
 [raw.ailments[0].value/raw.hit,pen.ailments[0].value/raw.hit,physical.ailments[0].duration,physical.ailments[1].duration,disabled.ailments.length]`,
  );
  assert.deepEqual(vals.map((x) => +x.toFixed(6)).join(','), '0.2,0.1,8,4,0');
});
test('Minion totals scale with active count and never inherit player sword damage', () => {
  const vals = evaluate(
    treeSetup +
      `
 const pet=byId.get('G:Skeletal_Arsonist');
 build.tuning[pet.id]={count:3};
 const first=statEngine(pet);
 build.gear={main:'I:406'};
 const changed=statEngine(pet,[],gearTotals({...plan,ids:[59915]}));
 const inc=find('Minions deal 10% increased Damage');
 const boosted=statEngine(pet,[],gearTotals({...plan,ids:[inc]}));
 [first.damage.perUnit,first.damage.dps,first.spirit,changed.damage.dps,boosted.damage.dps,first.damage.types.has('Fire')]`,
  );
  assert.equal(vals[1], vals[0] * 3);
  assert.equal(vals[2], 117);
  assert.equal(vals[3], vals[1]);
  assert.ok(vals[4] > vals[1] && vals[5]);
});
test('Totem count affects DPS and Ancestral Bond reserves Spirit per totem', () => {
  const vals = evaluate(
    treeSetup +
      `
 const g=byId.get('G:Shockwave_Totem');
 build.tuning[g.id]={units:2};
 const base=statEngine(g);
 const more=statEngine(g,[],gearTotals({...plan,ids:[45202,2174]}));
 [base.damage.dps,base.damage.perUnit,more.spirit,more.damage.dps]`,
  );
  assert.equal(vals[0], vals[1] * 2);
  assert.equal(vals[2], 150);
  assert.ok(vals[3] > vals[0]);
});
test('Shield hits require a shield, use local armour and ignore main hand damage', () => {
  const vals = evaluate(
    treeSetup +
      `
 const g=byId.get('G:Resonating_Shield');
 const missing=statEngine(g).damage.reason;
 build.gear.off='I:138';
 const a=statEngine(g).damage;
 build.gear.main='I:406';
 const b=statEngine(g).damage;
 [missing,a.shield.armour,a.dps,b.dps,a.lines[0].base[0]]`,
  );
  assert.equal(vals[0], 'needShield');
  assert.ok(vals[1] > 0 && vals[2] > 0);
  assert.equal(vals[2], vals[3]);
  assert.equal(vals[4], (103 + Math.floor(vals[1] / 15) * 5) * 0.94);
});
test('Gear keystones cannot stack with themselves and scenario changes affect item modifiers', () => {
  const vals = evaluate(
    treeSetup +
      `
 build.gear.neck='I:93';
 const a=statEngine(sand).damage;
 const b=statEngine(sand,[],gearTotals({...plan,ids:[18684]})).damage;
 build.combat={lowMana:true};
 const c=statEngine(sand).damage;
 [a.dps,b.dps,c.dps,[...a.types].join(),a.traces.length,b.traces.length]`,
  );
  assert.ok(vals[0] > 0 && vals[0] === vals[1] && vals[2] > vals[1]);
  assert.equal(vals[3], 'Fire');
  assert.equal(vals[4], vals[5]);
});
