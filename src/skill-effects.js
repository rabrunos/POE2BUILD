'use strict';
// What supports, skills and buffs do beyond their own numbers. Their English lines go through the
// grammar of src/effect-grammar.js, and the page shows the line in the chosen language.

// The stats of a line that statEngine() and damageModel() know how to use.
const skillKeys = new Set(
  'damage hitsDmg dotDmg physical fireDmg coldDmg lightningDmg chaosDmg elemental spell projectileDmg areaDmg melee meleePhysical attackDmg elementalAttack physicalAttack attack cast area cooldown durationInc crit critDmg baseCrit bonusCrit manaCost manaEff projectileSpeed igniteMag bleedingMag poisonMag ailMag igniteDuration bleedingDuration poisonDuration igniteFast bleedingFast poisonFast igniteChance poisonChance bleedingChance penFire penCold penLightning penElemental minion petAttack petCast petCrit petArea petLife petCD totemDamage totemAttack totemCast rageInc'.split(
    ' ',
  ),
);
// The Portuguese lines, which the calculations use, can be in another order. The numbers pair
// them with the English ones, and these words settle the lines that have the same numbers.
const lineHints = [
  [/\bdano/, /damage/],
  [/velocidade/, /speed|rate/],
  [/ataque/, /attack/],
  [/conjuracao|magi/, /cast|spell/],
  [/\barea\b|raio/, /area|radius/],
  [/critic/, /critical/],
  [/duracao|segundo/, /duration|seconds?\b/],
  [/projet/, /projectile/],
  [/chance/, /chance/],
  [/custo/, /cost/],
  [/eletric/, /lightning/],
  [/\bfogo\b/, /\bfire\b/],
  [/\bfrio\b/, /\bcold\b/],
  [/\bcaos\b/, /chaos/],
  [/fisic/, /physical/],
  [/lacaio/, /minion/],
  [/vida/, /life/],
  [/\bmana\b/, /mana/],
  [/-[\d.(]|reduzid/, /less|reduced/],
  [/aumentad/, /increased/],
  [/\benquanto\b/, /while/],
  [/\bse\b/, /\bif\b/],
  [/\bpor\b|\bcada\b/, /\bper\b|each|every/],
];
const lineNumbers = (text) =>
  (text.match(/\d+(?:[.,]\d+)?/g) || [])
    .map((n) => +n.replace(',', '.'))
    .sort((a, b) => a - b)
    .join(' ');
// Put the numbers of a line that changed in an update into its English text.
function withNumbers(text, from, to) {
  const before = from.split(' '),
    after = to.split(' ');
  return text.replace(/\d+(?:\.\d+)?/g, (n) => {
    const i = before.indexOf(String(+n));
    return i < 0 ? n : after[i];
  });
}
// The effect lines of a gem with their English text and the text of the page language.
const pairedLines = new WeakMap();
function effectLines(x, variant = 0) {
  const source = variant ? null : english.details?.[x.id]?.lines;
  if (!source) return [];
  const known = pairedLines.get(x);
  if (known && known.last === x.last) return known.lines;
  const own = x.lines.filter((l) => l[0] === 'm'),
    free = source.map((l, at) => ({ text: l[1], at, numbers: lineNumbers(l[1]) })).filter((l) => source[l.at][0] === 'm' && l.numbers);
  const options = [];
  own.forEach((line, i) => {
    const numbers = lineNumbers(line[1]),
      plain = flat(line[1]);
    for (const other of free) {
      const same = numbers === other.numbers;
      // A game update can change a number, never the words.
      if (!same && (!x.stale || numbers.split(' ').length !== other.numbers.split(' ').length)) continue;
      const text = flat(other.text);
      const agree = lineHints.filter(([pt, en]) => pt.test(plain) === en.test(text)).length;
      if (same || agree === lineHints.length) options.push({ line, other, numbers, score: agree * 2 + (same ? 50 : 0) - Math.abs(i - other.at) / 100 });
    }
  });
  const found = new Map(),
    used = new Set();
  for (const { line, other, numbers } of options.sort((a, b) => b.score - a.score))
    if (!found.has(line) && !used.has(other)) {
      found.set(line, { at: other.at, text: numbers === other.numbers ? other.text : withNumbers(other.text, other.numbers, numbers) });
      used.add(other);
    }
  // The other languages keep the English order.
  const local = uiLanguage === 'pt' ? null : pack.details?.[x.id]?.lines;
  const shown = uiLanguage === 'pt' ? null : local?.length === source.length ? local : source;
  const lines = own
    .filter((line) => found.has(line))
    .map((line) => ({ line, part: line[2], text: found.get(line).text, local: shown ? shown[found.get(line).at][1] : line[1] }));
  pairedLines.set(x, { last: x.last, lines });
  return lines;
}
// Fill "(10—20)%" with the number of one level. The table says it in the column with the same words.
function lineAtLevel(text, x, row) {
  const ranges = /\(-?[\d.]+—-?[\d.]+\)/g;
  if (!row || !text.includes('—')) return text;
  const plain = (s) => flat(s.replace(ranges, '§')).replace(/[+-](?=§)/g, '');
  const head = english.details?.[x.id]?.head || [];
  const at = head.findIndex((h) => h.includes('§') && plain(h) === plain(text));
  const values = at < 0 ? [] : String(row[at] ?? '').match(/-?[\d.]+/g) || [];
  let i = 0;
  // Without a column, the line keeps the value of its first level.
  return text.replace(ranges, (range) => values[i++] ?? range.match(/-?[\d.]+/)[0]);
}

const knownLines = new Map();
function remembered(kind, line, read) {
  const key = kind + line;
  if (!knownLines.has(key)) knownLines.set(key, read(line));
  return knownLines.get(key);
}
// "… to deal 20% more Damage" happens only after what comes before it.
function payoffRules(line) {
  const m = line.match(/^(.+?) (?:if possible )?to (?:deal|gain) ([\d.]+% .+)$/);
  if (!m) return [];
  const rules = effectRules(m[2]);
  return rules.every((r) => !r.when) ? rules.map((r) => ({ ...r, when: 'x:' + m[1] })) : [];
}
function effectRules(line) {
  const gain = line.match(/^(?:gains? )?([\d.]+% of (?:(?:physical|fire|cold|lightning|chaos|elemental|spell) )?damage) (?:gained )?as (?:extra )?(physical|fire|cold|lightning|chaos)(?: damage)?( .+)?$/);
  if (gain) {
    const spell = / spell /.test(gain[1]);
    return grammarRules(`gain ${gain[1].replace(' spell ', ' ')} as extra ${gain[2]} damage${gain[3] || ''}`).map((r) =>
      spell && r.damage ? { ...r, damage: { ...r.damage, scope: 'spells' } } : r,
    );
  }
  return grammarRules(line);
}
const supportSubjects = {
  ...{ skills: '', skill: '', attacks: 'attack', spells: 'spell', warcries: 'warcry', 'crossbow attacks': 'attack', grenades: 'grenade' },
  ...{ 'crossbow skills': '', 'minion skills': 'minion', 'fire spells': 'fire+spell', 'skills hits': '' },
};
function supportRules(text) {
  return remembered('support|', flat(text), (full) => {
    let line = full
      .replace(/^(?:projectiles|grenades fired|grenades|hazards created|detonations|hits|attacks) (?:from|by|with) supported (skills?|attacks|spells) /, 'supported $1 ')
      .replace(/^charged shots with supported skills /, 'charged shots: supported skills ')
      .replace(/^(ignites|poisons|bleeding) from supported skills /, '$1 you inflict ')
      .replace(/^supported minions (?:deal|have) ([\d.]+% (?:more|less|increased)) damage/, '$1 minion damage')
      .replace(/^(?:totems created by|(?:spells cast|attacks used) by totems created by) supported skills /, 'supported skills ')
      .replace(/ this (?:damage bonus|timer) resets .+$/, '')
      .replace(/ inflicted (?:on (.+?) )?(?:with|by) supported (?:skills|attacks|spells)/, (_, who) => ' you inflict' + (who ? ' against ' + who : ''))
      .replace(/ (?:with|by|from) supported skills?$/, '');
    let when;
    const lead = line.match(/^([^:]+): /);
    if (lead) {
      when = 'x:' + lead[1];
      line = line.slice(lead[0].length);
    }
    const active = line.match(/^(.+) while a supported skill is active$/);
    if (active) return [];
    const said = line.match(/^supported (skills?|attacks|spells|warcries|crossbow attacks|crossbow skills|fire spells|\w+ skills|[a-z]+) (.+)$/);
    let scope = '',
      rules;
    if (said) {
      const tag = said[1].match(/^(\w+) skills$/)?.[1];
      scope = Object.hasOwn(supportSubjects, said[1]) ? supportSubjects[said[1]] : tag && skillTags.has(tag) ? tag : null;
      if (scope === null) return [];
      const rest = said[2]
        .replace(/^(?:deals?|have|has|gain|get|cause) (?:an? )?(?=[\d.+-])/, '')
        .replace(/^(?:gain|deal) /, 'gain ')
        .replace(/ chance to critically hit/, ' critical hit chance')
        .replace(/ attack speed for each time theyve been used recently/, ' attack speed per use recently')
        .replace(/^([\d.]+% (?:more|less) )elemental attack damage$/, '$1elemental damage with attacks')
        .replace(/^([\d.]+% (?:more|less) )hit damage/, '$1damage with hits')
        .replace(/^([\d.]+% (?:more|less) (?:[a-z]+ )*?damage(?: with hits)?) ((?:after|to enemies|with aftershocks) ?.*)$/, '$1 if $2');
      rules = effectRules(rest);
      if (!rules.length) rules = payoffRules(rest);
    } else if (/^[\d.]+% (?:more|less|increased|reduced) (?:magnitude|ignite|poison|bleeding|minion)|^(?:ignites|poisons|bleeding) you/.test(line)) rules = effectRules(line);
    else return [];
    if (!rules.every((r) => (r.damage && !r.damage.scope) || skillKeys.has(r.key))) return [];
    return rules.map((r) => ({
      ...r,
      ...(scope || r.scope ? { scope: [scope, r.scope].filter(Boolean).join('+') } : {}),
      ...(when ? { when } : {}),
    }));
  });
}
// The conditional lines of a skill. The plain ones already belong to its own table.
function ownRules(text, name) {
  const rules = remembered('own|', flat(text), (full) => {
    const line = full
      .replace(/^(?:deals|gains|has) (?:up to )?(?:an additional )?\+?(?=[\d.]+%)/, '')
      .replace(/^(fire|cold|lightning) infusion grants ([\d.]+% .+)$/, '$2 if $1 infused')
      .replace(/^([\d.]+% more damage),? (based on .+)$/, '$1 if $2')
      .replace(/ while dual wielding other modifiers .+$/, ' while dual wielding')
      .replace(/ maximum \d+ stages$/, '')
      .replace(/ per previous /, ' for each previous ');
    const found = effectRules(line);
    return (found.length ? found : payoffRules(line)).filter((r) => (r.when || r.per) && (r.damage || skillKeys.has(r.key)));
  });
  // "Stage" means something else in each skill.
  return rules.map((r) => (r.per && !Object.hasOwn(countedNow, r.per.of) ? { ...r, per: { ...r.per, of: flat(name) + ', ' + r.per.of } } : r));
}
// What a buff, curse, mark or warcry gives while it is active. Lines without "grants" only count
// when the skill is nothing but a buff.
const enemyLines = [
  [/^curse inflicts -?([\d.]+)% to (chaos|fire|cold|lightning|elemental) resistances?$/, (n, el) => (el === 'elemental' ? hitElements : [typeOfDamage(el)]).map((name) => ({ key: 'enemy' + name, value: -n }))],
  [/^curse inflicts -?([\d.]+) to total armour$/, (n) => [{ key: 'enemyArmour', value: -n }]],
];
function buffRules(text, pure = true) {
  return remembered(pure ? 'pure|' : 'buff|', flat(text), (full) => {
    for (const [pattern, rules] of enemyLines) {
      const m = full.match(pattern);
      if (m) return rules(+m[1], m[2]);
    }
    let line = full
      .replace(/^(?:aura|buff|[a-z' ]{4,30}) grants (?!allies|minions|hits)(?:you )?(?:onslaught and )?/, '')
      .replace(/^grants (?!allies|minions)(?:you )?/, '')
      .replace(/^next critical hit against marked enemy has /, '');
    const buff = line !== full;
    line = line
      .replace(/^you deal /, '')
      .replace(/ to total maximum energy shield$/, ' to maximum energy shield')
      .replace(/,? up to your maximum \w+ charges$/, '')
      .replace(
        /^([\d.]+) to ([\d.]+) added (?:(?:\w+ )?attack (\w+) damage|(\w+) damage to attacks|(\w+) damage with \w+ attacks)/,
        (_, lo, hi, ...kind) => `adds ${lo} to ${hi} ${kind.slice(0, 3).find(Boolean)} damage to attacks`,
      )
      .replace(/ maximum mana you have$/, ' maximum mana')
      .replace(/ lose all stages when .+$/, '')
      .replace(/^([\d.]+)% more hit damage to (.+?) for every (\d+) seconds .+?, up to ([\d.]+)%$/, '$4% more damage with hits if $2 stayed in your presence');
    const who = line.match(/^(non-channelling spells|empowered attacks|empowered spells) (gain .+)$/);
    if (who) {
      const scope = { 'empowered attacks': 'attacks', 'empowered spells': 'spells' }[who[1]] || 'quickSpells';
      return effectRules(who[2]).map((r) => (r.damage ? { ...r, damage: { ...r.damage, scope } } : r));
    }
    const rules = effectRules(line);
    return buff || (pure && rules.some((r) => r.when || r.per)) ? rules : [];
  });
}

// Amounts that the build already answers.
const countedNow = {
  rage: () => build.combat?.rage || 0,
  'maximum life': (t) => t.life,
  'maximum mana': (t) => t.mana,
  'maximum energy shield': (t) => t.EnergyShield,
  spirit: (t) => t.spirit,
  strength: (t) => t.str,
  dexterity: (t) => t.dex,
  intelligence: (t) => t.int,
  armour: (t) => t.Armour,
  'evasion rating': (t) => t.Evasion,
  level: () => levelOf(),
};
// Keep the rules that count now, and note what the others wait for.
function activeRules(rules, { name, local, id }, info, gear) {
  const out = [];
  for (const r of rules) {
    noteCondition(info.conditions, r, name + ' · ' + local);
    if (r.when && !meetsCondition(r.when)) {
      if (!info.waiting.some((w) => w.id === id && w.line === local)) info.waiting.push({ name, line: local, id });
      continue;
    }
    if (!r.per) {
      out.push(r);
      continue;
    }
    const known = countedNow[r.per.of];
    const now = known ? known(gear) : build.combat?.count?.[r.per.of] || 0;
    if (!known) info.counts.set(r.per.of, { line: local, name, now });
    const value = countedValue(r, now);
    if (value) out.push(r.damage ? { ...r, damage: { ...r.damage, value } } : { ...r, value });
    else if (!info.waiting.some((w) => w.id === id && w.line === local)) info.waiting.push({ name, line: local, id });
  }
  return out;
}

const gemTags = (g) => flat(g.te).split(',').map((s) => s.trim());
// Levels that items and passives add to one skill.
function addedLevels(t, tagged) {
  let sum = 0;
  for (const [types, n] of t.levels)
    if (!types || types.split(' ').every((k) => tagged(k) || (k === 'elemental' && ['fire', 'cold', 'lightning'].some(tagged)))) sum += n;
  return sum;
}
// Persistent buffs of the build reach the whole character. The ones that end wait for their switch.
function applyBuffs(t, inc) {
  for (const id of build.gems || []) {
    const g = byId.get(id);
    if (!g || g.kind === 'S' || (typeof inSet === 'function' && !inSet(id))) continue;
    const tags = gemTags(g);
    if (!tags.some((tag) => ['buff', 'aura', 'banner', 'curse', 'mark', 'warcry'].includes(tag))) continue;
    if (build.tuning?.[id]?.enabled === false) continue;
    const { v, z, base, tiers } = cfgOf(g);
    const level = Math.min(base + addedLevels(t, (k) => tags.includes(k)), tiers.at(-1) || base);
    const row = z.table.find((r) => +r[0] === level);
    const pure = !['attack', 'spell', 'minion'].some((tag) => tags.includes(tag));
    const passing = !tags.includes('persistent') || ['banner', 'duration', 'conditional'].some((tag) => tags.includes(tag));
    for (const { part, text, local } of effectLines(g, v)) {
      if (/^support$/i.test(part)) continue;
      const rules = buffRules(lineAtLevel(text, g, row), pure || /^bonus$/.test(flat(part)));
      if (!rules.length) continue;
      const shown = lineAtLevelLocal(local, g, text, row);
      applyStatLines(
        t,
        inc,
        g.n,
        shown,
        rules.map((r) => (passing && !r.when ? { ...r, when: 'x:' + flat(g.e) + ' active' } : r)),
      );
    }
  }
}
// The line in the page language has the same ranges in the same places.
function lineAtLevelLocal(local, g, text, row) {
  const ranges = /\(-?[\d.]+—-?[\d.]+\)/g;
  const from = text.match(ranges),
    filled = lineAtLevel(text, g, row);
  if (!from || filled === text) return local;
  const parts = text.split(ranges);
  const values = [];
  let at = 0;
  for (let i = 0; i < from.length; i++) {
    at += parts[i].length;
    const number = filled.slice(at).match(/^-?[\d.]+/)?.[0] || '';
    values.push(number);
    at += number.length;
  }
  return local
    .replace(ranges, (range) => {
      const i = from.indexOf(range);
      return i < 0 ? range : values[i];
    })
    .replace('+-', '-');
}
