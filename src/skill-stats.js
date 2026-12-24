'use strict';
const fmtNum = (n) => Number(n.toFixed(4)).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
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
  if (old) return 'Mesma categoria de ' + old.n;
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
    heft = 1,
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
    aoeDmg = 1,
    attackInc = 0,
    attack = 1,
    castInc = 0,
    cast = 1,
    speed = 1,
    cdInc = 0,
    cd = 1,
    forceCD = 0,
    dmg = 1,
    elem = 1,
    crit = 1,
    critBonus = 1,
    critInc = 0,
    critOff = false,
    meleePhys = 1,
    proj = 1,
    projDmg = 1,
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
    extraDmg = [];
  const notes = [],
    apply = (r) => 1 + Number(r) / 100;
  const tags = flat(g.te)
      .split(',')
      .map((s) => s.trim()),
    tagged = (k) => tags.includes(k),
    isAttack = tagged('attack'),
    isSpell = tagged('spell'),
    isPet = tagged('minion'),
    buff = tagged('buff');
  const cfg = build.tuning?.[g.id] || {};
  for (const [types, n] of gear.levels)
    if (
      !types ||
      types
        .split(' ')
        .every((k) => tagged(k) || (k === 'elemental' && ['fire', 'cold', 'lightning'].some(tagged)))
    )
      lplus += n;
  if (isAttack) attackInc = gear.attack;
  if (isSpell) castInc = gear.cast;
  areaInc = tagged('aoe') ? gear.area : 0;
  cdInc = gear.cooldown;
  if (isPet) pet *= apply(gear.minion);
  let genInc = gear.damage + (isSpell ? gear.spell : 0) + (isAttack ? gear.attackDmg : 0);
  if (isSpell) dmg *= gear.spellMore;
  const power = (el, melee = false) =>
    apply(
      genInc +
        (melee ? gear.melee : 0) +
        (el === 'physical'
          ? gear.physical
          : el === 'chaos'
            ? gear.chaosDmg
            : gear.elemental + (gear[el + 'Dmg'] || 0)),
    );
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
    for (const [tag, str, part] of s.lines) {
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
        rest.push([s.n, str]);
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
      else if (/^habilidades reforcadas tem [+-]\d+% de duracao do efeito de habilidades$/.test(t))
        duration *= apply(first);
      else if (/^habilidades reforcadas tem a velocidade de ataque aumentada em \d+%$/.test(t))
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
      else if (/^(magias|habilidades) reforcadas causam [+-]\d+% de dano$/.test(t)) dmg *= apply(first);
      else if (s.u === 'Controlled_Destruction' && t.includes('causam +')) dmg *= apply(first);
      else if (/^habilidades reforcadas causam [+-]\d+% de dano elemental$/.test(t)) elem *= apply(first);
      else if (/^habilidades reforcadas causam [+-]\d+% de dano de area$/.test(t)) aoeDmg *= apply(first);
      else if (/^habilidades reforcadas causam [+-]\d+% de dano fisico corpo a corpo$/.test(t))
        meleePhys *= apply(first);
      else if (/^habilidades reforcadas tem [+-]\d+% de chance de golpe critico$/.test(t))
        crit *= apply(first);
      else if (t === 'habilidades reforcadas nao causam golpes criticos') critOff = true;
      else if (/^habilidades reforcadas tem bonus de dano critico aumentado em \d+%$/.test(t))
        critInc += first;
      else if (/^habilidades reforcadas tem [+-]\d+% de bonus de dano critico$/.test(t))
        critBonus *= apply(first);
      else if (/^habilidades reforcadas tem [+-]\d+% de velocidade de projetil$/.test(t))
        proj *= apply(first);
      else if (/^projeteis de habilidades reforcadas causam [+-]\d+% de dano$/.test(t))
        projDmg *= apply(first);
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
      else if (/^habilidades reforcadas causam \+\d+% de dano de ataque fisico maximo$/.test(t))
        heft *= apply(first);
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
      else if (/^habilidades reforcadas ganham \d+% (?:do|de) dano como dano .+ adicional$/.test(t))
        extraDmg.push([str.match(/como dano (.+) adicional/i)?.[1], first]);
      else rest.push([s.n, str]);
    }
  }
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
    let finalCost = m2 * mana * reduction;
    let cost = per ? finalCost : Math.ceil(Math.round(m2 * mana + 1e-8) * reduction - 1e-7);
    add(
      'Custo de mana' + (per ? ' /s' : ''),
      m1,
      lifeCost ? 0 : cost,
      '',
      'Custo estimado a partir da tabela, com multiplicadores e reduções dos suportes.',
    );
    if (lifeCost) add('Custo de vida' + (per ? ' /s' : ''), 0, cost);
  } else if ((mana !== 1 || reduction !== 1) && m2 == null) ratio('Multiplicador de custo', mana * reduction);
  const reserve = /^reserva: .*espirito/,
    isLegacy = g.u === 'Enduring_Legacy';
  const legacyRate = +num(/^reserva \d+ de espirito por habilidade/, base, 0);
  const rs1 = isLegacy ? legacyRate * banners : summon ? col(/^mana$/, a) : num(reserve, base, null),
    rs2 = isLegacy ? legacyRate * banners : summon ? col(/^mana$/, b) : num(reserve, level, null);
  const warrior = g.u === 'Skeletal_Warrior' && g.kind === 'H',
    count = summon ? cfg.count || (warrior ? 2 : 1) : 1,
    paid = Math.max(0, count - (warrior ? 2 : 0)),
    eff = gear.eff + (buff ? gear.buffEff : 0);
  const reserveCalc = (r) =>
    Math.max(
      0,
      Math.round(((((r + extra) * Math.floor(res * 10000 + 1e-6)) / 10000) * gear.resMore) / (1 + eff / 100)),
    ) * paid;
  if (warrior)
    notes.push('Os dois primeiros Guerreiros Descarnados concedidos pelo cetro não reservam espírito.');
  const missing = !!line(reserve) && rs2 == null;
  let spirit = reserveCalc(rs2 || 0);
  if (cfg.manual != null) spirit = cfg.manual;
  const enabled = cfg.enabled !== false;
  const hasRes = !!(line(reserve) || extra || isLegacy || cfg.manual != null);
  const reserveNote =
    '(' +
    fmtNum(rs2 || 0) +
    ' + ' +
    fmtNum(extra) +
    ') × ' +
    fmtNum(res) +
    ' × ' +
    fmtNum(gear.resMore) +
    ' ÷ ' +
    fmtNum(1 + eff / 100) +
    ' por unidade, arredondado. ' +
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
  if (heft !== 1) ratio('Dano físico máximo de ataque', heft);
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
    add('Chance de crítico', crit1, critOff ? 0 : Math.min(100, crit2 * crit * apply(gear.crit)), '%');
  else if (critOff || crit !== 1) ratio('Chance de crítico · fator', critOff ? 0 : crit);
  ratio('Bônus de dano crítico', critBonus * apply(critInc + gear.critDmg));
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
    add(
      'Dano de ataque · base',
      coef1,
      coef2 * dmg * apply(genInc),
      '%',
      'Coeficiente da habilidade. Modificadores específicos aparecem abaixo.',
    );
  if ((isAttack && !gear.weapons.length) || isPet) {
    const leechBase = isPet ? 0 : gear.lifeLeech,
      manaL = isPet ? 0 : gear.manaLeech;
    if (lifeDrain || leechBase)
      add('Roubo de vida · ataque físico' + (isPet ? ' do lacaio' : ''), 0, leechBase + lifeDrain, '%');
    if (manaDrain || manaL)
      add('Roubo de mana · ataque físico' + (isPet ? ' do lacaio' : ''), 0, manaL + manaDrain, '%');
  }
  if (isAttack && !isPet) {
    for (const { local: l, slot, lifeLeech, manaLeech, x } of gear.weapons) {
      const wtype = data.weaponType[baseName(x)];
      if (g.weapons?.length && wtype && !g.weapons.includes(wtype)) {
        notes.push(x.n + ' não consta entre as armas aceitas. Essa mão ficou fora do cálculo.');
        continue;
      }
      const hand = slot === 'main' ? 'Principal' : 'Secundária';
      add(
        hand + ' · ataques/s',
        (l.rate * (asp ?? 100)) / 100,
        ((l.rate * (asp ?? 100)) / 100) * atRate,
        '',
        'Se a arma for compatível, sem tempos fixos, cargas ou recargas.',
      );
      add(hand + ' · crítico', l.crit, critOff ? 0 : Math.min(100, l.crit * apply(gear.crit) * crit), '%');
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
      if (coef2 != null)
        for (const el of elements) {
          let lo = l[el + 'Min'] || 0,
            hi = l[el + 'Max'] || 0,
            p = gear.flat[el + 'Min'] || 0,
            q = gear.flat[el + 'Max'] || 0;
          if (!hi && !q) continue;
          const elemental = el !== 'Physical' && el !== 'Chaos',
            melee = tagged('melee');
          const mult =
            dmg *
            power(el.toLowerCase(), melee) *
            (elemental ? elem : 1) *
            (melee && el === 'Physical' ? meleePhys : 1);
          const label = {
            Physical: 'físico',
            Cold: 'frio',
            Lightning: 'elétrico',
            Fire: 'fogo',
            Chaos: 'caos',
          }[el];
          add(
            hand + ' · ' + label,
            [lo, hi].map((v) => fmtNum((v * coef1) / 100)).join(' – '),
            [lo + p, hi + q]
              .map((v, i) => fmtNum(((v * coef2) / 100) * mult * (i && el === 'Physical' ? heft : 1)))
              .join(' – '),
            '',
            'Referência por golpe da arma, se compatível, antes das conversões, efeitos de área, projéteis, crítico e defesa do alvo.',
          );
        }
    }
    if (gear.weapons.length)
      notes.push(
        'Os valores por mão supõem uma arma compatível e um acerto simples, sem conversões, tempos fixos ou efeitos secundários.',
      );
  }
  if (isSpell && gear.spellLeech) add('Roubo de vida · magia', 0, gear.spellLeech, '%');
  let damageShown = false;
  const mainIdx = head.findIndex((t) =>
    /^causa de § a § de dano (de fogo|de frio|eletrico|fisico|de caos)$/i.test(flat(t)),
  );
  if (mainIdx >= 0) {
    const range = (r) => String(r[mainIdx]).split(/,\s+/).map(Number),
      r1 = range(a),
      r2 = range(b);
    if (r1.length === 2 && r2.length === 2 && [...r1, ...r2].every(Number.isFinite)) {
      let title = head[mainIdx].split(' de dano ')[1] || '',
        mult =
          dmg *
          power(
            {
              'de fogo': 'fire',
              'de frio': 'cold',
              eletrico: 'lightning',
              fisico: 'physical',
              'de caos': 'chaos',
            }[flat(title)],
          ) *
          (/de fogo|de frio|elétrico/i.test(title) ? elem : 1);
      const rangeText = (r, f) => r.map((v) => fmtNum(v * f)).join(' – ');
      add(
        'Dano ' + title + ' · acerto',
        rangeText(r1, 1),
        rangeText(r2, mult),
        '',
        'Primeira faixa de dano da tabela. Sem resistências, crítico, conversões e efeitos secundários.',
      );
      damageShown = true;
      if (aoeDmg !== 1) add('Se for dano de área', rangeText(r1, 1), rangeText(r2, mult * aoeDmg));
      if (projDmg !== 1) add('Se for dano de projétil', rangeText(r1, 1), rangeText(r2, mult * projDmg));
    }
  }
  if (coef2 == null && !damageShown) ratio('Fator geral de dano', dmg);
  if (!damageShown) ratio('Dano elemental', elem);
  if (!damageShown) ratio('Dano de área', aoeDmg);
  if (!damageShown) ratio('Dano de projétil', projDmg);
  if (meleePhys !== 1) {
    if (coef2 != null)
      add(
        'Se for físico corpo a corpo',
        coef1,
        coef2 * dmg * meleePhys * power('physical', true),
        '%',
        'Coeficiente somente para a parte física de corpo a corpo.',
      );
    else ratio('Físico corpo a corpo', meleePhys);
  }
  for (const [t, n] of extraDmg)
    add(
      'Extra · ' + t,
      0,
      n,
      '%',
      'Fração do dano base ganha como um tipo adicional, sem somar ao acerto principal.',
    );
  ratio('Dano dos lacaios', pet);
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
  if (sup.length && rest.length) notes.push('Os efeitos listados à parte não entram nos resultados acima.');
  if (g.stale) notes.push('Tabela por nível da base inicial. Há alterações mais recentes no histórico.');
  if (!g.target.size) notes.push('Sem lista de compatibilidade publicada para esta habilidade.');
  rows.sort((a, b) => Number(b[3]) - Number(a[3]));
  return {
    rows,
    req,
    rest,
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
