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
  const row = (name) => ({ dataset: { price: name }, hidden: true, text: {}, querySelector() { return this.text; } });
  const rows = ["Lavianga's Spirits", "Uhtred's Chalice", 'Blood of the Warrior', 'Mageblood'].map(row);
  const document = { documentElement: { lang: 'pt-BR' }, querySelectorAll: () => rows };
  const run = async (answer) => {
    const app = runInNewContext(read('src/prices.js') + '\n({ loadPrices })', { document, Intl, Date, fetch: async () => answer });
    await app.loadPrices();
  };
  await run({ ok: false });
  assert.ok(rows.every((el) => el.hidden));
  await run({ ok: true, json: async () => table });
  assert.deepEqual(rows.map((el) => el.text.textContent), ['≈ 1,2 div', '≈ 130 ex', '≈ 1 ex', undefined]);
  assert.deepEqual(rows.map((el) => el.hidden), [false, false, false, true]);
  assert.match(rows[0].title, /^poe\.ninja · Conquerors of Wraeclast · 02\/01\/2027/);
});
