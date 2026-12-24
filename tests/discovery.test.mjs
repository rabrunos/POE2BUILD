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
    document: { addEventListener() {}, getElementById: field, querySelectorAll: () => [] },
    window: { addEventListener() {} },
    matchMedia: () => ({ addEventListener() {} }),
    navigator: { languages: ['pt-BR'] },
    localStorage: { getItem: () => null },
  };
  const modules = ['i18n', 'pob-reader', 'changes', 'catalog', 'build', 'interactions', 'effects'];
  runInNewContext(modules.map((k) => read('src/' + k + '.js')).join('\n') + '\nreindex();', env);
  return (expr) => runInNewContext(expr, env);
}

test('Weapon, class and supported gem filters use the same skill', () => {
  const check = harness();
  check("$('weapon').value='Staff';$('classTrack').value='Monk';$('onlyWeapon').checked=true");
  for (const k of ['G:Tempest_Bell', 'G:Ice_Strike', 'S:Rapid_Attacks_II'])
    assert.equal(check("passesInteractionFilters(byId.get('" + k + "'))"), true, k);
  assert.equal(check("passesInteractionFilters(byId.get('G:Twister'))"), false);
  assert.equal(check("items.filter(i=>passesInteractionFilters(i)).every(i=>i.t==='Bastões')"), true);
});
test('Directional links distinguish explicit mentions from inferred mechanics', () => {
  const check = harness();
  assert.deepEqual(Array.from(check("[...byId.get('G:Twister').related.keys()].sort()")), [
    'G:Whirling_Slash',
    'G:Whirlwind_Lance',
  ]);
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
  assert.equal(check("browserLanguage(['ja-JP'])"), 'en');
  for (const code of ['es', 'fr', 'de']) {
    assert.ok(Object.keys(json('locales/' + code + '/items.json')).length >= 520);
    assert.ok(json('locales/' + code + '/gems.json')['G:Tempest_Bell'].d.length > 30);
  }
  assert.ok(json('locales/en/details.json')['G:Tempest_Bell'].lines.length > 2);
  for (const cells of Object.values(json('locales/ui.json'))) assert.equal(cells.length, 4);
});
