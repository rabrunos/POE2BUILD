'use strict';
// Level, item values, quality and runes of one set of equipment.
function readValues(v) {
  const out = {};
  if (Number.isFinite(v.level)) out.level = bound(Math.round(v.level), 1, 100);
  for (const group of ['rolls', 'quality']) {
    out[group] = {};
    for (const [k, val] of Object.entries(v[group] || {})) {
      if (!/^[a-z]+\d*\.I:[a-zA-Z0-9_.:-]+$/.test(k)) continue;
      if (typeof val === 'number' && Number.isFinite(val)) out[group][k] = bound(val, group === 'rolls' ? -999999 : 0, 999999);
    }
  }
  if (v.extras) out.extras = checkedExtras(v.extras);
  return out;
}
function importSettings(tmp, v, live) {
  Object.assign(tmp, readValues(v));
  tmp.combat = cleanCombat(v.combat);
  tmp.tuning = {};
  for (let id of live) {
    const p = v.tuning?.[id];
    if (!p) continue;
    const x = byId.get(id),
      cfg = (tmp.tuning[id] = { enabled: p.enabled !== false });
    for (const key of ['enemyLow', 'selfLow', 'charge', 'infusion', 'poison', 'bleeding', 'ignite'])
      if (p[key] === true) cfg[key] = true;
    if (Number.isFinite(p.frequency)) cfg.frequency = bound(p.frequency, 0, 1000);
    for (let [k, max] of Object.entries({
      lv: 100,
      variant: x.alt.length,
      banners: 5,
      accuracy: 100,
      hitPart: 100,
      hand: 1,
      corpses: 10,
      units: 99,
      count: 99,
      manual: 99999,
    }))
      if (Number.isInteger(p[k])) cfg[k] = bound(p[k], 0, max);
  }
}
const field = (a, name, v, min = 0, max = 100000, step = 1, placeholder = '0') =>
  '<label class="statinput"><span>' +
  esc(name) +
  '</span><input type="number" ' +
  a +
  ' min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  (v ?? '') +
  '" placeholder="' +
  placeholder +
  '"></label>';
function budget(t = gearTotals()) {
  let used = 0,
    unknown = 0,
    hp = 0,
    mp = 0,
    charges = [];
  for (let g of skillListBuild().filter((g) => inSet(g.id))) {
    const m = statEngine(g, undefined, t);
    if (m.enabled) {
      used += m.live;
      unknown += +m.missing;
      hp += m.hp;
      mp += m.mp;
    }
    if (m.hasRes) charges.push({ g, m });
  }
  return { used, unknown, charges, hp, mp, free: t.spirit - used };
}
function spiritPanel(t, b) {
  let smallText = b.unknown
    ? ' · ' + b.unknown + ' sem valor'
    : b.free < 0
      ? ' · faltam ' + fmtNum(-b.free)
      : '';
  return (
    '<div class="spiritpanel ' +
    (b.free < 0 ? 'short' : '') +
    '"><div class="flex"><span>' +
    icon('sparkles') +
    ' Espírito' +
    smallText +
    '</span><strong>' +
    fmtNum(b.free) +
    ' livre' +
    (b.free === 1 ? '' : 's') +
    '</strong></div><div class="gauge"><div style="width:' +
    bound((100 * b.used) / (t.spirit || 1), 0, 100) +
    '%"></div></div><small>' +
    fmtNum(b.used) +
    ' reservado · ' +
    fmtNum(t.spirit) +
    ' total</small></div>'
  );
}
const levelField = () =>
  '<label class="levelField"><span>Nível</span><input type="number" data-level min="1" max="100" step="1" value="' +
  levelOf() +
  '"></label>';
function gearHTML() {
  const t = gearTotals(),
    b = budget(t);
  let count = t.items.reduce((n, r) => n + r.off.length, 0);
  const metrics = [
    ['Vida', t.life],
    ['Mana', t.mana],
    ['Armadura', t.Armour],
    ['Evasão', t.Evasion],
    ['Escudo de energia', t.EnergyShield],
    ...(t.Ward ? [['Salvaguarda rúnica', t.Ward]] : []),
  ];
  return (
    '<section class="box overview">' +
    spiritPanel(t, b) +
    '<div class="briefstats">' +
    metrics
      .map(([k, v]) => '<span><small>' + k + '</small><b>' + fmtNum(v) + '</b></span>')
      .join('') +
    '</div>' +
    levelField() +
    '<button class="secondary" data-gear>' +
    icon('activity') +
    'Atributos</button></section><div class="summarynote">Cálculo parcial. Os valores das peças começam no máximo.' +
    (count
      ? ' <button class="link" data-gear>' +
        qty(count, 'efeito fora da conta', 'efeitos fora da conta') +
        '</button>'
      : '') +
    '</div>'
  );
}
function planStats(x) {
  const r = statEngine(x),
    id = attr(x.id),
    preview = damageValue(r.damage),
    pairs = r.rows
      .filter((a) => a[0] !== 'Reserva de espírito' && a[0] !== 'Nível da habilidade')
      .slice(0, 2);
  return (
    '<div class="sline">' +
    (r.hasRes
      ? '<label><input type="checkbox" data-active="' +
        id +
        '" ' +
        (r.enabled ? 'checked' : '') +
        '> ' +
        (r.enabled
          ? r.missing
            ? 'Reserva pendente'
            : fmtNum(r.spirit) + ' espírito'
          : 'Reserva desligada') +
        '</label>'
      : '') +
    '</div><div class="shorthand">' +
    (preview != null
      ? '<span class="damageShort">' +
        dtxt(damageMetric(r.damage)) +
        ' <b>' +
        damageNumber(preview) +
        '</b></span>'
      : '') +
    otherShort(x) +
    pairs
      .map(
        ([title, base, value, c]) =>
          '<span>' + esc(title) + ' <b>' + (c ? esc(base) + ' → ' : '') + esc(value) + '</b></span>',
      )
      .join('') +
    (r.rest.length
      ? '<span class="pending">' + qty(r.rest.length, 'efeito à parte', 'efeitos à parte') + '</span>'
      : '') +
    '</div>'
  );
}
function openStats() {
  const t = gearTotals(),
    b = budget(t);
  $('simName').textContent = 'Atributos';
  $('simBody').innerHTML =
    '<div class="adjust"><div id="statTotals"></div><div class="rolls"><div class="levelRow">' +
    levelField() +
    combatButton() +
    '</div><p class="helper">' +
    ptxt('fromLevel') +
    '</p><h2>Valores de cada peça</h2><p class="helper">Cada valor começa no máximo. Use o número do seu item. As linhas em dourado ficam fora do cálculo.</p>' +
    t.items
      .map(({ x, slot, parts, off, def, w, values, labels, inactive }) => {
        const ky = slotKey(slot) + '.' + x.id;
        return (
          '<details class="piece" ' +
          (t.items.length < 3 ? 'open' : '') +
          '><summary>' +
          esc(x.n) +
          '<small>' +
          slotName(slot) +
          '</small></summary><div id="base-' +
          slot +
          '" class="local"></div>' +
          (x.made ? '<button class="secondary" data-craft-slot="' + slot + '" data-craft-edit="' + attr(x.id) + '">' + icon('edit') + esc(crText('edit')) + '</button>' : '') +
          (inactive
            ? '<p class="helper">Item de uso temporário ou especial, sem bônus permanente aplicado.</p>'
            : ((def || w) && !x.made
                ? field(
                    'data-quality="' + attr(ky) + '"',
                    'Qualidade padrão (%)',
                    build.quality?.[ky] ?? fullQuality,
                    0,
                    40,
                  )
                : '') +
              (parts.length
                ? '<div class="polar"><button class="link" data-extreme="worst" data-where="' +
                  slot +
                  '">Mínimos</button><button class="link" data-extreme="best" data-where="' +
                  slot +
                  '">Máximos</button></div>'
                : '')) +
          values
            .map(
              (v, i) =>
                '<div class="modrow ' +
                (off.includes(i) ? 'pending' : '') +
                '"><span>' +
                (off.includes(i) ? '◇ ' : '') +
                esc(labels[i] || v) +
                '</span><div>' +
                (!inactive
                  ? parts
                      .filter((q) => q.i === i)
                      .map((q) =>
                        field(
                          'data-roll="' + attr(q.k) + '"',
                          q.lo + ' a ' + q.hi,
                          q.val,
                          q.lo,
                          q.hi,
                          Number.isInteger(q.lo) && Number.isInteger(q.hi) ? 1 : 0.01,
                        ),
                      )
                      .join('')
                  : '') +
                '</div></div>',
            )
            .join('') +
          (inactive ? '' : extrasHTML(x, slot)) +
          '</details>'
        );
      })
      .join('') +
    (!t.items.length ? '<p class="helper">Equipe um item para ajustar seus valores aqui.</p>' : '') +
    '</div></div>';
  updateTotals();
  if (!$('simulation').open) $('simulation').showModal();
}
function updateTotals() {
  const t = gearTotals(),
    b = budget(t);
  const lines = (label, value) =>
    '<div class="totalrow"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  let s =
    loadTabs('wide') +
    spiritPanel(t, b) +
    '<div class="balance">' +
    lines(ptxt('campaign'), fmtNum(baseStats().spirit));
  if (t.passiveSpirit) s += lines(tt('normal'), fmtNum(t.passiveSpirit));
  for (const row of t.items) {
    if (row.spirit || row.local.spirit != null) s += lines(row.x.n, '+' + fmtNum(row.spirit));
    if ($('base-' + row.slot)) $('base-' + row.slot).textContent = row.summary.join(' · ');
  }
  if (t.spiritInc) s += lines('Bônus global', fmtNum(t.spiritInc) + '%');
  if (t.noSpirit) s += lines('Sem espírito', '0');
  for (const { g, m } of b.charges)
    s += lines(g.n, m.enabled ? (m.missing ? 'Pendente' : '−' + m.spirit) : 'Desligada');
  t.manaRegen += b.mp;
  t.lifeRegen += ((b.hp * t.life) / 100) * (1 + t.regenRate / 100);
  s +=
    '</div><h2>Atributos calculados</h2><p class="helper">Valores parciais, sem limites de resistência nem penalidades da campanha. Os atributos das peças já incluem 2 de vida por Força e 2 de mana por Inteligência.</p>';
  for (const [k, n] of Object.entries(metricLabels)) if (t[k]) s += lines(n, fmtNum(t[k]));
  if (t.tallies.size)
    s +=
      '<details class="unmapped"><summary>' +
      esc(ptxt('tallies')) +
      ' · ' +
      t.tallies.size +
      '</summary><p class="helper">' +
      esc(ptxt('tallyNote')) +
      '</p><div class="tallies" translate="no">' +
      [...t.tallies.values()]
        .sort((a, b) => b.count - a.count)
        .map((entry) => '<p>' + esc(tallyText(entry)) + (entry.count > 1 ? '<small>× ' + entry.count + '</small>' : '') + '</p>')
        .join('') +
      '</div></details>';
  s += passiveSummary(t);
  if (t.waiting?.length)
    s +=
      '<details class="unmapped"><summary>' +
      dtxt('waiting') +
      ' · ' +
      t.waiting.length +
      '</summary>' +
      t.waiting.map((l) => '<p>' + esc(l.name + ' · ' + l.line) + '</p>').join('') +
      '</details>';
  if (b.hp) s += lines('Vida por segundo · suportes ativos', fmtNum(b.hp) + '%');
  if (t.resMore !== 1) s += lines('Reserva · fator', fmtNum(t.resMore) + '×');
  if (t.spellMore !== 1) s += lines('Dano de magia · fator', fmtNum(t.spellMore) + '×');
  for (const [k, n] of t.levels) s += lines('Níveis · ' + (k || 'todas as habilidades'), '+' + n);
  for (const row of t.weapons) {
    s +=
      '<h3>' +
      esc(slotName(row.slot)) +
      '</h3>' +
      lines('Ataques/s da arma', fmtNum(row.local.rate)) +
      lines('Crítico da arma', fmtNum(row.local.crit) + '%');
    if (row.lifeLeech) s += lines('Roubo de vida · físico total', row.lifeLeech + '%');
    if (row.manaLeech) s += lines('Roubo de mana · físico total', row.manaLeech + '%');
  }
  if (t.allyLifePct || t.allyManaPct)
    s +=
      '<p class="helper">A regeneração dos aliados usa as reservas máximas de vida e mana informadas, incluindo as peças.</p>';
  if (t.items.some((q) => q.off.length))
    s +=
      '<h3>' +
      dtxt('pending') +
      '</h3><p class="helper">' +
      dtxt('explain') +
      '</p>' +
      t.items
        .filter((q) => q.off.length)
        .map(
          (q) =>
            '<details class="unmapped"><summary>' +
            esc(q.x.n) +
            ' · ' +
            q.off.length +
            '</summary>' +
            q.off.map((i) => '<p>' + esc(q.labels[i] || q.values[i]) + '</p>').join('') +
            '</details>',
        )
        .join('');
  $('statTotals').innerHTML =
    s +
    '<p class="helper">A precisão inclui 6 por ponto de Destreza das peças. O roubo de vida indica a fração do dano elegível. A recuperação real também depende do alvo, do dano causado e das regras de recuperação. Bônus por condição, conversões e exceções podem mudar o resultado.</p>';
}
let activeSim = '',
  sQuery = '',
  allSup = false;
function openSim(id) {
  activeSim = id;
  sQuery = '';
  allSup = false;
  const g = byId.get(id);
  $('simName').textContent = g.n + ' · Suportes e valores';
  $('simBody').innerHTML =
    '<div class="simgrid"><div id="workbench"></div><div class="gemchooser"><div class="flex"><h2 id="supNum"></h2><label class="showall"><input type="checkbox" id="allSup"> Todas</label></div><label class="search">' +
    icon('search') +
    '<input type="search" id="findSup" placeholder="Buscar nome ou efeito do suporte…"></label><div id="matches"></div></div></div>';
  $('findSup').oninput = (e) => {
    sQuery = e.target.value;
    listSupport(false);
  };
  $('allSup').onchange = (e) => {
    allSup = e.target.checked;
    listSupport(false);
  };
  refreshSim();
  if (!$('simulation').open) $('simulation').showModal();
}
function refreshSim() {
  return withSkillView(byId.get(activeSim), renderSim);
}
function renderSim() {
  const g = byId.get(activeSim),
    cfg = cfgOf(g),
    t = gearTotals(),
    m = statEngine(g, undefined, t),
    p = build.tuning?.[g.id] || {},
    a = m.sup;
  const pos = $('workbench').scrollTop;
  const ailOpen = $('workbench').querySelector('.ailments')?.open;
  const expanded = $('workbench').querySelector('.damageMath')?.open;
  const opts = (arr, current) =>
    arr
      .map(
        (entry) =>
          '<option value="' +
          entry[0] +
          '" ' +
          (current === entry[0] ? 'selected' : '') +
          '>' +
          esc(entry[1]) +
          '</option>',
      )
      .join('');
  const sockets = skillSockets(g);
  let stat =
    '<div class="resultrow cap"><span>Estatística</span><span>Base</span><span>Com a build</span></div>' +
    m.rows
      .map(
        ([n, b, v, changed, note]) =>
          '<div class="resultrow ' +
          (changed ? 'bumped' : '') +
          '" title="' +
          attr(note) +
          '"><span>' +
          esc(n) +
          '</span><span>' +
          esc(b) +
          '</span><b>' +
          esc(v) +
          '</b></div>',
      )
      .join('');
  if (!m.rows.length)
    stat +=
      '<p class="helper">Não há valores calculáveis para essa combinação. Veja a ficha e os efeitos abaixo.</p>';
  let html =
    '<div class="flex gemstate"><span class="tiny">' +
    pic(g) +
    '</span><div><h3>Encaixes · ' +
    a.length +
    ' de 5</h3><div class="sockets">' +
    sockets +
    '</div></div></div>' +
    skillSetPicker(g) +
    '<div class="simfields">' +
    (cfg.tiers.length
      ? '<label class="statinput">Nível base<select data-tune="lv" ' +
        (cfg.grant ? 'disabled' : '') +
        '>' +
        opts(
          cfg.tiers.map((v) => [v, v]),
          cfg.base,
        ) +
        '</select></label>'
      : '') +
    (g.alt.length
      ? '<label class="statinput">Variante<select data-tune="variant">' +
        opts(
          [g, ...g.alt].map((z, i) => [i, i ? 'Variante ' + (i + 1) : 'Principal']),
          cfg.v,
        ) +
        '</select></label>'
      : '') +
    (m.summon ? field('data-tune="count"', 'Lacaios', m.count, 1, 99) : '') +
    (m.isLegacy ? field('data-tune="banners"', 'Estandartes', p.banners || 1, 1, 5) : '') +
    (m.hasRes
      ? '<label class="showall"><input type="checkbox" data-tune="enabled" ' +
        (m.enabled ? 'checked' : '') +
        '> Reservar</label>'
      : '') +
    '</div>';
  html += (damageBoth(g, damageValue(m.damage)) || loadTabs()) + combatButton() + damagePanel(g, m, t);
  if (g.weapons?.length)
    html +=
      '<p class="helper">Armas aceitas · ' +
      g.weapons.map(weaponLabel).sort(cmp).map(esc).join(', ') +
      '</p>';
  if (m.hasRes)
    html +=
      spiritPanel(t, budget(t)) +
      '<details class="reserveedit"><summary>Conferir reserva</summary><p class="helper">' +
      esc(m.reserveNote) +
      '</p>' +
      field(
        'data-tune="manual"',
        'Reserva total manual (apague para recalcular)',
        p.manual,
        0,
        99999,
        1,
        'Auto',
      ) +
      '</details>';
  const req = Object.entries(m.req)
    .filter(([k, v]) => v)
    .map(([k, v]) => '+' + v + ' ' + k)
    .join(' · ');
  if (req) html += '<p class="helper">Requisitos dos suportes · ' + req + '</p>';
  html +=
    stat +
    '<p class="helper">Prévia parcial. A base usa o nível selecionado. A coluna final inclui os modificadores reconhecidos. Os requisitos ainda precisam ser conferidos no jogo. Passe o mouse sobre uma linha para conferir o escopo.</p>';
  if (a.length)
    html +=
      '<div class="supers">' +
      a
        .map(
          (s) =>
            '<span class="sup"><button data-opensup="' +
            attr(s.id) +
            '">' +
            esc(s.n) +
            '</button><button data-socket="' +
            attr(s.id) +
            '" aria-label="Remover">' +
            icon('x') +
            '</button></span>',
        )
        .join('') +
      '</div>';
  if (m.rest.length)
    html +=
      '<details class="unmapped"><summary>' +
      dtxt('pending') +
      ' · ' +
      m.rest.length +
      '</summary>' +
      '<p>' +
      dtxt('explain') +
      '</p>' +
      m.rest.map(([n, v, local]) => '<p><b>' + esc(n) + '</b> · ' + esc(local || v) + '</p>').join('') +
      '</details>';
  if (m.waiting.length)
    html +=
      '<details class="unmapped"><summary>' +
      dtxt('waiting') +
      ' · ' +
      m.waiting.length +
      '</summary><p>' +
      ct('ownNote') +
      '</p>' +
      m.waiting.map((l) => '<p translate="no"><b>' + esc(l.name) + '</b> · ' + esc(l.line) + '</p>').join('') +
      combatButton() +
      '</details>';
  if (m.notes.length) html += m.notes.map((n) => '<p class="helper">' + esc(n) + '</p>').join('');
  html +=
    '<details class="unmapped"><summary>Como a conta funciona</summary><p>Os aumentos e reduções aplicáveis à mesma estatística são somados. Os fatores de mais e menos são multiplicados separadamente. Por exemplo, 100 com 10% e 20% de aumento e 10% menos resulta em 100 × 1,30 × 0,90 = 117.</p><p>Sem cálculo completo de árvore, condições de combate, qualidade das gemas ou defesas do alvo. Confira também os efeitos das peças em Atributos.</p></details>';
  $('workbench').innerHTML = html;
  if (ailOpen && $('workbench').querySelector('.ailments'))
    $('workbench').querySelector('.ailments').open = true;
  if (expanded && $('workbench').querySelector('.damageMath'))
    $('workbench').querySelector('.damageMath').open = true;
  hydrate($('workbench'));
  $('workbench').scrollTop = pos;
  listSupport(true);
}
function listSupport(keep) {
  const g = byId.get(activeSim),
    allowed = accepted(g, cfgOf(g).v),
    terms = words(sQuery),
    a = build.supports[g.id] || [],
    el = $('matches'),
    pos = keep ? el.scrollTop : 0;
  const list = gems
    .filter(
      (z) => z.kind === 'S' && (allSup || allowed.has(z.u) || a.includes(z.id)) && contains(z.full, terms),
    )
    .sort((x, y) => cmp(x.n, y.n));
  $('supNum').textContent = list.length + (allSup ? ' suportes' : ' compatíveis');
  el.innerHTML =
    list
      .map((s) => {
        const reason = canLink(g, s, a),
          on = a.includes(s.id),
          notes = (s.readLines || s.lines)
            .filter((l) => l[0] === 'm' || /^(Multiplicador|Reserva)/.test(l[1]))
            .map((t) => t[1]);
        return (
          '<div class="gempick ' +
          (on ? 'linked' : '') +
          '"><button data-opensup="' +
          attr(s.id) +
          '" title="Ver ficha"><span class="tiny">' +
          pic(s) +
          '</span><span><b>' +
          esc(s.n) +
          '</b><small>' +
          esc(notes.join(' · ') || s.d) +
          '</small>' +
          (!reason ? '<span data-impact="' + attr(s.id) + '"></span>' : '') +
          (reason ? '<em>' + esc(reason) + '</em>' : '') +
          '</span></button><button class="socketaction" data-socket="' +
          attr(s.id) +
          '" ' +
          (reason ? 'disabled' : '') +
          ' aria-label="' +
          (on ? 'Remover ' : 'Encaixar ') +
          attr(s.n) +
          '">' +
          icon(on ? 'minus' : 'plus') +
          '</button></div>'
        );
      })
      .join('') ||
    '<p class="helper">' +
      (allowed.size
        ? 'Nenhum suporte para essa busca.'
        : 'Sem lista publicada para esta habilidade. Marque Todas para consultar as fichas.') +
      '</p>';
  hydrate(el);
  el.scrollTop = pos;
  previewImpacts(el, g);
}
function setting(id) {
  return ((build.tuning ??= {})[id] ??= {});
}
function persistSim() {
  savePlan();
  refreshSim();
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  const a = el.dataset;
  if ('gear' in a) openStats();
  if ('sim' in a) openSim(a.sim);
  if ('focusgem' in a) $('findSup').focus();
  if ('opensup' in a) {
    const s = byId.get(a.opensup);
    showGeneral(s.n, card(s));
    const btn = $('contentG').querySelector('[data-add]');
    if (btn) {
      delete btn.dataset.add;
      btn.dataset.chosen = s.id;
      const g = byId.get(activeSim),
        reason = canLink(g, s);
      btn.disabled = !!reason;
      btn.textContent =
        reason || ((build.supports[activeSim] || []).includes(s.id) ? localeText('Retirar de') + ' ' : localeText('Vincular a') + ' ') + g.n;
    }
  }
  if ('chosen' in a) {
    $('general').close();
    a.socket = a.chosen;
  }
  if ('socket' in a) {
    const g = byId.get(activeSim),
      s = byId.get(a.socket),
      ar = (build.supports[g.id] ??= []);
    if (ar.includes(s.id)) ar.splice(ar.indexOf(s.id), 1);
    else if (!canLink(g, s, ar)) ar.push(s.id);
    persistSim();
  }
  if ('extreme' in a) {
    const row = gearTotals().items.find((r) => r.slot === a.where);
    for (const v of row.parts) (build.rolls ??= {})[v.k] = v[a.extreme];
    for (const inp of el.closest('.piece').querySelectorAll('[data-roll]'))
      inp.value = build.rolls[inp.dataset.roll];
    savePlan();
    updateTotals();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target,
    a = el.dataset;
  if ('active' in a) {
    setting(a.active).enabled = el.checked;
    savePlan();
    return;
  }
  if ('tune' in a) {
    const g = byId.get(activeSim),
      p = setting(g.id),
      key = a.tune;
    if (key === 'manual' && el.value === '') delete p.manual;
    else if (key === 'frequency') p.frequency = bound(el.value, 0, 1000);
    else
      p[key] =
        el.type === 'checkbox'
          ? el.checked
          : el.tagName === 'SELECT'
            ? +el.value
            : bound(Math.round(+el.value), +el.min, +el.max);
    if (key === 'hitPart' || key === 'variant' || key === 'hand') delete p.frequency;
    if (key === 'variant') {
      delete p.hitPart;
      const allowed = accepted(g, p.variant);
      build.supports[g.id] = (build.supports[g.id] || []).filter((id) => allowed.has(byId.get(id).u));
    }
    persistSim();
  }
  if ('level' in a) {
    build.level = el.value = bound(Math.round(+el.value) || startLevel, 1, 100);
    savePlan();
    if ($('simulation').open) updateTotals();
  }
  for (const k of ['roll', 'quality'])
    if (k in a) {
      const group = k === 'roll' ? 'rolls' : k;
      let n = bound(el.value, +el.min, +el.max);
      if (el.step === '1') n = Math.round(n);
      el.value = n;
      (build[group] ??= {})[a[k]] = n;
      savePlan();
      updateTotals();
    }
});
// Numbers of the classes in the files of Path of Building. The ascendancies come with the tree.
const pobClasses = { Witch: 1, Ranger: 2, Duelist: 3, Shadow: 4, Warrior: 6, Sorceress: 7, Huntress: 8, Mercenary: 9, Monk: 10, Druid: 11 };
// The pieces of one weapon set, with the values and quality of the build.
function piecesOfSet(n) {
  if (currentSet() === n) return gearTotals().items;
  const original = build;
  try {
    build = { ...original, gear: { ...original.gear }, weaponSets: original.weaponSets ? { ...original.weaponSets } : undefined };
    swapHands(build, n);
    return gearTotals().items;
  } finally {
    build = original;
  }
}
function pobXML(lvl) {
  const slotMap = {
    body: 'Body Armour',
    helm: 'Helmet',
    gloves: 'Gloves',
    boots: 'Boots',
    belt: 'Belt',
    ring1: 'Ring 1',
    ring2: 'Ring 2',
    neck: 'Amulet',
    charm1: 'Charm 1',
    charm2: 'Charm 2',
    charm3: 'Charm 3',
    life: 'Flask 1',
    mana: 'Flask 2',
  };
  const links = [],
    w = [],
    nodes = [],
    sockets = [],
    sources = {},
    groups = [];
  const xml = (s) =>
    esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')).replaceAll('&#39;', '&apos;');
  const plan = passiveData && treeOf(build.passives) === passiveData.version ? checkedPassives(build.passives) : null;
  const places = (plan?.ids || []).filter((id) => passiveData.nodes.get(id).kind === 'jewel');
  function item({ x, slot, values }, name, n) {
    const id = nodes.length + 1;
    const key = slot + (n === 2 ? '2' : '') + '.' + x.id;
    const quality = build.quality?.[key] ?? x.plan?.quality ?? fullQuality,
      extras = build.extras?.[key];
    const more = extraRows(x, slot, extras || null),
      way = forgeOf(x, slot, extras || null);
    const raw = x.made
      ? itemAsText(x, quality)
      : [
          ...['Rarity: UNIQUE', x.e, way?.title || baseName(x), 'Quality: ' + quality],
          ...more.filter((row) => row.rune).map((row) => 'Rune: ' + row.rune),
          'Implicits: ' + more.length,
          ...more.map((row) => (row.rune ? '{enchant}{rune}' : row.forge ? '' : '{enchant}') + row.en),
          ...values.slice(0, values.length - more.length).filter(Boolean),
          ...(extras?.enchant ? ['Corrupted'] : []),
        ].join('\n');
    nodes.push('<Item id="' + id + '">\n' + xml(raw) + '\n</Item>');
    if (name) {
      links.push('<Slot name="' + name + '" itemId="' + id + '"/>');
      for (const k of x.keys) sources[idOf(k)] ??= { slot: name, src: 'Item:' + id + ':' + x.e + ', ' + baseName(x) };
    }
    return id;
  }
  for (const row of piecesOfSet(currentSet())) {
    if (row.slot === 'main' || row.slot === 'off') continue;
    if (/^jewel/.test(row.slot)) {
      const place = places.shift();
      if (place) sockets.push('<Socket nodeId="' + place + '" itemId="' + item(row) + '"/>');
      else w.push(row.x.n);
    } else if (slotMap[row.slot]) item(row, slotMap[row.slot]);
    else w.push(row.x.n);
  }
  for (const n of [1, 2])
    for (const row of piecesOfSet(n))
      if (row.slot === 'main' || row.slot === 'off') item(row, 'Weapon ' + (row.slot === 'main' ? 1 : 2) + (n === 2 ? ' Swap' : ''), n);
  function gem(x, level) {
    if (!x.pob) {
      w.push(x.n);
      return '';
    }
    const [game, variant, skill] = x.pob;
    return (
      '<Gem enabled="true" nameSpec="' +
      xml(x.e) +
      '" skillId="' +
      xml(skill) +
      '" ' +
      (game ? 'gemId="' + xml(game) + '" variantId="' + xml(variant) + '" ' : '') +
      'level="' +
      (level || 1) +
      '" quality="0" count="1" enableGlobal1="true" enableGlobal2="true"/>'
    );
  }
  for (const id of orderedSkills(build)) {
    const g = byId.get(id);
    if (!g) continue;
    const source = sources[id],
      opt = build.tuning?.[id] || {},
      supports = build.supports[id] || [],
      sets = boundSets(g);
    if (g.kind === 'H' && !supports.length) continue;
    if (g.kind === 'H' && !source) {
      w.push(g.n);
      continue;
    }
    const main = gem(g, cfgOf(g).base);
    if (!main) continue;
    groups.push(
      '<Skill enabled="' +
        (opt.enabled !== false) +
        '" ' +
        (source ? 'source="' + xml(source.src) + '" slot="' + xml(source.slot) + '" ' : '') +
        (opt.count ? 'groupCount="' + opt.count + '" ' : '') +
        'mainActiveSkill="1" set1="' +
        sets.includes(1) +
        '" set2="' +
        sets.includes(2) +
        '" set3="true">' +
        main +
        supports.map((k) => gem(byId.get(k), 1)).join('') +
        '</Skill>',
    );
  }
  const { buildVersion, exportedAt } = exportMetadata();
  const stamp = "Exile's Almanac v" + buildVersion + ' · ' + exportedAt;
  const ofSet = (n) => plan.ids.filter((id) => plan.sets?.[id] === n).join();
  const ofAttribute = (key) => plan.ids.filter((id) => plan.attributes[id] === key).join();
  const tree = plan
    ? '<Tree activeSpec="1"><Spec title="' +
      xml(build.name) +
      '" treeVersion="' +
      plan.tree.replace('.', '_') +
      '" classInternalId="' +
      (pobClasses[plan.cls] || '') +
      '" ascendancyInternalId="' +
      xml(passiveData.classes[plan.cls][plan.asc] || '') +
      '" secondaryAscendClassId="0" masteryEffects="" nodes="' +
      plan.ids.join() +
      '">' +
      [1, 2].map((n) => (ofSet(n) ? '<WeaponSet' + n + ' nodes="' + ofSet(n) + '"/>' : '')).join('') +
      '<Sockets>' +
      sockets.join('') +
      '</Sockets><Overrides><AttributeOverride strNodes="' +
      ofAttribute('str') +
      '" dexNodes="' +
      ofAttribute('dex') +
      '" intNodes="' +
      ofAttribute('int') +
      '"/></Overrides></Spec></Tree>\n'
    : '';
  const s =
    '<?xml version="1.0" encoding="UTF-8"?>\n<PathOfBuilding2>\n<Build targetVersion="0_1" viewMode="SKILLS" level="' +
    bound(Math.round(lvl), 1, 100) +
    '" ' +
    (plan ? 'className="' + xml(plan.cls) + '" ascendClassName="' + xml(plan.asc || 'None') + '" ' : '') +
    'mainSocketGroup="1" characterLevelAutoMode="false"/>\n' +
    tree +
    '<Items activeItemSet="1" weaponSet="' +
    currentSet() +
    '">' +
    nodes.join('\n') +
    '<ItemSet id="1" weaponSet="' +
    currentSet() +
    '">' +
    links.join('') +
    '</ItemSet></Items>\n<Skills activeSkillSet="1"><SkillSet id="1">' +
    groups.join('') +
    '</SkillSet></Skills>\n<Notes>' +
    xml([build.notes, stamp].filter(Boolean).join('\n\n')) +
    '</Notes>\n</PathOfBuilding2>';
  return { s, w };
}
function pobPrompt() {
  const { w } = pobXML(levelOf());
  showGeneral(
    'Path of Building · PoE 2',
    '<p>Leva classe, árvore, os dois conjuntos de armas, itens, joias, gemas, suportes e anotações. No Path of Building Community para PoE 2, cole o código na tela de importação.</p>' +
      field('id="pobLevel"', 'Nível do personagem', levelOf(), 1, 100) +
      '<p class="fine">Confira no PoB as habilidades de itens, as condições e o encaixe de cada joia. Reserva ajustada à mão fica só no JSON.</p>' +
      (w.length
        ? '<p class="warn">Sem correspondência para exportar · ' +
          w.map((xmlName) => esc(xmlName)).join(', ') +
          '</p>'
        : '') +
      '<div class="planbuttons"><button class="primary" data-pobcode>' +
      icon('copy') +
      'Copiar código</button><button class="secondary" data-pobxml>' +
      icon('download') +
      'Baixar XML</button></div><div id="pobOut"></div>',
  );
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('button')?.dataset;
  if (!a) return;
  if ('pob' in a) return pobPrompt();
  if (!('pobxml' in a || 'pobcode' in a)) return;
  const { s } = pobXML(+$('pobLevel').value);
  if ('pobxml' in a)
    return downloadBlob(
      'PoB2-' + build.name.replace(/[^a-z0-9À-ÿ-]+/gi, '-') + '-v' + atlasVersion + '.xml',
      s,
      'application/xml',
    );
  try {
    const stream = new Blob([s]).stream().pipeThrough(new CompressionStream('deflate'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let code = '';
    for (let b of bytes) code += String.fromCharCode(b);
    code = btoa(code).replaceAll('+', '-').replaceAll('/', '_');
    if (!$('pobOut')) return;
    $('pobOut').innerHTML = '<p>Código para importar</p><textarea id="poCode" readonly></textarea>';
    $('poCode').value = code;
    $('poCode').select();
    try {
      await navigator.clipboard.writeText(code);
      say('Código copiado');
    } catch {
      say('Use Ctrl+C para copiar o código');
    }
  } catch {
    say('Compactação indisponível neste navegador. Use o XML.');
  }
});
