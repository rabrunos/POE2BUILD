import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { lineTranslator } from '../scripts/game_text.mjs';
import { missingWords } from '../scripts/ui_words.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const json = (path) => JSON.parse(read(path));
const bin = (path) => JSON.parse(gunzipSync(read(path)));
const added = ['ru', 'ja', 'ko', 'th', 'tw', 'cn'];
const site = json('locales/site.json');

test('Every interface text exists in the languages with their own file', () => {
  for (const language of added) {
    assert.deepEqual(missingWords(language), [], language);
    assert.deepEqual(Object.keys(site[language]), Object.keys(site.en), language);
    assert.deepEqual(Object.keys(site[language].kinds), Object.keys(site.en.kinds), language);
  }
});
test('Item and gem text is complete and mostly translated', () => {
  const items = json('data/items.json');
  const english = json('locales/en/details.json');
  for (const language of added) {
    const local = json(`locales/${language}/items.json`);
    const details = json(`locales/${language}/details.json`);
    let lines = 0,
      translated = 0;
    for (const item of items) {
      assert.equal(local[item.id].m.length, item.en.length, language + item.id);
      assert.ok(local[item.id].n);
    }
    for (const [id, { lines: source, head }] of Object.entries(english)) {
      assert.equal(details[id].lines.length, source.length, language + id);
      assert.equal(details[id].head?.length, head?.length, language + id);
      source.forEach(([, text], i) => {
        lines++;
        if (details[id].lines[i][1] !== text) translated++;
      });
    }
    assert.ok(translated / lines > 0.98, language);
    const leftover = JSON.stringify([local, details]).match(/.{20}(?:undefined|\[\w+\|).{20}/);
    assert.equal(leftover, null, language);
  }
});
test('Every tree version has every language', () => {
  for (const { version } of json('data/passives/index.json')) {
    const { labels, classes } = bin(`data/passives/${version}/tree.bin`);
    for (const language of added) {
      const text = bin(`data/passives/${version}/${language}.bin`);
      labels.forEach((_, i) => assert.ok(text[i][0], version + language + i));
      for (const id of Object.values(classes.Ranger)) assert.ok(text.asc[id]);
    }
  }
});
test('Lines follow the order, sign and plural of each language', () => {
  const row = (string, { min = null, max = null, format = ['#'], handlers = [[]] } = {}) => ({
    condition: format.map(() => ({ min, max, negated: null })),
    format,
    index_handlers: handlers,
    string,
  });
  const english = [
    { English: [row('{0}% increased Speed', { min: 1 }), row('{0}% reduced Speed', { max: -1, handlers: [['negate']] })] },
    { English: [row('{0} second', { min: 1, max: 1 }), row('{0} seconds')] },
    { English: [{ ...row('Deals {0} to {1} [Fire] Damage', { format: ['#', '#'], handlers: [[], []] }) }] },
    { English: [row('Radius@{0}m')] },
    { English: [row('{0}% more per {1}', { format: ['#', '#'], handlers: [[], []] })] },
  ];
  const local = [
    { X: [row('+{0}% Tempo', { min: 1 }), row('-{0}% Tempo', { max: -1, handlers: [['negate']] })] },
    { X: [row('{0} eins', { min: 1, max: 1 }), row('{0} paar', { min: 2, max: 4 }), row('{0} viele')] },
    { X: [row('[Fire|Feuer] {1} bis {0}', { format: ['#', '#'], handlers: [[], []] })] },
    { X: [row('Radius@{0} m')] },
    { X: [row('nur {0}%', { format: ['#', '#'], handlers: [[], []] })] },
  ];
  const t = lineTranslator(english, local, 'X');
  assert.equal(t('(5—8)% increased Speed'), '+(5—8)% Tempo');
  assert.equal(t('12% reduced Speed'), '-12% Tempo');
  assert.deepEqual(['1 second', '3 seconds', '9 seconds'].map((s) => t(s)), ['1 eins', '3 paar', '9 viele']);
  assert.equal(t('Deals (1—2) to 7 Fire Damage'), 'Feuer 7 bis (1—2)');
  assert.equal(t('Radius: 1.5m'), 'Radius: 1.5 m');
  assert.equal(t('9 seconds 12% reduced Speed'), '9 viele -12% Tempo');
  // Never drop a value, and never guess.
  assert.equal(t('20% more per 30'), null);
  assert.equal(t('Unknown effect'), null);
});
