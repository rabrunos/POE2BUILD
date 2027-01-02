// Read the data tables of Path of Building without running any Lua.
// Tables become { list, map }: positional values and named values.
export class LuaTable {
  constructor() {
    this.list = [];
    this.map = new Map();
  }
  get(key) {
    return this.map.get(key);
  }
  // Plain arrays and objects. A table with both keeps the list under "list".
  plain() {
    const value = (v) => (v instanceof LuaTable ? v.plain() : v);
    if (!this.map.size) return this.list.map(value);
    const out = Object.fromEntries([...this.map].map(([k, v]) => [k, value(v)]));
    if (this.list.length) out.list = this.list.map(value);
    return out;
  }
}

const token =
  /\s+|--\[\[[^]*?\]\]|--[^\n]*|\[\[([^]*?)\]\]|"((?:[^"\\]|\\[^])*)"|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)|([A-Za-z_]\w*)|([{}[\]=,;()])/y;
const escapes = { n: '\n', t: '\t', r: '\r' };

function* tokens(text) {
  token.lastIndex = 0;
  while (token.lastIndex < text.length) {
    const at = token.lastIndex;
    const found = token.exec(text);
    if (!found) throw Error('Unexpected Lua at ' + text.slice(at, at + 60));
    const [, long, string, number, word, sign] = found;
    if (long !== undefined) yield { value: long.replace(/^\n/, '') };
    else if (string !== undefined) yield { value: string.replace(/\\([^])/g, (_, c) => escapes[c] || c) };
    else if (number !== undefined) yield { value: +number };
    else if (word === 'true' || word === 'false') yield { value: word === 'true' };
    else if (word === 'nil') yield { value: null };
    else if (word !== undefined) yield { word };
    else if (sign !== undefined) yield { sign };
  }
}

class Reader {
  constructor(text) {
    this.all = [...tokens(text)];
    this.at = 0;
  }
  is(sign, ahead = 0) {
    return this.all[this.at + ahead]?.sign === sign;
  }
  take(sign) {
    if (!this.is(sign)) throw Error('Expected ' + sign + ', found ' + JSON.stringify(this.all[this.at]));
    this.at++;
  }
  value() {
    if (!this.is('{')) {
      const { value, word } = this.all[this.at++];
      if (value === undefined) throw Error('Unexpected name ' + word);
      return value;
    }
    const table = new LuaTable();
    this.take('{');
    while (!this.is('}')) {
      const now = this.all[this.at];
      if (now.sign === '[') {
        this.at++;
        const key = this.value();
        this.take(']');
        this.take('=');
        table.map.set(key, this.value());
      } else if (now.word && this.is('=', 1)) {
        this.at += 2;
        table.map.set(now.word, this.value());
      } else table.list.push(this.value());
      if (this.is(',') || this.is(';')) this.at++;
    }
    this.take('}');
    return table;
  }
}

// A file that only returns one table.
export function readTable(text) {
  const reader = new Reader(text);
  while (reader.all[reader.at]?.word !== 'return') reader.at++;
  reader.at++;
  return reader.value();
}
// A file that fills itemBases["..."] = { ... }
export function readEntries(text, name) {
  const reader = new Reader(text);
  const entries = new Map();
  while (reader.at < reader.all.length) {
    if (reader.all[reader.at].word === name && reader.is('[', 1)) {
      reader.at += 2;
      const key = reader.value();
      reader.take(']');
      reader.take('=');
      entries.set(key, reader.value());
    } else reader.at++;
  }
  return entries;
}
