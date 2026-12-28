'use strict';
// One plan. gear holds shared slots and the equipped hands; only the two
// inactive hands are parked. Stable slot keys keep two identical items distinct.
const wsWords = {
  sets: ['Conjunto de armas', 'Weapon set', 'Conjunto de armas', 'Ensemble d’armes', 'Waffenset'],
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
const inSet = (id, p = build) => !p.weaponSets?.skills[id] || p.weaponSets.skills[id] === currentSet(p);
const allGearIDs = (p) => [...Object.values(p.gear), ...Object.values(p.weaponSets?.other || {})];
const liveSkills = (p) =>
  new Set([...p.gems, ...allGearIDs(p).flatMap((id) => (byId.get(id)?.keys || []).map(idOf))]);
function ensureSets(p) {
  return (p.weaponSets ??= { active: 1, other: {}, skills: {} });
}
function swapHands(p, target) {
  if (currentSet(p) === target || ![1, 2].includes(target)) return;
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
function setBar() {
  const active = currentSet();
  return `<div class="wsBar" role="group" aria-label="${wsText('sets')}"><b>${wsText('sets')}</b>${[1, 2]
    .map((n) => {
      const gear = n === active ? build.gear : build.weaponSets?.other;
      const names = [gear?.main, gear?.off]
        .filter(Boolean)
        .map((id) => byId.get(id)?.n)
        .join(' + ');
      return `<button type="button" data-weapon-set="${n}" aria-pressed="${active === n}" title="${attr(names || wsText('sets') + ' ' + wsLabel(n))}"><strong>${wsLabel(n)}</strong><span translate="no">${esc(names || '—')}</span></button>`;
    })
    .join('')}</div>`;
}
function skillSetPicker(g) {
  const sel = build.weaponSets?.skills[g.id] || 0;
  return `<div class="wsBinding">${wsText('use')} <select data-skill-set="${attr(g.id)}" aria-label="${attr(g.n + ' · ' + wsText('sets'))}">${[0, 1, 2].map((i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${i ? wsLabel(i) : wsText('both')}</option>`).join('')}</select>${!inSet(g.id) ? `<button data-weapon-set="${sel}">${wsText('sets')} ${wsLabel(sel)} ↗</button>` : ''}</div>`;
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
  if (+e.target.value) sets.skills[id] = +e.target.value;
  else delete sets.skills[id];
  savePlan();
});
