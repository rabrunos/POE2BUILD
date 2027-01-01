// Translate English game lines with the text tables of the game itself.
// Source: https://github.com/repoe-fork/poe2 (one folder per language, same order in every folder).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const source = 'https://raw.githubusercontent.com/repoe-fork/poe2/';
const api = 'https://api.github.com/repos/repoe-fork/poe2/';
// General tables first. A skill's own table only decides what the general ones do not have.
const tables = [
  'stat_descriptions',
  'passive_skill_stat_descriptions',
  'gem_stat_descriptions',
  'skill_stat_descriptions',
  'active_skill_gem_stat_descriptions',
  'meta_gem_stat_descriptions',
  'advanced_mod_stat_descriptions',
];

export class GameFiles {
  constructor({ cache, ref = 'master' } = {}) {
    this.cache = cache;
    this.ref = ref;
  }
  async read(language, file) {
    const local = this.cache && join(this.cache, language, file + '.json');
    if (local && existsSync(local)) return JSON.parse(readFileSync(local, 'utf8'));
    const path = ['data', ...(language === 'English' ? [] : [language]), file + '.json'].join('/');
    const response = await fetch(source + this.ref + '/' + encodeURI(path));
    if (!response.ok) throw Error(response.status + ' ' + path);
    const text = await response.text();
    if (local) {
      mkdirSync(dirname(local), { recursive: true });
      writeFileSync(local, text);
    }
    return JSON.parse(text);
  }
  // Lists every table of a language, with the general ones first.
  async tableNames() {
    if (this.names) return this.names;
    const list = this.cache && join(this.cache, 'tables.json');
    if (list && existsSync(list)) return (this.names = JSON.parse(readFileSync(list, 'utf8')));
    const response = await fetch(api + 'git/trees/' + this.ref + '?recursive=1');
    if (!response.ok) throw Error(response.status + ' table list');
    const found = (await response.json()).tree
      .map((entry) => entry.path.match(/^data\/stat_translations\/(.+)\.json$/)?.[1])
      .filter(Boolean);
    this.names = [...tables.filter((t) => found.includes(t)), ...found.filter((t) => !tables.includes(t))];
    if (list) writeFileSync(list, JSON.stringify(this.names));
    return this.names;
  }
  async statTables(language) {
    const names = await this.tableNames();
    const rows = [];
    for (let i = 0; i < names.length; i += 40)
      rows.push(
        ...(await Promise.all(names.slice(i, i + 40).map((n) => this.read(language, 'stat_translations/' + n)))),
      );
    return rows.flat();
  }
}

// [Reference|shown text] marks a term. Some files also carry invisible characters.
export const clean = (text) =>
  (text || '')
    .replace(/\[(?:[^\]]*\|)?([^\]|]*)\]/g, '$1')
    // A few translations open or close a mark with the wrong sign.
    .replace(/\[?\b[A-Za-z]+\|([^\][{}|]*)[\]}]?/g, '$1')
    .replace(/<[^>]*>\{([^{}]*)\}/g, '$1')
    .replace(/[\u200b\u3164]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const N = '\\d+(?:[.,]\\d+)*';
const number = `[+−-]?(?:\\([+−-]?${N}(?:[—–-][+−-]?${N})+\\)|${N}(?:[—–]${N})?)`;
const numbers = new RegExp(number, 'g');
const slots = new RegExp(`([+-]?)\\{(\\d*)(?::[^}]*)?\\}|${number}`, 'g');
const same = (a, b) => a.replace(/[()+]/g, '') === b.replace(/[()+]/g, '');
const keyOf = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/\.$/, '');

// "Radius@{0}m" separates a name from its value. Two names and two values are two lines in the game.
function shown(text) {
  const [names, values] = text.split('@').map((part) => part.trim().split('\n'));
  if (!values) return clean(text);
  if (names.length === 1 || names.length !== values.length) return clean(text.replace(/@/g, ': '));
  return clean(names.map((name, i) => name + ': ' + values[i]).join(' '));
}

// The line with its numbers removed, and what stood in each place.
function template(text) {
  const found = [];
  let next = 0;
  const key = shown(text).replace(slots, (all, sign, index) => {
    found.push(index === undefined ? { fixed: all } : { index: index === '' ? next++ : +index });
    return '#';
  });
  return { key: keyOf(key), found };
}
const inside = ({ min, max, negated } = {}, value) => {
  const ok = (min == null || value >= min) && (max == null || value <= max);
  return negated ? !ok : ok;
};
const negates = (row, i) => (row.index_handlers?.[i] || []).some((name) => name.includes('negate'));
// Conditions are written for the stored value. Undo what the text does to it.
const scales = { per_minute: 60, milliseconds: 1000, one_hundred: 100, permyriad: 100, divide_by_ten: 10 };
const stored = (row, i, value) =>
  (row.index_handlers?.[i] || []).reduce((total, name) => {
    const scale = Object.keys(scales).find((key) => name.includes(key));
    return total * (scales[scale] || 1);
  }, value * (negates(row, i) ? -1 : 1));
const valuesOf = (text) => text.replace(/−/g, '-').match(/(?<!\d)[+-]?\d+(?:\.\d+)?/g).map(Number);
function signed(text, row, i, flip) {
  let value = text.replace(/^\+/, '');
  if (flip) value = /^[-−]/.test(value) ? value.slice(1) : '-' + value;
  return row.format?.[i]?.startsWith('+') && !/^[-−]/.test(value) ? '+' + value : value;
}

export function lineTranslator(english, local, language) {
  const index = new Map();
  english.forEach((entry, at) => {
    const rows = local[at]?.[language];
    if (!rows?.length) return;
    for (const row of entry.English || []) {
      if (!row.string) continue;
      const { key, found } = template(row.string);
      if (!key) continue;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push({ row, rows, found });
    }
  });
  function whole(line) {
    const found = line.match(numbers) || [];
    for (const { row, rows, found: places } of index.get(keyOf(line.replace(numbers, '#'))) || []) {
      if (places.length !== found.length) continue;
      const values = [];
      if (!places.every((p, i) => (p.fixed ? same(p.fixed, found[i]) : (values[p.index] = found[i])))) continue;
      // Hidden values take the one the English row was written for.
      const raws = [0, -1].map((end) =>
        row.condition.map((limit, i) =>
          values[i] === undefined
            ? (limit?.min ?? limit?.max ?? 1)
            : stored(row, i, valuesOf(values[i]).at(end)),
        ),
      );
      const accepts = (r, raw) => r.condition.every((limit, i) => inside(limit || {}, raw[i]));
      // A range is judged by the end that explains the English wording.
      raws.sort((a, b) => accepts(row, b) - accepts(row, a));
      const match =
        raws.map((raw) => rows.find((r) => r.string && accepts(r, raw))).find(Boolean) ||
        (rows.length === 1 && rows[0].string && rows[0]);
      if (!match) continue;
      let next = 0,
        missing = false;
      const unused = new Set(values.keys());
      const text = shown(match.string).replace(/([+-]?)\{(\d*)(?::([^}]*))?\}/g, (_, sign, i, format) => {
        const place = i === '' ? next++ : +i;
        if (values[place] === undefined) return ((missing = true), '');
        unused.delete(place);
        const value = signed(values[place], match, place, negates(row, place) !== negates(match, place));
        if (sign === '-') return sign + value.replace(/^[+-]/, '');
        return (sign || format?.startsWith('+')) && !value.startsWith('-') ? '+' + value.replace(/^\+/, '') : value;
      });
      // A translation can leave out "1" or "100%", but no other value.
      const lost = [...unused].some((place) => values[place] && !/^(1|100)$/.test(values[place]));
      if (!missing && !lost && text) return text;
    }
    return null;
  }
  const memory = new Map();
  // Some sources join several effects in one line. Try the whole line, then its parts.
  return function translate(line, depth = 0) {
    line = clean(line).replace(/−/g, '-');
    if (memory.has(line)) return memory.get(line);
    let text = whole(line);
    if (!text && depth < 4)
      for (const cut of line.matchAll(/ (?=[A-Z\d(+-])/g)) {
        const first = whole(line.slice(0, cut.index));
        const rest = first && translate(line.slice(cut.index + 1), depth + 1);
        if (rest) {
          text = first + ' ' + rest;
          break;
        }
      }
    memory.set(line, text);
    return text;
  };
}
