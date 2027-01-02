'use strict';
// Direct hit model. The five arrays use the same element names as the weapon data.
// Rules only accept whole lines: a conditional modifier must never become unconditional.
const hitElements = ['Cold', 'Fire', 'Lightning'];
const damageNames = {
  fisico: 'Physical',
  frio: 'Cold',
  fogo: 'Fire',
  eletrico: 'Lightning',
  caos: 'Chaos',
  elemental: 'Elemental',
};
const typeOfDamage = (name) => damageNames[name] || (name ? name[0].toUpperCase() + name.slice(1) : 'All');
const matchesDamage = (type, element) =>
  type === 'All' || type === element || (type === 'Elemental' && hitElements.includes(element));
const damageSet = () => Object.fromEntries(elements.map((el) => [el, [0, 0]]));
function itemDamageRule(t) {
  let m;
  if (
    (m = t.match(
      /^(attacks |spells )?gain ([\d.]+)% of (?:(physical|cold|fire|lightning|chaos|elemental) )?damage as extra (physical|cold|fire|lightning|chaos) damage$/,
    ))
  )
    return {
      kind: 'gain',
      from: typeOfDamage(m[3]),
      to: typeOfDamage(m[4]),
      value: +m[2],
      scope: m[1]?.trim(),
    };
  if (
    (m = t.match(
      /^([\d.]+)% of (physical|cold|fire|lightning|chaos|elemental) damage converted to (physical|cold|fire|lightning|chaos) damage$/,
    ))
  )
    return { kind: 'convert', from: typeOfDamage(m[2]), to: typeOfDamage(m[3]), value: +m[1] };
  if ((m = t.match(/^sword skills convert (\d+)% of physical damage to chaos damage$/)))
    return { kind: 'convert', from: 'Physical', to: 'Chaos', value: +m[1], scope: 'sword' };
  if ((m = t.match(/^deal no (physical|elemental|chaos|fire|cold|lightning) damage$/)))
    return { kind: 'deny', type: typeOfDamage(m[1]) };
}
function supportDamageRule(s, t, n) {
  let m;
  if (
    t === 'habilidades reforcadas nao podem infligir afeccoes elementais' ||
    t === 'habilidades reforcadas nao podem incendiar'
  )
    return { kind: 'ailOff', ail: 'ignite' };
  if (t === 'habilidades reforcadas nao podem infligir sangramento')
    return { kind: 'ailOff', ail: 'bleeding' };
  if (/^habilidades reforcadas tem [0-9]+% de chance de envenenar ao atingir$/.test(t))
    return { kind: 'ailChance', ail: 'poison', value: n };
  if (/^habilidades reforcadas tem [0-9]+% de chance de infligir sangramentos$/.test(t))
    return { kind: 'ailChance', ail: 'bleeding', value: n };
  if (/^[+][0-9]+% de intensidade do (veneno|sangramento) infligido com habilidades reforcadas$/.test(t))
    return { kind: 'ailMag', ail: t.includes('veneno') ? 'poison' : 'bleeding', value: n };
  if (/^[+][0-9]+% de intensidade das afeccoes danosas infligidas com habilidades reforcadas$/.test(t))
    return { kind: 'ailMag', ail: 'all', value: n };
  if (s.u === 'Fire_Penetration_II' && t.includes('ignoram a resistencia')) return { kind: 'ignoreFire' };
  if (s.u === 'Elemental_Penetration' && t.includes('resistencias elementais'))
    return { kind: 'penetrate', value: n };
  if (
    (m = t.match(
      /^habilidades reforcadas ganham [\d.]+% (?:do|de) dano(?: (?:de )?(fisico|frio|fogo|eletrico|caos|elemental))? como dano (?:de )?(fisico|frio|fogo|eletrico|caos) adicional$/,
    ))
  )
    return { kind: 'gain', from: typeOfDamage(m[1]), to: typeOfDamage(m[2]), value: n };
  if (
    (m = t.match(
      /^habilidades reforcadas nao causam dano (?:de )?(fisico|caos|frio|eletrico|fogo|elemental|projetil|corpo a corpo)$/,
    ))
  )
    return { kind: 'deny', type: typeOfDamage(m[1]) };
  if ((m = t.match(/^(?:habilidades|magias) reforcadas causam [+-][\d.]+% de dano(?: (.*))?$/))) {
    const scope = m[1] || '';
    const names = {
      '': 'all',
      'com ataques': 'hit',
      'de area': 'area',
      'de projetil': 'projectile',
      'de armadilha': 'trap',
      'fisico corpo a corpo': 'meleePhysical',
      'de ataque fisico maximo': 'maxPhysical',
      'de ataque elemental': 'elementalAttack',
      'degenerativo nao relacionado a afeccoes': 'dot',
    };
    if (Object.hasOwn(names, scope)) return { kind: names[scope], value: n };
    const type = damageNames[scope.replace(/^de /, '')];
    if (type) return { kind: 'typed', type, value: n };
    if (scope === 'de frio e eletrico' || scope === 'de frio e de fogo' || scope === 'de fogo e eletrico')
      return { kind: 'pair', types: scope.match(/frio|fogo|eletrico/g).map(typeOfDamage), value: n };
    const tests = {
      'de caos se consumir um cadaver': 'corpse',
      'de caos por cadaver consumido dessa forma': 'corpses',
      'com ataques contra inimigos em vida baixa': 'enemyLow',
      'com ataques se voce estiver em vida baixa': 'selfLow',
    };
    if (Object.hasOwn(tests, scope)) return { kind: tests[scope], value: n };
  }
  if (/^projeteis de habilidades reforcadas causam [+-]\d+% de dano$/.test(t))
    return { kind: 'projectile', value: n };
  if (/^habilidades reforcadas causam [+-]\d+% de dano, se voce tiver uma (carga|infusao)$/.test(t))
    return { kind: t.endsWith('carga') ? 'charge' : 'infusion', value: n };
  if (
    /^quebra a armadura o equivalente a [\d.]+% do dano de caos causado pelas habilidades reforcadas$/.test(t)
  )
    return { kind: 'break', value: n };
  if (
    ['Profanity', 'Pervasive_Profanity'].includes(s.u) &&
    t.startsWith('quando usadas, as habilidades reforcadas consomem')
  )
    return { kind: 'corpseCost' };
}
// Conversion is simultaneous within each stage. Extra damage always reads the same
// post-conversion snapshot, so equipping two gains never compounds them.
function convertedHit(input, skill, global) {
  const out = damageSet();
  function pass(dist, rules) {
    const next = Object.fromEntries(elements.map((el) => [el, 0]));
    for (const [el, p] of Object.entries(dist)) {
      if (!p) continue;
      const use = rules.filter((r) => matchesDamage(r.from, el));
      const sum = use.reduce((a, r) => a + r.value, 0);
      for (const r of use) next[r.to] += (p * r.value) / Math.max(100, sum);
      next[el] += p * Math.max(0, 1 - sum / 100);
    }
    return next;
  }
  for (const source of elements) {
    const dist = pass(pass({ [source]: 100 }, skill), global);
    let remaining = 100;
    for (const dest of elements)
      if (source !== dest) {
        const part = Math.round(dist[dest]);
        remaining -= part;
        for (const j of [0, 1]) out[dest][j] += (input[source][j] * part) / 100;
      }
    for (const j of [0, 1]) out[source][j] += (input[source][j] * Math.max(0, remaining)) / 100;
  }
  return out;
}
function hitParts(z, head, row, attack) {
  const parts = [];
  const sections = [...new Set(z.lines.filter(([k, , p]) => p && k !== 'q').map((x) => x[2]))];
  if (attack) {
    for (const [i, h] of head.entries()) {
      if (!/^\d+(?:\.\d+)?%$/.test(row[i]) || (!sections.includes(h) && flat(h) !== 'dano base')) continue;
      parts.push({ name: h, coef: parseFloat(row[i]) / 100 });
    }
    if (parts[0]?.name === 'Dano base') {
      if (parts[1]?.coef === parts[0].coef) parts.shift();
      else parts[0].name = sections[0] || '';
    }
    if (!parts.length) {
      for (const [k, s, p] of z.lines) {
        const m = flat(s).match(/^dano de ataque: ([\d.]+)%(?: de base)?$/);
        if (k === 'p' && m) parts.push({ name: p, coef: +m[1] / 100 });
      }
    }
  } else {
    const seen = new Set();
    for (const [kind, text, name] of z.lines) {
      if (
        kind !== 'm' ||
        !/^causa de .+ a .+ de dano (?:de )?(fisico|frio|fogo|eletrico|caos)$/.test(flat(text))
      )
        continue;
      const el = typeOfDamage(flat(text).split(' ').at(-1));
      const candidates = head
        .map((h, i) => [flat(h), i])
        .filter(([h]) => /^causa de § a § de dano /.test(h) && typeOfDamage(h.split(' ').at(-1)) === el);
      const idx = (candidates.find(([, i]) => !seen.has(i)) || candidates[0])?.[1];
      if (idx == null) continue;
      const range = String(row[idx]).split(/,\s+/).map(Number);
      if (range.length !== 2 || !range.every(Number.isFinite)) continue;
      seen.add(idx);
      let part = parts.find((p) => p.name === name);
      if (!part) {
        part = { name, base: damageSet() };
        parts.push(part);
      }
      part.base[el] = range;
    }
  }
  return parts;
}
function skillWeapons(gear, g, tagged) {
  if (gear.minionWeapon) return gear.weapons;
  return gear.weapons.filter((w) => {
    const kind = weaponKind(w.x);
    return tagged('trap')
      ? kind === 'Trap'
      : g.weapons?.length
        ? g.weapons.includes(kind)
        : (w.x.made ? w.x.keys.some((k) => idOf(k) === g.id) : g.kind === 'H' && g.owners?.includes(w.x.id));
  });
}
function damageModel(ctx) {
  const {
    g,
    z,
    cfg,
    gear,
    head,
    b,
    rules,
    tagged,
    isAttack,
    isSpell,
    isPet,
    asp,
    time,
    atRate,
    castRate,
    cd,
    crit,
    critOff,
    critBonus,
    critInc,
  } = ctx;
  const result = {
    rules,
    parts: [],
    lines: [],
    problems: new Map(),
    traces: [],
    types: new Set(),
    conditions: new Set(),
    partial: !!g.stale,
    actor: ctx.actor,
    actorLevel: ctx.actorLevel,
    units: ctx.units || 1,
  };
  const problem = (r, msg) => {
    if (r.id && !result.problems.has(r.id)) result.problems.set(r.id, msg);
  };
  const stop = (reason) => Object.assign(result, { reason });
  if (isPet || (tagged('totem') && !ctx.actor)) return stop('actor');
  if (!isAttack && !isSpell) return stop('other');
  const shield = shieldActions.has(g.u);
  const parts = (result.parts = shield
    ? shieldParts(z, head, b)
    : ctx.actorPart
      ? [ctx.actorPart]
      : hitParts(z, head, b, isAttack));
  const idx = parts[cfg.hitPart] ? cfg.hitPart : 0;
  result.index = idx;
  const part = parts[idx];
  const active = z.lines.filter(([k, , p]) => k !== 'q' && (!p || p === part?.name)).map((l) => flat(l[1]));
  const hitName = flat(part?.name);
  const melee = tagged('melee') && !/projet|disco|feixe|onda de choque/.test(hitName);
  const projectile = tagged('projectile') && !/explos|golpe|impacto/.test(hitName);
  const area = tagged('aoe') && !/^(projetil|golpe|golpes normais|ataque inicial)$/.test(hitName);
  const canDoT = head.findIndex((t) =>
    /^causa § de dano (?:de )?(fisico|frio|fogo|eletrico|caos) por segundo$/.test(flat(t)),
  );
  const spellDot = z.lines.some(([, v]) => flat(v).includes('modificadores de dano magico se aplicam'));
  const dotEl = canDoT >= 0 ? typeOfDamage(flat(head[canDoT]).split(' ').at(-3)) : null;
  const equip = gear.damageRules.filter(
    (r) =>
      !r.scope ||
      (r.scope === 'fireSpell' && isSpell && tagged('fire')) ||
      (r.scope === 'sword' && tagged('sword')) ||
      (r.scope === 'attacks' && isAttack) ||
      (r.scope === 'spells' && isSpell) ||
      (r.scope === 'quickSpells' && isSpell && !tagged('channelling')),
  );
  const all = [...equip, ...rules];
  const denied = (el) =>
    all.some(
      (r) =>
        r.kind === 'deny' &&
        (matchesDamage(r.type, el) ||
          (r.type === 'Projetil' && projectile) ||
          (r.type === 'Corpo a corpo' && melee)),
    );
  const bonuses = (el, dot = false) => {
    const spell = isSpell && (!dot || spellDot);
    // The totals that reach this damage. "More" bonuses use the same list.
    const keys = ['damage', dot ? 'dotDmg' : 'hitsDmg', el === 'Physical' ? 'physical' : el.toLowerCase() + 'Dmg'];
    if (hitElements.includes(el)) keys.push('elemental');
    if (spell) keys.push('spell');
    if (!dot) {
      if (projectile) keys.push('projectileDmg');
      if (area) keys.push('areaDmg', ...(isAttack ? ['attackArea'] : []));
      if (melee) keys.push('melee', ...(el === 'Physical' ? ['meleePhysical'] : []));
      if (isAttack) keys.push('attackDmg');
      if (isAttack && hitElements.includes(el)) keys.push('elementalAttack');
      if (isAttack && el === 'Physical') keys.push('physicalAttack');
    }
    const inc = keys.reduce((sum, key) => sum + (gear[key] || 0), 0);
    let more = (spell ? gear.spellMore : 1) * moreOf(gear, ...keys);
    if (spell) more *= 1 + (gear.rageSpellMore || 0) / 100;
    if (!dot && isAttack) more *= 1 + (gear.rage || 0) / 100;
    if (gear.wildsurge && isSpell && (tagged('storm') || tagged('plant'))) more *= 1.5;
    if (gear.heavyMore) more *= 1 + gear.heavyMore / 100;
    if (gear.heavyMaceMore) more *= 1 + gear.heavyMaceMore / 100;
    if (gear.painMore) more *= 1 + gear.painMore / 100;
    for (const r of rules) {
      let n = r.value;
      switch (r.kind) {
        case 'all':
          break;
        case 'hit':
          if (dot) continue;
          break;
        case 'dot':
          if (!dot) continue;
          break;
        case 'typed':
          if (!matchesDamage(r.type, el)) continue;
          break;
        case 'pair':
          if (!r.types.includes(el)) continue;
          break;
        case 'elementalAttack':
          if (dot || !isAttack || !hitElements.includes(el)) continue;
          break;
        case 'meleePhysical':
          if (dot || !melee || el !== 'Physical') continue;
          break;
        case 'area':
          if (!area || dot) continue;
          break;
        case 'trap':
          if (!tagged('trap')) continue;
          break;
        case 'projectile':
          if (!projectile || dot) continue;
          break;
        case 'corpse':
        case 'corpses':
          if (el !== 'Chaos') continue;
          n *= Math.min(cfg.corpses || 0, r.kind === 'corpse' ? 1 : 10);
          break;
        case 'enemyLow':
        case 'selfLow':
          if (dot || !(cfg[r.kind] || build.combat?.[r.kind])) continue;
          break;
        case 'charge':
        case 'infusion':
          if (!cfg[r.kind]) continue;
          break;
        default:
          continue;
      }
      more *= Math.max(0, 1 + n / 100);
    }
    return { inc, more, factor: Math.max(0, 1 + inc / 100) * more };
  };
  if (dotEl && +b[canDoT] > 0) {
    result.dot = {
      el: dotEl,
      value:
        denied(dotEl) || gear.noDot
          ? 0
          : +b[canDoT] * bonuses(dotEl, true).factor * targetFactor(dotEl, 0, gear, rules, true),
    };
  }
  for (const r of rules) {
    if (['enemyLow', 'selfLow', 'charge', 'infusion', 'corpse', 'corpses'].includes(r.kind))
      result.conditions.add(r.kind === 'corpse' ? 'corpses' : r.kind);
  }
  if (!part && !result.dot) return stop('other');
  const source = shield ? shieldSource(ctx, idx, active) : null;
  if (shield && !source) return stop('needShield');
  if (shield) result.shield = source;
  const weapons = shield ? [source] : skillWeapons(gear, g, tagged);
  if (!shield && !ctx.actor && isAttack && !g.weapons?.length && g.kind === 'G' && !tagged('trap'))
    return stop('other');
  if (isAttack && !weapons.length) return stop(gear.weapons.length ? 'wrong' : 'weapon');
  if (
    isAttack &&
    g.u === 'Cyclone' &&
    weapons.length === 1 &&
    weaponKind(weapons[0].x) === 'One Hand Sword'
  )
    return stop('dual');
  const skillConv = ctx.conversion
    ? [{ kind: 'convert', from: 'Physical', to: 'Fire', value: ctx.conversion }]
    : [];
  let addedTime = 0,
    speed = 1,
    dualMod = 1;
  const dual = isAttack && weapons.length > 1;
  for (const line of active) {
    let m;
    if (
      (m = line.match(
        /^converte ([\d.]+)% do dano (?:de )?(fisico|frio|fogo|eletrico|caos) em dano (?:de )?(fisico|frio|fogo|eletrico|caos)$/,
      ))
    )
      skillConv.push({ from: typeOfDamage(m[2]), to: typeOfDamage(m[3]), value: +m[1] });
    if ((m = line.match(/^tempo de ataque adicionado: ([+-]?[\d.]+) s/))) addedTime = +m[1];
    if ((m = line.match(/^([+-]\d+)% de velocidade de ataque$/))) speed *= 1 + Number(m[1]) / 100;
    if (
      dual &&
      (m = line.match(
        /^ao usar duas armas, ambas as armas atacam com ([+-]\d+)% de (dano|velocidade de ataque)$/,
      ))
    ) {
      if (m[2] === 'dano') dualMod *= 1 + Number(m[1]) / 100;
      else speed *= 1 + Number(m[1]) / 100;
    }
  }
  const weapon = isAttack ? weapons[Number(cfg.hand)] || weapons[0] : null;
  result.dual = dual;
  result.source = weapon?.x.n || g.n;
  const base = part?.base || damageSet();
  if (isAttack) {
    for (const el of elements)
      for (const [j, k] of ['Min', 'Max'].entries()) {
        const key = el + k;
        base[el][j] = ((weapon.local[key] || 0) + (gear.flat[key] || 0)) * part.coef;
      }
  }
  // Added damage only joins spells that deal damage by themselves.
  const spellBase =
    isSpell && !isAttack && !ctx.actor && Object.keys(gear.flatSpell || {}).length
      ? Object.fromEntries(elements.map((el) => [el, ['Min', 'Max'].map((k, j) => base[el][j] + (gear.flatSpell[el + k] || 0))]))
      : base;
  const converted = convertedHit(
    spellBase,
    skillConv,
    equip.filter((r) => r.kind === 'convert'),
  );
  const total = Object.fromEntries(elements.map((el) => [el, [...converted[el]]]));
  result.traces.push(...skillConv, ...equip.filter((r) => r.kind === 'convert' || r.kind === 'deny'));
  for (const r of all.filter((r) => r.kind === 'gain')) {
    const add = [0, 0];
    for (const el of elements)
      if (matchesDamage(r.from, el)) for (const j of [0, 1]) add[j] += (converted[el][j] * r.value) / 100;
    if (!add[1]) problem(r, part ? r.from : 'hitOnly');
    else if (denied(r.to)) problem(r, 'blocked' + r.to);
    for (const j of [0, 1]) total[r.to][j] += add[j];
    result.traces.push({ ...r, add });
  }
  const maxMod = rules
    .filter((r) => r.kind === 'maxPhysical')
    .reduce((prod, r) => prod * (1 + r.value / 100), 1);
  let mean = 0;
  for (const el of elements) {
    if (!total[el][1]) continue;
    const { inc, more, factor } = bonuses(el);
    const range = total[el].map((v, j) =>
      denied(el) ? 0 : Math.round(v * factor * dualMod * (j && el === 'Physical' ? maxMod : 1)),
    );
    if (range[1] > 0) result.types.add(el);
    result.lines.push({
      el,
      base: spellBase[el],
      converted: converted[el],
      total: total[el],
      inc,
      more: more * dualMod,
      range,
      blocked: denied(el),
    });
    mean += (range[0] + range[1]) / 2;
  }
  if (result.dot?.value) result.types.add(dotEl);
  for (const r of rules) {
    const has = (type) => [...result.types].some((el) => matchesDamage(type, el));
    const need = {
      maxPhysical: 'Physical',
      meleePhysical: 'Physical',
      elementalAttack: 'Elemental',
      corpse: 'Chaos',
      corpses: 'Chaos',
      break: 'Chaos',
      typed: r.type,
    }[r.kind];
    if (need && !has(need)) problem(r, denied(need) ? 'blocked' + need : need);
    if (
      (r.kind === 'area' && !area) ||
      (r.kind === 'projectile' && !projectile) ||
      (r.kind === 'meleePhysical' && !melee)
    )
      problem(r, 'part');
    if (r.kind === 'dot' && !result.dot) problem(r, 'dot');
    if (['corpse', 'corpses'].includes(r.kind) && !cfg.corpses) problem(r, 'corpses');
    if (
      ['enemyLow', 'selfLow', 'charge', 'infusion'].includes(r.kind) &&
      !cfg[r.kind] &&
      !(['enemyLow', 'selfLow'].includes(r.kind) && build.combat?.[r.kind])
    )
      problem(r, r.kind);
    if (
      r.kind === 'penetrate' &&
      ![...result.types].some((el) => hitElements.includes(el) && build.combat?.[el] > 0)
    )
      problem(r, 'resWait');
    if (r.kind === 'ignoreFire' && !build.combat?.Fire) problem(r, 'resWait');
  }
  if (!part) return result;
  const accuracy = isAttack ? (cfg.accuracy ?? 100) / 100 : 1;
  const rawCrit = isAttack ? weapon.local.crit : ctx.spellCrit;
  const chance = critOff
    ? 0
    : (bound((rawCrit + gear.baseCrit) * (1 + gear.crit / 100) * crit * moreOf(gear, 'crit'), 0, 100) / 100) * accuracy;
  const bonus = Math.max(
    0,
    (1 + gear.bonusCrit / 100) * (1 + (gear.critDmg + critInc) / 100) * critBonus * moreOf(gear, 'critDmg'),
  );
  result.beforeTarget = mean * (1 + chance * bonus);
  const hit = mitigateHit(result, gear, chance, bonus);
  result.ailments = ctx.actor === 'pet' ? [] : ailmentEstimates(result, gear, tagged, cfg, active, 0);
  const baseTime = isAttack ? (1 / weapon.local.rate + addedTime) / ((asp ?? 100) / 100) : time;
  const actions = baseTime > 0 ? (speed * (isAttack ? atRate : castRate)) / baseTime : 0;
  const rate = cd > 0 ? Math.min(actions, 1 / cd) : actions;
  const variable =
    dual ||
    (shield && g.u !== 'Resonating_Shield') ||
    tagged('trigger') ||
    tagged('ammunition') ||
    tagged('conditional') ||
    idx > 0 ||
    !rate;
  const custom = cfg.frequency > 0;
  const freq = custom ? cfg.frequency : variable ? null : rate;
  const perUnit = freq === null ? null : hit * accuracy * freq;
  const dps = perUnit === null ? null : perUnit * result.units;
  result.perUnit = perUnit;
  const breaks = rules.find((r) => r.kind === 'break');
  if (breaks) {
    const chaos = result.lines.find((l) => l.el === 'Chaos')?.range || [0, 0];
    result.armour =
      (((chaos[0] + chaos[1]) / 2) *
        (1 + chance * bonus) *
        breaks.value *
        (1 + (gear.armourBreak || 0) / 100)) /
      100;
  }
  return Object.assign(result, {
    mean,
    chance,
    bonus,
    hit,
    accuracy,
    actions,
    rate,
    freq,
    custom,
    dps,
    cd,
    addedTime,
    coef: part.coef,
  });
}
