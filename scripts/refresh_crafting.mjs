// Write data/crafting.json, everything needed to put an item together: bases, modifiers, essences,
// emotions, runes and corruption. Source: the tables of Path of Building.
//   node scripts/refresh_crafting.mjs                    the newest release
//   node scripts/refresh_crafting.mjs --ref v0.28.0      one release
//   node scripts/refresh_crafting.mjs --cache DIR        keep the downloads for the next run
// Pictures come from the image server of the game. Exiled Exchange 2 lists their addresses.
// Then run: node scripts/refresh_locales.mjs --crafting
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readEntries, readTable } from './lua_table.mjs';

const repo = 'PathOfBuildingCommunity/PathOfBuilding-PoE2';
const option = (name) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};
const cache = option('--cache');
async function newest() {
  const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
  if (!response.ok) throw Error(response.status + ' latest release');
  return (await response.json()).tag_name;
}
const ref = option('--ref') || (await newest());
async function read(file) {
  const local = cache && join(cache, ref, file);
  if (local && existsSync(local)) return readFileSync(local, 'utf8');
  const response = await fetch(`https://raw.githubusercontent.com/${repo}/${ref}/src/Data/${file}`);
  if (!response.ok) throw Error(response.status + ' ' + file);
  const text = await response.text();
  if (local) {
    mkdirSync(dirname(local), { recursive: true });
    writeFileSync(local, text);
  }
  return text;
}
const table = async (file) => readTable(await read(file + '.lua')).plain();

// Files of bases. Left out: items nobody can wear in a slot of the planner.
const baseFiles =
  'amulet axe belt body boots bow buckler claw crestshield crossbow dagger flail flask focus gloves helmet jewel mace quarterstaff quiver ring sceptre spear staff sword talisman targe towershield traptool wand'.split(
    ' ',
  );
const weapons = ['One Hand', 'Two Hand'].flatMap((hand) => ['Sword', 'Axe', 'Mace'].map((kind) => `${hand} ${kind}`));
const martial = [...weapons, 'Spear', 'Bow', 'Quarterstaff', 'Dagger', 'Crossbow', 'Flail', 'Talisman', 'Claw', 'Trap'];
const casting = ['Staff', 'Wand', 'Sceptre'];
const shields = ['Tower Shield', 'Buckler', 'Targe', 'Crest Shield'];
const clothes = ['Helmet', 'Body Armour', 'Gloves', 'Boots', 'Focus', ...shields];
// Path of Building has the modifiers of Verisium alloys, but not where each one goes. From PoE2DB.
const alloys = {
  MaximumRunicWard1: ['Ring'],
  MaximumRunicWardPercent1: ['Amulet'],
  RunicWardRechargeRate1: ['Belt'],
  RecoverRunicWardOnCharmUse1: ['Belt'],
  DamageAsExtraFireWhileMissingRunicWard1: ['Wand'],
  DamageAsExtraFireTwoHandWhileMissingRunicWard1: ['Staff'],
  AttackSpeedIfMissingWardRecently1: ['Gloves'],
  MaximumRunicWardWeapon1: [...martial, ...casting],
  RunicWardOnBlock1: shields,
  RemnantPickupRange1: ['Gloves'],
  PresenceAreaOfEffect1: ['Body Armour'],
  ManaCostEfficiency1: ['Helmet'],
  TemporaryMinionSkillLimit1: ['Boots'],
  CastSpeedGloves1: ['Gloves'],
  AttackSpeedRing1: ['Ring'],
  TotemPlacementSpeed1: [...shields, 'Focus'],
  ReducedSlowPotency1: ['Body Armour'],
  SkillEffectDuration1: ['Boots'],
  DamagingAilmentDuration1: ['Gloves'],
  ArchonDuration1: ['Helmet'],
  ElementalPenetration1: ['Gloves'],
  AilmentMagnitude1: martial,
  ExposureEffect1: ['Staff', 'Wand', 'Focus'],
  MinionDamagingAilmentMagnitude1: ['Sceptre'],
  SpellAreaOfEffect1: ['Helmet'],
  AttackAreaOfEffect1: ['Gloves'],
  SpiritOnBoots1: ['Boots'],
  ChanceToChain1: ['Quiver'],
  MaximumElementalInfusions1: casting,
  EffectOfSocketedAugments1: [...martial, ...casting],
  LocalWardIncreasePercent1: clothes,
  EffectOfResistanceMods1: ['Ring', 'Amulet', 'Belt'],
  SpellLevelManaHybrid1: ['Staff', 'Wand'],
  AccuracyCritChanceHybrid1: martial,
  CastSpeedDamageAsExtraColdHybrid1: ['Staff'],
  CastSpeedDamageAsExtraColdHybridOneHand1: ['Focus', 'Wand'],
  AttributeIncreasedLocalPhysicalDamageHybrid1: martial,
  NaturesArchon1: ['Staff'],
  ElementalSkillLimit1: ['Wand'],
  PuppeteerStacks1: ['Sceptre'],
  BallistaLimit1: ['Crossbow'],
  MarkEffect: ['Bow'],
  RetainGlory1: ['One Hand Mace', 'Two Hand Mace'],
  BellLimit1: ['Quarterstaff'],
  MeleeStrikeRange1: ['Spear'],
  LightningDamageIgnites1: ['Talisman'],
};
// Essence tables use the item classes of the game.
const essenceTypes = { TowerShield: 'Tower Shield', CrestShield: 'Crest Shield', Warstaff: 'Quarterstaff', TrapTool: 'Trap' };
// Runes that let an item roll the modifiers of one of the old gods.
const influences = {
  Boots: ['chronomancy'],
  Gloves: ['marksman', 'decay'],
  Helmet: ['berserking'],
  'Body Armour': ['soul'],
  ...Object.fromEntries([...martial, ...casting].map((type) => [type, ['destruction']])),
};
const influenceTags = new Set(Object.values(influences).flat());
// Item qualities and special modifiers look at these marks.
const marks = new Set(
  'life mana physical fire cold lightning chaos elemental attack caster speed attribute defences resistance critical minion'.split(
    ' ',
  ),
);

export const amounts = /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?/g;
const split = (line) => {
  const found = [];
  const text = line.replace(amounts, (all, a, b) => {
    found.push(a === undefined ? +all : [+a, +b]);
    return '#';
  });
  return { text, found };
};

// Path of Building breaks long effects into several lines, with an order such as 8365 and 8365.1.
function effects({ list = [], statOrder = [] }) {
  const lines = [];
  list.forEach((line, i) => {
    const follows = Math.floor(statOrder[i]) === Math.floor(statOrder[i - 1]) && statOrder[i] % 1;
    if (i && (follows || /^(?:[a-z]|Hit equal)/.test(line.trim())))
      lines[lines.length - 1] += ' ' + line.trim();
    else lines.push(line.trim());
  });
  // A few lines still have a mark where their number should be.
  return lines.filter((line) => !line.includes('{'));
}

const bases = [];
const names = new Map();
const everyBase = new Map();
const numbersOf = (base) => ({ ...base.weapon, ...base.armour, ...(base.spirit ? { spirit: base.spirit } : {}) });
const needsOf = ({ req }) => {
  const { level = 0, str = 0, dex = 0, int = 0 } = Array.isArray(req) ? {} : req;
  return [level, str, dex, int];
};
for (const file of baseFiles)
  for (const [id, entry] of readEntries(await read(`Bases/${file}.lua`), 'itemBases')) {
    const base = entry.plain();
    everyBase.set(id, base);
    if (base.hidden) continue;
    const count = (names.get(base.name) || 0) + 1;
    names.set(base.name, count);
    const numbers = numbersOf(base);
    const row = {
      n: base.name,
      t: base.type === 'Flask' ? base.subType + ' Flask' : base.type,
      g: Object.keys(base.tags),
      q: needsOf(base),
    };
    // Two bases can share a name. The second one and the next ones need a number.
    if (count > 1) row.k = count;
    if (Object.keys(numbers).length) row.a = numbers;
    if (base.socketLimit) row.s = base.socketLimit;
    const options = [];
    const lines = (base.implicit || '').split('\n').filter((line) => {
      const choice = line.match(/^\{variant:\d+\}(.*)/);
      if (choice) options.push(choice[1]);
      return !choice;
    });
    if (lines[0]) row.m = lines;
    if (options.length) row.v = options;
    if (base.charm) row.m = [...(row.m || []), ...base.charm.buff];
    if (base.flask) row.f = [base.flask.life || base.flask.mana, base.flask.duration, base.flask.chargesUsed, base.flask.chargesMax];
    bases.push(row);
  }
const tagList = [...new Set(bases.flatMap((base) => base.g))];
const tagSets = bases.map((base) => ({ type: base.t, tags: new Set(base.g) }));
const typeTags = new Map();
for (const { type, tags } of tagSets) typeTags.set(type, [...(typeTags.get(type) || []), tags]);

const rolls = (weights, tags, extra) => {
  for (const [tag, value] of weights) if (tags.has(tag) || tag === extra) return value > 0;
  return false;
};
const families = new Map();
const tiers = new Map();
// Modifiers that differ only in their numbers form a family.
function add(source, id, mod, where) {
  const line = effects(mod);
  if (!line.length || tiers.has(source + id)) return;
  const prefix = mod.nodeType && ['Small', 'Notable'][mod.nodeType - 1] + ' Passive Skills in Radius also grant ';
  const parts = line.map((text, i) => split(prefix && !i ? prefix + text : text));
  const family = {
    s: source,
    p: mod.type === 'Suffix' ? 1 : 0,
    g: mod.group,
    l: parts.map((part) => part.text),
    w: where,
  };
  const tags = (mod.modTags.list || mod.modTags).filter?.((tag) => marks.has(tag)) || [];
  if (tags.length) family.m = tags;
  const key = JSON.stringify(family);
  if (!families.has(key)) families.set(key, { ...family, r: [] });
  const row = [id, mod.level, ...parts.flatMap((part) => part.found)];
  families.get(key).r.push(row);
  tiers.set(source + id, row);
}
const weightsOf = (mod) => mod.weightKey.map((tag, i) => [tag, mod.weightVal[i]]);
function natural(source, mods, pool, extra) {
  for (const [id, mod] of Object.entries(mods)) {
    const weights = weightsOf(mod);
    if (extra ? !weights.some(([tag, value]) => tag === extra && value) : !pool.some((tags) => rolls(weights, tags))) continue;
    // Keep only the tags that decide something for the bases of the planner.
    const known = weights.filter(([tag]) => tagList.includes(tag) || tag === extra || tag === 'default');
    add(source, id, mod, extra ? [[extra, 1]] : known);
  }
}
const [item, exclusive, desecrated, blood, corrupted, jewel, charm, flask] = await Promise.all(
  ['ModItem', 'ModItemExclusive', 'ModVeiled', 'ModBloodmarked', 'ModCorrupted', 'ModJewel', 'ModCharm', 'ModFlask'].map(table),
);
const wearable = tagSets.filter(({ type }) => !/Flask|Charm|Jewel/.test(type)).map(({ tags }) => tags);
const jewels = typeTags.get('Jewel');
natural('', item, wearable);
natural('jewel', jewel, jewels);
natural('charm', charm, typeTags.get('Charm'));
natural('flask', flask, [...typeTags.get('Life Flask'), ...typeTags.get('Mana Flask')]);
natural('desecrated', Object.fromEntries(Object.entries(desecrated).filter(([, mod]) => mod.type)), [...wearable, ...jewels]);
natural('blood', blood, wearable);
for (const tag of influenceTags) natural('influence', item, [], tag);
natural('corrupted', Object.fromEntries(Object.entries(corrupted).filter(([, mod]) => mod.type === 'Corrupted')), [...wearable, ...jewels]);
// Modifiers that no longer drop, but that old items still have.
for (const [id, mod] of Object.entries(item)) {
  const tags = mod.weightKey.filter((tag) => tagList.includes(tag) && !/^(default|no_|.*_implicit_skill$)/.test(tag));
  if (!tags.length || !/^(Prefix|Suffix)$/.test(mod.type) || /^(Essence|Alloy|Genesis)/.test(id)) continue;
  if (!wearable.some((set) => rolls(weightsOf(mod), set))) add('old', id, mod, tags.map((tag) => [tag, 1]));
}
for (const [id, mod] of Object.entries(corrupted)) if (mod.type === 'SpecialCorrupted') add('corrupted', id, mod, [['helmet', 1]]);
for (const [name, types] of Object.entries(alloys)) add('alloy', 'Alloy' + name, item['Alloy' + name], types);
for (const [id, mod] of Object.entries(item))
  if (id.startsWith('GenesisTree')) add('genesis', id, mod, [[mod.weightKey.find((tag) => tag !== 'default'), 1]]);

// An essence or an emotion names the modifier it gives to each type of item.
const essences = [];
const wanted = new Map();
for (const essence of Object.values(await table('Essence'))) {
  const given = {};
  for (const [type, id] of Object.entries(essence.mods)) {
    const mod = item[id] || exclusive[id];
    if (!mod?.list) continue;
    given[essenceTypes[type] || type] = id;
    wanted.set(id, mod);
  }
  if (Object.keys(given).length) essences.push([essence.name, given]);
}
for (const [id, mod] of wanted) add('essence', id, mod, []);
const emotions = Object.values(await table('LiquidEmotions'))
  .map((emotion) => [
    emotion.name,
    +emotion.radiusJewel,
    Object.fromEntries(
      Object.entries(emotion.mods)
        .map(([name, given]) => [name, Object.values(given).filter((id) => jewel[id])])
        .filter(([, ids]) => ids.length),
    ),
  ])
  .filter(([, , given]) => Object.keys(given).length);
for (const [, , given] of emotions)
  for (const id of Object.values(given).flat()) if (!tiers.has('jewel' + id)) add('emotion', id, jewel[id], []);

const runeKinds = ['Rune', 'SoulCore', 'Idol', 'AbyssalEye', 'CongealedMist'];
const runes = Object.entries(await table('ModRunes')).map(([name, places]) => {
  const [first] = Object.values(places);
  const row = [name, runeKinds.indexOf(first.type), first.levelReq];
  row.push(Object.fromEntries(Object.entries(places).map(([place, rune]) => [place, effects(rune)])), first.limit || 0);
  return row;
});

// The address holds the picture's file, its size and a signature. Keep only those.
const pictures = 'https://raw.githubusercontent.com/Kvan7/Exiled-Exchange-2/master/renderer/public/data/en/items.ndjson';
const response = await fetch(pictures);
if (!response.ok) throw Error(response.status + ' pictures');
const addresses = new Map(
  (await response.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
    .filter((row) => row.namespace === 'ITEM' && row.icon?.includes('/gen/image/'))
    .map((row) => [row.refName, row.icon]),
);
const icons = [];
const iconAt = new Map();
function iconOf(name) {
  const url = addresses.get(name) || addresses.get(name.replace(/^Rune(?:forged|mastered) /, ''));
  if (!url) return undefined;
  if (!iconAt.has(url)) {
    const [code, signature] = url.split('/').slice(5);
    const [format, , { f, w, h, scale, realm, ...rest }] = JSON.parse(Buffer.from(code, 'base64').toString());
    const row = [f, w || 0, h || 0, signature];
    if (Object.keys(rest).length) row.push(format, rest);
    iconAt.set(url, icons.push(row) - 1);
  }
  return iconAt.get(url);
}
for (const base of bases) base.i = iconOf(base.n);
for (const rune of runes) rune.push(iconOf(rune[0]) ?? -1);

// Runeforging turns the base of a unique item into another one, with other numbers and implicit lines.
// Some bases have versions made for one unique item, called runemastered. Each row: the name of the new
// base, its numbers, its implicit lines, what it asks for and the only items it is for, when not all.
const uniqueBases = new Set(JSON.parse(readFileSync(new URL('../data/raw.json', import.meta.url), 'utf8')).map((row) => row[3]));
const onlyFor = { 'Heavy Belt': ['Waistgate'] };
const forge = {};
for (const [name, ways] of Object.entries(await table('VerisiumCrafts'))) {
  if (!uniqueBases.has(name)) continue;
  const rows = new Map();
  for (const { baseTypeId } of Object.values(ways)) {
    const base = everyBase.get(baseTypeId);
    if (!base) continue;
    const { Range, ...numbers } = numbersOf(base);
    const row = [base.name, numbers, effects({ list: (base.implicit || '').split('\n').filter(Boolean) }), needsOf(base)];
    if (onlyFor[name]) row.push(onlyFor[name]);
    rows.set(JSON.stringify(row), row);
  }
  if (rows.size) forge[name] = [...rows.values()];
}

// Names that changed in the game and still appear in saved items.
const renamed = {
  ...(await table('RenamedBases_1_0')),
  ...{ "Aerisvane's Wings": 'Pledge of Absolution', 'Horns of Bynden': 'Horns of Brynden', Infernoclasp: 'Molten Tenet' },
  ...{ Kingsguard: 'The Biting Gale', 'The Dancing Mirage': 'Vow of Naoma' },
};

const list = [...families.values()];
for (const family of list) {
  family.r.sort((a, b) => a[1] - b[1]);
  if (!family.s) delete family.s;
  if (!family.p) delete family.p;
}
const out = { version: ref, bases, mods: list, influences, essences, emotions, runes, icons, renamed, forge };
writeFileSync(new URL('../data/crafting.json', import.meta.url), JSON.stringify(out) + '\n');
const count = {};
for (const { s = 'affix', r } of list) count[s] = (count[s] || 0) + r.length;
console.log(ref, { bases: bases.length, families: list.length, ...count, essences: essences.length, emotions: emotions.length, runes: runes.length, forge: Object.keys(forge).length });
