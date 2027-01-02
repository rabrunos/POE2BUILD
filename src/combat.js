'use strict';
// All scenario inputs belong to the build. Unset conditions never imply uptime.
const combatInputs = {
  armour: [0, 10000000],
  Fire: [-200, 75],
  Cold: [-200, 75],
  Lightning: [-200, 75],
  Chaos: [-200, 75],
  shock: [0, 200],
  wither: [0, 200],
  rage: [0, 200],
};
const combatFlags = [
  'moving',
  'leeching',
  'surrounded',
  'shaped',
  'ally',
  'companion',
  'totem',
  'fullES',
  'lowMana',
  'selfLow',
  'pain',
  'recentCrit',
  'infusion',
  'power',
  'frenzy',
  'endurance',
  'enemyLow',
  'blind',
  'bleeding',
  'poisoned',
  'frozen',
  'chilled',
  'ignited',
  'stunned',
  'pinned',
  'ailment',
  'aggravated',
  'closeTarget',
];
function cleanCombat(input) {
  const result = {};
  for (const [k, [min, max]] of Object.entries(combatInputs))
    if (Number.isFinite(input?.[k]) && input[k]) result[k] = bound(input[k], min, max);
  for (const k of combatFlags) if (input?.[k] === true) result[k] = true;
  // Conditions and counts in the words of the line they come from.
  const phrase = (text) => typeof text === 'string' && /^[\p{L}\p{N} ,.%+'-]{2,160}$/u.test(text);
  const on = Array.isArray(input?.on) ? [...new Set(input.on.filter(phrase))].slice(0, 120) : [];
  const count = Object.entries(input?.count || {}).filter(([text, n]) => phrase(text) && Number.isFinite(n) && n > 0);
  if (on.length) result.on = on;
  if (count.length) result.count = Object.fromEntries(count.slice(0, 60).map(([text, n]) => [text, bound(n, 0, 99999)]));
  return result;
}
const combatSuffixes = {
  'while moving': 'moving',
  'while on low mana': 'lowMana',
  'while leeching': 'leeching',
  'against targets in your presence': 'closeTarget',
  'while surrounded': 'surrounded',
  'while shapeshifted': 'shaped',
  'while on full energy shield': 'fullES',
  'while holding a shield': 'shield',
  'while dual wielding': 'dual',
  'while you have an ally in your presence': 'ally',
  'while your companion is in your presence': 'companion',
  'while you have a totem': 'totem',
  'if on low mana': 'lowMana',
  'if youve dealt a critical hit recently': 'recentCrit',
  'if you have dealt a critical hit recently': 'recentCrit',
  'if you have consumed an elemental infusion recently': 'infusion',
  'if youve consumed a power charge in the past 8 seconds': 'power',
  'if youve consumed a frenzy charge in the past 8 seconds': 'frenzy',
  'if youve consumed an endurance charge in the past 8 seconds': 'endurance',
  'against blinded enemies': 'blind',
  'against bleeding enemies': 'bleeding',
  'against poisoned enemies': 'poisoned',
  'against enemies affected by elemental ailments': 'ailment',
  'against enemies that are on low life': 'enemyLow',
  'against enemies on low life': 'enemyLow',
  'against frozen enemies': 'frozen',
  'against chilled enemies': 'chilled',
  'against ignited enemies': 'ignited',
  'against shocked enemies': 'shock',
  'against pinned enemies': 'pinned',
  'against heavy stunned enemies': 'stunned',
  'against immobilised enemies': 'immobilised',
  'while on low life': 'selfLow',
};
function meetsCondition(key, c = build.combat || {}) {
  if (key.startsWith('x:')) return phraseMet(key.slice(2), c);
  if (key === 'immobilised') return !!(c.stunned || c.pinned || c.frozen);
  if (key === 'shield') return /Escudos|Tarjas/.test(byId.get(build.gear.off)?.t || '');
  if (key === 'dual')
    return ['main', 'off'].every((slot) => {
      const x = byId.get(build.gear[slot]);
      return x && baseOf(x).AttackRateBase;
    });
  if (key === 'ailment') return !!(c.ailment || c.frozen || c.ignited || c.chilled || c.shock);
  if (key === 'ally') return !!(c.ally || c.companion);
  return !!c[key];
}
function combatRule(line) {
  const rule = (key, value = 1, scope) => [{ key, value, scope }];
  const extra = {
    'block chance': 'blockInc',
    'stun buildup': 'stunBuild',
    'freeze buildup': 'freezeBuild',
    'flammability magnitude': 'flammability',
    'stun threshold': 'stunInc',
    'slowing potency of debuffs on you': 'slowDebuff',
    'life regeneration rate': 'regenRate',
    'chance to shock': 'shockChance',
    'presence area of effect': 'presenceArea',
    'mana recovery from flasks': 'manaFlask',
    'life recovery from flasks': 'lifeFlask',
    'amount of life leeched': 'lifeLeeched',
    'attack area damage': 'attackArea',
    'elemental ailment threshold': 'ailThreshold',
    'movement speed penalty from using skills while moving': 'movingPenalty',
    'ignite magnitude': 'igniteMag',
    'chance to inflict ailments': 'ailChance',
    'magnitude of shock you inflict': 'shockMag',
    'life flask charges gained': 'lifeCharges',
    'mana flask charges gained': 'manaCharges',
    'blind effect': 'blindEffect',
    'magnitude of damaging ailments you inflict': 'ailMag',
    'magnitude of non-damaging ailments you inflict': 'nonDmgMag',
  };
  const add = line.match(/^([0-9.]+)% (increased|reduced) (.+)$/);
  if (add && Object.hasOwn(extra, add[3]))
    return rule(extra[add[3]], Number(add[1]) * (add[2] === 'reduced' ? -1 : 1));
  for (const [pattern, key] of [
    [/^([0-9.]+)% faster start of energy shield recharge$/, 'fasterES'],
    [/^gain deflection rating equal to ([0-9.]+)% of evasion rating$/, 'deflectFromEvasion'],
    [/^[+]([0-9.]+)% of armour also applies to elemental damage$/, 'elementArmour'],
    [/^([0-9.]+)% of damage taken recouped as life$/, 'lifeRecoup'],
    [/^break ([0-9.]+)% increased armour$/, 'armourBreak'],
    [/^add ([0-9.]+)% of maximum energy shield to your stun threshold$/, 'esStun'],
    [/^[+]([0-9.]+)% to maximum block chance$/, 'blockMax'],
    [/^maximum block chance is ([0-9.]+)%$/, 'blockSet'],
    [/^companions deal ([0-9.]+)% increased damage$/, 'companionDamage'],
    [/^companions have ([0-9.]+)% increased maximum life$/, 'companionLife'],
  ]) {
    const value = line.match(pattern);
    if (value) return rule(key, +value[1]);
  }
  const flags = {
    'energy shield does not recharge': 'noRecharge',

    'never deal critical hits': 'noCrit',
    'accuracy rating is doubled': 'doubleAcc',
    'you have no spirit': 'noSpirit',
    'you have no mana': 'noMana',
    'maximum life is 1': 'oneLife',
    'converts all evasion rating to armour': 'ironReflexes',
    'convert 100% of maximum energy shield to maximum mana': 'battery',
    'mana costs are doubled': 'doubleMana',
    'skill mana costs converted to life costs': 'lifeCost',
    'no rage effect': 'noRage',
    '100% more maximum rage': 'doubleRage',
    'inherent effects from having rage are doubled': 'doubleEffect',
    'inherent effects from having rage are tripled': 'tripleEffect',
    'you deal no damage over time': 'noDot',
    'withered you inflict also increases chaos hit damage taken': 'chaosWither',
    'totems reserve 75 spirit each': 'totemReserve',
    'your totem limit is doubled': 'doubleTotems',
    '50% less spirit': 'halfSpirit',
    'non-minion skills have 50% less reservation efficiency': 'halfNonPet',
    '30% more reservation efficiency of companion skills': 'companionEff',
    '20% less reservation efficiency of non-companion skills': 'otherEff',
    'chaos damage from fire spells contributes to flammability and ignite magnitudes': 'blackIgnite',
    'ignite inflicted with fire spells deals chaos damage instead of fire damage': 'chaosIgnite',
    'bleeding you inflict is aggravated': 'aggravate',
    'base bleeding duration is 1 second': 'shortBleed',
    '50% more magnitude of bleeding you inflict': 'moreBleed',
  };
  if (Object.hasOwn(flags, line)) return rule(flags[line]);
  if (line === '75% of damage converted to fire damage')
    return [{ damage: { kind: 'convert', from: 'All', to: 'Fire', value: 75 } }];
  if (line === 'deal no non-fire damage')
    return ['Physical', 'Chaos', 'Cold', 'Lightning'].map((type) => ({ damage: { kind: 'deny', type } }));
  if (line === 'fire spells convert 100% of fire damage to chaos damage')
    return [{ damage: { kind: 'convert', from: 'Fire', to: 'Chaos', value: 100, scope: 'fireSpell' } }];
  if (line === 'deal 20% more damage for 8 seconds when you are hit by an enemy when on low life')
    return [{ key: 'painMore', value: 20, when: 'pain' }];
  let m;
  if (
    (m = line.match(
      /^(attack )?damage penetrates (\d+)% (?:of enemy )?(lightning|cold|fire|elemental) resistances?$/,
    ))
  )
    return rule('pen' + typeOfDamage(m[3]), +m[2], m[1] ? 'attack' : undefined);
  if ((m = line.match(/^(\d+)% of (skill|spell) mana costs? converted to life costs?$/)))
    return rule('lifeShare', +m[1], m[2] === 'spell' ? 'spell' : undefined);
  if ((m = line.match(/^([+-]?\d+) to maximum rage$/))) return rule('rageMax', +m[1]);
  if (
    (m = line.match(
      /^(\d+)% increased (magnitude of (poison|bleeding|ignite) you inflict|(bleeding|poison|ignite) duration)$/,
    ))
  )
    return rule((m[3] || m[4]) + (m[3] ? 'Mag' : 'Duration'), +m[1]);
  if (
    (m = line.match(/^(\d+)% increased (totem damage|rage effect|skill effect duration|projectile speed)$/))
  )
    return rule(
      {
        'totem damage': 'totemDamage',
        'rage effect': 'rageInc',
        'skill effect duration': 'durationInc',
        'projectile speed': 'projectileSpeed',
      }[m[2]],
      +m[1],
    );
  if (
    (m = line.match(
      /^minions have (\d+)% increased (maximum life|attack speed|cast speed|attack and cast speed|critical damage bonus|area of effect|cooldown recovery rate for command skills)$/,
    ))
  )
    return {
      'maximum life': ['petLife'],
      'attack speed': ['petAttack'],
      'cast speed': ['petCast'],
      'attack and cast speed': ['petAttack', 'petCast'],
      'critical damage bonus': ['petCrit'],
      'area of effect': ['petArea'],
      'cooldown recovery rate for command skills': ['petCD'],
    }[m[2]].map((key) => ({ key, value: +m[1] }));
  if ((m = line.match(/^(spells cast|attacks used) by totems have (\d+)% increased (cast|attack) speed$/)))
    return rule(m[3] === 'cast' ? 'totemCast' : 'totemAttack', +m[2]);
  if ((m = line.match(/^every (?:(\d+|five) )?rage also grants (?:you )?(\d+)% (increased|more) (.+)$/))) {
    const key = {
      'physical damage': 'physical',
      'fire damage': 'fireDmg',
      'spell damage': m[3] === 'more' ? 'rageSpellMore' : 'spell',
      'minion damage': 'minion',
      'minion attack speed': 'petAttack',
      'totem damage': 'totemDamage',
      armour: 'incArmour',
      'evasion rating': 'incEvasion',
    }[m[4]];
    if (key) return [{ key, value: +m[2], step: m[1] === 'five' ? 5 : +m[1] || 1 }];
  }
  for (const [suffix, when] of Object.entries(combatSuffixes))
    if (line.endsWith(' ' + suffix)) {
      const base = line
        .slice(0, -suffix.length - 1)
        .replace(/^attack skills deal (\d+)% increased damage$/, '$1% increased attack damage');
      return parsePassive(base)
        .filter((r) => !r.when && !r.per)
        .map((r) => ({ ...r, when }));
    }
  return [];
}
function applyCombatGear(t, inc) {
  for (const k of ['str', 'dex', 'int']) t[k] = Math.round(t[k] * (1 + (t[k + 'Inc'] || 0) / 100));
  applyCounted(t, inc, false);
  const c = build.combat || {};
  const stacks = Math.max(0, Math.min(c.rage || 0, (30 + (t.rageMax || 0)) * (t.doubleRage ? 2 : 1)));
  t.rage = t.noRage
    ? 0
    : Math.floor(stacks * (1 + (t.rageInc || 0) / 100) * (t.tripleEffect ? 3 : t.doubleEffect ? 2 : 1));
  for (const { step, key, value } of t.perRage || []) {
    const v = Math.floor(t.rage / step) * value;
    if (key.startsWith('inc')) inc[key.slice(3)] += v;
    else t[key] = (t[key] || 0) + v;
  }
  if (t.ironReflexes) {
    t.Armour += t.Evasion;
    t.Evasion = 0;
  }
  if (t.battery) {
    t.mana += t.EnergyShield;
    t.EnergyShield = 0;
  }
  if (t.halfSpirit) t.spirit *= 0.5;
}
function targetFactor(el, amount, gear, rules, dot = false) {
  const c = build.combat || {};
  const taken =
    1 + ((c.shock || 0) + (dot || (el === 'Chaos' && gear.chaosWither) ? c.wither || 0 : 0)) / 100;
  if (el === 'Physical') {
    const armour = Math.max(0, (c.armour || 0) + (gear.enemyArmour || 0));
    return taken * (dot || !armour ? 1 : 1 - Math.min(0.75, armour / (armour + 10 * amount)));
  }
  // Curses lower the resistance even below zero. Penetration stops there.
  let res = (c[el] || 0) + (gear['enemy' + el] || 0);
  if (!dot && el !== 'Chaos') {
    const pen =
      (gear.penElemental || 0) +
      (gear['pen' + el] || 0) +
      rules.filter((r) => r.kind === 'penetrate').reduce((n, r) => n + r.value, 0);
    if (el === 'Fire' && rules.some((r) => r.kind === 'ignoreFire')) res = Math.min(0, res);
    else if (res > 0) res = Math.max(0, res - pen);
  }
  return taken * (1 - res / 100);
}
function mitigateHit(result, gear, crit, bonus) {
  let hit = 0;
  for (const line of result.lines) {
    const amount = (line.range[0] + line.range[1]) / 2;
    const critical = amount * (1 + bonus);
    const normalHit = amount * targetFactor(line.el, amount, gear, result.rules);
    const criticalHit = critical * targetFactor(line.el, critical, gear, result.rules);
    line.net = (1 - crit) * normalHit + crit * criticalHit;
    line.raw = amount * (1 + crit * bonus);
    hit += line.net;
  }
  return hit;
}
// A single successful application, with no assumption about uptime or overlapping stacks.
function ailmentEstimates(result, gear, tagged, cfg, active, bleed) {
  const src = (type) => result.lines.find((l) => l.el === type)?.raw || 0;
  const chaosFire = tagged('spell') && tagged('fire') && gear.blackIgnite;
  const source = {
    bleeding: src('Physical'),
    poison: src('Physical') + src('Chaos'),
    ignite: src('Fire') + (chaosFire ? src('Chaos') : 0),
  };
  const estimates = [];
  for (const [k, base, seconds, type] of [
    ['bleeding', 0.3, gear.shortBleed ? 1 : 8, 'Physical'],
    ['poison', 0.2, 4, 'Chaos'],
    ['ignite', 0.2, 5, chaosFire && gear.chaosIgnite ? 'Chaos' : 'Fire'],
  ]) {
    const mods = result.rules.filter((r) => r.ail === k || r.ail === 'all');
    const chance = Math.min(
      100,
      (k === 'bleeding' ? bleed : 0) +
        (gear[k + 'Chance'] || 0) +
        mods.filter((r) => r.kind === 'ailChance').reduce((a, r) => a + r.value, 0),
    );
    const explicit = cfg[k] || chance > 0 || (k === 'ignite' && source.ignite > 0);
    if (!explicit) continue;
    const denied =
      gear.noDot ||
      mods.some((r) => r.kind === 'ailOff') ||
      active.some((s) =>
        s.includes(
          {
            bleeding: 'nao pode infligir sangramento',
            poison: 'nao pode envenenar',
            ignite: 'nao pode incendiar',
          }[k],
        ),
      ) ||
      [...gear.damageRules, ...result.rules].some((r) => r.kind === 'deny' && matchesDamage(r.type, type));
    let mag = 1 + ((gear[k + 'Mag'] || 0) + (gear.ailMag || 0)) / 100,
      duration = seconds * (1 + (gear[k + 'Duration'] || 0) / 100);
    for (const r of mods) {
      if (r.kind === 'ailMag') mag *= 1 + r.value / 100;
      if (r.kind === 'ailDuration') duration *= 1 + r.value / 100;
      if (denied || !source[k]) result.problems.set(r.id, denied ? 'blocked' + type : 'sourceMissing');
    }
    if (denied || !source[k]) continue;
    if (k === 'bleeding') {
      if (gear.moreBleed) mag *= 1.5;
      if (gear.aggravate || build.combat?.aggravated) mag *= 2;
    }
    // Dealing damage faster also ends sooner.
    const fast = 1 + (gear[k + 'Fast'] || 0) / 100;
    duration /= fast;
    mag *= fast * moreOf(gear, k + 'Mag', 'ailMag');
    const value = source[k] * base * Math.max(0, mag) * targetFactor(type, 0, gear, [], true);
    estimates.push({ k, type, value, duration, chance });
  }
  return estimates;
}
