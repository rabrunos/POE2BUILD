'use strict';
function slotKey(slot) {
  return build.weaponSets?.active === 2 && (slot === 'main' || slot === 'off') ? slot + '2' : slot;
}
const bound = (n, a, b) => Math.min(b, Math.max(a, +n || 0)),
  gearKey = (s, i, j) => slotKey(s) + '.' + build.gear[s] + '.' + i + '.' + j;
const baseName = (x) => x.eb || data.raw[x.v[0]]?.[3] || x.b;
// Base numbers and weapon type of any item, from the catalog or put together by the person.
const baseOf = (x) => x.stats || data.bases[baseName(x)] || {};
const weaponKind = (x) => (x.made ? x.arm : data.weaponType[baseName(x)]);
function itemRolls(x, s) {
  const parts = [];
  const values = x.en.map((line, i) => {
    let j = 0;
    return line
      .replace(/\(([+-]?\d+(?:\.\d+)?)[—–-]([+-]?\d+(?:\.\d+)?)\)/g, (all, a, b) => {
        const k = gearKey(s, i, j++),
          lo = Math.min(+a, +b),
          hi = Math.max(+a, +b);
        // The game writes the best value last, also when less is better. Start there.
        const val = bound(build.rolls?.[k] ?? +b, lo, hi);
        parts.push({ i, k, lo, hi, val, best: +b, worst: +a });
        return String(val);
      })
      .replace('+-', '-');
  });
  return { values, parts };
}
// What a character has before items and passives, from Path of Building: 12 life, 4 mana and 6 accuracy
// per level, and the attributes of the class.
const classAttributes = {
  ...{ Warrior: [15, 7, 7], Duelist: [11, 11, 7], Mercenary: [11, 11, 7], Ranger: [7, 15, 7], Huntress: [7, 15, 7] },
  ...{ Druid: [11, 7, 11], Witch: [7, 7, 15], Sorceress: [7, 7, 15], Monk: [7, 11, 11], Shadow: [7, 11, 11] },
};
const startLevel = 90;
const fullQuality = 20;
const levelOf = (plan = build) => bound(Math.round(plan.level ?? startLevel), 1, 100);
// Rewards of the campaign by the level of their zones. Each of the twelve quests gives two points.
const campaignSpirit = (level) => (level >= 58 ? 100 : level >= 40 ? 60 : level >= 11 ? 30 : 0);
const questPoints = (level) =>
  2 * [10, 12, 21, 28, 34, 44, 47, 51, 56, 59, 63, 64].filter((zone) => level >= zone).length;
const passivePoints = (level) => level - 1 + questPoints(level);
function baseStats(plan = build) {
  const level = levelOf(plan),
    [str, dex, int] = classAttributes[plan.passives?.cls] || [0, 0, 0];
  const stats = { str, dex, int, life: 16 + 12 * level, mana: 30 + 4 * level, acc: 6 * (level - 1), Evasion: 7 };
  return { ...stats, spirit: campaignSpirit(level) };
}
// Totals without a label of their own. Everything starts at zero.
const gearStats = ['spirit', 'damage', 'physical', 'elemental', 'chaosDmg', 'fireDmg', 'coldDmg', 'lightningDmg'];
gearStats.push('spell', 'melee', 'attackDmg', 'crit', 'critDmg', 'area');
const secondaryStats = {
  blockFinal: ['Bloqueio %', 'Block %'],
  blockInc: ['Aumento de bloqueio %', 'Block increase %'],
  blockMax: ['Bônus ao bloqueio máximo %', 'Max block bonus %'],
  deflection: ['Deflexão', 'Deflection'],
  elementArmour: ['Armadura contra elementos %', 'Armour vs elements %'],
  esDelay: ['Atraso da recarga do escudo (s)', 'ES recharge delay (s)'],
  fasterES: ['Início de recarga mais rápido %', 'Faster recharge %'],
  lifeRecoup: ['Dano recuperado como vida %', 'Life recoup %'],
  regenRate: ['Taxa de regeneração de vida %', 'Life regeneration rate %'],
  lifeLeeched: ['Quantidade de vida roubada %', 'Life leeched amount %'],
  lifeCharges: ['Cargas do frasco de vida %', 'Life flask charges %'],
  manaCharges: ['Cargas do frasco de mana %', 'Mana flask charges %'],
  manaFlask: ['Recuperação de mana por frascos %', 'Mana flask recovery %'],
  lifeFlask: ['Recuperação de vida por frascos %', 'Life flask recovery %'],
  stunInc: ['Aumento do limite de atordoamento %', 'Stun threshold increase %'],
  stunBuild: ['Acúmulo de atordoamento %', 'Stun buildup %'],
  freezeBuild: ['Acúmulo de congelamento %', 'Freeze buildup %'],
  flammability: ['Inflamabilidade %', 'Flammability magnitude %'],
  shockChance: ['Aumento da chance de choque %', 'Shock chance increase %'],
  shockMag: ['Intensidade de choque %', 'Shock magnitude %'],
  ailChance: ['Aumento da chance de afecções %', 'Ailment chance increase %'],
  ailThreshold: ['Limite de afecções elementais %', 'Elemental ailment threshold %'],
  ailMag: ['Intensidade de afecções danosas %', 'Damaging ailment magnitude %'],
  nonDmgMag: ['Intensidade de afecções não danosas %', 'Non-damaging ailment magnitude %'],
  blindEffect: ['Efeito de cegueira %', 'Blind effect %'],
  slowDebuff: ['Potência de desaceleração %', 'Slowing potency on you %'],
  presenceArea: ['Área de presença %', 'Presence area %'],
  movingPenalty: ['Penalidade de movimento %', 'Movement penalty %'],
  armourBreak: ['Quebra de armadura %', 'Armour break %'],
  attackArea: ['Dano de ataque em área %', 'Area attack damage %'],
  igniteMag: ['Intensidade de incêndio %', 'Ignite magnitude %'],
  bleedingMag: ['Intensidade de sangramento %', 'Bleeding magnitude %'],
  poisonMag: ['Intensidade de veneno %', 'Poison magnitude %'],
};
const metricLabels = {
  ...Object.fromEntries(
    Object.entries(secondaryStats).map(([k, v]) => [
      k,
      v[typeof uiLanguage !== 'undefined' && uiLanguage === 'pt' ? 0 : 1],
    ]),
  ),
  Armour: 'Armadura',
  Evasion: 'Evasão',
  EnergyShield: 'Escudo de energia',
  Ward: 'Salvaguarda rúnica',
  BlockChance: 'Bloqueio local %',
  life: 'Vida',
  mana: 'Mana',
  str: 'Força',
  dex: 'Destreza',
  int: 'Inteligência',
  fire: 'Resistência a fogo %',
  cold: 'Resistência a frio %',
  lightning: 'Resistência elétrica %',
  chaos: 'Resistência a caos %',
  maxFire: 'Resistência máxima a fogo · bônus %',
  maxCold: 'Resistência máxima a frio · bônus %',
  maxLightning: 'Resistência máxima elétrica · bônus %',
  maxChaos: 'Resistência máxima a caos · bônus %',
  attack: 'Veloc. de ataque %',
  cast: 'Veloc. de conjuração %',
  move: 'Movimento %',
  cooldown: 'Recarga %',
  lifeLeech: 'Roubo de vida · ataque físico %',
  spellLeech: 'Roubo de vida · magia %',
  manaLeech: 'Roubo de mana · ataque físico %',
  lifeRegen: 'Regeneração de vida /s',
  manaRegen: 'Regeneração de mana %',
  eff: 'Eficiência de reserva %',
  acc: 'Precisão',
  stun: 'Limite de atordoamento',
  rarity: 'Raridade %',
  crit: 'Chance de crítico aumentada %',
  critDmg: 'Bônus de crítico aumentado %',
  damage: 'Dano %',
  spell: 'Dano de magia %',
  melee: 'Dano corpo a corpo %',
  attackDmg: 'Dano de ataques %',
  physical: 'Dano físico %',
  elemental: 'Dano elemental %',
  fireDmg: 'Dano de fogo %',
  coldDmg: 'Dano de frio %',
  lightningDmg: 'Dano elétrico %',
  chaosDmg: 'Dano de caos %',
  minion: 'Dano de lacaio %',
  area: 'Área de efeito %',
  allyLife: 'Vida de aliados /s · presença',
  allyMana: 'Mana de aliados /s · presença',
  onKill: 'Vida ao matar',
  manaKill: 'Mana ao matar',
  light: 'Raio de luz %',
  charges: 'Cargas de frasco %',
  esRate: 'Recarga do escudo %',
  hpMult: 'Vida aumentada %',
  mpMult: 'Mana aumentado %',
  lifePct: 'Regeneração de vida %/s',
  buffEff: 'Eficiência de bônus %',
};
const defKeys = ['Armour', 'Evasion', 'EnergyShield', 'Ward'],
  elements = ['Physical', 'Cold', 'Fire', 'Lightning', 'Chaos'];
const weaponDamage = {
  Physical: 'Físico|Physical|Físico|Physique|Physisch',
  Cold: 'Frio|Cold|Frío|Froid|Kälte',
  Fire: 'Fogo|Fire|Fuego|Feu|Feuer',
  Lightning: 'Elétrico|Lightning|Eléctrico|Foudre|Blitz',
  Chaos: 'Caos|Chaos|Caos|Chaos|Chaos',
};
const weaponWords = {
  rate: 'ataques/s|attacks/s|ataques/s|attaques/s|Angriffe/s',
  crit: 'crítico|critical|crítico|critique|kritisch',
};
// The defences named in a line such as "Armour, Evasion and Energy Shield".
const defenceNames = {
  ...{ armour: 'Armour', evasion: 'Evasion', 'evasion rating': 'Evasion', 'energy shield': 'EnergyShield' },
  'runic ward': 'Ward',
};
function defencesIn(text) {
  const names = text.split(/, | and /).map((name) => defenceNames[name]);
  return names.every(Boolean) ? names : null;
}
const rates = {
  'attack speed': 'attack',
  'cast speed': 'cast',
  'movement speed': 'move',
  'mana regeneration rate': 'manaRegen',
  'cooldown recovery rate': 'cooldown',
  'rarity of items found': 'rarity',
  'critical hit chance': 'crit',
  'critical damage bonus': 'critDmg',
  'spell damage': 'spell',
  'elemental damage': 'elemental',
  'physical damage': 'physical',
  'melee damage': 'melee',
  'attack damage': 'attackDmg',
  damage: 'damage',
  'fire damage': 'fireDmg',
  'cold damage': 'coldDmg',
  'lightning damage': 'lightningDmg',
  'chaos damage': 'chaosDmg',
  'area of effect': 'area',
  'accuracy rating': 'accInc',
  'maximum life': 'hpMult',
  'maximum mana': 'mpMult',
  'spirit reservation efficiency of skills': 'eff',
  'light radius': 'light',
  'flask charges gained': 'charges',
  'energy shield recharge rate': 'esRate',
};
function gearTotals(passiveDraft) {
  const t = Object.fromEntries(Object.keys(metricLabels).map((k) => [k, 0]));
  Object.assign(t, {
    spirit: 0,
    spiritInc: 0,
    resMore: 1,
    spellMore: 1,
    accInc: 0,
    allyLifePct: 0,
    allyManaPct: 0,
    levels: [],
    items: [],
    weapons: [],
    baseCrit: 0,
    bonusCrit: 0,
    damageRules: [],
    keystones: new Set(),
    waiting: [],
    unmodeled: [],
    perRage: [],
    scoped: [],
    mores: [],
    counted: [],
    conditions: new Map(),
    counts: new Map(),
    tallies: new Map(),
    fromPlace: [],
    bonusPlace: [],
    flatSpell: {},
    flat: {},
    noSpirit: false,
    buffByLife: 0,
  });
  for (const k of gearStats) t[k] = 0;
  for (const [k, n] of Object.entries(baseStats())) t[k] = (t[k] || 0) + n;
  const inc = { Armour: 0, Evasion: 0, EnergyShield: 0, Ward: 0 };
  if (typeof passiveData !== 'undefined' && passiveData && (passiveDraft || build.passives)) {
    const plan = passiveDraft ?? checkedPassives(build.passives);
    if (plan) applyPassives(t, inc, setView(plan, build.weaponSets?.active || 1));
  }
  for (const [slot, id] of Object.entries(build.gear)) {
    const x = byId.get(id);
    if (!x) continue;
    const forged = typeof forgeOf === 'function' ? forgeOf(x, slot) : null;
    const base = forged ? forged.stats : baseOf(x),
      w = !!base.AttackRateBase,
      def = defKeys.some((k) => base[k]),
      c = !!base.spirit;
    const rolled = itemRolls(x, slot);
    if (forged) {
      const { gone } = forgeLines(x, forged);
      for (const i of gone) rolled.values[i] = '';
      rolled.parts = rolled.parts.filter((part) => !gone.has(part.i));
    }
    // Some passives raise everything that one kind of item gives.
    const raised = t.bonusPlace.filter((r) => r.place === x.t).reduce((sum, r) => sum + r.value, 0),
      parts = rolled.parts,
      added = typeof extraRows === 'function' ? extraRows(x, slot) : [],
      values = raised ? rolled.values.map((text) => text.replace(/\d+(?:\.\d+)?/g, (n) => scaled(+n, 1 + raised / 100))) : rolled.values,
      labels = [...displayMods(x), ...added.map((line) => line.local)],
      inactive = /^(charm|life|mana|other)/.test(slot);
    values.push(...added.map((line) => line.en));
    const local = { ...base },
      sc = {
        Armour: 0,
        Evasion: 0,
        EnergyShield: 0,
        Ward: 0,
        BlockChance: 0,
        spirit: 0,
        physical: 0,
        attack: 0,
        crit: 0,
      };
    const row = { slot, x, values, labels, parts, local, base, off: [], tallied: [], summary: [], inactive, spirit: 0, w, def };
    t.items.push(row);
    if (inactive) {
      row.off = values.map((v, i) => i);
      continue;
    }
    const quality = bound(build.quality?.[slotKey(slot) + '.' + id] ?? x.plan?.quality ?? fullQuality, 0, 40);
    row.quality = quality;
    function parse(str) {
      const a = flat(str),
        n = +(a.match(/[+-]?\d+(?:\.\d+)?/)?.[0] || 0);
      let m;
      const k = a.replace(/^[+-]?[\d.]+%? (?:to )?/, '');
      const rule = itemDamageRule(a);
      if (rule) {
        t.damageRules.push({ ...rule, source: x.n, text: str });
        return true;
      }
      if (a === 'no physical damage' && w) {
        local.noPhysical = true;
        return true;
      }
      if (k === 'critical damage bonus' && /^[+-]/.test(a)) {
        t.bonusCrit += n;
        return true;
      }
      if (k === 'critical hit chance' && !w && /^[+-]/.test(a)) {
        t.baseCrit += n;
        return true;
      }
      if (/^grants skill:/.test(a)) return x.keys.length > 0;
      if (a === 'you have no spirit') {
        t.noSpirit = true;
        return true;
      }
      if (a === 'has no spirit' && c) {
        local.spirit = 0;
        return true;
      }
      if (k === 'spirit') {
        if (c) local.spirit += n;
        else row.spirit += n;
        return true;
      }
      if (k === 'increased spirit' || k === 'reduced spirit') {
        let v = k.startsWith('reduced') ? -n : n;
        if (c) sc.spirit += v;
        else t.spiritInc += v;
        return true;
      }
      if (/^skills reserve [\d.]+% less spirit$/.test(a)) {
        t.resMore *= 1 - n / 100;
        return true;
      }
      if (k === 'increased spirit reservation efficiency of buff skills per 100 maximum life') {
        t.buffByLife += n;
        return true;
      }
      if ((m = a.match(/^\+?(\d+) to level of all (.*?)\s*skills$/))) {
        t.levels.push([m[2].trim(), n]);
        return true;
      }
      if (k === 'more spell damage') {
        t.spellMore *= 1 + n / 100;
        return true;
      }
      if (k === 'less spell damage') {
        t.spellMore *= 1 - n / 100;
        return true;
      }
      if (/^minions deal [\d.]+% increased damage$/.test(a)) {
        t.minion += n;
        return true;
      }
      if (/^leech(?:es)? [\d.]+% of physical (?:attack )?damage as (life|mana)$/.test(a)) {
        const prop = a.endsWith('life') ? 'lifeLeech' : 'manaLeech';
        if (w && a.startsWith('leeches')) local[prop] = (local[prop] || 0) + n;
        else t[prop] += n;
        return true;
      }
      if (k === 'of spell damage leeched as life') {
        t.spellLeech += n;
        return true;
      }
      if (/^allies in your presence regenerate [\d.]+ life per second$/.test(a)) {
        t.allyLife += n;
        return true;
      }
      if (
        /^allies in your presence regenerate (life|mana) equal to [\d.]+% of your maximum \1 per second$/.test(
          a,
        )
      ) {
        t[a.includes('life') ? 'allyLifePct' : 'allyManaPct'] += n;
        return true;
      }
      if (/^gain [\d.]+ (life|mana) per enemy killed$/.test(a)) {
        t[a.includes('life') ? 'onKill' : 'manaKill'] += n;
        return true;
      }
      if (k === 'life regeneration per second') {
        t.lifeRegen += n;
        return true;
      }
      if (/^regenerate [\d.]+% of maximum life per second$/.test(a)) {
        t.lifePct += n;
        return true;
      }
      if (
        (m = a.match(
          /^adds (\d+(?:\.\d+)?) to (\d+(?:\.\d+)?) (physical|cold|fire|lightning|chaos) damage( to attacks)?$/,
        ))
      ) {
        if (!w && !m[4]) return false;
        const o = m[4] ? t.flat : local,
          key = m[3][0].toUpperCase() + m[3].slice(1);
        o[key + 'Min'] = (o[key + 'Min'] || 0) + Number(m[1]);
        o[key + 'Max'] = (o[key + 'Max'] || 0) + Number(m[2]);
        return true;
      }
      if (!/^[+-]?[\d.]+/.test(a)) return false;
      if (
        /^(?:strength|intelligence|dexterity)(?: and (?:strength|intelligence|dexterity))?$/.test(k) ||
        k === 'all attributes'
      ) {
        for (let att of ['str', 'int', 'dex']) if (k.includes(att) || k === 'all attributes') t[att] += n;
        return true;
      }
      if (k === 'all elemental resistances') {
        for (let el of ['fire', 'cold', 'lightning']) t[el] += n;
        return true;
      }
      if (/^(fire|lightning|cold|chaos) resistance$/.test(k)) {
        t[k.split(' ')[0]] += n;
        return true;
      }
      const fixed = {
        'maximum life': 'life',
        'maximum mana': 'mana',
        'accuracy rating': 'acc',
        'stun threshold': 'stun',
      }[k];
      if (fixed) {
        t[fixed] += n;
        return true;
      }
      if (k === 'critical hit chance' && w) {
        local.CritChanceBase += n;
        return true;
      }
      const flatDefence = defenceNames[k.replace(/^maximum /, '')];
      if (flatDefence) {
        const name = flatDefence,
          o = def ? local : t;
        o[name] = (o[name] || 0) + n;
        return true;
      }
      if (!/^(increased|reduced) /.test(k)) return false;
      const desc = k.replace(/^\w+ /, ''),
        v = k.startsWith('reduced') ? -n : n;
      // "Global" and "maximum" mark the lines that reach the other pieces too.
      const named = defencesIn(desc.replace(/^(?:global|maximum) /, ''));
      if (named) {
        const o = def && !/^(?:global|maximum) /.test(desc) ? sc : inc;
        for (const name of named) o[name] += v;
        return true;
      }
      if (desc === 'block chance' && local.BlockChance) {
        sc.BlockChance += v;
        return true;
      }
      const code = rates[desc];
      if (!code) return false;
      const o = w && ['physical', 'attack', 'crit'].includes(code) ? sc : t;
      o[code] += v;
      return true;
    }
    values.forEach((v, i) => {
      if (!v || parse(v) || equipmentEffects(t, inc, x, v) || silentLines.test(flat(v))) return;
      if (tally(t, v, labels[i] || v)) row.tallied.push(i);
      else row.off.push(i);
    });
    if (c) {
      row.spirit = Math.max(0, Math.round(local.spirit * (1 + sc.spirit / 100) + 1e-7));
      row.summary.push(
        (local.spirit || 0) + ' base × ' + fmtNum(1 + sc.spirit / 100) + ' → ' + row.spirit + ' espírito',
      );
    } else if (row.spirit) row.summary.push('+' + row.spirit + ' espírito');
    t.spirit += row.spirit;
    for (let k of [...defKeys, 'BlockChance'])
      if (local[k]) {
        const val = Math.round(
          local[k] * (1 + sc[k] / 100) * (1 + (k === 'BlockChance' ? 0 : quality) / 100),
        );
        (row.defences ??= {})[k] = val;
        row.summary.push(localeText(metricLabels[k]) + ' ' + val);
        t[k] += val;
      }
    if (w) {
      if (local.noPhysical) local.PhysicalMin = local.PhysicalMax = 0;
      local.rate = Math.round(local.AttackRateBase * (1 + sc.attack / 100) * 100) / 100;
      local.crit = local.CritChanceBase * (1 + sc.crit / 100);
      row.summary.push(
        fmtNum(local.rate) + ' ' + wording(weaponWords.rate),
        fmtNum(local.crit) + '% ' + wording(weaponWords.crit),
      );
      for (let el of elements)
        if (local[el + 'Max']) {
          if (el === 'Physical')
            for (let end of ['Min', 'Max'])
              local[el + end] = Math.round(local[el + end] * (1 + sc.physical / 100) * (1 + quality / 100));
          row.summary.push(
            wording(weaponDamage[el]) +
              ' ' +
              local[el + 'Min'] +
              '–' +
              local[el + 'Max'],
          );
        }
      for (let [key, l] of [
        ['lifeLeech', 'vida'],
        ['manaLeech', 'mana'],
      ])
        if (local[key]) row.summary.push('Roubo de ' + l + ' local ' + local[key] + '%');
      t.weapons.push(row);
    }
  }
  for (const { place, names, value } of t.fromPlace)
    for (const row of t.items)
      if (new RegExp(place).test(row.x.t)) for (const name of names) t[name] += ((row.defences?.[name] || 0) * value) / 100;
  if (typeof applyBuffs === 'function') applyBuffs(t, inc);
  applyCombatGear(t, inc);
  t.spiritBase = t.spirit;
  t.spirit = t.noSpirit ? 0 : Math.max(0, Math.round(t.spirit * (1 + t.spiritInc / 100)));
  const lifeBeforeCI = Math.round(
    (t.life + (t.halfStrLife ? 1 : 2) * t.str) * (1 + t.hpMult / 100) * (1 + (t.moreMaxLife || 0) / 100) * moreOf(t, 'hpMult'),
  );
  t.life = t.oneLife ? 1 : lifeBeforeCI;
  t.mana = t.noMana ? 0 : Math.round((t.mana + 2 * t.int) * (1 + t.mpMult / 100) * moreOf(t, 'mpMult'));
  t.EnergyShield += (lifeBeforeCI * (t.esFromLife || 0) + t.mana * (t.esFromMana || 0)) / 100;
  t.allyLife += (t.life * t.allyLifePct) / 100;
  t.allyMana += (t.mana * t.allyManaPct) / 100;
  t.lifeRegen += (t.life * t.lifePct) / 100;
  t.accBase = t.acc + 6 * t.dex;
  t.acc = Math.round((t.doubleAcc ? 2 : 1) * t.accBase * (1 + t.accInc / 100));
  t.buffEff = t.buffByLife * Math.floor(t.life / 100);
  for (let k of defKeys) t[k] = Math.round(t[k] * (1 + inc[k] / 100) * moreOf(t, 'inc' + k));
  t.blockFinal = Math.min(
    t.blockSet || Math.min(90, 50 + t.blockMax),
    Math.round(t.BlockChance * (1 + t.blockInc / 100)),
  );
  t.esDelay = t.EnergyShield && !t.noRecharge ? 4 / (1 + t.fasterES / 100) : 0;
  t.stun = Math.round(
    (lifeBeforeCI + t.stun + Math.floor((t.EnergyShield * (t.esStun || 0)) / 100)) * (1 + t.stunInc / 100),
  );
  t.deflection = Math.floor((t.Evasion * (t.deflectFromEvasion || 0) * (1 + (t.deflectInc || 0) / 100)) / 100);
  applyCounted(t, inc, true);
  t.lifeRegen *= 1 + t.regenRate / 100;
  for (let row of t.weapons) {
    for (let k of ['lifeLeech', 'manaLeech']) row[k] = t[k] + (row.local[k] || 0);
  }
  return t;
}
