import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const load = (lang) =>
  runInNewContext(read('src/language.js') + '\n' + read('src/hints.js') + '\n({ termIndex, termHint })', {
    document: { documentElement: { lang, dataset: {} } },
    navigator: { language: 'pt-BR' },
    localStorage: { getItem: () => null },
  });
// The shape of the glossary of RePoE: words in brackets name another entry.
const words = {
  Stun: { term: 'Atordoamento', definition: 'Um [Hit|ataque] pode causar [HeavyStun|atordoamento total].\r\n<b>x</b>' },
  HeavyStun: { term: 'Atordoamento total', definition: 'Interrompe o alvo.' },
  Hit: { term: 'Atingir', definition: 'Dano direto. Todo [Hit|ataque] conta, e um [Hit|ataque] pode errar.' },
  Empty: { term: 'Dobrado', definition: '' },
};

test('the longest known word of a line wins, and words without a text stay plain', () => {
  const bank = load('pt-BR').termIndex(words);
  const found = (line) => [...line.matchAll(bank.pattern)].map(([word]) => word + '>' + bank.forms.get(word.toLowerCase())).join(' | ');
  assert.equal(found('Causa acúmulo de atordoamento dobrado'), 'atordoamento>Stun');
  assert.equal(found('Causa atordoamento total com ataque'), 'atordoamento total>HeavyStun | ataque>Hit');
  assert.equal(found('Contra-ataques'), '');
});

test('a text of the glossary shows its words in bold and nothing else of it is markup', () => {
  const app = load('pt-BR');
  const html = app.termHint({ dataset: { term: 'Stun' } }, { words });
  assert.equal(html, '<strong>Atordoamento</strong><p>Um <b>ataque</b> pode causar <b>atordoamento total</b>.\n&#60;b&#62;x&#60;/b&#62;</p>');
});
