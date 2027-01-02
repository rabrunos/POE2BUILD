import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const atlas = runInNewContext(
  read('src/passives.js') +
    `
  ({loadPassives, fetchTree, movePassives, passiveText, passiveRoot, passivePaths, checkedPassives})`,
  {
    uiLanguage: 'pt',
    AbortSignal,
    Response,
    DecompressionStream,
    fetch: async (path) => new Response(read(path)),
  },
);
const versions = JSON.parse(read('data/passives/index.json')).map((t) => t.version);
const data = await atlas.loadPassives('1.0');

test('Each class has a connected start and every ordinary path can be followed back', () => {
  for (const cls of Object.keys(data.classes)) {
    const plan = atlas.checkedPassives({ cls });
    const root = atlas.passiveRoot(plan);
    const paths = atlas.passivePaths(plan);
    assert.ok(paths.size > 2000, cls);
    assert.equal(paths.get(root.id), null);
    for (const [id, from] of paths) {
      if (from === null) assert.equal(id, root.id);
      else assert.ok(data.nodes.get(id).links.has(from));
    }
  }
});
test('Resolve class-specific stats, prune disconnected imports and retain valid ascendancy', () => {
  const plan = atlas.checkedPassives({ cls: 'Duelist', asc: 'Knight', ids: [59915, 59915, 9999999, 50986] });
  assert.deepEqual(Array.from(plan.ids), [59915]);
  assert.equal(plan.asc, 'Knight');
  const label = atlas.passiveText(data.nodes.get(59915), plan);
  assert.match(label.stats.join(' '), /Attack Damage/i);
  assert.match(label.desc.join(' '), /ataque/i);
  const paths = atlas.passivePaths(plan);
  const far = Array.from(paths.keys()).at(-1);
  assert.equal(atlas.checkedPassives({ ...plan, ids: [far] }).ids.length, 0);
  assert.equal(atlas.checkedPassives({ cls: '__proto__' }), null);
  assert.equal(atlas.checkedPassives({ ...plan, asc: 'Witch' }).asc, '');
});

test('Exclusive paths cannot support common points or points in the other set', () => {
  const cls = 'Warrior';
  const start = atlas.passiveRoot({ cls });
  const paths = atlas.passivePaths({ cls, ids: [] });
  const branch = [...paths].find(([id, via]) => via && paths.get(via) === start.id && !start.links.has(id));
  const [end, mid] = branch;
  const ids = [mid, end];
  for (const sets of [{ [mid]: 1 }, { [mid]: 1, [end]: 2 }])
    assert.deepEqual(Array.from(atlas.checkedPassives({ cls, ids, sets }).ids), [mid]);
  for (const sets of [{ [mid]: 2, [end]: 2 }, { [end]: 1 }])
    assert.deepEqual(Array.from(atlas.checkedPassives({ cls, ids, sets }).ids), ids);
});

// Walk to a few notables, as a player would.
function sampleBuild(tree, cls) {
  let plan = atlas.checkedPassives({ cls, asc: Object.keys(tree.classes[cls])[0], ids: [], tree: tree.version });
  const reach = [...atlas.passivePaths(plan).keys()].map((id) => tree.nodes.get(id));
  for (const goal of reach.filter((n) => n.kind === 'notable' && !n.ascendancyName).slice(0, 60)) {
    if (goal.id % 4) continue;
    const paths = atlas.passivePaths(plan);
    const route = [];
    for (let id = goal.id; paths.get(id) != null && !plan.ids.includes(id); id = paths.get(id)) route.push(id);
    plan = atlas.checkedPassives({ ...plan, ids: [...plan.ids, ...route.reverse()] });
  }
  return plan;
}
test('Every tree version loads, has a start for each class and lists the newest first', async () => {
  assert.ok(versions.length >= 6);
  const rank = (v) => v.split('.').reduce((sum, n) => sum * 1000 + Number(n), 0);
  assert.deepEqual(versions, versions.slice().sort((a, b) => rank(b) - rank(a)));
  for (const version of versions) {
    const tree = await atlas.loadPassives(version);
    assert.equal(tree.version, version);
    for (const cls of Object.keys(tree.classes)) assert.ok(atlas.passiveRoot({ cls }), version + ' ' + cls);
  }
  await atlas.loadPassives('1.0');
  await assert.rejects(atlas.fetchTree('9.9'));
});
test('A build is only read with the tree it was made for', async () => {
  const old = await atlas.loadPassives('0.5');
  const plan = sampleBuild(old, 'Ranger');
  assert.equal(plan.tree, '0.5');
  await atlas.loadPassives('1.0');
  assert.equal(atlas.checkedPassives(plan), null);
  // Builds from before versions existed belong to 1.0.
  assert.equal(atlas.checkedPassives({ cls: 'Ranger', ids: [] }).tree, '1.0');
});
test('Moving to another version keeps what it can, never adds points and reports the rest', async () => {
  for (const [a, b] of [
    ['0.1', '1.0'],
    ['0.4', '0.5'],
    ['0.5', '1.0'],
    ['1.0', '0.5'],
  ]) {
    const from = await atlas.fetchTree(a),
      to = await atlas.fetchTree(b);
    for (const cls of ['Ranger', 'Witch', 'Monk']) {
      await atlas.loadPassives(a);
      const plan = sampleBuild(from, cls);
      const { plan: next, report } = atlas.movePassives(plan, from, to);
      await atlas.loadPassives(b);
      const label = [a, b, cls].join(' ');
      assert.equal(next.tree, b);
      assert.ok(next.ids.length <= plan.ids.length, label);
      assert.ok(report.kept > plan.ids.length * 0.8, label + ' kept ' + report.kept);
      assert.equal(report.kept + report.lost.length, plan.ids.length, label);
      assert.equal(report.kept + report.joined.length, next.ids.length, label);
      // The result is a valid, connected path.
      assert.equal(atlas.checkedPassives(next).ids.length, next.ids.length, label);
    }
  }
});
test('Moving to the same version changes nothing', async () => {
  const tree = await atlas.loadPassives('1.0');
  const plan = sampleBuild(tree, 'Duelist');
  const { plan: next, report } = atlas.movePassives(plan, tree, tree);
  assert.deepEqual([...next.ids].sort(), [...plan.ids].sort());
  assert.equal(report.lost.length + report.joined.length + report.changed.length, 0);
});

test('Every tree has the red, green and blue pictures for chosen attribute nodes', async () => {
  for (const version of versions) {
    const { labels, art } = await atlas.fetchTree(version);
    const pictures = ['Strength', 'Dexterity', 'Intelligence', 'any Attribute'].map((name) => {
      const label = labels.find(([, stats]) => stats.length === 1 && stats[0] === (name[0] === 'a' ? '+5' : '+25') + ' to ' + name);
      assert.equal(art[label?.[2]]?.length, 4, version + ' ' + name);
      return art[label[2]].join();
    });
    assert.equal(new Set(pictures).size, 4, version);
  }
});
