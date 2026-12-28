'use strict';
// One plan. gear holds shared slots and the equipped hands; only the two
// inactive hands are parked. Stable slot keys keep two identical items distinct.
const wsWords = {
  sets: ['Conjunto de armas', 'Weapon set', 'Conjunto de armas', 'Ensemble d’armes', 'Waffenset'],
  wrong: [
    'Nenhuma arma compatível nos conjuntos marcados',
    'No compatible weapon in the selected sets',
    'Ninguna arma compatible en los conjuntos elegidos',
    'Aucune arme compatible dans les ensembles cochés',
    'Keine passende Waffe in den gewählten Sets',
  ],
  common: ['Comum', 'Shared', 'Común', 'Commun', 'Gemeinsam'],
  both: ['Ambos', 'Both', 'Ambos', 'Les deux', 'Beide'],
  use: ['Usar com', 'Use with', 'Usar con', 'Utiliser avec', 'Nutzen mit'],
  edit: ['Alocar em', 'Allocate to', 'Asignar a', 'Attribuer à', 'Zuweisen zu'],
  move: ['Mover para', 'Move to', 'Mover a', 'Déplacer vers', 'Verschieben nach'],
  active: ['Cálculos', 'Calculations', 'Cálculos', 'Calculs', 'Berechnungen'],
  restricted: [
    'Apenas pontos comuns',
    'Shared points only',
    'Solo puntos comunes',
    'Points communs uniquement',
    'Nur gemeinsame Punkte',
  ],
  limit: [
    'Acima dos 24 pontos padrão',
    'Above the default 24 points',
    'Más de 24 puntos normales',
    'Au-delà des 24 points de base',
    'Über den üblichen 24 Punkten',
  ],
  xml: [
    'XML e código usam só o conjunto ativo. O JSON guarda os dois.',
    'XML and code use only the active set. JSON saves both.',
    'XML y código usan el conjunto activo. JSON guarda ambos.',
    'XML et code ne gardent que l’ensemble actif. JSON garde les deux.',
    'XML und Code nutzen nur das aktive Set. JSON speichert beide.',
  ],
};
const wsText = (key) => wsWords[key][supportedLanguages.indexOf(uiLanguage)] || wsWords[key][1];
const wsLabel = (n) => (n === 1 ? 'I' : n === 2 ? 'II' : wsText('common'));
const currentSet = (p = build) => (p.weaponSets?.active === 2 ? 2 : 1);
function handsFor(p, n) {
  const hands = n === currentSet(p) ? p.gear : p.weaponSets?.other;
  return { main: hands?.main, off: hands?.off };
}
function grantSets(g, p) {
  const has = (id) => byId.get(id)?.keys?.includes(g.u);
  if (Object.entries(p.gear).some(([slot, id]) => slot !== 'main' && slot !== 'off' && has(id)))
    return [1, 2];
  return [1, 2].filter((n) => Object.values(handsFor(p, n)).some(has));
}
function worksWith(g, p, n) {
  if (g.kind === 'H') return grantSets(g, p).includes(n);
  const { main, off } = handsFor(p, n);
  const right = byId.get(main),
    left = byId.get(off);
  const kind = (item) =>
    item && (item.arms?.[0] || weaponSlots[item.t] || data.weaponType?.[data.raw[item.v[0]]?.[3]]);
  const pair = [kind(right), kind(left)];
  // Some requirements are stricter than the catalog's list of alternatives.
  if (g.u === 'Cyclone' || g.u === 'Gladiators_Prowess')
    return (g.u === 'Cyclone' && pair[0] === 'Two Hand Sword') || pair.every((k) => k === 'One Hand Sword');
  if (g.u === 'Duplicity') return pair[0] === 'Dagger' && (pair[1] === 'Dagger' || left?.t === 'Broquéis');
  const req = g.lines?.find((line) =>
    /^Requer: (Escudo Blindado|Qualquer Escudo|Armadilhas)$/.test(line[1]),
  )?.[1];
  if (req === 'Requer: Armadilhas') return pair.includes('Trap');
  if (req === 'Requer: Escudo Blindado')
    return pair[1] === 'Shield' && !!data.bases[data.raw[left.v[0]]?.[3]]?.Armour;
  const types = g.weapons?.length ? g.weapons : g.arms || [];
  if (req === 'Requer: Qualquer Escudo' || types.includes('Shield')) return pair[1] === 'Shield';
  return !types.length || types.some((type) => (type === 'None' ? !right : pair.includes(type)));
}
function boundSets(g, p = build) {
  if (g.kind === 'H') return grantSets(g, p);
  const only = p.weaponSets?.skills[g.id];
  return only ? [only] : [1, 2];
}
function inSet(id, p = build, n = currentSet(p)) {
  const g = byId.get(id);
  return !!g && boundSets(g, p).includes(n) && worksWith(g, p, n);
}
function selectedView(g, p = build) {
  return [currentSet(p), 3 - currentSet(p)].find((n) => inSet(g.id, p, n));
}
// Use a synchronous read-only view for a skill's own numbers, without changing
// the character, selected equipment or storage when opening its details.
function withSkillView(g, render) {
  const n = selectedView(g) || boundSets(g)[0];
  if (!n || currentSet() === n) return render();
  const original = build;
  try {
    build = {
      ...original,
      gear: { ...original.gear },
      weaponSets: original.weaponSets ? { ...original.weaponSets } : undefined,
    };
    swapHands(build, n);
    return render();
  } finally {
    build = original;
  }
}
function skillMark(g) {
  const sets = boundSets(g);
  const label = !selectedView(g) ? 'X' : sets.length === 1 ? wsLabel(sets[0]) : '';
  if (!label) return '';
  const title = label === 'X' ? wsText('wrong') : wsText('sets') + ' ' + label;
  return `<span class="wsMark" data-mark="${label}" title="${attr(title)}" aria-label="${attr(title)}" translate="no">${label}</span>`;
}
const allGearIDs = (p) => [...Object.values(p.gear), ...Object.values(p.weaponSets?.other || {})];
const liveSkills = (p) =>
  new Set([...p.gems, ...allGearIDs(p).flatMap((id) => (byId.get(id)?.keys || []).map(idOf))]);
function ensureSets(p) {
  return (p.weaponSets ??= { active: 1, other: {}, skills: {} });
}
function swapHands(p, target) {
  if (currentSet(p) === target || ![1, 2].includes(target)) return;
  p.skillOrder ??= orderedSkills(p);
  const sets = ensureSets(p),
    next = {};
  for (const slot of ['main', 'off']) {
    if (p.gear[slot]) next[slot] = p.gear[slot];
    if (sets.other[slot]) p.gear[slot] = sets.other[slot];
    else delete p.gear[slot];
  }
  sets.other = next;
  sets.active = target;
}
function readSets(p, src) {
  if (!src || ![1, 2].includes(src.active) || !src.other || !src.skills) throw Error('Invalid weapon sets');
  const sets = ensureSets(p);
  sets.active = src.active;
  for (const [slot, id] of Object.entries(src.other)) {
    const item = byId.get(id);
    if (!['main', 'off'].includes(slot) || item?.kind !== 'I' || !slotsFor(item).includes(slot))
      throw Error('Invalid hand');
    sets.other[slot] = id;
  }
  for (const gear of [p.gear, sets.other])
    if (gear.main && conflict(byId.get(gear.main), 'main', gear)) throw Error('Conflicting hands');
  for (const [id, n] of Object.entries(src.skills)) {
    if (!p.gems.includes(id) || ![1, 2].includes(n)) throw Error('Invalid skill set');
    sets.skills[id] = n;
  }
}
function handTabs(slot) {
  return `<div class="handTabs" data-hand="${slot}" role="group" aria-label="${attr(wsText('sets') + ' · ' + localeText(slotName(slot)))}">${[
    1, 2,
  ]
    .map((n) => {
      const names = Object.values(handsFor(build, n))
        .filter(Boolean)
        .map((id) => byId.get(id)?.n)
        .join(' + ');
      const hint = wsText('sets') + ' ' + wsLabel(n) + (names ? ' · ' + names : '');
      return `<button type="button" data-weapon-set="${n}" aria-pressed="${n === currentSet()}" title="${attr(hint)}" aria-label="${attr(hint)}" translate="no">${wsLabel(n)}</button>`;
    })
    .join('')}</div>`;
}
function skillSetPicker(g) {
  if (g.kind !== 'G') return '';
  const selected = boundSets(g);
  return `<div class="wsBinding" role="group" aria-label="${attr(wsText('sets'))}"><span>${wsText('sets')}</span>${[1, 2].map((n) => `<label><input type="checkbox" data-skill-set="${attr(g.id)}" value="${n}" ${selected.includes(n) ? 'checked' : ''}> ${wsLabel(n)}</label>`).join('')}${!selectedView(g) ? `<small>${wsText('wrong')}</small>` : ''}</div>`;
}
document.addEventListener('click', (e) => {
  const target = +e.target.closest('[data-weapon-set]')?.dataset.weaponSet;
  if (!target || target === currentSet()) return;
  swapHands(build, target);
  clearPassiveMemo();
  savePlan();
});
document.addEventListener('change', (e) => {
  const id = e.target.dataset.skillSet;
  if (!id || !build.gems.includes(id)) return;
  const sets = ensureSets(build);
  const n = +e.target.value;
  if (e.target.checked) delete sets.skills[id];
  else sets.skills[id] = 3 - n;
  savePlan();
  if ($('simulation').open && activeSim === id) {
    refreshSim();
    $('workbench')
      .querySelector('[data-skill-set][value="' + n + '"]')
      ?.focus({ preventScroll: true });
  }
});
