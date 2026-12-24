'use strict';
// Snapshot of Path of Building Community PoE2 v0.28.0, Data/Misc.lua (floored
// ally damage), Data/Minions.lua and the basic actions in Data/Skills/minion.lua.
// See CalcActiveSkill, CalcTools and CalcPerform. No command or death explosions.
const allyDamage = [
  3, 4, 5, 7, 8, 10, 12, 14, 16, 18, 21, 23, 26, 29, 32, 35, 38, 42, 46, 50, 54, 59, 64, 69, 74, 80, 86, 92,
  99, 106, 114, 122, 130, 139, 149, 158, 169, 180, 191, 204, 216, 230, 244, 259, 275, 291, 309, 327, 346, 367,
  388, 411, 434, 459, 485, 512, 541, 571, 603, 636, 671, 707, 746, 786, 828, 873, 919, 968, 1019, 1073, 1130,
  1189, 1251, 1315, 1384, 1455, 1530, 1608, 1690, 1776, 1866, 1960, 2059, 2163, 2271, 2385, 2503, 2628, 2758,
  2895, 3037, 3187, 3343, 3507, 3678, 3857, 4045, 4241, 4447, 4661,
];
const summonActions = {
  Skeletal_Warrior: [0.7, 1, 'melee'],
  Skeletal_Brute: [2.4, 1.75, 'melee'],
  Skeletal_Reaver: [0.46, 0.83, 'melee'],
  Skeletal_Sniper: [1.15, 1.5, 'projectile'],
  Skeletal_Arsonist: [0.7, 1, 'projectile aoe', 70],
  Raging_Spirits: [0.7, 1, 'melee', 70],
  Raise_Zombie: [0.75, 1.25, 'melee'],
  Skeletal_Storm_Mage: [1.2, 1.25, 'spell chaining lightning', 0, 'Lightning', 0.038, 0.1, 1.9, 9],
  Skeletal_Frost_Mage: [1.05, 1.25, 'spell projectile cold', 0, 'Cold', 0.0345, 0.8, 1.2, 11],
};
const directTotems = new Set([
  'Shockwave_Totem',
  'Siege_Ballista',
  'Artillery_Ballista',
  'Dark_Effigy',
  'Burning_Effigy',
]);
function basicMinion(ctx) {
  const { g, head, b, gear, cfg, pet, count } = ctx;
  const level = Number(b[head.indexOf('Minion Level')]);
  const action = summonActions[g.u];
  if (!action || !level || !allyDamage[level - 1]) return;
  const [mult, time, traits, conversion, element, growth, lo, hi, crit] = action;
  const tags = traits.split(' '),
    spell = !!element;
  const tagged = (k) => tags.includes(k) || k === (spell ? 'spell' : 'attack');
  const local = { rate: 1 / time, crit: 5 };
  const damage = allyDamage[level - 1] * mult,
    spread = g.u === 'Raging_Spirits' ? 0.2 : 0.3;
  local.PhysicalMin = Math.floor(damage * (1 - spread));
  local.PhysicalMax = Math.floor(damage * (1 + spread));
  const base = damageSet();
  if (spell) {
    const factor = 3.885209 * mult * (1 + 0.25 * (level - 1)) * Math.pow(1 + growth, level - 1);
    base[element] = [Math.round(factor * lo), Math.round(factor * hi)];
  }
  const weapon = { x: { n: g.n }, local };
  const actorGear = {
    damage: 0,
    attackDmg: 0,
    melee: 0,
    spell: 0,
    spellMore: 1,
    elemental: 0,
    physical: 0,
    fireDmg: 0,
    coldDmg: 0,
    lightningDmg: 0,
    chaosDmg: 0,
    crit: 0,
    critDmg: gear.petCrit || 0,
    bonusCrit: 0,
    baseCrit: 0,
    flat: {},
    minionWeapon: weapon,
    damageRules: [],
    weapons: spell ? [] : [weapon],
  };
  const units = ctx.summon ? count : Math.min(10, cfg.units || 1);
  const rules = [...ctx.rules, { kind: 'all', value: (pet - 1) * 100 }];
  const body = {
    ...ctx,
    actor: 'pet',
    units,
    actorLevel: level,
    actorPart: spell ? { base } : { coef: 1 },
    conversion,
    tagged,
    isAttack: !spell,
    isSpell: spell,
    isPet: false,
    gear: actorGear,
    cfg: { ...cfg, accuracy: 100, hitPart: 0 },
    z: { lines: [] },
    head: [],
    b: [],
    rules,
    asp: 100,
    time,
    cd: ctx.forceCD || 0,
    spellCrit: crit || 0,
  };
  return damageModel(body);
}
function actorDamage(ctx) {
  if (ctx.isPet) {
    const minion = basicMinion(ctx);
    if (minion) return minion;
  }
  if (ctx.tagged('totem') && directTotems.has(ctx.g.u)) {
    const gear = { ...ctx.gear, damage: ctx.gear.damage + (ctx.gear.totemDamage || 0) };
    return damageModel({ ...ctx, gear, actor: 'totem', units: ctx.cfg.units || 1 });
  }
  return damageModel(ctx);
}
// Shield skills take only the equipped shield's local, quality-adjusted defences.
// Global character armour, main-hand speed and main-hand weapon damage do not enter.
const shieldActions = new Set([
  'Shield_Charge',
  'Shield_Wall',
  'Resonating_Shield',
  'Magma_Barrier',
  'Fortifying_Cry',
  'Soaring_Midnight',
]);
function shieldParts(z, head, b) {
  const sections = [
    ...new Set(
      z.lines
        .filter((l) => l[0] === 'm' && flat(l[1]).includes('base com a mao secundaria'))
        .map((l) => l[2]),
    ),
  ];
  const factors = b.filter((v, i) => /^\d+(?:\.\d+)?%$/.test(v) && flat(head[i]) !== 'dano base');
  return sections.map((name, i) => ({ name, coef: parseFloat(factors[i]) / 100 })).filter((p) => p.coef > 0);
}
function shieldSource(ctx, idx, active) {
  const row = ctx.gear.items.find((r) => r.slot === 'off' && /Escudos|Tarjas/.test(r.x.t));
  const fire = ctx.g.u === 'Magma_Barrier';
  const armour = row?.defences?.Armour || 0,
    evasion = row?.defences?.Evasion || 0;
  if (!row || (!armour && !(fire && evasion))) return;
  const column = (match) => ctx.head.map((h, i) => (match.test(flat(h)) ? ctx.b[i] : null)).filter(Boolean);
  const values = column(/base com a mao secundaria/);
  const base = (values[idx] || values[0])?.split(',').map(Number);
  if (!base || base.length !== 2 || !base.every(Number.isFinite)) return;
  const range = column(/adicionado por 15 de armadura no escudo/)
    [idx]?.split(',')
    .map(Number);
  const local = {};
  const time = Number(active.find((s) => s.startsWith('tempo de ataque:'))?.match(/[\d.]+/)?.[0]);
  local.rate = time ? 1 / time : 1;
  local.crit = Number(
    active.find((s) => s.startsWith('chance de golpe critico:'))?.match(/[\d.]+/)?.[0] || 5,
  );
  for (const [j, key] of ['Min', 'Max'].entries()) {
    const amount =
      range?.[j] ??
      (ctx.g.u === 'Shield_Charge' ? (idx ? 0 : 3) : 5) + (ctx.g.u === 'Shield_Charge' && idx ? 0 : j * 2);
    local[(fire ? 'Fire' : 'Physical') + key] =
      base[j] + amount * (Math.floor(armour / 15) + (fire ? Math.floor(evasion / 15) : 0));
  }
  return { local, x: row.x, armour, evasion };
}
