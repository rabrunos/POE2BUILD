// Writes data/prices.json with the price of each unique item, from the economy API of poe.ninja.
// The API is open to other tools: https://poe.ninja/docs/api. It asks for few requests and a name.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const api = 'https://poe.ninja/poe2/api/economy/';
const types = ['UniqueWeapons', 'UniqueArmours', 'UniqueAccessories', 'UniqueFlasks', 'UniqueCharms', 'UniqueJewels'];
const headers = { 'User-Agent': 'poe2-almanac (+https://github.com/rabrunos/poe2-almanac)', Accept: 'application/json' };

// One price for each name: the item as it drops, so not corrupted, and the one with more listings.
export function priceTable(league, overviews, at = new Date()) {
  const best = new Map();
  let rates;
  for (const { core, lines } of overviews) {
    if (core.primary !== 'divine') throw Error('Prices are no longer in divine: ' + core.primary);
    rates ??= { exalted: core.rates.exalted, chaos: core.rates.chaos };
    for (const line of lines) {
      if (!(line.primaryValue > 0)) continue;
      const known = best.get(line.name);
      const better = !known || (known.corrupted && !line.corrupted) || (known.corrupted === line.corrupted && line.listingCount > known.listingCount);
      if (better) best.set(line.name, line);
    }
  }
  const rows = [...best.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
  return { league, at: at.toISOString(), rates, items: Object.fromEntries(rows.map((line) => [line.name, [+line.primaryValue.toPrecision(3), line.listingCount]])) };
}

async function read(path) {
  const response = await fetch(api + path, { headers });
  if (!response.ok) throw Error(response.status + ' ' + path);
  return response.json();
}
async function refresh() {
  // The first league of the list is the current one.
  const [{ id, name }] = await read('leagues');
  const overviews = [];
  for (const type of types) {
    await new Promise((done) => setTimeout(done, 2000));
    overviews.push(await read('stash/current/item/overview?' + new URLSearchParams({ league: id, type })));
  }
  const table = priceTable(name || id, overviews);
  const known = new Set(JSON.parse(readFileSync(new URL('../data/items.json', import.meta.url), 'utf8')).map((x) => x.e));
  const count = Object.keys(table.items).filter((item) => known.has(item)).length;
  if (count < 50) throw Error('Only ' + count + ' prices for ' + id);
  writeFileSync(new URL('../data/prices.json', import.meta.url), JSON.stringify(table) + '\n');
  console.log(table.league + ': ' + count + ' of ' + known.size + ' unique items');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await refresh();
