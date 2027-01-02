'use strict';
// A wider reading of effect lines, for everything that the exact patterns leave out. A line has up to
// four parts: who it is about, how much, which stat, and when it counts or what multiplies it.
//   Triggered Spells deal 20% increased Spell Damage while on Low Life
//   2% increased Attack Speed per 20 Dexterity
// Conditions without a switch of their own keep their own words as the key, and the Combat window
// lists the ones of the current build. Nothing conditional counts before the person turns it on.

// Tags of the skill gems that can limit a bonus.
const skillTags = new Set(
  'aoe attack buff persistent melee spell projectile physical fire trigger cold lightning strike chaos channelling slam sword meta travel nova shapeshift aura ammunition hazard wind detonator warcry trap herald totem storm grenade bone plant offering mark curse fragment invocation banner orb'.split(
    ' ',
  ),
);
const subjects = {
  ...{ spells: 'spell', attacks: 'attack', projectiles: 'projectile', traps: 'trap', strikes: 'strike', warcries: 'warcry' },
  ...{ curses: 'curse', banners: 'banner', grenades: 'grenade', hazards: 'hazard', auras: 'aura', heralds: 'herald' },
  ...{ 'triggered spells': 'trigger+spell', 'triggered skills': 'trigger', 'invocated spells': 'invocation+spell' },
  ...{ 'invocated skills': 'invocation', 'area skills': 'aoe', 'projectile attacks': 'projectile+attack', 'elemental skills': 'elemental' },
  ...{ 'bow attacks': 'attack+weapon:bow', 'crossbow attacks': 'attack+weapon:crossbow', 'persistent buffs': 'persistent' },
  ...{ 'throwing traps': 'trap', 'skills used by totems': 'totem', 'two-handed attacks': 'attack+weapon:two hand' },
  ...{ 'attacks with one-handed weapons': 'attack+weapon:one hand', 'attacks with two-handed weapons': 'attack+weapon:two hand' },
};
// These name a moment, not a kind of skill.
const momentSubjects = {
  'empowered attacks': 'attack',
  'ancestrally boosted attacks': 'attack',
  'critical hits': '',
  'melee attacks': 'melee+attack',
};
function subjectScope(text) {
  if (Object.hasOwn(subjects, text)) return { scope: subjects[text] };
  if (Object.hasOwn(momentSubjects, text)) return { scope: momentSubjects[text], when: 'x:' + text };
  const tag = text.match(/^(\w+) skills$/)?.[1];
  return tag && skillTags.has(tag) ? { scope: tag } : null;
}
const handWeapons = {
  'one handed melee weapons': 'one hand',
  'two handed melee weapons': 'two hand',
  'one-handed melee weapons': 'one hand',
  'two-handed melee weapons': 'two hand',
  'one-handed weapons': 'one hand',
  'two-handed weapons': 'two hand',
};
const elementKeys = { fire: 'fireDmg', cold: 'coldDmg', lightning: 'lightningDmg', chaos: 'chaosDmg', physical: 'physical', elemental: 'elemental' };
const plainStats = {
  ...{ strength: 'strInc', dexterity: 'dexInc', intelligence: 'intInc', attributes: 'strInc dexInc intInc' },
  'mana cost efficiency': 'manaEff',
  'mana cost efficiency of skills': 'manaEff',
  'mana cost of skills': 'manaCost',
  'cost of skills': 'manaCost',
  'magnitude of ailments you inflict': 'ailMag nonDmgMag',
  'ignite duration on enemies': 'igniteDuration',
  'bleeding duration on enemies': 'bleedingDuration',
  'poison duration on enemies': 'poisonDuration',
  'duration of damaging ailments on enemies': 'igniteDuration bleedingDuration poisonDuration',
  'duration of ailments on enemies': 'igniteDuration bleedingDuration poisonDuration',
  'duration of ignite, shock and chill on enemies': 'igniteDuration',
  'deflection rating': 'deflectInc',
  'spirit reservation efficiency': 'eff',
  'reservation efficiency of skills': 'eff',
  'global physical damage': 'physical',
  'life regeneration rate': 'regenRate',
  'damage with hits and ailments': 'damage',
  'spell critical hit chance': 'crit@spell',
  'attack critical hit chance': 'crit@attack',
  'attack physical damage': 'physicalAttack',
  'attack elemental damage': 'elementalAttack',
  'minion damage': 'minion',
  'movement speed': 'move',
  'skill speed': 'attack cast',
  'projectile damage': 'projectileDmg',
  'melee physical damage': 'meleePhysical',
  'elemental damage with attacks': 'elementalAttack',
  'attack damage': 'attackDmg',
  'rage effect': 'rageInc',
  'magnitude of ignite you inflict': 'igniteMag',
  'magnitude of bleeding you inflict': 'bleedingMag',
  'magnitude of poison you inflict': 'poisonMag',
  'area damage': 'areaDmg',
  'damage over time': 'dotDmg',
  'damage with hits': 'hitsDmg',
  'attack and cast speed': 'attack cast',
  'skill effect duration': 'durationInc',
  'reservation efficiency': 'eff',
};
// "Hazard Area of Effect" is the area of the skills with that tag.
const taggedStats = {
  ...{ 'area of effect': 'area', 'cooldown recovery rate': 'cooldown', duration: 'durationInc' },
  ...{ 'critical hit chance': 'crit', 'critical damage bonus': 'critDmg' },
};
// The stat of a line as { keys, scope }, or nothing.
function effectStat(stat) {
  const join = (...scopes) => scopes.filter(Boolean).join('+') || undefined;
  if (Object.hasOwn(plainStats, stat)) {
    const [keys, scope] = plainStats[stat].split('@');
    return { keys, scope };
  }
  if (Object.hasOwn(rates, stat)) return { keys: rates[stat] };
  if (stat === 'duration') return { keys: 'durationInc' };
  const defence = defencesIn(stat.replace(/^(?:global|maximum) /, ''));
  if (defence) return { keys: defence.map((name) => 'inc' + name).join(' ') };
  let m;
  if ((m = stat.match(/^(attack|spell) (fire|cold|lightning|chaos|physical|elemental) damage$/))) return { keys: elementKeys[m[2]], scope: m[1] };
  if ((m = stat.match(/^(fire|cold|lightning|chaos|physical|elemental) (attack|spell) damage$/))) return { keys: elementKeys[m[1]], scope: m[2] };
  if ((m = stat.match(/^(fire|cold|lightning|chaos|physical) and (fire|cold|lightning|chaos|physical) damage$/))) return { keys: elementKeys[m[1]] + ' ' + elementKeys[m[2]] };
  if ((m = stat.match(/^(spell|attack) area damage$/))) return { keys: 'areaDmg', scope: m[1] };
  if ((m = stat.match(/^projectile (attack|spell) damage$/))) return { keys: 'projectileDmg', scope: m[1] };
  if ((m = stat.match(/^(\w+) (.+)$/)) && skillTags.has(m[1]) && Object.hasOwn(taggedStats, m[2])) return { keys: taggedStats[m[2]], scope: m[1] };
  if ((m = stat.match(/^(\w+) damage$/)) && skillTags.has(m[1])) return { keys: 'damage', scope: m[1] };
  // "damage with Two Handed Melee Weapons", "area of effect of Curses", "cooldown recovery rate for Grenade Skills"
  if ((m = stat.match(/^(.+) (?:with|for|of) (.+)$/))) {
    const inner = effectStat(m[1]);
    if (!inner) return null;
    if (Object.hasOwn(handWeapons, m[2])) return { keys: inner.keys, scope: join(inner.scope, 'weapon:' + handWeapons[m[2]]) };
    if (Object.hasOwn(treeWeapons, m[2])) return { keys: inner.keys, scope: join(inner.scope, 'weapon:' + treeWeapons[m[2]]) };
    const who = subjectScope(m[2]);
    return who && !who.when ? { keys: inner.keys, scope: join(inner.scope, who.scope) } : null;
  }
  return null;
}
const placeWords = {
  ...{ shield: 'Escudos|Tarjas|Broquéis', focus: 'Focos', helmet: 'Elmos', gloves: 'Luvas', boots: 'Botas' },
  'body armour': 'Peitorais',
};
const attributeKeys = { strength: 'str', dexterity: 'dex', intelligence: 'int' };
// One amount and one stat, without conditions.
function plainEffect(line) {
  let m;
  const list = (keys, value, scope, more) =>
    keys
      .split(' ')
      .filter(Boolean)
      .map((key) => ({ key, value, ...(scope ? { scope } : {}), ...(more ? { more: true } : {}) }));
  if ((m = line.match(/^([\d.]+)% (increased|reduced|more|less) (.+) from equipped (shield|focus|helmet|gloves|boots|body armour)$/))) {
    const names = defencesIn(m[3]),
      value = +m[1] * (/reduced|less/.test(m[2]) ? -1 : 1);
    return names ? [{ from: { place: placeWords[m[4]], names, value }, key: 'from', value }] : [];
  }
  if (line === 'gain accuracy rating equal to your intelligence') return [{ key: 'acc', value: 1, per: { step: 1, of: 'intelligence' } }];
  if (line === 'inherent life granted by strength is halved') return list('halfStrLife', 1);
  if ((m = line.match(/^([\d.]+)% increased bonuses gained from equipped (quiver|rings?|amulet)$/)))
    return [{ bonus: { place: { quiver: 'Aljavas', amulet: 'Amuletos' }[m[2]] || 'Anéis', value: +m[1] }, key: 'bonus', value: +m[1] }];
  if ((m = line.match(/^([\d.]+)% (increased|reduced|more|less) (.+)$/))) {
    const value = +m[1] * (/reduced|less/.test(m[2]) ? -1 : 1),
      more = /more|less/.test(m[2]);
    const stat = effectStat(m[3]);
    return stat ? list(stat.keys, value, stat.scope, more) : [];
  }
  if ((m = line.match(/^(.+?) (?:deal|deals|have|has) ([\d.]+)% (increased|reduced|more|less) (.+)$/))) {
    const who = subjectScope(m[1]);
    if (!who) return [];
    return plainEffect(`${m[2]}% ${m[3]} ${m[4]}`).map((r) => ({
      ...r,
      ...(who.scope ? { scope: [who.scope, r.scope].filter(Boolean).join('+') } : {}),
      ...(who.when ? { when: who.when } : {}),
    }));
  }
  if ((m = line.match(/^\+?([\d.]+) to level of all (.*?) ?skills?(?: gems)?$/))) return [{ level: m[2], key: 'level', value: +m[1] }];
  if ((m = line.match(/^([+-][\d.]+)(%?) to (.+)$/))) {
    const [, n, percent, stat] = m;
    if (percent) {
      const max = stat.match(/^maximum (fire|cold|lightning|chaos) resistance$/) || stat.match(/^(all) maximum (elemental )?resistances$/);
      const kinds = { all: max?.[2] ? 'Fire Cold Lightning' : 'Fire Cold Lightning Chaos' };
      if (max) return list((kinds[max[1]] || max[1][0].toUpperCase() + max[1].slice(1)).split(' ').map((name) => 'max' + name).join(' '), +n);
      const both = stat.match(/^(fire|cold|lightning|chaos) and (fire|cold|lightning|chaos) resistances$/);
      if (both) return list(both[1] + ' ' + both[2], +n);
      if (stat === 'all resistances') return list('fire cold lightning chaos', +n);
      if (stat === 'critical hit chance') return list('baseCrit', +n);
      if (stat === 'critical damage bonus') return list('bonusCrit', +n);
      const scoped = stat.match(/^(?:(spell|attack) )?critical (hit chance|damage bonus)(?: (?:for|with) (spells|attacks))?$/);
      if (scoped) return list(scoped[2] === 'hit chance' ? 'baseCrit' : 'bonusCrit', +n, scoped[1] || scoped[3]?.slice(0, -1));
      return [];
    }
    const pair = stat.split(' and ');
    if (pair.every((name) => Object.hasOwn(attributeKeys, name))) return list(pair.map((name) => attributeKeys[name]).join(' '), +n);
    const named = defencesIn(stat.replace(/^maximum /, ''));
    if (named) return list(named.join(' '), +n);
    return [];
  }
  if ((m = line.match(/^adds ([\d.]+) to ([\d.]+) (physical|cold|fire|lightning|chaos) damage to (attacks|spells)$/)))
    return [{ added: [typeOfDamage(m[3]), +m[1], +m[2]], spells: m[4] === 'spells', key: 'added', value: +m[2] }];
  if ((m = line.match(/^gain ([\d.]+)% of (?:(physical|cold|fire|lightning|chaos|elemental) )?damage as extra (physical|cold|fire|lightning|chaos) damage with (spells|attacks)$/)))
    return [{ damage: { kind: 'gain', from: typeOfDamage(m[2]), to: typeOfDamage(m[3]), value: +m[1], scope: m[4] } }];
  if ((m = line.match(/^(?:(attacks|spells) have )?(?:\+?)([\d.]+)% chance to (?:inflict )?(bleeding|poison|cause bleeding)(?: on hit)?$/)))
    return list(m[3] === 'poison' ? 'poisonChance' : 'bleedingChance', +m[2], m[1]?.slice(0, -1));
  if ((m = line.match(/^(ignites|bleeding|poisons?|damaging ailments)(?: you inflict)? deals? damage ([\d.]+)% faster$/))) {
    const keys = { ignites: 'igniteFast', bleeding: 'bleedingFast', 'damaging ailments': 'igniteFast bleedingFast poisonFast' };
    return list(keys[m[1]] || 'poisonFast', +m[2]);
  }
  if ((m = line.match(/^(?:regenerate )?([\d.]+) (life|mana)(?: regeneration)? per second$/)))
    return list(m[2] === 'life' ? 'lifeRegen' : 'manaPerSecond', +m[1]);
  if ((m = line.match(/^gain ([\d.]+) (life|mana) per enemy killed$/))) return list(m[2] === 'life' ? 'onKill' : 'manaKill', +m[1]);
  if ((m = line.match(/^(?:gain )?([\d.]+)% of maximum (life|mana) (?:gained )?as extra maximum energy shield$/)))
    return list(m[2] === 'life' ? 'esFromLife' : 'esFromMana', +m[1]);
  if ((m = line.match(/^(attacks|spells|hits) penetrate ([\d.]+)% (?:of enemy )?(fire|cold|lightning|elemental) resistances?$/)))
    return list('pen' + typeOfDamage(m[3]), +m[2], m[1] === 'hits' ? undefined : m[1].slice(0, -1));
  return [];
}
// What a phrase such as "20 dexterity" or "power charge" counts.
function effectCount(text) {
  const [, step = 1, of] = text.match(/^(?:([\d.]+)%? )?(.+)$/) || [];
  return { step: +step || 1, of };
}
const linked = / (?:while|if|when|during|against|whilst|whenever|for \d+ seconds after|within) /g;
function grammarRules(line) {
  const whole = exactOrPlain(line);
  if (whole.length) return whole;
  // The first word that links a condition and still leaves an effect before it.
  for (const found of line.matchAll(linked)) {
    const rules = grammarRules(line.slice(0, found.index));
    const when = 'x:' + line.slice(found.index + 1);
    if (rules.length) return rules.every((r) => !r.when) ? rules.map((r) => ({ ...r, when })) : [];
  }
  const per = line.match(/^(.+?) (?:per|for each|for every|every(?= second)) (.+?)(?:, up to (?:a (?:maximum|total) of )?\+?([\d.]+)%(?: .+)?)?$/);
  if (per && !/, up to/.test(per[2])) {
    const rules = grammarRules(per[1]);
    if (rules.length && rules.every((r) => !r.per && !r.from && !r.bonus && !('level' in r)))
      return rules.map((r) => ({ ...r, per: { ...effectCount(per[2]), ...(per[3] ? { cap: +per[3] } : {}) } }));
  }
  return [];
}
const exactOrPlain = (line) => {
  const exact = exactPassive(line);
  return exact.length ? exact : plainEffect(line);
};

// Conditions that the equipment answers by itself.
const wieldWords = { weapon: /./, 'martial weapon': /^(?!Sceptre|Focus)/, 'melee weapon': /Mace|Sword|Axe|Spear|Staff|Flail|Dagger|Claw|Talisman/ };
function wieldCondition(phrase) {
  const [, kind] = phrase.match(/^while wielding an? (.+)$/) || [];
  if (!kind) return undefined;
  const held = ['main', 'off'].map((slot) => byId.get(build.gear[slot])).filter((x) => x && baseOf(x).AttackRateBase);
  const test = wieldWords[kind];
  const kinds = held.map((x) => weaponKind(x) || '');
  if (test) return kinds.some((name) => test.test(name));
  const wanted = kind === 'quarterstaff' ? 'staff' : kind;
  return kinds.some((name) => flat(name).endsWith(wanted));
}
// Conditions that the build answers, or undefined.
function phraseAnswer(phrase) {
  const set = phrase.match(/^if used in weapon set (i+)$/)?.[1];
  return set ? set.length === (build.weaponSets?.active || 1) : wieldCondition(phrase);
}
function phraseMet(phrase, c = build.combat || {}) {
  return phraseAnswer(phrase) ?? !!c.on?.includes(phrase);
}

// Lines that only tell what an item is.
const silentLines = /^(?:corrupted|feral|historic|\[.*\]|mirrored|has \d+ (?:augment|jewel) sockets?|\d+% (?:increased|reduced) attribute requirements|has no attribute requirements|[+-]\d+ (?:strength|dexterity|intelligence) requirement)$/;
// Bonuses without a place in the calculations still add up when they say the same thing.
function tally(t, line, local) {
  const plain = flat(line);
  if (/ (?:more|less) /.test(plain)) return false;
  const number = line.match(/\d+(?:\.\d+)?/)?.[0];
  if (!number) return false;
  const key = plain.replace(/\d+(?:\.\d+)?/, '#');
  const entry = t.tallies.get(key) || { total: 0, count: 0, number, local };
  entry.total += +number;
  entry.count++;
  t.tallies.set(key, entry);
  return true;
}
function tallyText({ total, number, local }) {
  const sum = String(Math.round(total * 100) / 100);
  let done = false;
  const text = local.replace(/\d+(?:[.,]\d+)?/g, (found) => {
    if (done || found.replace(',', '.') !== number) return found;
    done = true;
    return sum;
  });
  return done ? text : local + ' · ' + sum;
}

// Rules that depend on a count. Attributes are ready before life, and the rest after it.
const countedEarly = { strength: 'str', dexterity: 'dex', intelligence: 'int', level: 'level', 'player level': 'level' };
const countedLate = {
  ...{ 'maximum life': 'life', 'maximum mana': 'mana', 'maximum energy shield': 'EnergyShield', spirit: 'spirit' },
  ...{ armour: 'Armour', 'evasion rating': 'Evasion', 'of evasion rating': 'Evasion' },
};
function applyCounted(t, inc, late) {
  for (const r of t.counted) {
    const { of } = r.per;
    const isLate = Object.hasOwn(countedLate, of);
    if (isLate !== late) continue;
    let count;
    if (isLate) count = t[countedLate[of]] || 0;
    else if (of === 'level' || of === 'player level') count = levelOf();
    else if (of === 'rage') count = build.combat?.rage || 0;
    else if (Object.hasOwn(countedEarly, of)) count = t[countedEarly[of]];
    else {
      count = build.combat?.count?.[of] || 0;
      t.counts.set(of, { line: r.line, name: r.name, now: count });
    }
    const value = countedValue(r, count);
    if (!value) continue;
    if (r.damage) t.damageRules.push({ ...r.damage, value, source: r.name, text: r.line });
    else if (r.added) addRule(t, inc, { ...r, added: [r.added[0], ...r.added.slice(1).map((n) => (n * value) / r.value)] });
    else addRule(t, late ? {} : inc, { ...r, value });
  }
}
// "2% per 20 Dexterity, up to 30%"
function countedValue({ value, damage, per: { step, cap } }, count) {
  const sum = Math.floor(count / step + 1e-9) * (value ?? damage.value);
  return cap ? Math.sign(sum) * Math.min(Math.abs(sum), cap) : sum;
}
// List a condition of the build, with the lines that wait for it.
function noteCondition(conditions, r, line) {
  if (!r.when?.startsWith('x:')) return;
  const phrase = r.when.slice(2);
  if (phraseAnswer(phrase) === undefined) conditions.set(phrase, (conditions.get(phrase) || new Set()).add(line));
}
// Add one rule to the totals. Increases add up and "more" multiplies.
function addRule(t, inc, r) {
  if (r.more) t.mores.push(r);
  else if (r.from) t.fromPlace.push(r.from);
  else if (r.bonus) t.bonusPlace.push(r.bonus);
  else if ('level' in r) t.levels.push([r.level, r.value]);
  else if (r.added) {
    const [el, lo, hi] = r.added,
      to = r.spells ? t.flatSpell : t.flat;
    to[el + 'Min'] = (to[el + 'Min'] || 0) + lo;
    to[el + 'Max'] = (to[el + 'Max'] || 0) + hi;
  } else if (r.scope) t.scoped.push(r);
  else if (r.key.startsWith('inc')) inc[r.key.slice(3)] = (inc[r.key.slice(3)] || 0) + r.value;
  else t[r.key] = (t[r.key] || 0) + r.value;
}
// Everything a "more" rule multiplies, for one of the keys that apply.
const moreOf = (gear, ...keys) =>
  (gear.mores || []).filter((r) => !r.scope && keys.includes(r.key)).reduce((all, r) => all * Math.max(0, 1 + r.value / 100), 1);
