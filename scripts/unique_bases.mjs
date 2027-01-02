// Writes the implicit lines and the most sockets of the bases of unique items to data/bases.json, from
// data/crafting.json. The item card tells the implicit lines apart, and the equipment draws the sockets.
// Run it after scripts/refresh_crafting.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
const file = (name) => new URL('../data/' + name, import.meta.url);
const read = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
const crafting = read('crafting.json'),
  bases = read('bases.json'),
  raw = read('raw.json');
for (const base of Object.values(bases)) {
  delete base.implicit;
  delete base.sockets;
}
for (const name of new Set(read('items.json').map((x) => raw[x.v[0]][3]))) {
  const same = crafting.bases.filter((b) => b.n === (crafting.renamed[name] || name));
  const lines = [...new Set(same.flatMap((b) => [...(b.m || []), ...(b.v || [])]))];
  if (lines.length) (bases[name] ??= {}).implicit = lines;
  if (same[0]?.s) (bases[name] ??= {}).sockets = same[0].s;
}
writeFileSync(file('bases.json'), JSON.stringify(bases));
console.log(Object.values(bases).filter((base) => base.implicit).length + ' bases with implicit lines, ' + Object.values(bases).filter((base) => base.sockets).length + ' with sockets');
