'use strict';
const numberFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const fmtNum = (n) => numberFormat.format(Number(n.toFixed(4)));
function families(s) {
  return s.families?.length
    ? s.families
    : s.lines
        .filter((t) => t[1].startsWith('Categoria:'))
        .flatMap((t) =>
          t[1]
            .slice(10)
            .split(',')
            .map((q) => flat(q)),
        )
        .filter(Boolean);
}
function canLink(g, s, ar = build.supports[g.id] || []) {
  if (ar.includes(s.id)) return '';
  if (!compatible(g, s)) return 'Não compatível';
  if (!accepted(g, cfgOf(g).v).has(s.u))
    return g.target.size ? 'Incompatível com a variante' : 'Sem confirmação';
  if (ar.length >= 5) return '5 encaixes ocupados';
  const fam = families(s);
  let old = ar
    .map((id) => byId.get(id))
    .find((other) => other && families(other).some((k) => fam.includes(k)));
  if (old) return localeText('Mesma categoria de') + ' ' + old.n;
  return '';
}
function accepted(g, v = 0) {
  const z = v ? g.alt[v - 1] : g;
  return z.target || new Set(z.allow);
}
function cfgOf(g) {
  const p = build.tuning?.[g.id] || {},
    v = +p.variant || 0,
    z = g.alt?.[v - 1] || g,
    grant = nativeSkills().get(g.id)?.lev || 0;
  const tiers = z.table.slice(1).map((row) => +row[0]);
  const start = grant || +p.lv || 20;
  return {
    v,
    z,
    grant,
    tiers,
    base: tiers.includes(start) ? start : tiers[0] || grant || 0,
    banners: +p.banners || 1,
  };
}
function statEngine(g, ar = build.supports[g.id] || [], gear = gearTotals()) {
  const { v, z, grant, tiers, base, banners } = cfgOf(g),
    sup = ar.map((id) => byId.get(id)).filter(Boolean);
  const table = z.table,
    head = table[0] || [],
    at = (l) => table.find((r) => +r[0] === l) || [];
  let lifeDrain = 0,
    manaDrain = 0,
    rage = 0,
    bolts = 0,
    chain = 0,
    bleed = 0,
    guard = 0,
    lplus = 0,
    mana = 1,
    reduction = 1,
    res = 1,
    extra = 0,
    lifeCost = false,
    areaInc = 0,
    area = 1,
    duration = 1,
    attackInc = 0,
    attack = 1,
    castInc = 0,
    cast = 1,
    speed = 1,
    cdInc = 0,
    cd = 1,
    forceCD = 0,
    crit = 1,
    critBonus = 1,
    critInc = 0,
    critOff = false,
    proj = 1,
    shots = 0,
    echo = 0,
    pet = 1,
    petIn = 1,
    agi = 0,
    mp = 0,
    hp = 0,
    heal = 0,
    kill = 0,
    acc = 0,
    after = 0,
    glory = 0,
    limit = 0;
  const rest = [],
    rows = [],
    req = { For: 0, Des: 0, Int: 0 },
    rules = [];
  const notes = [],
    apply = (r) => 1 + Number(r) / 100;
  const tags = gemTags(g),
    tagged = (k) => tags.includes(k),
    isAttack = tagged('attack'),
    isSpell = tagged('spell'),
    isPet = tagged('minion'),
    buff = tagged('buff');
  const cfg = build.tuning?.[g.id] || {};
  // Rules from the supports and from the conditional lines of the skill itself.
  const info = { conditions: new Map(), counts: new Map(), waiting: [] },
    linked = [];
  const row = at(base),
    partName = hitParts(z, head, row, isAttack)[cfg.hitPart || 0]?.name;
  if (isAttack || isSpell || isPet)
    for (const { part, text, local } of effectLines(g, v)) {
      if (part && part !== partName) continue;
      const line = lineAtLevelLocal(local, g, text, row),
        found = ownRules(lineAtLevel(text, g, row), g.e);
      for (const r of activeRules(found, { name: g.n, local: line, id: g.id }, info, gear)) linked.push({ ...r, source: g.n, text: line });
    }
  for (const s of sup) {
    const only = { Uhtreds_Exodus: 1, Uhtreds_Omen: 2, Uhtreds_Augury: 3 }[s.u];
    if (!g.target.size && !g.alt?.some((t) => t.allow.length)) {
      rest.push([s.n, 'Compatibilidade sem dados. Efeitos não aplicados.']);
      continue;
    }
    if (!accepted(g, v).has(s.u)) {
      rest.push([s.n, 'Fora da lista da variante escolhida. Efeitos não aplicados.']);
      continue;
    }
    const read = new Map(effectLines(s).map((l) => [l.line, l]));
    for (const entry of s.lines) {
      const [tag, str, part] = entry;
      const t = flat(str),
        first = Number(t.match(/[-+]?\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.') || 0);
      if (tag === 'p') {
        if (t.startsWith('multiplicador de custo:')) mana *= first / 100;
        else if (t.startsWith('multiplicador de reserva:')) res *= first / 100;
        else if (t.startsWith('reserva adicional:') && t.includes('espirito')) extra += first;
        else if (t.startsWith('requisitos do reforco:'))
          for (const m of str.matchAll(/(\d+) (For|Des|Int)/g)) req[m[2]] += +m[1];
        continue;
      }
      if (tag !== 'm') continue;
      if (part && !/^(reforço|support)$/i.test(part)) {
        rest.push([s.n, str, read.get(entry)?.local]);
        continue;
      }
      if (
        /^[+-][0-9]+% de duracao das habilidades reforcadas e das afeccoes danosas que infligirem$/.test(t)
      ) {
        duration *= apply(first);
        rules.push({ kind: 'ailDuration', ail: 'all', value: first, id: s.id });
        continue;
      }
      const rule = supportDamageRule(s, t, first);
      if (rule) {
        if (rule.kind === 'ailChance' && rule.ail === 'bleeding') bleed += rule.value;
        rules.push({ ...rule, id: s.id, source: s.n, text: str });
        continue;
      }
      if (only) {
        if (only === ar.length) lplus += first;
        else notes.push(s.n + ' inativo com ' + ar.length + ' suportes.');
      } else if (/^\+\d+ ao nivel das habilidades.*reforcadas$/.test(t)) lplus += first;
      else if (/^habilidades reforcadas tem \d+% menos custo$/.test(t)) reduction *= 1 - first / 100;
      else if (s.u === 'Lifetap') lifeCost = true;
      else if (/^habilidades reforcadas tem a area de efeito aumentada em [\d.]+%$/.test(t)) areaInc += first;
      else if (/^habilidades reforcadas tem [+-]\d+% de area de efeito$/.test(t)) area *= apply(first);
      else if (/^habilidades reforcadas tem [+-]\d+% de duracao do efeito de habilidades$/.test(t)) {
        duration *= apply(first);
      } else if (/^habilidades reforcadas tem a velocidade de ataque aumentada em \d+%$/.test(t))
        attackInc += first;
      else if (/^habilidades reforcadas tem a velocidade de conjuracao aumentada em \d+%$/.test(t))
        castInc += first;
      else if (/^habilidades reforcadas tem [+-]\d+% de velocidade de ataque$/.test(t))
        attack *= apply(first);
      else if (/^(magias|habilidades) reforcadas tem [+-]\d+% de velocidade de conjuracao$/.test(t))
        cast *= apply(first);
      else if (/^habilidades reforcadas tem [+-]\d+% de velocidade de habilidade$/.test(t))
        speed *= apply(first);
      else if (/^habilidades reforcadas tem a velocidade de recarga aumentada em \d+%$/.test(t))
        cdInc += first;
      else if (/^habilidades reforcadas tem [+-]\d+% de velocidade de recarga$/.test(t)) cd *= apply(first);
      else if (/^habilidades reforcadas tem [\d.]+ s de recarga$/.test(t)) forceCD = Math.max(forceCD, first);
      else if (/^habilidades reforcadas tem [+-]\d+% de chance de golpe critico$/.test(t))
        crit *= apply(first);
      else if (t === 'habilidades reforcadas nao causam golpes criticos') critOff = true;
      else if (/^habilidades reforcadas tem bonus de dano critico aumentado em \d+%$/.test(t))
        critInc += first;
      else if (/^habilidades reforcadas tem [+-]\d+% de bonus de dano critico$/.test(t))
        critBonus *= apply(first);
      else if (/^habilidades reforcadas tem [+-]\d+% de velocidade de projetil$/.test(t))
        proj *= apply(first);
      else if (/^habilidades reforcadas disparam \d+ projeteis adicionais$/.test(t)) shots += first;
      else if (/^magias reforcadas ecoam \d+ vez/.test(t)) echo += first;
      else if (/^lacaios de habilidades reforcadas causam [+-]\d+% de dano$/.test(t)) pet *= apply(first);
      else if (/^lacaios de habilidades reforcadas sofrem [+-]\d+% de dano$/.test(t)) petIn *= apply(first);
      else if (/^habilidades reforcadas tem \d+% de chance superior de causar um tremor secundario$/.test(t))
        after += first;
      else if (/^habilidades reforcadas geram \d+ de gloria ao matar/.test(t)) glory += first;
      else if (/^habilidades reforcadas tem \+\d+ de limite$/.test(t)) limit += first;
      else if (/^[\d.]+% do dano de ataques fisicos de habilidades reforcadas e roubado como vida$/.test(t))
        lifeDrain += first;
      else if (/^[\d.]+% do dano de ataques fisicos de habilidades reforcadas e roubado como mana$/.test(t))
        manaDrain += first;
      else if (/^habilidades reforcadas concedem \d+ furia\(s\) com ataques corpo a corpo$/.test(t))
        rage += first;
      else if (/^habilidades reforcadas carregam \d+ setas adicionais$/.test(t)) bolts += first;
      else if (/^habilidades reforcadas se propagam \+\d+ vezes$/.test(t)) chain += first;
      else if (/^habilidades reforcadas tem \d+% de chance de infligir sangramentos$/.test(t)) bleed += first;
      else if (s.u === 'Arbiters_Reach') guard += first;
      else if (
        /^regenera [\d.]+% de vida maxima por segundo enquanto uma habilidade reforcada esta ativa$/.test(t)
      )
        hp += first;
      else if (
        /^velocidade de regeneracao de mana aumentada em \d+% enquanto uma habilidade reforcada esta ativa$/.test(
          t,
        )
      )
        mp += first;
      else if (
        /^recuperacao com frascos de vida aumentada em \d+% enquanto uma habilidade reforcada esta ativa$/.test(
          t,
        )
      )
        heal += first;
      else if (
        /^[\d.]+% de vida maxima e recuperada ao matar enquanto uma habilidade reforcada esta ativa$/.test(t)
      )
        kill += first;
      else if (/^precisao aumentada em \d+% enquanto uma habilidade reforcada esta ativa$/.test(t))
        acc += first;
      else {
        const line = read.get(entry),
          found = line ? supportRules(line.text) : [];
        if (!found.length || !found.every((r) => !r.damage || !r.scope || r.scope.split('+').every(tagged))) {
          rest.push([s.n, str, line?.local]);
          continue;
        }
        const text = line.local;
        for (const r of activeRules(found, { name: s.n, local: text, id: s.id }, info, gear)) linked.push({ ...r, id: s.id, source: s.n, text });
      }
    }
  }
  const lasting = linked.filter((r) => !r.damage);
  for (const r of linked) if (r.damage) rules.push({ ...r.damage, id: r.id, source: r.source, text: r.text });
  gear = { ...gear, scoped: [...(gear.scoped || []), ...lasting.filter((r) => !r.more)], mores: [...(gear.mores || []), ...lasting.filter((r) => r.more)] };
  if (gear.scoped.length || gear.mores.length) gear = passiveGear(gear, g, tagged, cfg);
  lplus += addedLevels(gear, tagged);
  if (gear.noCrit && !isPet) critOff = true;
  if (gear.wildsurge && isSpell && (tagged('storm') || tagged('plant'))) {
    mana *= 0.5;
    duration *= 0.25;
  }
  if (gear.doubleMana) mana *= 2;
  mana *= ((1 + (gear.manaCost || 0) / 100) * moreOf(gear, 'manaCost')) / ((1 + (gear.manaEff || 0) / 100) * moreOf(gear, 'manaEff'));
  if (gear.lifeCost) lifeCost = true;
  duration *= 1 + (gear.durationInc || 0) / 100;
  if (tagged('projectile')) proj *= 1 + (gear.projectileSpeed || 0) / 100;
  if (isAttack && !isPet) attackInc += gear.attack + (tagged('totem') ? gear.totemAttack || 0 : 0);
  if (isSpell && !isPet) castInc += gear.cast + (tagged('totem') ? gear.totemCast || 0 : 0);
  if (isPet) {
    attackInc += gear.petAttack || 0;
    castInc += gear.petCast || 0;
  }
  if (tagged('aoe')) areaInc += gear.area;
  cdInc += gear.cooldown;
  if (!isPet) {
    attack *= moreOf(gear, 'attack');
    cast *= moreOf(gear, 'cast');
    if (tagged('aoe')) area *= moreOf(gear, 'area');
  }
  cd *= moreOf(gear, 'cooldown');
  duration *= moreOf(gear, 'durationInc');
  if (isPet) pet *= apply(gear.minion + (tagged('companion') ? gear.companionDamage || 0 : 0)) * moreOf(gear, 'minion');
  let level = base + lplus;
  if (tiers.length && !tiers.includes(level)) {
    notes.push('O nível efetivo está fora da tabela. Valores limitados ao último nível disponível.');
    level = tiers.at(-1);
  }
  const a = at(base),
    b = at(level),
    props = z.lines.filter((l) => l[0] !== 'q');
  const line = (r) => props.find((l) => r.test(flat(l[1])))?.[1] || '';
  const numeric = (s, lv, def = null) => {
    if (!s) return def;
    let ranges = String(s).match(/\(([-+]?\d+(?:\.\d+)?)[—–-]([-+]?\d+(?:\.\d+)?)\)/);
    if (ranges) return lv === (tiers[0] || 1) ? +ranges[1] : lv === 20 ? +ranges[2] : def;
    let n = String(s).match(/[-+]?\d+(?:[.,]\d+)?/);
    return n ? +n[0].replace(',', '.') : def;
  };
  const num = (r, lv, def = null) => numeric(line(r), lv, def);
  const col = (r, row, def = null) => {
    const c = head.findIndex((h) => r.test(flat(h)));
    return c < 0 ? def : numeric(row[c], 0, def);
  };
  const nfmt = (v, u = '') => (typeof v === 'number' ? fmtNum(v) + u : String(v ?? '—'));
  const add = (name, start, end, unit = '', note = '') => {
    if (start == null && end == null) return;
    if (typeof end === 'number' && !Number.isFinite(end)) return;
    rows.push([name, nfmt(start, unit), nfmt(end, unit), nfmt(start, unit) !== nfmt(end, unit), note]);
  };
  const ratio = (title, mod) => {
    if (Math.abs(mod - 1) > 0.00001)
      add(title, 100, 100 * mod, '%', 'Índice relativo à base, sem outros bônus.');
  };
  const castRate = (1 + castInc / 100) * cast * speed,
    atRate = (1 + attackInc / 100) * attack * speed;
  const af = (1 + areaInc / 100) * area;
  if (base) add('Nível da habilidade', base, base + lplus);
  const summon = /^Skeletal_/.test(g.u) && line(/^reserva: /),
    ml = /^custo:.*mana/,
    per = /por segundo/.test(flat(line(ml))),
    m1 =
      per && g.perMin?.[base]
        ? g.perMin[base] / 60
        : summon
          ? num(ml, base)
          : col(/^mana$/, a, num(ml, base)),
    m2 =
      per && g.perMin?.[level]
        ? g.perMin[level] / 60
        : summon
          ? num(ml, level)
          : col(/^mana$/, b, num(ml, level));
  if (m1 != null && m2 != null && m2 > 0) {
    let finalCost =
      m2 * mana * reduction * (per && ['Shield_Charge', 'Resonating_Shield'].includes(g.u) ? atRate : 1);
    let cost = per ? finalCost : Math.ceil(Math.round(m2 * mana + 1e-8) * reduction - 1e-7);
    const paidLife = lifeCost ? cost : Math.floor((cost * Math.min(100, gear.lifeShare || 0)) / 100);
    add(
      'Custo de mana' + (per ? ' /s' : ''),
      m1,
      cost - paidLife,
      '',
      'Custo estimado a partir da tabela, com multiplicadores e reduções dos suportes.',
    );
    if (paidLife) add('Custo de vida' + (per ? ' /s' : ''), 0, paidLife);
  } else if ((mana !== 1 || reduction !== 1) && m2 == null) ratio('Multiplicador de custo', mana * reduction);
  const reserve = /^reserva: .*espirito/,
    isLegacy = g.u === 'Enduring_Legacy';
  const legacyRate = +num(/^reserva \d+ de espirito por habilidade/, base, 0);
  const rs1 = isLegacy ? legacyRate * banners : summon ? col(/^mana$/, a) : num(reserve, base, null),
    rs2 = isLegacy ? legacyRate * banners : summon ? col(/^mana$/, b) : num(reserve, level, null);
  const warrior = g.u === 'Skeletal_Warrior' && g.kind === 'H',
    count = summon ? cfg.count || (warrior ? 2 : 1) : 1,
    paid = Math.max(0, count - (warrior ? 2 : 0)),
    efficiency =
      (tagged('companion') ? (gear.companionEff ? 1.3 : 1) : gear.otherEff ? 0.8 : 1) *
      (!isPet && gear.halfNonPet ? 0.5 : 1),
    eff = ((1 + (gear.eff + (buff ? gear.buffEff : 0)) / 100) * efficiency - 1) * 100;
  const reserveCalc = (r) =>
    Math.max(
      0,
      Math.round(((((r + extra) * Math.floor(res * 10000 + 1e-6)) / 10000) * gear.resMore) / (1 + eff / 100)),
    ) * paid;
  if (warrior)
    notes.push('Os dois primeiros Guerreiros Descarnados concedidos pelo cetro não reservam espírito.');
  const missing = !!line(reserve) && rs2 == null;
  let spirit = reserveCalc(rs2 || 0);
  const totemReserve = tagged('totem') && gear.totemReserve;
  if (totemReserve) spirit = reserveCalc(75) * (cfg.units || 1);
  if (cfg.manual != null) spirit = cfg.manual;
  const enabled = cfg.enabled !== false;
  const hasRes = !!(line(reserve) || totemReserve || extra || isLegacy || cfg.manual != null);
  const reserveNote =
    '(' +
    fmtNum(totemReserve ? 75 : rs2 || 0) +
    ' + ' +
    fmtNum(extra) +
    ') × ' +
    fmtNum(res) +
    ' × ' +
    fmtNum(gear.resMore) +
    ' ÷ ' +
    fmtNum(1 + eff / 100) +
    ' por unidade, arredondado. ' +
    (totemReserve ? 'Totens × ' + (cfg.units || 1) + '. ' : '') +
    (count > 1 ? 'Unidades pagas × ' + paid + '. ' : '') +
    (cfg.manual != null ? 'Valor final ajustado manualmente.' : '');
  if (hasRes && rs2 == null && !missing) add('Reserva de espírito', 0, spirit, '', reserveNote);
  if (isLegacy)
    notes.push(
      'Indique quantos estandartes vai encaixar no Legado. Desative a reserva individual dos estandartes vinculados para evitar contar duas vezes.',
    );
  if (rs1 != null && rs2 != null) add('Reserva de espírito', rs1 * paid, spirit, '', reserveNote);
  else {
    if (extra && missing) add('Reserva extra de espírito', 0, extra);
    if (res !== 1) ratio('Multiplicador de reserva', res);
    if (line(reserve))
      notes.push(
        'A tabela não informa a reserva neste nível. A reserva original é ' +
          line(reserve).replace(/^Reserva: /, '') +
          '.',
      );
  }
  if (bleed) add('Chance adicional de sangrar', 0, bleed, '%');
  if (chain) add('Propagações adicionais', 0, chain);
  if (bolts) add('Setas adicionais carregadas', 0, bolts);
  if (rage) add('Fúria por ataque corpo a corpo', 0, rage);

  if (guard) {
    add(
      'Guarda dos aliados a cada 6 s',
      0,
      guard,
      '%',
      'Percentual da sua vida máxima por 6 segundos. Requer aliados em sua presença.',
    );
    if (gear.life) add('Guarda por aliado · 6 s', 0, (guard * gear.life) / 100);
  }
  if (hp) {
    add('Vida por segundo · ativa', 0, hp, '%');
    if (gear.life) add('Regeneração de vida /s', 0, (gear.life * hp) / 100);
  }
  if (mp) add('Aumento da regen. de mana', 0, mp, '%');
  if (heal) add('Recuperação do frasco de vida', 0, heal, '%');
  if (acc) add('Aumento de precisão', 0, acc, '%');
  if (kill) add('Vida recuperada ao matar', 0, kill, '%');
  if (after) add('Chance superior de tremor', 0, after, '%');
  if (glory) add('Glória extra por abate', 0, glory);
  if (limit) add('Limite adicional', 0, limit);
  const time = num(/^tempo de conjuracao:/, level),
    asp = num(/^velocidade de ataque:/, level);
  if (time > 0) {
    add(
      'Tempo de conjuração',
      time,
      time / castRate,
      ' s',
      'Tempo base dividido pelo multiplicador de velocidade.',
    );
    if (castRate !== 1)
      add(
        'Conjurações por segundo',
        1 / time,
        castRate / time,
        '',
        'Sem recarga, animações extras ou interrupções.',
      );
  } else if (castRate !== 1 && asp == null && !/ataque/.test(flat(g.tags)))
    ratio('Velocidade de conjuração', castRate);
  if (asp != null || (/ataque/.test(flat(g.tags)) && atRate !== 1))
    add(
      'Velocidade de ataque · base',
      asp ?? 100,
      (asp ?? 100) * atRate,
      '%',
      '(' +
        fmtNum(asp ?? 100) +
        '% da arma) × (1 + ' +
        fmtNum(attackInc) +
        '%) × ' +
        fmtNum(attack) +
        ' × ' +
        fmtNum(speed) +
        '. Sem tempos adicionais de ataque.',
    );
  const cd1 = col(/^recarga$|^tempo de recarga$/, a, num(/^tempo de recarga:/, base)),
    cd2 = col(/^recarga$|^tempo de recarga$/, b, num(/^tempo de recarga:/, level));
  if (cd2 != null || forceCD)
    add('Tempo de recarga', cd1 || 0, Math.max(forceCD, cd2 || 0) / ((1 + cdInc / 100) * cd), ' s');
  else if ((cdInc > gear.cooldown || cd !== 1) && line(/^tempo de recarga/))
    ratio('Velocidade de recarga', (1 + cdInc / 100) * cd);
  const crit1 = num(/^chance de golpe critico:/, base),
    crit2 = num(/^chance de golpe critico:/, level);
  if (crit2 != null)
    add(
      'Chance de crítico',
      crit1,
      critOff ? 0 : Math.min(100, (crit2 + gear.baseCrit) * crit * apply(gear.crit)),
      '%',
    );
  else if (critOff || crit !== 1) ratio('Chance de crítico · fator', critOff ? 0 : crit);
  ratio('Bônus de dano crítico', critBonus * apply(critInc + gear.critDmg) * apply(gear.bonusCrit));
  let projV = num(/^velocidade de projetil:/, level);
  if (projV != null) add('Velocidade do projétil', projV, projV * proj, ' m/s');
  else ratio('Velocidade de projétil', proj);
  const cnt1 = col(/^dispara § projeteis$/, a),
    cnt2 = col(/^dispara § projeteis$/, b);
  if (cnt2 != null) add('Projéteis disparados', cnt1, cnt2 + shots);
  else if (shots) add('Projéteis adicionais', 0, shots);
  if (echo) add('Ecos adicionais', 0, echo);
  const coef1 = col(/^dano base$/, a),
    coef2 = col(/^dano base$/, b);
  if (coef2 != null)
    add('Dano de ataque · base', coef1, coef2, '%', 'Coeficiente publicado para o nível da gema.');
  if ((isAttack && !gear.weapons.length) || isPet) {
    const leechBase = isPet ? 0 : gear.lifeLeech,
      manaL = isPet ? 0 : gear.manaLeech;
    if (lifeDrain || leechBase)
      add('Roubo de vida · ataque físico' + (isPet ? ' do lacaio' : ''), 0, leechBase + lifeDrain, '%');
    if (manaDrain || manaL)
      add('Roubo de mana · ataque físico' + (isPet ? ' do lacaio' : ''), 0, manaL + manaDrain, '%');
  }
  const damage = actorDamage({
    pet,
    count,
    forceCD,
    summon,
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
    cd: Math.max(forceCD, cd2 || 0) / ((1 + cdInc / 100) * cd),
    crit,
    critOff,
    critBonus,
    critInc,
    spellCrit: crit2 || 0,
  });
  if (isAttack && !isPet && !tagged('totem')) {
    for (const { slot, lifeLeech, manaLeech, x } of gear.weapons) {
      const wtype = weaponKind(x);
      if (g.weapons?.length && !g.weapons.includes(wtype)) continue;
      const hand = slot === 'main' ? 'Principal' : 'Secundária';
      if (lifeLeech || lifeDrain)
        add(
          hand + ' · roubo de vida físico',
          0,
          lifeLeech + lifeDrain,
          '%',
          'Equipamento e arma · ' +
            lifeLeech +
            '%. Suporte · ' +
            lifeDrain +
            '%. A recuperação depende do dano físico elegível e do inimigo.',
        );
      if (manaLeech || manaDrain) add(hand + ' · roubo de mana físico', 0, manaLeech + manaDrain, '%');
    }
  }
  if (isSpell && gear.spellLeech) add('Roubo de vida · magia', 0, gear.spellLeech, '%');
  if (damage.reason) {
    for (const rule of rules) if (rule.kind !== 'corpseCost') rest.push([rule.source, rule.text]);
  }
  ratio('Dano dos lacaios', pet);
  if (!isPet && damage.hit > 0) {
    const adjusted = (key) => {
      if (gear[key]) ratio(metricLabels[key], apply(gear[key]));
    };
    if (damage.types.has('Cold')) adjusted('freezeBuild');
    if (damage.types.has('Lightning')) {
      adjusted('shockChance');
      adjusted('shockMag');
    }
    if (damage.types.has('Fire')) adjusted('flammability');
    if (damage.types.has('Physical')) adjusted('stunBuild');
  }
  if (isPet && tagged('companion')) ratio('Vida de companheiros', apply(gear.companionLife || 0));
  if (isPet) {
    for (const [key, label] of Object.entries({
      petLife: 'Vida dos lacaios',
      petAttack: 'Velocidade de ataque dos lacaios',
      petCast: 'Velocidade de conjuração dos lacaios',
      petArea: 'Área de efeito dos lacaios',
      petCrit: 'Bônus de dano crítico dos lacaios',
      petCD: 'Recarga de comandos',
    }))
      if (gear[key]) ratio(localeText(label), apply(gear[key]));
  }
  if (tagged('totem')) {
    ratio('Dano de totens', apply(gear.totemDamage || 0));
    if (isAttack) ratio('Velocidade de ataque de totens', apply(gear.totemAttack || 0));
    if (isSpell) ratio('Velocidade de conjuração de totens', apply(gear.totemCast || 0));
    if (gear.doubleTotems) ratio('Limite de totens', 2);
  }
  ratio('Dano recebido pelos lacaios', petIn);
  ratio('Área de efeito', af);
  const rad = /^raio.*§.*metro/,
    radBase = /^raio.*: [\d.]+ metros?$/;
  const radius0 = col(rad, a, num(radBase, base)),
    radius1 = col(rad, b, num(radBase, level));
  if (radius1 != null)
    add(
      'Raio de referência',
      radius0,
      Math.floor((Math.round(radius1 * 10) * Math.floor(100 * Math.sqrt(af) + 1e-7)) / 100) / 10,
      ' m',
      'Primeiro raio publicado. A área modifica o raio pela raiz quadrada do multiplicador, com arredondamento para baixo.',
    );
  const du = /^[^§]*dura § (?:segundos|s)\b|duracao.*§ (?:segundos|s)\b/,
    baseDu = /^(?!.+penalidade).{0,30}dura [0-9.]+ (?:segundos|s)$|^duracao.*: [0-9.]+ (?:segundos|s)$/;
  const dt1 = col(du, a, num(baseDu, base)),
    dt2 = col(du, b, num(baseDu, level));
  if (dt2 != null)
    add('Duração de referência', dt1, dt2 * duration, ' s', 'Primeira duração publicada da habilidade.');
  else ratio('Duração de efeitos', duration);
  for (let j = 1; j < head.length; j++) {
    let h = head[j];
    if (
      !h.includes('§') ||
      h.match(/^(Causa de |Raio|Dispara )/) ||
      !a[j] ||
      !b[j] ||
      !/^[-+]?[\d.]+$/.test(b[j])
    )
      continue;
    if (base === level && !isLegacy) continue;
    const sign = h.includes('-§') ? -1 : 1;
    const name = h
      .replace(/[-+]?§%?/, '')
      .replace('Habilidades de estandarte encaixadas têm  de ', '')
      .trim();
    if (!rows.some((r) => r[0] === name))
      add(name, sign * Number(a[j]), sign * Number(b[j]), h.includes('§%') ? '%' : '');
  }
  if (attackInc || attack !== 1 || (speed !== 1 && isAttack))
    notes.push(
      'Ataque · ' +
        fmtNum(asp ?? 100) +
        '% × (1 + ' +
        fmtNum(attackInc) +
        '%) × ' +
        fmtNum(attack) +
        ' × ' +
        fmtNum(speed) +
        ' = ' +
        fmtNum((asp ?? 100) * atRate) +
        '% da velocidade da arma.',
    );

  if (g.stale) notes.push('Tabela por nível da base inicial. Há alterações mais recentes no histórico.');
  if (!g.target.size) notes.push('Sem lista de compatibilidade publicada para esta habilidade.');
  rows.sort((a, b) => Number(b[3]) - Number(a[3]));
  return {
    damage,
    rows,
    req,
    rest,
    waiting: info.waiting,
    conditions: info.conditions,
    counts: info.counts,
    notes,
    level,
    base,
    grant,
    sup,
    spirit,
    hasRes,
    missing: missing && cfg.manual == null,
    enabled,
    count,
    paid,
    live: enabled ? spirit : 0,
    hp,
    mp,
    summon,
    isLegacy,
    reserveNote,
  };
}
