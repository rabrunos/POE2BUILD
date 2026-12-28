import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const atlas = runInNewContext(
  read('src/passives.js') +
    `
  ({loadPassives, passiveText, passiveRoot, passivePaths, checkedPassives})`,
  {
    automatic: false,
    uiLanguage: 'pt',
    dbLanguage: 'pt',
    AbortSignal,
    Response,
    DecompressionStream,
    fetch: async (path) => new Response(read(path)),
  },
);
const data = await atlas.loadPassives();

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
