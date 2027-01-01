// List every interface text that a language in locales/<language>/ui.json has to translate, in English.
// Run with a language to see what it still misses: node scripts/ui_words.mjs ru
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

export function uiWords() {
  const found = new Set(Object.values(JSON.parse(read('locales/ui.json'))).map((values) => values[0]));
  for (const file of readdirSync(new URL('src/', root))) {
    const code = read('src/' + file);
    // 'pt|en|es|fr|de'
    for (const [, text] of code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
      const row = text.split('|');
      if (row.length === 5 && row.every((part) => part.trim())) found.add(row[1]);
    }
    // ['pt', 'en', 'es', 'fr', 'de'], or only the first two when the others use English.
    for (const [list] of code.matchAll(/\[\s*'(?:[^'\\\n]|\\.)*',\s*'(?:[^'\\\n]|\\.)*'[^\][]*\]/g)) {
      const row = runInNewContext('try{(' + list + ')}catch{[]}');
      const [before] = code.slice(0, code.indexOf(list)).match(/[^\n]*$/);
      if (/^ {2}\w+: $/.test(before) && (row.length === 5 || (file === 'equipment.js' && row.length === 2)))
        found.add(row[1]);
    }
  }
  return [...found];
}

export function missingWords(language) {
  const path = `locales/${language}/ui.json`;
  const words = existsSync(new URL(path, root)) ? JSON.parse(read(path)) : {};
  return uiWords().filter((text) => !words[text]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = process.argv[2] ? missingWords(process.argv[2]) : uiWords();
  console.log(list.join('\n'));
  console.error(list.length + ' texts');
}
