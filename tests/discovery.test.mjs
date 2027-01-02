import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));

function harness() {
  const { resources, ...data } = json('data/catalog.json');
  for (const [key, paths] of Object.entries(resources)) {
    const chunks = paths.map(json);
    data[key] = Array.isArray(chunks[0]) ? chunks.flat() : Object.assign({}, ...chunks);
  }
  const fields = new Map();
  const field = (id) => {
    if (!fields.has(id)) fields.set(id, { value: '', checked: false, addEventListener() {} });
    return fields.get(id);
  };
  const env = {
    data,
    englishStats: json('locales/en/details.json'),
    document: { addEventListener() {}, getElementById: field, querySelectorAll: () => [] },
    window: { addEventListener() {} },
    matchMedia: () => ({ addEventListener() {} }),
    navigator: { languages: ['pt-BR'] },
    localStorage: { getItem: () => null },
  };
  const modules = [
    'language',
    'i18n',
    'pob-reader',
    'changes',
    'catalog',
    'weapon-sets',
    'loadouts',
    'build',
    'damage',
    'combat',
    'equipment',
    'item-card',
    'hints',
    'prices',
    'synergies',
    'interactions',
    'effects',
  ];
  runInNewContext(
    modules.map((k) => read('src/' + k + '.js')).join('\n') + '\nenglish.details = englishStats; reindex();',
    env,
  );
  return (expr) => runInNewContext(expr, env);
}

test('Weapon, class and supported gem filters use the same skill', () => {
  const check = harness();
  check("$('weapon').value='Staff';pickedClasses.add('Monk');$('onlyWeapon').checked=true");
  for (const k of ['G:Tempest_Bell', 'G:Ice_Strike', 'S:Rapid_Attacks_II'])
    assert.equal(check("passesInteractionFilters(byId.get('" + k + "'))"), true, k);
  assert.equal(check("passesInteractionFilters(byId.get('G:Twister'))"), false);
  assert.equal(check("items.filter(i=>passesInteractionFilters(i)).every(i=>i.t==='Bastões')"), true);
});
test('Classes add up in the filter, and none or all of them show everything', () => {
  const check = harness();
  const count = () => check('gems.filter(passesInteractionFilters).length');
  const total = check('gems.length');
  assert.equal(count(), total);
  check("pickedClasses.add('Monk')");
  const monk = count();
  check("pickedClasses.clear();pickedClasses.add('Witch')");
  const witch = count();
  check("pickedClasses.add('Monk')");
  assert.ok(count() > Math.max(monk, witch) && count() <= monk + witch);
  check('classList.forEach(k=>pickedClasses.add(k))');
  assert.equal(check('pickedClasses.size'), 10);
  assert.equal(count(), total);
  // One click away from all of them keeps the other nine.
  check("pickedClasses.delete('Monk')");
  assert.ok(check("classFilter() && pickedClasses.has('Witch')"));
  assert.equal(
    check('unique(catalog.flatMap(x=>x.tracks||[])).every(k=>classList.includes(k))'),
    true,
    'every class in the data has an emblem',
  );
});
test('Directional links distinguish explicit mentions from inferred mechanics', () => {
  const check = harness();
  assert.deepEqual(
    Array.from(
      check(
        "[...byId.get('G:Twister').related].filter(([,r])=>r.reason==='Cria um redemoinho').map(([id])=>id).sort()",
      ),
    ),
    ['G:Whirling_Slash', 'G:Whirlwind_Lance'],
  );
  assert.equal(check("byId.get('G:Whirling_Slash').related.get('G:Twister').reason"), 'Consome o redemoinho');
  assert.equal(check("byId.get('G:Tempest_Bell').related.get('G:Gathering_Storm').direct"), true);
  assert.equal(check("byId.get('G:Tempest_Bell').related.get('G:Ice_Strike').direct"), false);
  assert.equal(check("byId.get('G:Ice_Nova').related.has('G:Frostbolt')"), true);
});
test('Charge concepts span all sections and stat combinations intersect or union', () => {
  const check = harness();
  assert.equal(check("chargeConcept('CARGA DE PODER')===chargeConcept('Power charges')"), true);
  assert.equal(
    check("new Set([...effectIndex.get('group:Cargas de poder').ids].map(id=>byId.get(id).kind)).size"),
    4,
  );
  check("activeEffects=new Set(['group:Vida','group:Regeneração'])");
  const both = check('catalog.filter(x=>passesEffects(x)).length');
  assert.ok(both > 0 && both < check('catalog.filter(x=>passesEffects(x,activeEffects,false)).length'));
  assert.equal(check("effectTemplate('+(23—47) to maximum Life')"), '+# to maximum Life');
});
test('New records create searchable attributes, weapon and interaction links without a UI change', () => {
  const check = harness();
  const files = {
    'Gems.lua':
      'return {\n ["Metadata/Items/Gems/SkillGemNew"] = {\n name = "Silver Wheel",\n grantedEffectId = "WheelPlayer",\n Tier = 1,\n tagString = "Attack, Melee",\n }\n}',
    'Skills/act_dex.lua':
      'skills["WheelPlayer"] = {\n name = "Silver Wheel",\n description = "Creates a Whirlwind near you.",\n skillTypes = { [SkillType.Attack] = true, },\n weaponTypes = { ["Spear"] = true, },\n}\n',
  };
  check('const parsed = parsePob(' + JSON.stringify(files) + ');');
  assert.equal(check("parsed['G|silver wheel'].weapons[0]"), 'Spear');
  assert.equal(check("parsed['G|silver wheel'].skillTypes[0]"), 'Attack');
  check(
    "parsed['I|new ring']={kind:'I',src:'ring.lua',et:'Ring',e:'New Ring',b:'Iron Ring',lines:['+42 to Star Dust Capacity']};evolve(parsed,'9.9.9','2026-12-23');reindex()",
  );
  assert.equal(check("effectIndex.get('line:+# to star dust capacity').ids.has(items.at(-1).id)"), true);
  assert.equal(check("byId.get('G:Twister').related.has(gems.at(-1).id)"), true);
  assert.equal(check("gems.at(-1).tracks.includes('Huntress')"), true);
});
test('Supported browser languages, English fallback and catalog packs', () => {
  const check = harness();
  assert.equal(check("browserLanguage(['de-AT','fr-FR'])"), 'de');
  assert.equal(check("browserLanguage(['pt-PT'])"), 'pt');
  assert.equal(check("browserLanguage(['ja-JP'])"), 'ja');
  assert.equal(check("browserLanguage(['nl-NL'])"), 'en');
  const chinese = { 'zh-TW': 'tw', 'zh-Hant-HK': 'tw', 'zh-HK': 'tw', 'zh-CN': 'cn', 'zh-Hans-HK': 'cn', zh: 'cn' };
  for (const [tag, language] of Object.entries(chinese))
    assert.equal(check(`browserLanguage(['${tag}'])`), language, tag);
  // Twi uses the code tw. It must not open Chinese.
  assert.equal(check("browserLanguage(['tw-GH'])"), 'en');
  for (const code of ['es', 'fr', 'de', 'ru', 'ja', 'ko', 'th', 'tw', 'cn']) {
    assert.ok(Object.keys(json('locales/' + code + '/items.json')).length >= 520);
    assert.ok(json('locales/' + code + '/gems.json')['G:Tempest_Bell'].d.length > 20);
  }
  assert.ok(json('locales/en/details.json')['G:Tempest_Bell'].lines.length > 2);
  for (const cells of Object.values(json('locales/ui.json'))) assert.equal(cells.length, 4);
});

test('Trap payloads, Impale, extraction, gas, Darkness and ignition have distinct roles', () => {
  const check = harness();
  const link = (a, b) => check(`byId.get('G:${a}').related.get('G:${b}')`);
  assert.equal(link('Cluster_Trap', 'Freezing_Trap').reason, 'Extrai empalamento');
  assert.equal(link('Freezing_Trap', 'Cluster_Trap').reason, 'Aplica empalamento');
  assert.equal(link('Freezing_Trap', 'Electrocution_Trap').reason, 'Eletrifica empalamento');
  assert.ok(link('Freezing_Trap', 'Concussive_Trap'));
  assert.ok(link('Fire_Trap', 'Concussive_Trap'));
  assert.ok(link('Poison_Trap', 'Concussive_Trap'));
  assert.ok(link('Poison_Trap', 'Herald_of_Plague'));
  assert.ok(link('Null_Trap', 'Shadow_Extraction'));
  assert.ok(link('Cluster_Trap', 'Weavers_Trap'));
  assert.ok(link('Cluster_Trap', 'Detonate'));
  assert.ok(link('Cluster_Trap', 'Contingency_Plan'));
  assert.equal(link('Weavers_Trap', 'Detonate'), undefined);
  assert.equal(link('Weavers_Trap', 'Contingency_Plan'), undefined);
  assert.equal(check("gems.filter(g=>g.traits?.has('Trap')&&!g.related.size).length"), 0);
});
test('False positives, resource roles, weapon conditions and graph integrity', () => {
  const check = harness();
  const has = (a, b) => check(`byId.get('${a}').related.has('${b}')`);
  for (const [a, b] of [
    ['G:Frost_Bomb', 'G:Ice_Nova'],
    ['G:Rapid_Shot', 'G:Cluster_Grenade'],
    ['G:Essence_Drain', 'G:Contagion'],
    ['G:Skeletal_Reaver', 'G:Bone_Offering'],
    ['G:Twister', 'G:Ice_Nova'],
    ['G:Slicing_Winds', 'G:Rending_Dash'],
    ['G:Armour_Breaker', 'G:Sunder'],
    ['H:Parry', 'G:Fangs_of_Frost'],
    ['G:Earthshatter', 'G:Seismic_Cry'],
    ['G:Vulnerability', 'G:Hexblast'],
    ['G:Tempest_Bell', 'G:Ice_Strike'],
    ['G:Blood_Rage', 'G:Barrage'],
  ])
    assert.ok(has(a, b), a + ' + ' + b);
  for (const [a, b] of [
    ['G:Blood_Rage', 'G:Combat_Frenzy'],
    ['G:Profane_Ritual', 'G:Killing_Palm'],
    ['G:Twister', 'G:Oil_Grenade'],
    ['G:Frost_Bomb', 'G:Fireball'],
    ['H:Bloodmoon_Crystals', 'G:Blood_Hunt'],
    ['G:Tempest_Bell', 'G:Rake'],
    ['G:Cast_on_Minion_Death', 'G:Raise_Zombie'],
    ['G:Freezing_Trap', 'G:Bone_Offering'],
  ])
    assert.equal(has(a, b), false, a + ' + ' + b);
  assert.ok(
    check(`gems.filter(g=>g.kind!=='S').every(g=>[...g.related].every(([id,r])=>
    g.id!==id && byId.get(id).related.has(g.id) && r.reasons.length===new Set(r.reasons).size && r.reason))`),
  );
});
test('Synergy roles describe the suggestion and reverse when the selected skill changes', () => {
  const check = harness();
  const role = (a, b) => check(`byId.get('G:${a}').related.get('G:${b}').role`);
  assert.equal(role('Electrocution_Trap', 'Cluster_Trap'), 'provides');
  assert.equal(role('Electrocution_Trap', 'Freezing_Trap'), 'uses');
  assert.equal(role('Siphoning_Strike', 'Charged_Staff'), 'both');
  assert.equal(role('Shockchain_Arrow', 'Lightning_Rod'), 'mention');
  assert.equal(role('Twister', 'Barrage'), 'provides');
  assert.equal(role('Tempest_Bell', 'Ice_Strike'), 'provides');
  assert.equal(role('Ice_Nova', 'Frostbolt'), 'provides');
  assert.ok(
    check(`gems.filter(g=>g.related).every(g=>[...g.related].every(([id,r])=>
    r.role && byId.get(id).related.get(g.id).role===({provides:'uses',uses:'provides',both:'both',mention:'mention'})[r.role]))`),
  );
});

test('Reindex detects future payloads and new resources and drops obsolete links', () => {
  const check = harness();
  check(`const futureSkill=(e,desc)=>({kind:'G',src:'new.lua',e,desc,tier:1,lines:[],tags:'Attack'});
    evolve({'G|test snare':futureSkill('Test Snare','Throws a Trap that Impales enemies. Creates a Crystal Seed.'),
      'G|test bloom':futureSkill('Test Bloom','Consumes Crystal Seeds.')},'10.0','2026-12-24');
    reindex();
    const snare=gems.find(g=>g.e==='Test Snare'), bloom=gems.find(g=>g.e==='Test Bloom');`);
  assert.ok(
    check(
      "snare.related.has('G:Detonate') && snare.related.has('G:Freezing_Trap') && snare.related.has(bloom.id)",
    ),
  );
  assert.equal(check('snare.related.get(bloom.id).role'), 'uses');
  assert.equal(check('bloom.related.get(snare.id).role'), 'provides');
  check(
    `evolve({'G|test snare':futureSkill('Test Snare','Cannot Impale enemies. Cannot create Crystal Seeds.')},'10.1','2026-12-25');reindex();`,
  );
  assert.equal(check('snare.related.size'), 0);
  assert.ok(check('!bloom.related.has(snare.id)'));
});

test('Catalog synergy coverage and unpaired skills for manual review', (t) => {
  const check = harness();
  const report = check(`['G', 'H'].map(kind=>{
    const skills=gems.filter(g=>g.kind===kind);
    return {kind, total:skills.length, unmatched:skills.filter(g=>!g.related.size).map(g=>g.e)};
  })`);
  for (const row of report) {
    t.diagnostic(
      `${row.kind}: ${row.total - row.unmatched.length}/${row.total}. Unpaired: ${row.unmatched.join(', ') || 'none'}`,
    );
  }
  assert.ok(
    check(
      "gems.filter(g=>g.related).every(g=>[...g.related.values()].every(r=>r.reasons.every(s=>s && !s.includes('|'))))",
    ),
  );
  assert.equal(check("byId.get('G:Spearfield').related.get('G:Tornado').priority"), -1);
});

test('The selected skill receives first and reciprocal links retain only their own reasons', () => {
  const check = harness();
  check("const sourceSkill = byId.get('G:Siphoning_Strike'), sections = synergyGroups(sourceSkill);");
  assert.equal(check("sections.map(s=>s.role).join(',')"), 'provides,uses');
  assert.equal(
    check("sections[0].entries.find(e=>e.skill.id==='G:Charged_Staff').rel.reasons.join()"),
    'Adiciona raio',
  );
  assert.equal(
    check("sections[1].entries.find(e=>e.skill.id==='G:Charged_Staff').rel.reasons.join()"),
    'Consome · Cargas de poder',
  );
  assert.ok(
    check(`gems.filter(g => g.related).every(g => {
    const entries = synergyGroups(g).flatMap(group => group.entries);
    const expected = [...g.related.values()].reduce((n, link) => n + (link.role==='both'?2:1),0);
    return entries.length === expected && new Set(entries.map(e => e.skill.id)).size === g.related.size &&
      entries.every(({skill, rel}) => rel.role!=='both' && rel.reasons.length>0 &&
        rel.reasons.every(reason => [rel.role, 'mention', 'both'].includes(g.related.get(skill.id).roles.get(reason))));
  })`),
  );
});

test('Build exports identify the app and preserve independent data and format versions', () => {
  const check = harness();
  check("build.importedFrom = {buildVersion:'0.9.0'}; const file = buildFile();");
  assert.ok(
    check(
      "file.version === data.version && file.buildVersion === atlasVersion && file.format === 'atlas-poe2-build-1'",
    ),
  );
  assert.ok(check("!('importedFrom' in file.plan) && build.importedFrom.buildVersion === '0.9.0'"));
  assert.ok(check('new Date(file.exportedAt).toISOString() === file.exportedAt'));
  assert.match(check('originLabel(file)'), /Versão atual/);
  assert.match(check("originLabel({version:'0.27.0'})"), /Sem versão/);
  assert.match(check("originLabel({buildVersion:'0.0.1'})"), /Versão anterior/);
  assert.match(check("originLabel({buildVersion:'9999.0.0'})"), /Versão mais nova/);
  assert.match(check("originLabel({buildVersion:'<b>v1</b>',exportedAt:'invalid'})"), /Sem versão$/);
});

test('One Atlas character keeps inactive hands, item links and gem bindings across swaps', () => {
  const check = harness();
  check(`build.gear={main:'I:446',body:'I:303'};
    build.gems=['G:Hammer_of_the_Gods','G:Armour_Breaker'];
    readSets(build,{active:1,other:{main:'I:471',off:'I:262'},skills:{'G:Hammer_of_the_Gods':1,'G:Armour_Breaker':2}});
    `);
  assert.equal(check('buildFile().format'), 'atlas-poe2-build-2');
  assert.ok(check("liveSkills(build).has('H:Raise_Shield') && !nativeSkills().has('H:Raise_Shield')"));
  assert.ok(check("inSet('G:Hammer_of_the_Gods') && !inSet('G:Armour_Breaker')"));
  check('swapHands(build,2)');
  assert.ok(
    check(
      "build.gear.body==='I:303' && nativeSkills().has('H:Raise_Shield') && !inSet('G:Hammer_of_the_Gods')",
    ),
  );
  check('swapHands(build,1)');
  assert.ok(check("!build.gear.off && build.gear.main==='I:446' && currentSet()===1"));
  assert.throws(() => check("readSets(emptyPlan(),{active:1,other:{main:'I:446',off:'I:262'},skills:{}})"));
  assert.throws(() => check("readSets(emptyPlan(),{active:1,other:{body:'I:303'},skills:{}})"));
});

test('Skill order, item grants and compatibility indicators survive a weapon swap', () => {
  const check = harness();
  check(`build.gear={main:'I:446',body:'I:303'};
build.gems=['G:Supercharged_Slam','G:Armour_Breaker','G:Shield_Wall','G:Overwhelming_Presence','G:Sunder'];
readSets(build,{active:1,other:{main:'I:471',off:'I:262'},skills:{'G:Supercharged_Slam':1,'G:Shield_Wall':2}});
const order=()=>skillListBuild().map(g=>g.id).join(',');
const initial=order();
const mark=id=>skillMark(byId.get(id));`);
  assert.ok(check("initial.startsWith(build.gems.join(',')) && initial.includes('H:Raise_Shield')"));
  assert.match(check("mark('G:Supercharged_Slam')"), /data-mark="I"/);
  assert.match(check("mark('G:Shield_Wall')"), /data-mark="II"/);
  assert.match(check("mark('G:Sunder')"), /^<button[^>]+data-mark="I·II" data-next-set="G:Sunder"/);
  assert.ok(check("withSkillView(byId.get('G:Shield_Wall'),()=>currentSet())===2 && currentSet()===1"));
  check('swapHands(build,2)');
  assert.ok(check("order()===initial && build.gear.main==='I:471' && build.gear.off==='I:262'"));
  assert.match(check("mark('H:Raise_Shield')"), /data-mark="II"/);
  check("build.weaponSets.skills['G:Supercharged_Slam']=2");
  assert.match(check("mark('G:Supercharged_Slam')"), /data-mark="X"/);
});

test('Swapping sets I and II exchanges only the chosen parts and twice restores the plan', () => {
  const check = harness();
  check(`build.gear={main:'I:446',body:'I:303'};
build.gems=['G:Supercharged_Slam','G:Shield_Wall','G:Sunder'];
readSets(build,{active:1,other:{main:'I:471',off:'I:262'},skills:{'G:Supercharged_Slam':1,'G:Shield_Wall':2}});
build.passives={ids:['1','2','3'],sets:{2:1,3:2}};
build.rolls={'main.I:446.0.0':7,'off2.I:262.0.0':9,'body.I:303.0.0':3};
build.quality={'main.I:446':20,'main2.I:471':5};
build.skillOrder=orderedSkills(build);
const text=(v)=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const before=text(build);`);
  check('exchangeSets(build,{weapons:true})');
  assert.ok(check("currentSet()===1 && build.gear.main==='I:471' && build.gear.off==='I:262' && build.gear.body==='I:303'"));
  assert.ok(check("handsFor(build,2).main==='I:446' && !handsFor(build,2).off"));
  // Rolls and quality follow the weapon they belong to.
  assert.equal(check('text(build.rolls)'), '{"body.I:303.0.0":3,"main2.I:446.0.0":7,"off.I:262.0.0":9}');
  assert.equal(check('text(build.quality)'), '{"main.I:471":5,"main2.I:446":20}');
  assert.ok(check("build.weaponSets.skills['G:Shield_Wall']===2 && build.passives.sets[3]===2"));
  check('exchangeSets(build,{weapons:true})');
  assert.equal(check('text(build)===before'), true);
  check('exchangeSets(build,{skills:true,passives:true})');
  assert.ok(check("build.weaponSets.skills['G:Shield_Wall']===1 && build.weaponSets.skills['G:Supercharged_Slam']===2"));
  assert.ok(check("!('G:Sunder' in build.weaponSets.skills) && build.gear.main==='I:446'"));
  assert.equal(check('text(build.passives)'), '{"ids":["1","2","3"],"sets":{"2":2,"3":1}}');
  check('exchangeSets(build,{skills:true,passives:true})');
  assert.equal(check('text(build)===before'), true);
});

test('Labels with units and values use the language of the page', () => {
  const check = harness();
  check("dictionary.set('Dano de fogo','Fire damage');dictionary.set('Patuá','Charm')");
  for (const [from, to] of [
    ['Dano de fogo %', 'Fire damage %'],
    ['Dano de fogo % 13', 'Fire damage % 13'],
    ['Dano de fogo (%)', 'Fire damage (%)'],
    ['Patuá 2', 'Charm 2'],
    ['Patuá 2 · Dano de fogo 5', 'Charm 2 · Fire damage 5'],
    ['Outro texto 7', 'Outro texto 7'],
  ])
    assert.equal(check(`translateLabel('${from}')`), to);
});

test('A Path of Building update keeps the main kind of each skill', () => {
  const check = harness();
  // Its list of tags has no "Attack", and without it the skill would lose its damage.
  assert.equal(check("changedTags('Attack, AoE, Melee, Strike', 'Melee, Strike, AoE', 'Melee, Strike, AoE')"), 'Attack, AoE, Melee, Strike');
  assert.equal(check("changedTags('Attack, AoE, Melee', 'Melee, AoE', 'Melee, Fire')"), 'Attack, Melee, Fire');
});
