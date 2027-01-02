'use strict';
// Read an item from text: copied in the game, in English or in the language of the page, or written
// by Path of Building. Lines that fit one modifier become that modifier. The others stay as text.
const itemTextWords = {
  rarity: /^(?:Rarity|Raridade|Rareza|Rareté|Seltenheit|Редкость|レアリティ|아이템 희귀도|ความหายาก|稀有度) ?[:：] ?(.+)$/i,
  quality: /^(?:Quality|Qualidade|Calidad|Qualité|Qualität|Качество|品質|퀄리티|คุณภาพ|品质)[^:：]*[:：] ?\+?(\d+)/i,
  corrupted: /^(?:Corrupted|Corrompido|Corrupto|Corrompu|Verderbt|Осквернено|コラプト状態|타락|มีมลทิน|已汙染|已污染|已腐化)$/i,
  ...{ n: /^(?:normal|comum|обычн|ノーマル|일반|ปกติ|普通)/i, m: /^(?:magi|mági|волшебн|マジック|마법|เมจิก|魔法)/i },
  ...{ r: /^(?:rar|selten|редк|レア|희귀|แรร์|稀有)/i, u: /^(?:uniq|únic|einzig|уникальн|ユニーク|고유|ยูนิค|傳奇|传奇|relic)/i },
};
let lineIndex = null;
// Each text with its numbers removed, in both languages, and the order of its numbers in English.
function textIndex() {
  if (lineIndex?.of === crafting) return lineIndex.map;
  const map = new Map();
  const put = (key, text, order) => {
    key = norm(key);
    if (!map.has(key)) map.set(key, { text, order });
  };
  const known = new Set([
    ...crafting.mods.flatMap((family) => family.l),
    ...crafting.bases.flatMap((b) => [...(b.m || []), ...(b.v || [])].map((line) => line.replace(craftAmounts, '#'))),
    ...crafting.runes.flatMap((rune) => Object.values(rune[3]).flat().map((line) => line.replace(craftAmounts, '#'))),
  ]);
  for (const text of known) put(text, text);
  for (const [text, local] of Object.entries(craftText.lines || {})) {
    const order = [];
    put(local.replace(/\{(\d)\}/g, (_, i) => (order.push(+i), '#')), text, order);
  }
  lineIndex = { of: crafting, map };
  return map;
}
// The English line behind a text, or nothing when the game has no such effect.
function englishLine(line) {
  const found = [];
  const key = line.replace(/\d+(?:[.,]\d+)?/g, (value) => (found.push(value.replace(',', '.')), '#'));
  const entry = textIndex().get(norm(key));
  if (!entry) return null;
  const values = entry.order ? entry.order.reduce((all, at, i) => ((all[at] = found[i]), all), []) : found;
  let next = 0;
  return { text: entry.text.replace(/#/g, () => values[next++] ?? '1'), key: entry.text, values: values.map(Number) };
}
function baseInText(lines) {
  const names = new Map();
  lines = lines.map((line) => line.replace(/^(?:Expert|Advanced) (?=\S)/, '')).map((line) => crafting.renamed?.[line] || line);
  for (const b of crafting.bases)
    for (const name of [b.n, craftBaseName(b)]) {
      const key = norm(name);
      if (!names.has(key)) names.set(key, []);
      if (!names.get(key).includes(b)) names.get(key).push(b);
    }
  const head = lines.slice(0, 7).map((line) => norm(line));
  let key = head.find((line) => names.has(line));
  // Magic items put the name of their modifiers around the base.
  key ||= [...names.keys()].filter((name) => head.some((line) => (' ' + line + ' ').includes(' ' + name + ' '))).sort((a, b) => b.length - a.length)[0];
  const found = key && names.get(key);
  if (!found) return null;
  // Bases with the same name differ in their implicit.
  const keys = new Set(lines.map((line) => englishLine(cleanItemLine(line).text)?.key));
  return found.find((b) => b.k && (b.m || []).every((line) => keys.has(line.replace(craftAmounts, '#')))) || found[0];
}
// Marks such as {crafted} or (rune), and the range the game shows beside each value.
function cleanItemLine(line) {
  const marks = [...line.matchAll(/\{(\w+)(?::[^}]*)?\}/g)].map((m) => m[1]);
  const text = line
    .replace(/\{[^}]*\}/g, '')
    .replace(/ \((implicit|enchant|rune|crafted|desecrated|fractured|augmented)\)/g, (_, mark) => (marks.push(mark), ''))
    .replace(/(\d)\(-?[\d.]+(?:-| - |–)-?[\d.]+\)/g, '$1')
    .replace(/ [—-] Unscalable Value$/, '')
    .trim();
  return { text, marks };
}
// The tier of a one-line modifier that can have these values. When two can, take the one whose
// highest values are closer.
function tierWith(b, line, sources) {
  let best,
    closest = Infinity;
  for (const option of modOptions(b)) {
    if (option.lines.length !== 1 || option.lines[0] !== line.key || !sources(option.s)) continue;
    for (const { family, row } of option.tiers) {
      const spans = row.slice(2);
      if (!spans.every((span, i) => (isRange(span) ? line.values[i] >= Math.min(...span) && line.values[i] <= Math.max(...span) : span === line.values[i]))) continue;
      const away = spans.reduce((sum, span, i) => sum + Math.abs([].concat(span).at(-1) - line.values[i]), 0);
      if (away >= closest) continue;
      closest = away;
      best = { family, id: row[0], values: line.values.filter((_, i) => isRange(spans[i])) };
    }
    if (best) return best;
  }
  return best;
}
// Returns a plan for the editor, { unique } for a unique item, or nothing.
function readItemText(source) {
  const lines = String(source)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^-+$/.test(line));
  const at = lines.findIndex((line) => itemTextWords.rarity.test(line));
  const rarityText = at < 0 ? '' : lines[at].match(itemTextWords.rarity)[1];
  const body = lines.slice(at + 1);
  if (itemTextWords.u.test(rarityText)) {
    const unique = items.find((x) => body.slice(0, 3).some((line) => [x.n, x.e].some((name) => norm(name) === norm(crafting?.renamed?.[line] || line))));
    return unique ? { unique, lines: body } : null;
  }
  const b = baseInText(body);
  if (!b) return null;
  const plan = { rarity: 'r', base: baseKey(b), mods: [], enchants: [], runes: [], custom: [], quality: 0 };
  plan.rarity = ['n', 'm', 'r'].find((r) => itemTextWords[r].test(rarityText)) || 'r';
  if (!craftRarities(b.t).includes(plan.rarity)) plan.rarity = 'm';
  const title = body.find((line) => !/[:：{]/.test(line));
  if (plan.rarity === 'r' && title && !norm(title).includes(norm(b.n)) && !norm(title).includes(norm(craftBaseName(b)))) plan.name = plainText(title, 60);

  let implicits = 0,
    written = false;
  const room = craftRoom(plan, b);
  const found = [];
  for (const line of body) {
    const quality = line.match(itemTextWords.quality);
    if (quality) plan.quality = bound(+quality[1], 0, 100);
    else if (itemTextWords.corrupted.test(line)) plan.corrupted = true;
    else if (/^Catalyst: /.test(line)) plan.catalyst = Object.keys(catalysts).find((key) => catalysts[key][0] === line.slice(10)) || undefined;
    else if (/^CatalystQuality: /.test(line)) plan.quality = bound(+line.slice(17), 0, 100);
    else if (/^Rune: /.test(line)) {
      const name = line.slice(6);
      if (crafting.byRune.has(name)) plan.runes.push(name);
    } else if (/^Implicits: /.test(line)) implicits = +line.slice(11) || 0;
    else if (/^(?:Prefix|Suffix): /.test(line)) {
      // Path of Building names the modifier and the place of its value, from 0 to 1.
      const [, flags, id] = line.match(/^\w+: ((?:\{[^}]*\})*)(.*)$/);
      const range = flags.match(/\{range:([\d.,]+)\}/)?.[1].split(',').map(Number);
      const mod = id !== 'None' && findCraftMod(id, b);
      if (!mod) continue;
      written = true;
      const values = craftLines(mod.family, mod.row).ranges.map((r, i) => {
        const value = r.worst + (r.best - r.worst) * (range ? (range[i] ?? range[0]) : 1);
        return stepFor(r) === 1 ? Math.round(value) : Math.round(value * 100) / 100;
      });
      plan.mods.push({ id, values });
    } else {
      const { text, marks } = cleanItemLine(line);
      const anoint = text.match(/^Allocates (.+)$/);
      if (anoint) plan.anoint = anoint[1];
      const english = !anoint && englishLine(text);
      if (implicits > 0) {
        implicits--;
        marks.push('implicit');
      }
      if (english) found.push({ ...english, marks });
      else if (!anoint && /\d/.test(text) && !/[:：]/.test(text) && text !== plan.name) (plan.unknown ??= []).push(text);
    }
  }
  const own = implicitLines(b, plan).source.map((text) => text.replace(craftAmounts, '#'));
  const scales = craftScales(found.map((line) => line.text));
  const grown = Object.keys(scales.explicit).length || scales.desecrated || scales.implicit !== 1;
  const implicitValues = [];
  for (const line of found) {
    const { marks } = line;
    if (marks.includes('rune') && plan.runes.length) continue;
    if (own.includes(line.key) && !marks.includes('enchant') && !marks.includes('rune')) {
      implicitValues[own.indexOf(line.key)] = line.values;
      continue;
    }
    if (marks.includes('enchant')) {
      const mod = tierWith(b, line, (s) => s === 'corrupted');
      if (mod && plan.enchants.length < 2) {
        plan.corrupted = true;
        plan.enchants.push(mod);
      } else plan.custom.push(line.text);
      continue;
    }
    // A list of Path of Building already names the modifiers of these lines.
    const named = written && !marks.includes('custom') && plan.mods.find((mod) => findCraftMod(mod.id, b).family.l.includes(line.key));
    if (named) {
      if (marks.includes('fractured')) named.fractured = true;
      continue;
    }
    // The mark says where to look first.
    const from = marks.includes('desecrated') ? ['desecrated'] : marks.includes('crafted') ? ['alloy', 'essence', 'emotion'] : [];
    const mod =
      !grown && !marks.includes('rune') && ((from.length && tierWith(b, line, (s) => from.includes(s))) || tierWith(b, line, (s) => s !== 'corrupted'));
    const taken = mod && plan.mods.some((other) => findCraftMod(other.id, b).family.g === mod.family.g);
    if (mod && !taken && room[mod.family.p] > 0) {
      room[mod.family.p]--;
      plan.mods.push({ id: mod.id, values: mod.values, ...(marks.includes('fractured') && { fractured: true }) });
    } else plan.custom.push(line.text);
  }
  const ranges = implicitLines(b, plan).ranges;
  plan.implicit = ranges.map((r) => {
    const text = own[r.line],
      before = ranges.filter((other) => other.line === r.line).indexOf(r);
    return implicitValues[own.indexOf(text)]?.[before] ?? r.now;
  });
  plan.runes = plan.runes.slice(0, (b.s || 0) + 1);
  return plan;
}
const stepFor = (r) => (Number.isInteger(r.lo) && Number.isInteger(r.hi) ? 1 : 0.01);
// The same text Path of Building and the game use, for other tools.
function itemAsText(x, quality = x.plan?.quality ?? fullQuality) {
  const names = { n: 'NORMAL', m: 'MAGIC', r: 'RARE' };
  // Path of Building raises the lines of a catalyst by itself.
  const rows = x.plan.catalyst ? craftItem({ ...x.plan, catalyst: '' }).rows : x.rows;
  const first = rows.filter((row) => row.kind !== 'explicit'),
    last = rows.filter((row) => row.kind === 'explicit');
  const mark = ({ kind, mod }) =>
    kind === 'enchant' ? '{enchant}' : kind === 'rune' ? '{enchant}{rune}' : mod?.fractured ? '{fractured}' : mod?.family.s === 'desecrated' ? '{desecrated}' : '';
  const line = (row) => mark(row) + row.en;
  return [
    'Rarity: ' + names[x.rarity],
    ...(x.rarity === 'r' ? [x.plan.name || 'Almanac ' + x.eb, x.eb] : [x.eb]),
    ...(takesQuality(x.base) ? ['Quality: ' + quality] : []),
    ...(x.plan.catalyst ? ['Catalyst: ' + catalysts[x.plan.catalyst][0], 'CatalystQuality: ' + quality] : []),
    ...(x.plan.runes.length ? ['Sockets: ' + x.plan.runes.map(() => 'S').join(' '), ...x.plan.runes.map((name) => 'Rune: ' + name)] : []),
    ...(x.l ? ['LevelReq: ' + x.l] : []),
    'Implicits: ' + first.length,
    ...first.map(line),
    ...last.map(line),
    ...(x.plan.corrupted ? ['Corrupted'] : []),
  ].join('\n');
}
