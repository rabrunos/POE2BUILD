import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { priceTable } from '../scripts/refresh_prices.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// A cut of a real answer of poe.ninja, from 2 January 2027.
const flasks = JSON.parse(read('tests/fixtures/poe-ninja-flasks.json'));
const at = new Date('2027-01-02T14:52:00Z');

test('the table keeps one price for each unique item', () => {
  const line = (more) => ({ name: 'Headhunter', primaryValue: 90, listingCount: 10, corrupted: false, ...more });
  const other = { core: flasks.core, lines: [line({ corrupted: true, primaryValue: 60, listingCount: 900 }), line({}), line({ primaryValue: 95.1234, listingCount: 40 }), line({ name: 'Nothing', primaryValue: 0 })] };
  const table = priceTable('Conquerors of Wraeclast', [flasks, other], at);
  assert.deepEqual(table.items.Headhunter, [95.1, 40]);
  assert.deepEqual(table.items["Lavianga's Spirits"], [1.16, 1862]);
  assert.equal(table.items.Nothing, undefined);
  assert.deepEqual(table.rates, { exalted: 332.5, chaos: 18.04 });
  assert.throws(() => priceTable('x', [{ core: { primary: 'chaos' }, lines: [] }]));
});

test('a price reads in divine or exalted, and stays hidden without one', async () => {
  const table = priceTable('Conquerors of Wraeclast', [flasks], at);
  const row = (name) => {
    const coin = {};
    const el = { dataset: { price: name }, hidden: true, coin, querySelector: () => coin };
    coin.closest = () => el;
    return el;
  };
  const rows = ["Lavianga's Spirits", "Uhtred's Chalice", 'Blood of the Warrior', 'Mageblood'].map(row);
  const document = { documentElement: { lang: 'pt-BR', dataset: {} }, querySelectorAll: () => rows };
  const sources = ['language', 'hints', 'prices'].map((name) => read('src/' + name + '.js')).join('\n');
  const run = async (answer) => {
    const app = runInNewContext(sources + '\n({ loadPrices, coinHint })', { document, navigator: { language: 'pt-BR' }, localStorage: { getItem: () => null }, Intl, Date, fetch: async () => answer });
    await app.loadPrices();
    return app;
  };
  await run({ ok: false });
  assert.ok(rows.every((el) => el.hidden));
  const { coinHint } = await run({ ok: true, json: async () => table });
  const text = (html = '') => html.replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, ' [$1]').replace(/<[^>]+>/g, '');
  assert.deepEqual(rows.map((el) => text(el.coin.innerHTML)), ['≈ 1,2 [Orbe Divino]', '≈ 130 [Orbe Exaltado]', '≈ 1 [Orbe Exaltado]', '']);
  assert.deepEqual(rows.map((el) => el.hidden), [false, false, false, true]);
  // The cost in both coins, and then what one of each is worth in the other.
  const both = (i) => text(coinHint(rows[i].coin));
  assert.match(both(0), /^Custa em média386 \[Orbe Exaltado\]Orbe Exaltado1,16 \[Orbe Divino\]Orbe Divino1 \[Orbe Exaltado\] = 0,003 \[Orbe Divino\]1 \[Orbe Divino\] = 332,5 \[Orbe Exaltado\]poe\.ninja · Conquerors of Wraeclast · 02\/01\/2027/);
  assert.match(both(1), /^Custa em média129 \[Orbe Exaltado\]Orbe Exaltado0,388 \[Orbe Divino\]Orbe Divino/);
});
