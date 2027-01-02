import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { runInNewContext } from 'node:vm';

const file = (path) => readFileSync(new URL('../' + path, import.meta.url));
const json = (path) => JSON.parse(file(path));

function harness(language = 'pt-BR') {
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
    navigator: { languages: [language] },
    localStorage: { getItem: () => null },
    fetch: async (path) => new Response(file(path)),
    automatic: false,
    ...{ AbortSignal, Response, Blob, CompressionStream, DecompressionStream },
    ...{ TextEncoder, TextDecoder, Uint8Array, atob, btoa, URLSearchParams },
  };
  const modules = ['language', 'i18n', 'pob-reader', 'changes', 'crafting', 'catalog', 'weapon-sets', 'loadouts', 'build', 'codec'];
  modules.push('build-code', 'damage', 'combat', 'actors', 'equipment', 'item-card', 'hints', 'prices', 'skill-stats', 'planner', 'synergies', 'interactions', 'effects', 'passives', 'named-build', 'pob-import');
  runInNewContext(modules.map((name) => file('src/' + name + '.js')).join('\n') + '\nreindex();', env);
  return (code) => runInNewContext(code, env);
}
// A finished character: every slot, both weapon sets, 9 skills with 5 supports and 131 passives.
const fullBuild = `(async () => {
  await loadPassives('1.0');
  const pick = (type, n = 0) => items.filter((x) => x.t === type)[n].id;
  const plan = emptyPlan('Build de teste — raio ⚡');
  plan.notes = 'Mapas T15.\\nTrocar o anel depois do nível 80.';
  const worn = { main: 'Arcos', off: 'Aljavas', helm: 'Elmos', body: 'Peitorais', gloves: 'Luvas', boots: 'Botas',
    neck: 'Amuletos', belt: 'Cintos', ring1: 'Anéis', life: 'Frascos de Vida', mana: 'Frascos de Mana' };
  for (const [slot, type] of Object.entries(worn)) plan.gear[slot] = pick(type);
  plan.gear.ring2 = pick('Anéis', 9);
  for (const n of [1, 2, 3]) {
    plan.gear['charm' + n] = pick('Patuás', n);
    plan.gear['jewel' + n] = pick('Joias', n * 3);
  }
  const all = (kind) => gems.filter((g) => g.kind === kind);
  plan.gems = [3, 40, 77, 90, 120, 160, 200, 230, 270].map((i) => all('G')[i].id);
  plan.weaponSets = { active: 1, other: { main: pick('Lanças'), off: pick('Broquéis') },
    skills: { [plan.gems[0]]: 1, [plan.gems[1]]: 2 } };
  plan.gems.forEach((id, i) => (plan.supports[id] = [0, 1, 2, 3, 4].map((j) => all('S')[i * 67 + j * 13].id)));
  plan.supports[plan.gems[8]].length = 2;
  const [a, b] = plan.supports[plan.gems[8]];
  plan.socketPositions = { [plan.gems[8]]: [null, b, null, a, null] };
  plan.skillOrder = [...liveSkills(plan)].reverse();
  plan.rolls = { ['helm.' + plan.gear.helm + '.0.0']: 27.5, ['main2.' + plan.weaponSets.other.main + '.1.0']: -4 };
  plan.quality = { ['body.' + plan.gear.body]: 20 };
  plan.tuning = { [plan.gems[2]]: { enabled: false, lv: 18, charge: true } };
  plan.level = 95;
  const cls = Object.keys(passiveData.classes)[0];
  const tree = { cls, asc: Object.keys(passiveData.classes[cls])[0], ids: [], attributes: {}, sets: {} };
  const reach = [...passivePaths(tree).keys()].map((id) => passiveData.nodes.get(id));
  const normal = reach.filter((n) => !['start', 'asc'].includes(n.kind) && !n.ascendancyName).slice(0, 123);
  const special = reach.filter((n) => !['start', 'asc'].includes(n.kind) && n.ascendancyName).slice(0, 8);
  tree.ids = [...normal, ...special].map((n) => n.id);
  normal.forEach((n, i) => (tree.attributes[n.id] = ['str', 'dex', 'int'][i % 3]));
  normal.slice(-4).forEach((n) => (tree.sets[n.id] = 2));
  plan.passives = checkedPassives(tree);
  return plan;
})()`;

test('Every entry has its own short id', () => {
  const run = harness();
  assert.equal(run('new Set(catalog.map(shortId)).size'), run('catalog.length'));
  assert.ok(run("catalog.every((x) => /^[\\w-]{4}$/.test(shortId(x)))"));
});

test('A code restores the same build as a JSON export and fits in a chat message', async () => {
  const run = harness();
  const { link, fromCode, fromFile, sets } = await run(`(async () => {
    const plan = await ${fullBuild};
    const code = await buildCode(plan);
    build = plan;
    const clean = ({ importedFrom, ...p }) => {
      p.passives.ids.sort((a, b) => a - b);
      return JSON.stringify(JSON.parse(planKey(p))) + JSON.stringify(p.passives.ids) + p.notes;
    };
    const copy = await readPlan(await readBuildCode(code));
    return { link: 'https://rabrunos.github.io/POE2BUILD/b/#' + code, sets: Object.keys(copy.passives.sets).length,
      fromCode: clean(copy), fromFile: clean(await readPlan(JSON.parse(JSON.stringify(buildFile())))) };
  })()`);
  assert.equal(fromCode, fromFile);
  assert.equal(sets, 4);
  assert.match(link, /#z[\w-]+$/);
  assert.ok(link.length < 1900, String(link.length));
});

test('A code made in one language opens in another', async () => {
  const code = await harness('pt-BR')(`(async () => buildCode(await ${fullBuild}))()`);
  const run = harness('de-DE');
  assert.equal(await run(`readBuildCode('${code}').then(readPlan).then((p) => p.gems.length)`), 9);
});

test('A code remembers an older tree and opens with it', async () => {
  const run = harness();
  const tree = await run(`(async () => {
    const old = await loadPassives('0.5');
    const cls = 'Ranger';
    const near = [...passivePaths({ cls, ids: [], tree: '0.5' }).keys()].filter((id) => old.nodes.get(id).kind !== 'start');
    const passives = checkedPassives({ cls, ids: near.slice(0, 12), tree: '0.5' });
    const code = await buildCode({ ...emptyPlan('Antiga'), passives });
    await loadPassives('1.0');
    const copy = await readPlan(await readBuildCode(code));
    return copy.passives.tree + ' ' + (copy.passives.ids.length === passives.ids.length && passives.ids.length > 5);
  })()`);
  assert.equal(tree, '0.5 true');
});

test('Links, messages, bare codes and JSON text are accepted. Damaged codes change nothing', async () => {
  const run = harness();
  const code = await run(`(async () => {
    savePlan = () => {}; lastSay = ''; say = (text) => { lastSay = text; };
    return buildCode({ ...emptyPlan('Curta'), gear: { body: 'I:303' } });
  })()`);
  const open = (text) => run('importText(' + JSON.stringify(text) + ')');
  assert.equal(await open('Olha minha build\nhttps://rabrunos.github.io/POE2BUILD/b/#' + code + ' valeu'), true);
  assert.equal(run('saved.list.length'), 2);
  assert.equal(run("build.name + build.gear.body"), 'CurtaI:303');
  // The same content again selects the copy that exists.
  assert.equal(await open(code), true);
  assert.equal(await open(code.slice(0, 20) + '\n' + code.slice(20)), true);
  assert.equal(await open(run('JSON.stringify(buildFile())')), true);
  assert.equal(run('saved.list.length'), 2);
  const bomb = 'z' + deflateRawSync(Buffer.alloc(30_000_000)).toString('base64url');
  const other = 'z' + deflateRawSync('{"b":1,"n":"x","g":{"body":"~AAAA"}}').toString('base64url');
  for (const bad of ['', 'oi', code.slice(0, -9), 'z!!', 'zAAAA', bomb, other])
    assert.equal(await open(bad), undefined, bad.slice(0, 30));
  assert.equal(run('saved.list.length'), 2);
  assert.match(run('lastSay'), /preservadas/);
});
