'use strict';
// Normal, magic and rare items put together by the person. There is no list of them: the id of an item
// is the item. It starts with M: and names the base, each modifier and the values that are not the best.
//   M:r|Spiked Club|+LocalIncreasedPhysicalDamagePercent8=170|sWarrior Rune|q30
// A fractured modifier starts with f in place of +.
// So a build, its code, its link and its undo steps carry these items without any extra field.
let crafting = null;
let craftText = {};
let craftingLoad;
const craftPattern = /^M:[nmr]\|/;
const usesCrafting = (value) => /"M:|"extras":\{"/.test(JSON.stringify(value ?? ''));
function loadCrafting() {
  const read = async (path) => {
    const response = await fetch(path);
    if (!response.ok) throw Error(path + ' · HTTP ' + response.status);
    return response.json();
  };
  const text = () => read('locales/' + uiLanguage + '/crafting.json').catch(() => ({}));
  return (craftingLoad ??= Promise.all([read('data/crafting.json'), uiLanguage === 'en' ? {} : text()])
    .then(([all, local]) => setCrafting(all, local))
    .catch((error) => {
      craftingLoad = undefined;
      throw error;
    }));
}
const baseKey = (b) => b.n + (b.k ? '#' + b.k : '');
function setCrafting(all, local = {}) {
  craftText = local;
  crafting = { ...all, byBase: new Map(), byMod: new Map(), byRune: new Map() };
  for (const b of all.bases) crafting.byBase.set(baseKey(b), b);
  for (const rune of all.runes) crafting.byRune.set(rune[0], rune);
  for (const family of all.mods) {
    family.s ??= '';
    family.p ??= 0;
    for (const row of family.r) crafting.byMod.set(family.s + ':' + row[0], { family, row });
  }
  crafting.made = new Map();
}

// The catalog names its categories in Portuguese. The second name is the English one.
const craftTypes = {
  ...{ Helmet: ['Elmos', 'Helmets'], 'Body Armour': ['Peitorais', 'Body Armours'] },
  ...{ Gloves: ['Luvas', 'Gloves'], Boots: ['Botas', 'Boots'] },
  ...{ 'Tower Shield': ['Escudos Torreões', 'Tower Shields'], 'Crest Shield': ['Escudos-brasão', 'Crest Shields'] },
  ...{ Targe: ['Tarjas', 'Targes'], Buckler: ['Broquéis', 'Bucklers'] },
  ...{ Focus: ['Focos', 'Foci'], Quiver: ['Aljavas', 'Quivers'] },
  ...{ Amulet: ['Amuletos', 'Amulets'], Ring: ['Anéis', 'Rings'], Belt: ['Cintos', 'Belts'] },
  ...{ 'One Hand Mace': ['Maças de Uma Mão', 'One Hand Maces'], 'Two Hand Mace': ['Maças de Duas Mãos', 'Two Hand Maces'] },
  ...{ 'One Hand Sword': ['Espadas de Uma Mão', 'One Hand Swords'] },
  ...{ 'Two Hand Sword': ['Espadas de Duas Mãos', 'Two Hand Swords'] },
  ...{ 'One Hand Axe': ['Machados de Uma Mão', 'One Hand Axes'], 'Two Hand Axe': ['Machados de Duas Mãos', 'Two Hand Axes'] },
  ...{ Spear: ['Lanças', 'Spears'], Flail: ['Manguais', 'Flails'], Dagger: ['Adagas', 'Daggers'], Claw: ['Garras', 'Claws'] },
  ...{ Quarterstaff: ['Bastões', 'Quarterstaves'], Staff: ['Cajados', 'Staves'], Talisman: ['Talismãs', 'Talismans'] },
  ...{ Bow: ['Arcos', 'Bows'], Crossbow: ['Bestas', 'Crossbows'], Trap: ['Armadilhas', 'Traps'] },
  ...{ Wand: ['Varinhas', 'Wands'], Sceptre: ['Cetros', 'Sceptres'] },
  ...{ 'Life Flask': ['Frascos de Vida', 'Life Flasks'], 'Mana Flask': ['Frascos de Mana', 'Mana Flasks'] },
  ...{ Charm: ['Patuás', 'Charms'], Jewel: ['Joias', 'Jewels'] },
};
const accessories = ['Amulet', 'Ring', 'Belt'];
const craftGroup = (type) =>
  accessories.includes(type)
    ? 'Acessórios'
    : type === 'Jewel'
      ? 'Joias'
      : /Flask|Charm/.test(type)
        ? 'Frascos e patuás'
        : ['Helmet', 'Body Armour', 'Gloves', 'Boots', 'Focus', 'Quiver'].includes(type) || isShield(type)
          ? 'Armaduras e escudos'
          : 'Armas';
const isShield = (type) => ['Tower Shield', 'Crest Shield', 'Targe', 'Buckler'].includes(type);
const armOf = (type) => (isShield(type) ? 'Shield' : type === 'Quarterstaff' ? 'Staff' : type === 'Staff' ? '' : type);
// Flasks and charms are never rare.
const craftRarities = (type) => (/Flask|Charm/.test(type) ? ['n', 'm'] : ['n', 'm', 'r']);

// Numbers and ranges inside a line of text.
const craftAmounts = /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/g;
// A line in the language of the page. Each language keeps {0}, {1} where the numbers go.
function craftLine(line) {
  if (uiLanguage === 'en' || !line) return line;
  if (line.startsWith('Allocates ') && typeof anointText === 'function') return anointText(line.slice(10));
  if (craftText.exact?.[line]) return craftText.exact[line];
  const found = [];
  const text = craftText.lines?.[line.replace(craftAmounts, (value) => (found.push(value), '#'))];
  return text ? text.replace(/\{(\d)\}/g, (_, i) => found[i]) : line;
}
const craftBaseName = (b) => craftText.bases?.[b.n] || b.n;
const craftName = (name) => craftText.names?.[name] || name;

// The game writes the worst value first. Only "-(25-15)%" on enemies goes the other way.
const bestValue = ([a, b], before) => (before === '-' && a > b ? a : b);
const isRange = Array.isArray;
// Put the numbers of a tier, or the chosen ones, into the text of its family.
function craftLines(family, row, chosen = [], scale = 1) {
  let next = 2,
    pick = 0;
  const ranges = [];
  const lines = family.l.map((text, line) =>
    text.replace(/(.)?#/g, (_, before = '') => {
      const value = row[next++];
      let now = value,
        grows = next === 4 && !row.slice(2).some(isRange);
      if (isRange(value)) {
        grows = true;
        const best = bestValue(value, before);
        const lo = Math.min(...value),
          hi = Math.max(...value);
        now = bound(chosen[pick] ?? best, lo, hi);
        pick++;
        ranges.push({ line, lo, hi, best, worst: value[0] === best ? value[1] : value[0], now });
      }
      // Times and limits written next to a value stay as they are.
      return before + (grows ? scaled(now, scale) : now);
    }),
  );
  return { lines, ranges };
}
// The game drops what is left after rounding, and keeps two places in values that have them.
function scaled(value, scale) {
  if (scale === 1) return value;
  const places = Number.isInteger(value) ? 1 : 100;
  return Math.trunc(value * scale * places + 1e-9 * Math.sign(value)) / places;
}
// Skill levels never grow with quality or similar effects.
const fixedLine = /Level of|Limit|additional|Maximum (?:Fire|Cold|Lightning|Chaos)|allowed/i;

const craftSources = (type) =>
  type === 'Charm'
    ? ['charm', 'corrupted']
    : /Flask/.test(type)
      ? ['flask', 'corrupted']
      : type === 'Jewel'
        ? ['jewel', 'emotion', 'desecrated', 'corrupted']
        : ['', 'desecrated', 'essence', 'influence', 'alloy', 'genesis', 'blood', 'old', 'corrupted'];
const jewelName = (b) => b.n.replace(/^Time-Lost /, '');
function craftGivers(list, b, id) {
  const place = b.t === 'Jewel' ? jewelName(b) : b.t;
  return list.filter((row) => {
    const given = row.at(-1)[place];
    return Array.isArray(given) ? given.includes(id) && !!row[1] === b.n.startsWith('Time-Lost') : given === id;
  });
}
// Can this base have the modifier? The first tag of the list that the base has decides.
function rolls(family, b, id) {
  if (family.s === 'essence') return craftGivers(crafting.essences, b, id).length > 0;
  if (family.s === 'emotion') return craftGivers(crafting.emotions, b, id).length > 0;
  if (family.s === 'alloy') return family.w.includes(b.t);
  if (family.s === 'influence') return !!crafting.influences[b.t]?.includes(family.w[0][0]);
  for (const [tag, weight] of family.w) if (b.g.includes(tag)) return weight > 0;
  return false;
}
function findCraftMod(id, b) {
  let found;
  for (const source of craftSources(b.t)) {
    const mod = crafting.byMod.get(source + ':' + id);
    if (mod && rolls(mod.family, b, id)) return mod;
    found ??= mod;
  }
  return found;
}

// Every modifier this base can have, with its tiers from the best to the worst.
let optionCache = {};
function modOptions(b) {
  if (optionCache.b === b) return optionCache.list;
  const sources = craftSources(b.t);
  const found = new Map();
  for (const family of crafting.mods) {
    const order = sources.indexOf(family.s);
    if (order < 0) continue;
    const given = ['essence', 'emotion'].includes(family.s);
    if (!given && !rolls(family, b)) continue;
    const key = [family.s, family.p, family.l.join('|')].join(':');
    for (const row of family.r) {
      if (given && !rolls(family, b, row[0])) continue;
      if (!found.has(key)) found.set(key, { key, order, s: family.s, p: family.p, lines: family.l, tiers: [] });
      found.get(key).tiers.push({ family, row });
    }
  }
  const size = ({ row }) => row[1] * 1e6 + row.slice(2).flat().reduce((sum, n) => sum + Math.abs(n), 0);
  const list = [...found.values()];
  for (const option of list) option.tiers.sort((x, y) => size(y) - size(x));
  optionCache = { b, list: list.sort((x, y) => x.order - y.order) };
  return optionCache.list;
}

function readMade(id) {
  const [head, key, ...parts] = id.split('|');
  const plan = { rarity: head.slice(2), base: key, mods: [], enchants: [], runes: [], custom: [] };
  for (const part of parts) {
    const text = part.slice(1),
      at = text.indexOf('='),
      name = at < 0 ? text : text.slice(0, at);
    const values = at < 0 ? [] : text.slice(at + 1).split(',').map(Number);
    if (values.some((value) => !Number.isFinite(value))) return null;
    if (part[0] === '+') plan.mods.push({ id: name, values });
    else if (part[0] === 'f') plan.mods.push({ id: name, values, fractured: true });
    else if (part[0] === 'c') {
      plan.corrupted = true;
      if (name) plan.enchants.push({ id: name, values });
    } else if (part[0] === 's') plan.runes.push(text);
    else if (part[0] === 'i') plan.implicit = values;
    else if (part[0] === 'v') plan.variant = Math.round(+text) || 0;
    else if (part[0] === 'q') plan.quality = bound(Math.round(+text), 0, 100);
    else if (part[0] === 'y') plan.catalyst = text;
    else if (part[0] === 'a') plan.anoint = text;
    else if (part[0] === 't') plan.custom.push(text);
    else if (part[0] === 'n') plan.name = text;
  }
  return plan;
}
const plainText = (text, most) => String(text).replace(/[|~"<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
function writeMade(plan) {
  const b = crafting.byBase.get(plan.base);
  // Leave out values that are already the best, so equal items have equal ids.
  const values = (id) => (mod) => {
    const found = findCraftMod(mod.id, b);
    if (!found) return id + mod.id;
    const { ranges } = craftLines(found.family, found.row, mod.values);
    return id + mod.id + (ranges.some((r) => r.now !== r.best) ? '=' + ranges.map((r) => r.now).join() : '');
  };
  const implicit = implicitLines(b, plan).ranges;
  const parts = ['M:' + plan.rarity, plan.base];
  if (plan.name) parts.push('n' + plainText(plan.name, 60));
  if (plan.variant) parts.push('v' + plan.variant);
  if (implicit.some((r) => r.now !== r.best)) parts.push('i=' + implicit.map((r) => r.now).join());
  if (plan.rarity !== 'n') parts.push(...plan.mods.map((mod) => values(mod.fractured ? 'f' : '+')(mod)));
  if (plan.corrupted) parts.push(...(plan.enchants.length ? plan.enchants.map(values('c')) : ['c']));
  parts.push(...plan.runes.map((name) => 's' + name));
  if (plan.quality != null && plan.quality !== fullQuality) parts.push('q' + plan.quality);
  if (plan.catalyst) parts.push('y' + plan.catalyst);
  if (plan.anoint) parts.push('a' + plainText(plan.anoint, 60));
  parts.push(...plan.custom.map((line) => 't' + plainText(line, 200)));
  return parts.join('|');
}
// The implicit text of a base has its own ranges.
function implicitLines(b, plan, scale = () => 1) {
  const source = [...(b.m || [])];
  if (b.v) source.push(b.v[plan.variant || 0] || b.v[0]);
  const ranges = [];
  let pick = 0;
  const lines = source.map((text, line) => {
    const factor = scale(text);
    return text.replace(craftAmounts, (all, a, z, at) => {
      if (a === undefined) return factor === 1 ? all : scaled(+all, factor);
      const best = bestValue([+a, +z], text[at - 1]);
      const lo = Math.min(+a, +z),
        hi = Math.max(+a, +z);
      const now = bound(plan.implicit?.[pick++] ?? best, lo, hi);
      ranges.push({ line, lo, hi, best, worst: best === +z ? +a : +z, now });
      return scaled(now, factor);
    });
  });
  return { lines, ranges, source };
}

// Places a rune looks at, from the exact type to the general one.
function runePlaces(b) {
  const type = b.t.toLowerCase();
  const martial = !!b.a?.AttackRateBase;
  const places = [type];
  if (isShield(b.t)) places.push('shield');
  if (/sword/.test(type)) places.push('sword');
  places.push(martial ? 'weapon' : ['Wand', 'Staff', 'Sceptre'].includes(b.t) ? 'caster' : 'armour');
  return places;
}
function runeLines(name, b) {
  const rune = crafting.byRune.get(name);
  const place = rune && runePlaces(b).find((key) => rune[3][key]);
  return place ? rune[3][place] : [];
}

// The lines of a rune in an item that can raise the effect of its sockets.
function runeRows(name, b, scales) {
  const kind = ['Runes', 'Soul Cores', 'Idols'][crafting.byRune.get(name)?.[1]];
  const more = (scales.rune['Augment Items'] || 0) + (scales.rune[kind] || 0);
  return runeLines(name, b).map((line) => ({
    en: more && !fixedLine.test(line) ? line.replace(/\d+(?:\.\d+)?/g, (n) => scaled(+n, 1 + more / 100)) : line,
    kind: 'rune',
    rune: name,
  }));
}

// Each catalyst raises one kind of modifier on jewellery.
const catalysts = {
  life: ['Flesh', 'Life', 'Vida|Life|Vida|Vie|Leben'],
  mana: ['Neural', 'Mana', 'Mana|Mana|Maná|Mana|Mana'],
  defences: ['Carapace', 'Defence', 'Defesa|Defence|Defensa|Défense|Verteidigung'],
  attribute: ['Adaptive', 'Attribute', 'Atributo|Attribute|Atributo|Attribut|Attribut'],
  physical: ["Uul-Netol's", 'Physical', 'Físico|Physical|Físico|Physique|Physisch'],
  fire: ["Xoph's", 'Fire', 'Fogo|Fire|Fuego|Feu|Feuer'],
  cold: ["Tul's", 'Cold', 'Gelo|Cold|Hielo|Froid|Kälte'],
  lightning: ["Esh's", 'Lightning', 'Raio|Lightning|Rayo|Foudre|Blitz'],
  chaos: ["Chayula's", 'Chaos', 'Caos|Chaos|Caos|Chaos|Chaos'],
  attack: ['Reaver', 'Attack', 'Ataque|Attack|Ataque|Attaque|Angriff'],
  caster: ['Sibilant', 'Caster', 'Magia|Caster|Hechizo|Sort|Zauber'],
  speed: ['Skittering', 'Speed', 'Velocidade|Speed|Velocidad|Vitesse|Tempo'],
  minion: ['Necrotic', 'Minion', 'Lacaio|Minion|Esbirro|Créature|Kreatur'],
};
const takesCatalyst = (b) => ['Amulet', 'Ring', 'Jewel'].includes(b.t) || !!b.m?.includes('Catalysts can be applied to this item');
const takesQuality = (b) => !!(b.a?.AttackRateBase || b.a?.Armour || b.a?.Evasion || b.a?.EnergyShield || b.a?.Ward);

// How many prefixes and suffixes fit. Some bases change it.
function craftRoom(plan, b = crafting.byBase.get(plan.base)) {
  const each = plan.rarity === 'r' ? (b.t === 'Jewel' ? 2 : 3) : plan.rarity === 'm' ? 1 : 0;
  const room = [each, each];
  if (each)
    for (const line of b.m || []) {
      const [, n, kind] = line.match(/^([+-]\d) (Prefix|Suffix) Modifiers? allowed$/) || [];
      if (kind) room[kind === 'Prefix' ? 0 : 1] += +n;
    }
  return room.map((n) => Math.max(0, n));
}

// Effects that change the other lines of the same item.
function craftScales(texts) {
  const all = { explicit: {}, rune: {}, implicit: 1, desecrated: 0 };
  for (const text of texts) {
    let m;
    if ((m = text.match(/^([\d.]+)% (increased|reduced) effect of Socketed (Augment Items|Runes|Soul Cores|Idols)$/)))
      all.rune[m[3]] = (all.rune[m[3]] || 0) + (m[2] === 'reduced' ? -m[1] : +m[1]);
    else if ((m = text.match(/^([\d.]+)% increased Explicit (.*?) ?Modifier magnitudes$/))) {
      const key = m[2].split(' ')[0].toLowerCase();
      all.explicit[key] = (all.explicit[key] || 0) + +m[1];
    } else if ((m = text.match(/^([\d.]+)% increased Desecrated Modifier magnitudes$/))) all.desecrated += +m[1];
    else if ((m = text.match(/^Implicit Modifier magnitudes are (doubled|tripled)$/))) all.implicit *= m[1] === 'doubled' ? 2 : 3;
  }
  return all;
}

// Work out every line of an item, in the order of the game.
function craftItem(plan) {
  const b = crafting.byBase.get(plan.base);
  if (!b) return null;
  const read = ({ id, values, fractured }) => ({ id, values, fractured, ...findCraftMod(id, b) });
  const mods = (plan.rarity === 'n' ? [] : plan.mods).map(read);
  const enchants = plan.enchants.map(read);
  if ([...mods, ...enchants].some((mod) => !mod.family)) return null;
  mods.sort((x, y) => x.family.p - y.family.p);
  const plain = [
    ...implicitLines(b, plan).lines,
    ...[...mods, ...enchants].flatMap((mod) => craftLines(mod.family, mod.row, mod.values).lines),
    ...plan.custom,
  ];
  const scales = craftScales(plain);
  const quality = plan.quality ?? fullQuality;
  const catalyst = takesCatalyst(b) && plan.catalyst ? quality : 0;
  const factor = (mod) => {
    const marks = mod.family.m || [];
    let more = scales.explicit[''] || 0;
    for (const mark of marks) more += scales.explicit[mark] || 0;
    if (mod.family.s === 'desecrated') more += scales.desecrated;
    return (1 + more / 100) * (marks.includes(plan.catalyst) ? 1 + catalyst / 100 : 1);
  };
  const rows = [];
  for (const mod of enchants)
    rows.push(...craftLines(mod.family, mod.row, mod.values).lines.map((en) => ({ en, kind: 'enchant', mod })));
  for (const name of plan.runes) rows.push(...runeRows(name, b, scales));
  const implicit = implicitLines(b, plan, (text) => (fixedLine.test(text) ? 1 : scales.implicit));
  rows.push(...implicit.lines.map((en) => ({ en, kind: 'implicit' })));
  for (const mod of mods) {
    const scale = factor(mod);
    const { lines } = craftLines(mod.family, mod.row, mod.values, 1);
    const grown = scale === 1 ? lines : craftLines(mod.family, mod.row, mod.values, scale).lines;
    rows.push(...grown.map((en, i) => ({ en: fixedLine.test(en) ? lines[i] : en, kind: 'explicit', mod })));
  }
  for (const en of plan.custom) rows.push({ en, kind: 'explicit', custom: true });
  if (plan.anoint) rows.unshift({ en: 'Allocates ' + plan.anoint, kind: 'enchant', anoint: plan.anoint });
  return { b, rows, mods, enchants };
}

const craftRequirement = ([level, str, dex, int]) =>
  [level > 1 && 'Nível ' + level, str && str + ' For', dex && dex + ' Des', int && int + ' Int'].filter(Boolean).join(', ');
const requirementWords = {
  Nível: 'Nível|Level|Nivel|Niveau|Stufe',
  For: 'For|Str|Fue|For|Str',
  Des: 'Des|Dex|Des|Dex|Ges',
  Int: 'Int|Int|Int|Int|Int',
};
const localRequirement = (needs) =>
  craftRequirement(needs).replace(/Nível|For|Des|Int/g, (word) => wording(requirementWords[word]));
// Level (1-20) skills of items use the names of the catalog. Some have a shorter name there.
function grantedKey(name) {
  const bare = name.replace(/ Minion$/, '');
  const found = ['H', 'G'].flatMap((kind) => gems.filter((g) => g.kind === kind && (g.e === name || g.e === bare)))[0];
  return found && (found.kind === 'H' ? found.id.slice(2) : found.id);
}
// The same fields as a unique item of the catalog, so every screen and calculation can use it.
function madeItem(id) {
  if (!crafting || !craftPattern.test(id)) return undefined;
  const known = crafting.made.get(id);
  if (known) return known;
  const plan = readMade(id);
  const item = plan && craftItem(plan);
  if (!item) return undefined;
  const { b, rows, mods, enchants } = item;
  const [t, et] = craftTypes[b.t];
  const level = Math.max(b.q[0], ...[...mods, ...enchants].map((mod) => Math.floor(mod.row[1] * 0.8)), 0);
  const x = {
    ...{ id, kind: 'I', made: true, plan, base: b, rows, rarity: plan.rarity },
    ...{ e: plan.name || b.n, n: plan.name || craftBaseName(b), b: craftBaseName(b), eb: b.n },
    ...{ t, et, c: craftGroup(b.t), cat: craftGroup(b.t), l: level, r: craftRequirement([level, ...b.q.slice(1)]) },
    ...{ u: b.n.replace(/ /g, '_').replace(/'/g, ''), g: [], v: [], s: {}, source: id },
    ...{ stats: b.a || {}, arm: armOf(b.t), en: rows.map((row) => row.en) },
  };
  x.m = x.uiMods = rows.map((row) => craftLine(row.en));
  x.uiReq = localRequirement([level, ...b.q.slice(1)]);
  for (const line of x.en) {
    const [, n, name] = line.match(/^Grants Skill: (?:Level (\d+) )?(.+)$/) || [];
    const key = name && grantedKey(name);
    if (key) x.s[key] = Math.max(+n || 1, x.s[key] || 0);
  }
  x.keys = Object.keys(x.s);
  const arm = weaponSlots[t] || x.arm;
  x.arms = arm && (weaponSlots[t] || isShield(b.t) || b.a?.AttackRateBase) ? [arm] : [];
  x.tracks = x.arms.map((k) => classByWeapon[k]).filter(Boolean);
  x.types = [t];
  x.full = norm([x.n, x.e, x.b, b.n, t, et, ...x.m, ...x.en].join(' '));
  if (crafting.made.size > 800) crafting.made.clear();
  crafting.made.set(id, x);
  return x;
}

// Pictures come from the image server of the game.
function craftIcon(at) {
  const row = crafting?.icons[at];
  if (!row) return '';
  const [f, w, h, signature, format = 25, rest] = row;
  const code = btoa(JSON.stringify([format, 14, { f, w: w || undefined, h: h || undefined, scale: 1, realm: 'poe2', ...rest }]));
  return 'https://web.poecdn.com/gen/image/' + code.replace(/=+$/, '') + '/' + signature + '/' + f.split('/').pop() + '.png';
}
const craftSlotOf = (b) => slotsFor({ t: craftTypes[b.t][0], c: craftGroup(b.t) })[0];
function basePicture(b) {
  const url = craftIcon(b.i);
  const ghost = slotIcon(craftSlotOf(b));
  return url
    ? '<img class="remote" decoding="async" loading="lazy" referrerpolicy="no-referrer" alt="" src="' + attr(url) + '" data-ghost="' + craftSlotOf(b) + '">'
    : ghost;
}
const runePicture = (name) => {
  const url = craftIcon(crafting.byRune.get(name)?.[5]);
  return url
    ? '<img decoding="async" loading="lazy" referrerpolicy="no-referrer" alt="" src="' + attr(url) + '" data-ghost="rune">'
    : icon('diamond');
};
// Without the picture, show the outline of the slot.
if (typeof document !== 'undefined')
  document.addEventListener?.(
    'error',
    (e) => {
      const slot = e.target.dataset?.ghost;
      if (slot) e.target.outerHTML = slot === 'rune' ? icon('diamond') : slotIcon(slot);
    },
    true,
  );
