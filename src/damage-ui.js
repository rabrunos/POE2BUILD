'use strict';
// Keep calculator terms independent of the language of the source stat lines.
const dpsText = {
  needShield: [
    'Equipe um escudo compatível com a habilidade.',
    'Equip a compatible shield.',
    'Equipa un escudo compatible.',
    'Équipez un bouclier compatible.',
    'Passenden Schild ausrüsten.',
  ],
  shieldBase: [
    'Armadura local do escudo',
    'Local shield armour',
    'Armadura del escudo',
    'Armure du bouclier',
    'Schildrüstung',
  ],
  shieldInfo: [
    'Sem bônus por distância ou destruição da parede. Ajuste a frequência real para estimar DPS.',
    'Excludes travel and wall destruction bonuses. Set actual frequency for DPS.',
    'Sin bonificación por distancia o destrucción. Ajusta la frecuencia.',
    'Hors distance et destruction du mur. Ajustez la fréquence.',
    'Ohne Entfernung und Mauerzerstörung. Frequenz anpassen.',
  ],
  unitDps: ['DPS por unidade', 'DPS per unit', 'DPS por unidad', 'DPS par unité', 'DPS pro Einheit'],
  units: ['Unidades ativas', 'Active units', 'Unidades activas', 'Unités actives', 'Aktive Einheiten'],
  petHit: ['Ação básica do lacaio', 'Minion basic action', 'Acción básica', 'Action de base', 'Grundaktion'],
  totemHit: ['Ação do totem', 'Totem action', 'Acción del tótem', 'Action du totem', 'Totemaktion'],
  actorHint: [
    'Todas as unidades ativas atingindo o mesmo alvo. Sem comandos, deslocamento ou tempo de invocação. Confira o limite no jogo.',
    'All active units hitting one target. Excludes commands, travel and summon time. Verify limits in game.',
    'Unidades contra un objetivo, sin órdenes ni desplazamiento. Comprueba los límites.',
    'Unités sur une cible, hors ordres et déplacements. Vérifiez la limite.',
    'Alle Einheiten auf ein Ziel, ohne Befehle oder Bewegung. Limit prüfen.',
  ],
  ignite: ['Incêndio', 'Ignite', 'Ignición', 'Embrasement', 'Entzünden'],
  poison: ['Veneno', 'Poison', 'Veneno', 'Poison', 'Gift'],
  bleeding: ['Sangramento', 'Bleeding', 'Sangrado', 'Saignement', 'Blutung'],
  ail: [
    'Afecções · por aplicação',
    'Ailments per application',
    'Achaques por aplicación',
    'Altérations par application',
    'Zustände pro Anwendung',
  ],
  ailHelp: [
    'Simule uma aplicação bem-sucedida. A chance, a sobreposição e o tempo ativo não entram no DPS de acertos.',
    'Preview one successful application. Chance, stacking and uptime are excluded from hit DPS.',
    'Una aplicación exitosa, sin acumulación ni probabilidad.',
    'Une application réussie, hors cumul et probabilité.',
    'Eine erfolgreiche Anwendung, ohne Stapel oder Chance.',
  ],
  resWait: [
    'Requer resistência positiva no alvo',
    'Needs positive target resistance',
    'Requiere resistencia positiva',
    'Résistance positive requise',
    'Positiver Widerstand nötig',
  ],
  Physical: ['Físico', 'Physical', 'Físico', 'Physique', 'Physisch'],
  Cold: ['Frio', 'Cold', 'Frío', 'Froid', 'Kälte'],
  Fire: ['Fogo', 'Fire', 'Fuego', 'Feu', 'Feuer'],
  Lightning: ['Elétrico', 'Lightning', 'Rayo', 'Foudre', 'Blitz'],
  Chaos: ['Caos', 'Chaos', 'Caos', 'Chaos', 'Chaos'],
  Elemental: ['Elemental', 'Elemental', 'Elemental', 'Élémentaire', 'Elementar'],
  All: ['Dano base', 'Base damage', 'Daño base', 'Dégâts de base', 'Grundschaden'],
  hitDps: ['DPS de acertos', 'Hit DPS', 'DPS de golpes', 'DPS des coups', 'Treffer-DPS'],
  hit: ['Acerto médio', 'Average hit', 'Golpe medio', 'Coup moyen', 'Ø Treffer'],
  rate: ['Tentativas/s', 'Attempts/s', 'Intentos/s', 'Tentatives/s', 'Versuche/s'],
  hitOnly: [
    'Requer acerto direto',
    'Needs a direct hit',
    'Requiere golpe directo',
    'Coup direct requis',
    'Direkter Treffer nötig',
  ],
  crit: ['Crítico', 'Critical', 'Crítico', 'Critique', 'Kritisch'],
  chance: [
    'Chance de acertar (%)',
    'Hit chance (%)',
    'Prob. de acierto (%)',
    'Précision (%)',
    'Trefferchance (%)',
  ],
  freq: [
    'Tentativas por segundo',
    'Attempts per second',
    'Intentos por segundo',
    'Tentatives par seconde',
    'Versuche pro Sekunde',
  ],
  auto: ['Automático', 'Auto', 'Auto', 'Auto', 'Auto'],
  required: [
    'Informe a frequência para estimar o DPS desta parte.',
    'Enter the hit attempt rate to estimate DPS for this part.',
    'Indica la frecuencia para estimar los DPS.',
    'Saisissez la fréquence pour estimer les DPS.',
    'Frequenz für DPS eingeben.',
  ],
  source: ['Fonte', 'Source', 'Fuente', 'Source', 'Quelle'],
  partName: ['Parte da habilidade', 'Skill part', 'Parte de habilidad', 'Partie', 'Teil'],
  single: [
    'Uma parte, um alvo, antes das defesas.',
    'One part, one target, before defences.',
    'Una parte y un objetivo, antes de defensas.',
    'Une partie, une cible, avant défenses.',
    'Ein Teil, ein Ziel, vor Abwehr.',
  ],
  noRepeat: [
    'Sem somar projéteis, repetições, afecções ou efeitos secundários.',
    'Excludes extra projectiles, repeats, ailments and secondary effects.',
    'Sin proyectiles adicionales, repeticiones, estados ni efectos secundarios.',
    'Sans projectiles supplémentaires, répétitions, altérations ou effets secondaires.',
    'Ohne weitere Projektile, Wiederholungen, Beeinträchtigungen oder Nebeneffekte.',
  ],
  breakdown: [
    'Ver cálculo e ajustar cenário',
    'Show calculation and settings',
    'Ver cálculo y ajustes',
    'Calcul et réglages',
    'Berechnung und Einstellungen',
  ],
  raw: ['Base', 'Base', 'Base', 'Base', 'Basis'],
  after: ['Após conversões', 'Converted', 'Convertido', 'Converti', 'Umgewandelt'],
  extra: ['Com extras', 'With gains', 'Con extras', 'Avec gains', 'Mit Extras'],
  hitRange: ['Por acerto', 'Per hit', 'Por golpe', 'Par coup', 'Pro Treffer'],
  normal: [
    'Média sem crítico',
    'Non-critical average',
    'Media sin crítico',
    'Moyenne sans critique',
    'Mittel ohne Krit',
  ],
  bonus: ['Bônus crítico', 'Critical bonus', 'Bonificación crítica', 'Bonus critique', 'Kritischer Bonus'],
  armour: [
    'Quebra de armadura estimada por acerto antes das defesas',
    'Estimated armour break per hit before defences',
    'Ruptura de armadura por golpe antes de defensas',
    'Bris d’armure avant défenses',
    'Rüstungsbruch vor Abwehr',
  ],
  dotDps: [
    'Dano contínuo/s',
    'Damage over time/s',
    'Daño continuo/s',
    'Dégâts sur la durée/s',
    'Schaden über Zeit/s',
  ],
  dot: [
    'Depende de dano contínuo',
    'Needs damage over time',
    'Requiere daño continuo',
    'Dégâts sur la durée requis',
    'Benötigt Schaden über Zeit',
  ],
  part: [
    'Depende da parte atingida',
    'Depends on the skill part',
    'Depende de la parte',
    'Dépend de la partie',
    'Abhängig vom Teil',
  ],
  other: [
    'Sem base de acerto calculável para esta habilidade.',
    'No supported hit base for this skill.',
    'Sin base de golpe calculable.',
    'Base de coup non calculable.',
    'Keine berechenbare Trefferbasis.',
  ],
  actor: [
    'Esta invocação ainda não tem uma ação ofensiva simulada.',
    'This summon has no simulated offensive action yet.',
    'Esbirros y tótems requieren cálculos propios.',
    'Les serviteurs et totems nécessitent un calcul distinct.',
    'Diener und Totems benötigen eigene Berechnungen.',
  ],
  weapon: [
    'Equipe uma arma compatível para calcular o dano.',
    'Equip a compatible weapon to calculate damage.',
    'Equipa un arma compatible.',
    'Équipez une arme compatible.',
    'Passende Waffe ausrüsten.',
  ],
  wrong: [
    'A arma equipada não serve para este cálculo.',
    'The equipped weapon cannot be used for this calculation.',
    'El arma no sirve para este cálculo.',
    'Arme incompatible avec ce calcul.',
    'Waffe für diese Berechnung ungeeignet.',
  ],
  dual: [
    'Requer duas espadas ou uma espada de duas mãos.',
    'Requires two swords or a two-handed sword.',
    'Requiere dos espadas o una de dos manos.',
    'Deux épées ou une épée à deux mains requises.',
    'Zwei Schwerter oder ein Zweihandschwert nötig.',
  ],
  hand: ['Mão analisada', 'Selected hand', 'Mano seleccionada', 'Main sélectionnée', 'Gewählte Hand'],
  change: [
    'Impacto dos suportes',
    'Support impact',
    'Impacto de soportes',
    'Effet des soutiens',
    'Unterstützungseffekt',
  ],
  compare: [
    'Cada linha compara a build atual com a mesma build sem aquele suporte.',
    'Each line compares this build with that support removed.',
    'Cada línea compara con la misma build sin ese soporte.',
    'Comparaison avec la même configuration sans ce soutien.',
    'Vergleich mit derselben Konfiguration ohne diese Unterstützung.',
  ],
  corpseWait: [
    'Consuma um cadáver',
    'Consume a corpse',
    'Consume un cadáver',
    'Consommez un cadavre',
    'Leiche verbrauchen',
  ],
  waiting: ['Bônus em espera', 'Bonus pending', 'Bono pendiente', 'Bonus en attente', 'Bonus ausstehend'],
  needs: ['Falta dano', 'Missing damage', 'Falta daño', 'Dégâts manquants', 'Fehlender Schaden'],
  blocked: ['Tipo bloqueado', 'Damage disabled', 'Tipo bloqueado', 'Type bloqué', 'Schaden gesperrt'],
  corpses: [
    'Cadáveres consumidos',
    'Corpses consumed',
    'Cadáveres consumidos',
    'Cadavres consommés',
    'Verbrauchte Leichen',
  ],
  enemyLow: [
    'Alvo com vida baixa',
    'Enemy on low life',
    'Objetivo con poca vida',
    'Cible en vie basse',
    'Gegner mit wenig Leben',
  ],
  selfLow: ['Você com vida baixa', 'You on low life', 'Tienes poca vida', 'Vous en vie basse', 'Wenig Leben'],
  charge: [
    'Você tem uma carga',
    'You have a charge',
    'Tienes una carga',
    'Vous avez une charge',
    'Du hast eine Ladung',
  ],
  infusion: [
    'Você tem uma infusão',
    'You have an infusion',
    'Tienes una infusión',
    'Vous avez une infusion',
    'Du hast eine Infusion',
  ],
  condition: [
    'Depende do combate',
    'Combat condition',
    'Depende del combate',
    'Selon le combat',
    'Kampfabhängig',
  ],
  unknown: [
    'Efeito não simulado',
    'Effect not simulated',
    'Efecto no simulado',
    'Effet non simulé',
    'Effekt nicht simuliert',
  ],
  pending: [
    'Efeitos não simulados',
    'Unmodelled effects',
    'Efectos no simulados',
    'Effets non simulés',
    'Nicht simulierte Effekte',
  ],
  explain: [
    'Estes efeitos podem funcionar no jogo. A prévia ainda não calcula os valores abaixo.',
    'These effects may work in game. This preview does not calculate them yet.',
    'Pueden funcionar en el juego. La vista previa aún no los calcula.',
    'Ces effets peuvent fonctionner en jeu. Le calcul ne les inclut pas encore.',
    'Diese Effekte können im Spiel funktionieren. Sie sind noch nicht berechnet.',
  ],
  unchanged: [
    'Sem mudança no dano estimado',
    'No estimated damage change',
    'Sin cambio en el daño estimado',
    'Dégâts estimés inchangés',
    'Geschätzter Schaden unverändert',
  ],
  stat: [
    'Altera outros atributos',
    'Other stats change',
    'Cambia otros atributos',
    'Autres stats modifiées',
    'Andere Werte ändern sich',
  ],
  needCrit: [
    'Requer críticos',
    'Requires critical hits',
    'Requiere críticos',
    'Coups critiques requis',
    'Kritische Treffer nötig',
  ],
  sourceMissing: [
    'Falta a base de dano',
    'Missing damage base',
    'Falta la base de daño',
    'Base de dégâts manquante',
    'Schadensbasis fehlt',
  ],
  unconfirmed: [
    'Compatibilidade não confirmada',
    'Unconfirmed compatibility',
    'Compatibilidad no confirmada',
    'Compatibilité inconnue',
    'Kompatibilität unbestätigt',
  ],
  notLinked: [
    'Incompatível com esta variante',
    'Incompatible variant',
    'Variante incompatible',
    'Variante incompatible',
    'Inkompatible Variante',
  ],
  estimate: ['Estimativa', 'Estimate', 'Estimación', 'Estimation', 'Schätzung'],
  custom: [
    'Frequência manual',
    'Manual rate',
    'Frecuencia manual',
    'Fréquence manuelle',
    'Manuelle Frequenz',
  ],
  formula: [
    'Referência das fórmulas',
    'Formula reference',
    'Referencia de fórmulas',
    'Référence des formules',
    'Formelreferenz',
  ],
  recovery: ['Recarga', 'Cooldown', 'Recarga', 'Recharge', 'Abklingzeit'],
  cost: ['Custo', 'Cost', 'Coste', 'Coût', 'Kosten'],
  estimated: ['DPS estimado', 'Estimated DPS', 'DPS estimado', 'DPS estimés', 'Geschätzte DPS'],
};
const dtxt = (k) => (dpsText[k] ? wording(dpsText[k]) : k);
const damageNumber = (n) =>
  Number(n.toFixed(2)).toLocaleString(uiTag, {
    maximumFractionDigits: 2,
  });
const damageRange = (v) => v.map(damageNumber).join('–');
const damageValue = (d) => d.dps ?? d.hit ?? d.dot?.value;
const damageMetric = (d) => (d.dps != null ? 'hitDps' : d.hit != null ? 'hit' : 'dotDps');
function bonusStatus(g, s, withGem, withoutGem) {
  const d = withGem.damage,
    before = withoutGem.damage;
  const val = damageValue(d),
    previous = damageValue(before);
  const info = [],
    effects = s.lines.filter(([k]) => k === 'm').map(([, v]) => flat(v));
  let style = 'neutral',
    issue = d.problems.get(s.id);
  if (!accepted(g, cfgOf(g).v).has(s.u)) return ['wait', dtxt(g.target.size ? 'notLinked' : 'unconfirmed')];
  if (!d.reason) {
    if ((s.u === 'Withering_Touch' || s.u === 'Chaotic_Freeze') && !d.types.has('Chaos')) issue = 'Chaos';
    if (
      effects.some((t) => t.includes('do dano de ataques fisicos') && t.includes('roubado')) &&
      !d.types.has('Physical')
    )
      issue = 'Physical';
    if (effects.some((t) => /bonus de dano critico|chance de golpe critico/.test(t)) && d.chance === 0)
      issue = 'needCrit';
    if (s.u === 'Fire_Penetration_II' && !d.types.has('Fire')) issue = 'Fire';
    if (s.u === 'Elemental_Penetration' && ![...d.types].some((t) => hitElements.includes(t)))
      issue = 'Elemental';
  }
  const compare = (a, b, k) => {
    if (a == null || b == null || Math.abs(a - b) < 0.0001) return;
    style = a > b ? 'up' : 'down';
    const change = b ? (100 * (a - b)) / b : a - b;
    info.push((change > 0 ? '+' : '') + damageNumber(change) + (b ? '% ' : ' ') + dtxt(k));
  };
  if (damageMetric(d) === damageMetric(before)) compare(val, previous, damageMetric(d));
  if (d.hit != null) compare(d.dot?.value, before.dot?.value, 'dotDps');
  for (const a of d.ailments || []) {
    const prev = before.ailments?.find((l) => l.k === a.k);
    if (prev) compare(a.value, prev.value, a.k);
    else if (a.value) info.push(dtxt(a.k) + ' · ' + damageNumber(a.value) + '/s');
  }
  if (issue) {
    const why =
      issue === 'resWait'
        ? ct('resWait')
        : issue.startsWith('blocked')
          ? dtxt('blocked') + ' · ' + dtxt(issue.slice(7))
          : [...elements, 'Elemental', 'All'].includes(issue)
            ? dtxt('needs') + ' · ' + dtxt(issue)
            : dtxt(issue === 'corpses' ? 'corpseWait' : issue);
    info.push(dtxt('waiting') + ' · ' + why);
    style = 'wait';
  }
  const held = withGem.waiting.filter((w) => w.id === s.id);
  if (held.length && !issue) {
    info.push(dtxt('waiting') + ' · ' + held[0].line);
    if (style === 'neutral') style = 'wait';
  }
  const pending = withGem.rest.filter(([name]) => name === s.n);
  const statChanges = withGem.rows.filter(
    (row) =>
      !/^Custo|^Multiplicador de custo/.test(row[0]) &&
      row[3] &&
      !withoutGem.rows.some((r) => r[0] === row[0] && r[2] === row[2]),
  );
  if (!info.length) {
    if (statChanges.length) info.push(dtxt('stat') + ' · ' + statChanges[0][0]);
    else if (d.reason && d.rules.some((r) => r.id === s.id)) info.push(dtxt('sourceMissing'));
    else if (
      pending.some(([, v]) =>
        /\b(se|contra|quando|enquanto|por inimigo|recentemente|ao atingir|ao matar|resistencia)\b/.test(
          flat(v),
        ),
      )
    )
      info.push(dtxt('condition'));
    else if (!pending.length) info.push(dtxt('unchanged'));
  }
  if (pending.length) info.push(dtxt('unknown') + (pending.length > 1 ? ' ×' + pending.length : ''));
  const cost = (m) => m.rows.find((r) => /^Custo de mana/.test(r[0]))?.[2];
  if (cost(withGem) && cost(withoutGem) && cost(withGem) !== cost(withoutGem))
    info.push(dtxt('cost') + ' ' + cost(withoutGem) + ' → ' + cost(withGem));
  return [style, info.join(' · ')];
}
function impactOf(g, s, gear, now) {
  const ids = now.sup.map((v) => v.id),
    on = ids.includes(s.id);
  const other = statEngine(g, on ? ids.filter((id) => id !== s.id) : [...ids, s.id], gear);
  return bonusStatus(g, s, on ? now : other, on ? other : now);
}
function impactMarkup([style, label]) {
  return `<span class="bonusImpact ${style}" translate="no">${esc(label)}</span>`;
}
// Only simulate nearby candidates. Repeated searches must not retain detached nodes.
const impactWatchers = new WeakMap();
function previewImpacts(list, g) {
  impactWatchers.get(list)?.disconnect();
  const gear = gearTotals(),
    now = statEngine(g, undefined, gear);
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || !list.contains(e.target)) continue;
        watcher.unobserve(e.target);
        const s = byId.get(e.target.dataset.impact);
        if (s) e.target.innerHTML = impactMarkup(impactOf(g, s, gear, now));
      }
    },
    { root: list, rootMargin: '200px 0px' },
  );
  impactWatchers.set(list, watcher);
  for (const el of list.querySelectorAll('[data-impact]')) watcher.observe(el);
}
function damagePanel(g, m, t) {
  const d = m.damage,
    cfg = build.tuning?.[g.id] || {},
    num = damageNumber;
  const row = (a, b) => `<div class="damageRow"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
  const options = (key, title, values, chosen) =>
    `<label class="statinput">${esc(title)}<select data-tune="${key}">${values.map((v, i) => `<option value="${i}" ${i === chosen ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`;
  const sections = [];
  if (d.reason) sections.push(`<p class="helper">${dtxt(d.reason)}</p>`);
  else {
    const hit = d.hit != null;
    const chips = [];
    if (hit)
      chips.push(
        [dtxt('hit'), num(d.hit)],
        [dtxt('rate'), d.freq == null ? '—' : num(d.freq)],
        [dtxt('crit'), num(d.chance * 100) + '%'],
      );
    const lines = d.lines
      .map(
        ({ el, range, blocked }) =>
          `<div class="dmgType" data-element="${el}"><span>${dtxt(el)}</span><b>${blocked ? dtxt('blocked') : damageRange(range)}</b></div>`,
      )
      .join('');
    const details = [];
    if (hit) {
      details.push(row(dtxt('source'), d.source + (d.coef ? ' × ' + num(d.coef * 100) + '%' : '')));
      if (d.shield) details.push(row(dtxt('shieldBase'), num(d.shield.armour)));
      for (const l of d.lines) {
        details.push(row(dtxt(l.el) + ' · ' + dtxt('raw'), damageRange(l.base)));
        details.push(
          row(dtxt('after') + ' → ' + dtxt('extra'), damageRange(l.converted) + ' → ' + damageRange(l.total)),
        );
        if (!l.blocked)
          details.push(
            row(
              dtxt('hitRange'),
              '(1 ' +
                (l.inc < 0 ? '−' : '+') +
                ' ' +
                num(Math.abs(l.inc)) +
                '%) × ' +
                num(l.more) +
                ' → ' +
                damageRange(l.range),
            ),
          );
      }
      for (const r of d.traces)
        details.push(
          row(
            r.source || g.n,
            r.kind === 'deny'
              ? dtxt('blocked') + ' · ' + dtxt(r.type)
              : dtxt(r.from) +
                  ' → ' +
                  dtxt(r.to) +
                  ' · ' +
                  num(r.value) +
                  '%' +
                  (r.add ? ' (+' + damageRange(r.add) + ')' : ''),
          ),
        );
      details.push(
        row(dtxt('normal'), num(d.mean)),
        row(dtxt('bonus'), num(100 * d.bonus) + '%'),
        row(ct('before'), num(d.mean) + ' × (1 + ' + num(100 * d.chance) + '% × ' + num(d.bonus) + ')'),
      );
      for (const line of d.lines)
        if (Math.abs(line.raw - line.net) > 1e-6)
          details.push(row(dtxt(line.el) + ' · ' + ct('target'), num(line.raw) + ' → ' + num(line.net)));
      if (d.addedTime) details.push(row(localeText('Tempo de Ataque Adicionado'), num(d.addedTime) + ' s'));
      if (d.cd) details.push(row(dtxt('recovery'), num(d.cd) + ' s'));
      if (d.dps != null)
        details.push(
          row(
            dtxt('hitDps'),
            num(d.hit) +
              ' × ' +
              num(100 * d.accuracy) +
              '% × ' +
              num(d.freq) +
              (d.units > 1 ? ' × ' + d.units : '') +
              ' = ' +
              num(d.dps),
          ),
        );
    }
    const settings = [];
    if (hit && g.te.includes('Attack'))
      settings.push(field('data-tune="accuracy"', dtxt('chance'), cfg.accuracy ?? 100, 0, 100, 1));
    if (hit)
      settings.push(
        field(
          'data-tune="frequency"',
          dtxt('freq'),
          cfg.frequency || '',
          0,
          1000,
          0.01,
          d.rate ? num(d.rate) : dtxt('auto'),
        ),
      );
    const controls = [];
    if (d.actor && !m.summon)
      controls.push(field('data-tune="units"', dtxt('units'), d.units, 1, d.actor === 'pet' ? 10 : 99));
    if (d.parts.length > 1)
      controls.push(
        options(
          'hitPart',
          dtxt('partName'),
          d.parts.map((part, i) => part.name || String(i + 1)),
          d.index,
        ),
      );
    if (d.dual)
      controls.push(
        options(
          'hand',
          dtxt('hand'),
          t.weapons.map((w) => w.x.n),
          cfg.hand || 0,
        ),
      );
    for (const k of d.conditions)
      controls.push(
        k === 'corpses'
          ? field(
              'data-tune="corpses"',
              dtxt(k),
              cfg[k] || 0,
              0,
              d.rules.some((r) => r.kind === 'corpses') ? 10 : 1,
            )
          : `<label class="showall"><input type="checkbox" data-tune="${k}" ${cfg[k] ? 'checked' : ''}>${dtxt(k)}</label>`,
      );
    const ail =
      hit && d.actor !== 'pet'
        ? `<details class="ailments"><summary>${dtxt('ail')}${d.ailments?.length ? ' · ' + d.ailments.length : ''}</summary>
    <p class="helper">${dtxt('ailHelp')}</p>
    <div class="ailFlags">${['bleeding', 'poison', 'ignite'].map((k) => `<label><input type="checkbox" data-tune="${k}" ${cfg[k] ? 'checked' : ''}>${dtxt(k)}</label>`).join('')}</div>
    ${(d.ailments || []).map((a) => row(dtxt(a.k) + (a.chance ? ' · +' + num(a.chance) + '%' : ''), num(a.value) + '/s × ' + num(a.duration) + ' s')).join('')}</details>`
        : '';
    const main = d.dps ?? d.dot?.value;
    const title = d.dps != null ? 'hitDps' : d.dot ? 'dotDps' : 'hit';
    sections.push(`<section class="dpsBox" translate="no">
 ${controls.length ? '<div class="damageFields">' + controls.join('') + '</div>' : ''}
 <div class="damageLead"><div><span>${dtxt(title)}</span><strong>${num(main ?? d.hit)}</strong></div><small>${dtxt(d.custom ? 'custom' : 'estimate')}<br>${esc(d.source)}</small></div>
 ${d.actor ? row(dtxt(d.actor === 'pet' ? 'petHit' : 'totemHit') + (d.actorLevel ? ' · Lv. ' + d.actorLevel : ''), dtxt('units') + ' × ' + d.units) + (d.perUnit != null ? row(dtxt('unitDps'), num(d.perUnit)) : '') + '<small class="scopeNote">' + dtxt('actorHint') + '</small>' : ''}
 ${chips.length ? '<div class="damageChips">' + chips.map(([k, v]) => '<div>' + k + '<b>' + v + '</b></div>').join('') + '</div>' : ''}
 ${lines ? '<div class="dmgTypes">' + lines + '</div>' : ''}
 ${d.dot ? row(dtxt('dotDps') + ' · ' + dtxt(d.dot.el), num(d.dot.value)) : ''}
 ${d.armour != null ? row(dtxt('armour'), num(d.armour)) : ''}
 ${d.shield && d.freq == null ? '<p class="helper">' + dtxt('shieldInfo') + '</p>' : ''}
 ${hit && d.freq == null ? '<p class="helper">' + dtxt('required') + '</p>' : ''}
 ${ail}
 <details class="damageMath" ${d.shield && d.freq == null ? '<p class="helper">' + dtxt('shieldInfo') + '</p>' : ''}
 ${hit && d.freq == null ? 'open' : ''}><summary>${dtxt('breakdown')}</summary>
 <div class="damageFields">${settings.join('')}</div>${details.join('')}
 <p class="helper">${dtxt('noRepeat')} <a target="_blank" rel="noopener noreferrer" href="https://github.com/rabrunos/poe2-almanac#damage-estimates">${dtxt('formula')} ↗</a></p></details>
 <small class="scopeNote">${ct('single')}</small></section>`);
  }
  if (m.sup.length)
    sections.push(`<div class="impactList"><h3>${dtxt('change')}</h3>
 ${m.sup.map((s) => `<div><button data-opensup="${attr(s.id)}">${esc(s.n)}</button>${impactMarkup(impactOf(g, s, t, m))}</div>`).join('')}
 <small>${dtxt('compare')}</small></div>`);
  return sections.join('');
}
