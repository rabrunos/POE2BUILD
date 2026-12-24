import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const search = runInNewContext(
  readFileSync(new URL('../src/tree-search.js', import.meta.url), 'utf8') + ';treeMatcher',
  { self: {} },
);
const example = 'dano de fogo\n12% increased fire damage\n+5 to strength\n458';
test('Mixed phrase, alternatives, plus, exclusions and number signs', () => {
  for (const query of [
    '"dano de fogo"',
    '(frio | fogo) + dano !gelo',
    'fogo+dano',
    'fogo "+5"',
    '+5',
    '"fogo|frio" -cold',
    'fógo 458',
    '(increased.fire.damage|cast.speed)',
    '%d+%%.increased.fire.damage',
    String.raw`/\b1[0-5]%/`,
  ])
    assert.ok(search(query)(example), query);
  for (const query of ['"dano fogo"', 'frio + dano', '!"dano de fogo"', '(frio|fogo) !strength', '+6'])
    assert.equal(search(query)(example), false, query);
});
test('Recipe-only matching and incomplete expressions', () => {
  assert.ok(search('oil: greed envy')('', 'envy greed guilt'));
  assert.ok(!search('oil: envy')('envy', 'fear fear guilt'));
  for (const query of ['foo|', '(', '[](', '"abc', '/[abc/', 'dano + ']) assert.throws(() => search(query));
});
