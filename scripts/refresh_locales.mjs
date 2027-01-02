// Write the game text of each language from the files of the game itself, exported by repoe-fork/poe2.
//   node scripts/refresh_locales.mjs                 every language below
//   node scripts/refresh_locales.mjs ru ko           only these
//   node scripts/refresh_locales.mjs --cache DIR     keep the downloads for the next run
//   node scripts/refresh_locales.mjs --ref COMMIT    use one version of the source
//   node scripts/refresh_locales.mjs --crafting      only the text of data/crafting.json
// Text without an official translation stays in English. Interface text lives in locales/<language>/ui.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { GameFiles, clean, lineTranslator } from './game_text.mjs';

const root = new URL('../', import.meta.url);
const path = (name) => new URL(name, root);
const json = (name) => JSON.parse(readFileSync(path(name), 'utf8'));
// The order of the translations in scripts/terms.json, after Portuguese.
const game = {
  pt: 'Portuguese',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  th: 'Thai',
  tw: 'Traditional Chinese',
};
// These came from PoE2DB with the catalog. Only fill what they do not have.
const fromCatalog = ['pt', 'es', 'fr', 'de'];
const treeFile = (version, language) => path(`data/passives/${version}/${language === 'es' ? 'sp' : language}.bin`);
const terms = json('scripts/terms.json');

const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args.splice(at, 2)[1];
};
const flag = args.indexOf('--crafting');
const onlyCrafting = flag >= 0 && !!args.splice(flag, 1);
const files = new GameFiles({ cache: option('--cache'), ref: option('--ref') });
const chosen = args.length ? args : [...Object.keys(game), 'cn'];

const { resources } = json('data/catalog.json');
const load = (key) => resources[key].map(json);
const items = load('items').flat();
const gems = load('gems').flat();
const raw = load('raw').flat();
const englishDetails = json('locales/en/details.json');
const englishGems = json('locales/en/gems.json');
const trees = readdirSync(path('data/passives/'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => [name, JSON.parse(gunzipSync(readFileSync(path(`data/passives/${name}/tree.bin`))))]);

const number = '[+-]?\\(?[+-]?\\d[\\d.,]*(?:[—–-][+-]?\\d[\\d.,]*)?\\)?';
const plain = (text) => clean(text).toLowerCase().replace(/[‘’]/g, "'");
const digits = (text) => (text.match(/\d+(?:\.\d+)?/g) || []).join();

async function gameTables(language) {
  const names = ['skill_gems', 'skills', 'uniques', 'base_items', 'gem_tags', 'item_classes', 'ascendancies'];
  const [gem, skill, unique, base, tag, itemClass, ascendancy] = await Promise.all(
    names.map((name) => files.read(language, name)),
  );
  const tree = await files.read(language, 'passive_skill_trees/Default');
  const stats = await files.statTables(language);
  return { gem, skill, unique, base, tag, itemClass, ascendancy, passives: tree.passives, stats };
}

// English name to local name, for two exports with the same keys.
function pairs(english, local, name) {
  const found = new Map();
  for (const key of Object.keys(english)) {
    const from = clean(name(english[key])),
      to = local[key] && clean(name(local[key]));
    if (from && to && !found.has(from)) found.set(from, to);
  }
  return found;
}
const numeral = /\s*(?:\b[IVX]+|[Ⅰ-Ⅹ])$/;

function translator(english, local, language) {
  const at = Object.values(game).indexOf(language);
  const portuguese = { 'Grants Skill': 'Concede Habilidade', 'Level #': 'Nível #' };
  const term = (key) => (at ? terms[key]?.[at - 1] : portuguese[key]);
  const line = lineTranslator(english.stats, local.stats, language);
  const skillName = (skill) => skill.active_skill?.display_name;
  const names = new Map([
    ...pairs(english.skill, local.skill, skillName),
    ...pairs(english.gem, local.gem, (gem) => gem.base_item?.display_name),
  ]);
  const families = new Map([...names].map(([from, to]) => [from.replace(numeral, ''), to.replace(numeral, '')]));
  const classes = pairs(english.itemClass, local.itemClass, (x) => x.name);
  const tags = pairs(english.tag, local.tag, (x) => x);
  const labels = new Map();
  for (const key of Object.keys(english.skill))
    (english.skill[key].stat_sets || []).forEach((set, i) => {
      const from = set.label?.[1],
        to = local.skill[key]?.stat_sets?.[i]?.label?.[1];
      if (from && to) labels.set(clean(from), clean(to));
    });
  const name = (text) => names.get(text) || families.get(text) || labels.get(text) || text;

  const units = Object.keys(terms)
    .filter((key) => key.includes('#') && !/^(Has|Level|Item)/.test(key))
    .sort((a, b) => b.length - a.length);
  const unit = new RegExp(`(${number})(${units.map((u) => u.slice(1)).join('|')})(?![a-z])`, 'gi');
  const unitKey = new Map(units.map((key) => [key.slice(1).toLowerCase(), key]));
  const amount = (text) => text.replace(unit, (_, value, rest) => term(unitKey.get(rest.toLowerCase())).replace('#', value));
  function requirement(text) {
    const level = text.match(new RegExp(`^(Item )?Level (${number})$`));
    if (level) return term((level[1] || '') + 'Level #').replace('#', level[2]);
    const stat = text.match(new RegExp(`^(Str|Dex|Int) (${number})$`));
    if (stat) return term('# ' + stat[1]).replace('#', stat[2]);
    return term(text) || classes.get(text) || classes.get(text + 's') || amount(text);
  }
  const list = (text) => text.split(/,\s*/).map(requirement).join(', ');
  // "Cost: 8 Mana", "Requires: Level (1—90), Spears"
  function property(text) {
    if (term(text)) return term(text);
    const [, label, value] = text.match(/^([^:]+): (.*)$/) || [];
    if (!label || !term(label)) return null;
    if (label === 'Category') return term(label) + ': ' + name(value);
    const note = value.match(/^(.*?) \(((?:Item Level )?\d+(?: Times)?)\)$/);
    return term(label) + ': ' + (note ? `${list(note[1])} (${list(note[2])})` : list(value));
  }
  // Mark each value of a level table with a number, so the order can be checked afterwards.
  function heading(text) {
    if (term(text)) return term(text);
    if (labels.has(text)) return labels.get(text);
    let count = 0;
    const marked = line(text.replace(/\{\d\}|§/g, () => 7001 + count++));
    const order = marked?.match(/70\d\d/g) || [];
    if (!marked || order.length !== count || order.some((n, i) => +n !== 7001 + i)) return text;
    let next = 0;
    const marks = text.match(/\{\d\}|§/g) || [];
    return marked.replace(/70\d\d/g, () => marks[next++]);
  }
  function modifier(text) {
    const skill = text.match(/^Grants Skill: (?:Level (\S+) )?(.+)$/);
    if (skill)
      return `${term('Grants Skill')}: ${skill[1] ? term('Level #').replace('#', skill[1]) + ' ' : ''}${name(skill[2])}`;
    const sockets = text.match(/^Has (\d+) (Augment|Jewel) Sockets?$/);
    if (sockets) return term(`Has # ${sockets[2]} Sockets`).replace('#', sockets[1]);
    return term(text) || line(text);
  }
  // A long effect can be split over several lines.
  function paragraph(rows) {
    const out = [];
    for (let i = 0; i < rows.length; ) {
      let size = Math.min(8, rows.length - i),
        text;
      while (size && !(text = modifier(rows.slice(i, i + size).join(' ')))) size--;
      out.push(text || clean(rows[i]));
      i += size || 1;
    }
    return out;
  }
  return { term, name, names, tags, list, property, heading, modifier, paragraph, labels };
}

function itemText(english, local, t) {
  const uniques = pairs(english.unique, local.unique, (x) => x.name);
  const bases = pairs(english.base, local.base, (x) => x.name);
  return Object.fromEntries(
    items.map((x) => {
      const requirements = x.r.replace(/Nível|For|Des/g, (word) => ({ Nível: 'Level', For: 'Str', Des: 'Dex' })[word]);
      const base = raw[x.v[0]]?.[3] || '';
      const row = { n: uniques.get(x.e) || x.e, b: bases.get(base) || base, r: requirements && t.list(requirements) };
      row.m = x.en.map((text) => t.modifier(text) || text);
      return [x.id, row];
    }),
  );
}

function gemText(english, local, t) {
  const out = {};
  for (const g of gems) {
    const gem = g.pob?.[0] && english.gem[g.pob[0]];
    const skill = g.pob?.[2] && english.skill[g.pob[2]];
    const from = (tables) =>
      clean(
        (g.kind === 'S' && gem && tables.gem[g.pob[0]]?.support_text) ||
          (skill && tables.skill[g.pob[2]]?.active_skill?.description),
      );
    const before = from(english);
    // Another version of the game can have other values. Keep the English text of the catalog then.
    const current = before && (plain(before) === plain(g.de) || digits(before) === digits(g.de || ''));
    const tier = g.tier.match(/^Nível: (\d+)(?: \(Nível do Item (\d+)\))?$/);
    const row = {
      n: (gem && clean(local.gem[g.pob[0]]?.base_item?.display_name)) || t.name(g.e),
      tags: (g.te || englishGems[g.id]?.tags || '')
        .split(', ')
        .map((tag) => t.tags.get(tag) || tag)
        .join(', '),
      tier: !tier
        ? ''
        : `${t.term('Tier')}: ${tier[1]}${tier[2] ? ` (${t.term('Item Level #').replace('#', tier[2])})` : ''}`,
      d: (current && from(local)) || '',
    };
    out[g.id] = row;
  }
  return out;
}

function detailText(t) {
  const out = {};
  for (const [id, { lines, head }] of Object.entries(englishDetails)) {
    const row = {
      lines: lines.map(([kind, text, label]) => [
        kind,
        (kind === 'p' ? t.property(text) : t.modifier(text)) || text,
        label && t.name(label),
      ]),
    };
    if (head) row.head = head.map(t.heading);
    out[id] = row;
  }
  return out;
}

function treeText(english, local, t) {
  const names = pairs(english.passives, local.passives, (x) => x.name);
  return trees.map(([version, tree]) => {
    const out = { asc: {} };
    for (const ascendancies of Object.values(tree.classes))
      for (const [title, id] of Object.entries(ascendancies)) {
        const found = clean(local.ascendancy[id]?.name);
        if (!found) continue;
        out.asc[id] = found;
        // The first node of an ascendancy uses its name.
        if (!names.has(title)) names.set(title, found);
      }
    tree.labels.forEach(([name, stats], i) => {
      out[i] = [names.get(clean(name)) || name, t.paragraph(stats)];
    });
    return [version, out];
  });
}

// The text of data/crafting.json. Modifiers keep {0}, {1} where the numbers go, because each tier has its own.
const amounts = /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/g;
// These languages put the words inside the effect, or leave them out of the tables. Use a colon instead.
const unmarked = {
  French: {
    Small: 'Les Talents mineurs dans le Rayon octroient également : ',
    Notable: 'Les Talents éminents dans le Rayon octroient également : ',
  },
  Japanese: {
    Small: '範囲内のスモールパッシブスキルは以下も付与する：',
    Notable: '範囲内のノータブルパッシブスキルは以下も付与する：',
  },
  'Traditional Chinese': { Small: '範圍內小天賦也會賦予：', Notable: '範圍內核心天賦也會賦予：' },
};
function craftText(english, local, t, language) {
  const crafting = json('data/crafting.json');
  const forged = Object.values(crafting.forge).flat();
  const bases = pairs(english.base, local.base, (x) => x.name);
  const named = (list) => Object.fromEntries(list.map((name) => [name, bases.get(name)]).filter(([, text]) => text));
  const out = {
    bases: named([...crafting.bases.map(({ n }) => n), ...forged.map(([name]) => name)]),
    names: named([...crafting.essences, ...crafting.emotions, ...crafting.runes].map(([name]) => name)),
    lines: {},
    exact: {},
  };
  let missing = 0;
  // Time-Lost jewels put the same words before many effects. Learn them from one full translation.
  const radius = ['Small', 'Notable'].map((size) => {
    const words = `${size} Passive Skills in Radius also grant `;
    const samples = ['10% increased Projectile Speed', '10% increased Area of Effect', '10% increased Armour', '10% increased Evasion Rating'];
    for (const sample of samples) {
      const whole = t.modifier(words + sample),
        part = t.modifier(sample);
      if (!whole || !part) continue;
      const at = whole.toLowerCase().indexOf(part.toLowerCase());
      if (at >= 0)
        return { words, before: whole.slice(0, at), after: whole.slice(at + part.length), lower: !whole.includes(part) };
    }
    return { words, before: unmarked[language]?.[size] };
  });
  function translate(line) {
    const found = t.modifier(line);
    if (found) return found;
    const { words, before, after, lower } = radius.find((part) => line.startsWith(part.words)) || {};
    const rest = words && before !== undefined && t.modifier(line.slice(words.length));
    return rest && before + (lower ? rest[0].toLowerCase() + rest.slice(1) : rest) + (after || '');
  }
  const add = (line) => {
    const key = line.replace(amounts, '#');
    if (out.lines[key] || out.exact[line]) return;
    const text = translate(line);
    if (!text) {
      if (process.env.SHOW_MISSING) console.log('   ', line);
      return void missing++;
    }
    const left = (line.match(amounts) || []).map((value, i) => ({ value, i }));
    const marked = text.replace(/−/g, '-').replace(amounts, (value) => {
      const at = left.findIndex((part) => part.value === value);
      return at < 0 ? value : `{${left.splice(at, 1)[0].i}}`;
    });
    // A language can leave out a number such as 1. That text only fits this line.
    if (left.length) out.exact[line] = text;
    else out.lines[key] = marked;
  };
  for (const { l, r } of crafting.mods)
    for (const [, , ...values] of r) {
      let next = 0;
      for (const line of l)
        add(
          line.replace(/#/g, () => {
            const value = values[next++];
            return Array.isArray(value) ? `(${value.join('-')})` : value;
          }),
        );
    }
  for (const [, , , places] of crafting.runes) Object.values(places).flat().forEach(add);
  for (const { m = [], v = [] } of crafting.bases) [...m, ...v].forEach(add);
  for (const [, , lines] of forged) lines.forEach(add);
  console.log('  crafting lines:', Object.keys(out.lines).length, 'missing:', missing);
  return out;
}

function save(language, { items, gems, details, trees, crafting }) {
  mkdirSync(path(`locales/${language}/`), { recursive: true });
  const write = (name, value) => value && writeFileSync(path(`locales/${language}/${name}.json`), JSON.stringify(value) + '\n');
  write('items', items);
  write('gems', gems);
  write('details', details);
  write('crafting', crafting);
  for (const [version, text] of trees || [])
    writeFileSync(treeFile(version, language), gzipSync(JSON.stringify(text), { level: 9 }));
}

function report(language, { items, gems, details, trees }) {
  const share = (rows) => {
    const done = rows.filter(([from, to]) => from !== to).length;
    return `${((done / rows.length) * 100).toFixed(1)}%`;
  };
  const parts = {
    items: items && share(Object.entries(items).map(([id, x]) => [catalogItems.get(id).e, x.n])),
    modifiers: items && share(Object.entries(items).flatMap(([id, x]) => x.m.map((m, i) => [catalogItems.get(id).en[i], m]))),
    gems: gems && share(Object.entries(gems).map(([id, x]) => [catalogGems.get(id).e, x.n])),
    descriptions: gems && share(Object.values(gems).map((x) => ['', x.d])),
    details: details && share(
      Object.entries(details).flatMap(([id, x]) =>
        x.lines.map((l, i) => [englishDetails[id]?.lines[i]?.[1], l[1]]),
      ),
    ),
    passives: trees && trees.map(([version, text]) => version + ' ' + treeShare(version, text)).join(', '),
  };
  console.log(language, parts);
}
const catalogItems = new Map(items.map((x) => [x.id, x]));
const catalogGems = new Map(gems.map((x) => [x.id, x]));
function treeShare(version, text) {
  const { labels } = trees.find(([name]) => name === version)[1];
  const done = labels.filter(([, stats], i) => !stats.length || !text[i][1].some((line) => stats.includes(line)));
  return ((done.length / labels.length) * 100).toFixed(1) + '%';
}

const english = chosen.some((language) => game[language]) && (await gameTables('English'));
for (const language of chosen.filter((name) => game[name])) {
  const local = await gameTables(game[language]);
  const t = translator(english, local, game[language]);
  const crafting = craftText(english, local, t, game[language]);
  if (onlyCrafting) {
    save(language, { crafting });
    console.log(language, 'crafting');
    continue;
  }
  let text = { details: language === 'pt' ? undefined : detailText(t) };
  if (fromCatalog.includes(language)) {
    const file = `locales/${language}/details.json`;
    text.details = language === 'pt' ? undefined : { ...text.details, ...(existsSync(path(file)) ? json(file) : {}) };
    text.trees = treeText(english, local, t).map(([version, found]) => {
      const before = JSON.parse(gunzipSync(readFileSync(treeFile(version, language))));
      // Some of the older text was cut at an apostrophe.
      const intact = Object.entries(before).filter(([, row]) => !/&#|^;/.test([row[1]].flat().join('\n')));
      return [version, { ...found, ...Object.fromEntries(intact) }];
    });
  } else {
    text = {
      ...text,
      items: itemText(english, local, t),
      gems: gemText(english, local, t),
      trees: treeText(english, local, t),
    };
  }
  save(language, { ...text, crafting });
  report(language, text);
}

// There is no public export of the mainland client. Use the Traditional text with Simplified characters.
if (chosen.includes('cn')) {
  const map = json('scripts/simplified.json');
  const simplify = (text) => text.replace(/\p{Script=Han}/gu, (c) => map[c] || c);
  const from = (name) => JSON.parse(simplify(readFileSync(path(name), 'utf8')));
  const crafting = from('locales/tw/crafting.json');
  if (onlyCrafting) save('cn', { crafting });
  else
   save('cn', {
    crafting,
    items: from('locales/tw/items.json'),
    gems: from('locales/tw/gems.json'),
    details: from('locales/tw/details.json'),
    trees: trees.map(([version]) => [
      version,
      JSON.parse(simplify(gunzipSync(readFileSync(treeFile(version, 'tw'))).toString())),
    ]),
  });
  console.log('cn', 'from tw');
}
