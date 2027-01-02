'use strict';
// Two sets of equipment in one build: the planned one and what the person wears now. The one in view
// is in the usual fields of the plan, so every screen and calculation reads it without knowing. The
// other waits in build.loadouts.other. Gems, supports, passives and weapon set bindings are shared.
const loadWords = {
  plan: ['Planejado', 'Planned', 'Planeado', 'Prévu', 'Geplant'],
  now: ['Atual', 'Current', 'Actual', 'Actuel', 'Aktuell'],
  group: ['Equipamento em uso nos cálculos', 'Equipment used in the calculations', 'Equipo usado en los cálculos', 'Équipement utilisé dans les calculs', 'Ausrüstung für die Berechnungen'],
  hint: [
    'Itens, valores, runas e nível de cada um. Gemas e árvore são as mesmas.',
    'Items, values, runes and level of each one. Gems and tree are the same.',
    'Objetos, valores, runas y nivel de cada uno. Las gemas y el árbol son los mismos.',
    'Objets, valeurs, runes et niveau de chacun. Gemmes et arbre sont les mêmes.',
    'Gegenstände, Werte, Runen und Stufe getrennt. Gemmen und Baum sind gleich.',
  ],
  empty: [
    'Coloque aqui os itens que você usa hoje.',
    'Put the items you wear today here.',
    'Pon aquí los objetos que usas hoy.',
    'Mets ici les objets que tu portes aujourd’hui.',
    'Lege hier die Gegenstände ab, die du heute trägst.',
  ],
  copyAll: ['Copiar do planejado', 'Copy the planned ones', 'Copiar lo planeado', 'Copier le prévu', 'Geplantes kopieren'],
  have: ['Já tenho', 'I have it', 'Ya lo tengo', 'Je l’ai', 'Habe ich'],
  had: ['Já está no atual', 'Already in the current ones', 'Ya está en el actual', 'Déjà dans l’actuel', 'Schon in der aktuellen'],
  usePlan: ['Usar o planejado', 'Use the planned one', 'Usar el planeado', 'Utiliser le prévu', 'Geplantes nehmen'],
  copied: ['Copiado para o atual', 'Copied to the current ones', 'Copiado al actual', 'Copié dans l’actuel', 'In die aktuellen übernommen'],
  missing: ['Falta', 'Missing', 'Falta', 'Manque', 'Fehlt'],
  where: ['Onde colocar', 'Where to put it', 'Dónde ponerlo', 'Où le mettre', 'Wohin damit'],
  newBuild: ['Nova build', 'New build', 'Nueva build', 'Nouveau build', 'Neuer Build'],
  nowOf: ['Itens atuais desta build', 'Current items of this build', 'Objetos actuales de esta build', 'Objets actuels de ce build', 'Aktuelle Gegenstände dieses Builds'],
  nowDone: ['Itens atuais trocados', 'Current items replaced', 'Objetos actuales cambiados', 'Objets actuels remplacés', 'Aktuelle Gegenstände ersetzt'],
  include: ['Incluir itens atuais', 'Include current items', 'Incluir objetos actuales', 'Inclure les objets actuels', 'Aktuelle Gegenstände einschließen'],
};
const loadText = (key) => wording(loadWords[key]);
const loadFields = ['rolls', 'quality', 'extras', 'level'];
const loadView = (p = build) => (p.loadouts?.view === 'now' ? 'now' : 'plan');
const otherView = (p = build) => (loadView(p) === 'now' ? 'plan' : 'now');
const pieceCount = (gear, hands) => Object.keys(gear || {}).length + Object.keys(hands || {}).length;
const loadCount = (view, p = build) =>
  loadView(p) === view ? pieceCount(p.gear, p.weaponSets?.other) : pieceCount(p.loadouts?.other?.gear, p.loadouts?.other?.hands);
// Put the other equipment in the fields of the plan. Nothing of the plan changes in place, so a copy
// made with {...plan} can be swapped without touching the original.
function swapLoadout(p, view) {
  if (loadView(p) === view) return p;
  const from = p.loadouts?.other || { gear: {} };
  const parked = { gear: p.gear, hands: p.weaponSets?.other || {} };
  for (const field of loadFields) {
    if (p[field] !== undefined) parked[field] = p[field];
    if (from[field] !== undefined) p[field] = from[field];
    // A set without a level starts at the level of the other.
    else if (field !== 'level') delete p[field];
  }
  p.gear = { ...from.gear };
  const hands = from.hands || {};
  if (p.weaponSets || Object.keys(hands).length) p.weaponSets = { active: 1, skills: {}, ...p.weaponSets, other: { ...hands } };
  p.loadouts = { view, other: parked };
  return p;
}
// Work something out with one of the two, and leave the build as it was.
function withLoadout(view, work) {
  if (loadView() === view) return work();
  const original = build;
  try {
    build = swapLoadout({ ...original }, view);
    return work();
  } finally {
    build = original;
  }
}
// What leaves the browser always has the planned equipment in front.
function plannedFirst(p, withNow = true) {
  const copy = loadView(p) === 'plan' ? { ...p } : swapLoadout({ ...p }, 'plan');
  if (!withNow || !loadCount('now', copy)) delete copy.loadouts;
  return copy;
}
// The waiting equipment changes hands together with the one in view.
function swapParkedHands(p) {
  const other = p.loadouts?.other;
  if (!other) return;
  const gear = { ...other.gear },
    hands = {};
  for (const slot of ['main', 'off']) {
    if (gear[slot]) hands[slot] = gear[slot];
    delete gear[slot];
    if (other.hands?.[slot]) gear[slot] = other.hands[slot];
  }
  p.loadouts = { ...p.loadouts, other: { ...other, gear, hands } };
}
// The same checks as the main equipment of an import.
function readLoadouts(src, whole) {
  if (!src?.other || typeof src.other !== 'object') return undefined;
  const clean = (gear, places) =>
    Object.fromEntries(
      Object.entries(gear || {}).filter(([slot, id]) => {
        const x = byId.get(id);
        return Object.hasOwn(slots, slot) && (!places || places.includes(slot)) && x?.kind === 'I' && slotsFor(x, whole).includes(slot);
      }),
    );
  const other = { gear: clean(src.other.gear), hands: clean(src.other.hands, ['main', 'off']) };
  for (const gear of [other.gear, other.hands]) if (gear.main && conflict(byId.get(gear.main), 'main', gear, whole)) delete gear.off;
  const values = readValues(src.other);
  return { view: src.view === 'now' ? 'now' : 'plan', other: { ...other, ...values } };
}

// Copy a piece, with its values, quality and runes, between places with the same name.
function pieceValues(source, key) {
  const pick = (dict) => Object.fromEntries(Object.entries(dict || {}).filter(([name]) => name === key || name.startsWith(key + '.')));
  return Object.fromEntries(['rolls', 'quality', 'extras'].map((field) => [field, pick(source[field])]));
}
function copyPiece(slot, to) {
  // Work from the side of the destination, then go back to the view of the person.
  const view = loadView();
  const plan = swapLoadout({ ...build }, to);
  const from = plan.loadouts.other;
  const id = from?.gear[slot],
    x = byId.get(id);
  if (!x) return;
  const place = freePlace(x, slot, plan.gear);
  const gear = { ...plan.gear };
  if (conflict(x, place, gear)) delete gear[place === 'main' ? 'off' : 'main'];
  gear[place] = id;
  const values = pieceValues(from, slotKey(slot) + '.' + id);
  plan.gear = gear;
  for (const [field, dict] of Object.entries(values))
    plan[field] = { ...plan[field], ...Object.fromEntries(Object.entries(dict).map(([name, value]) => [slotKey(place) + name.slice(slotKey(slot).length), value])) };
  adoptGear(build, swapLoadout(plan, view));
}
// Take the equipment of another copy of the same plan, also what it does not have.
function adoptGear(p, from) {
  for (const field of ['gear', 'weaponSets', 'loadouts', ...loadFields])
    if (from[field] === undefined) delete p[field];
    else p[field] = from[field];
}
// A ring or jewel takes an empty place of its kind when its own is in use.
function freePlace(x, slot, gear) {
  if (!gear[slot] || !/^(?:ring|jewel|charm)/.test(slot)) return slot;
  return slotsFor(x).find((place) => !gear[place]) || slot;
}
// Where the current equipment has this planned piece.
function ownedPiece(id) {
  const now = loadView() === 'now' ? { gear: build.gear, hands: build.weaponSets?.other } : build.loadouts?.other;
  return !!id && [...Object.values(now?.gear || {}), ...Object.values(now?.hands || {})].includes(id);
}
// An imported build gives its equipment to the current one of the open build.
function takeAsCurrent(tmp) {
  const before = { ...build },
    plan = build;
  const other = swapLoadout({ ...plannedFirst(tmp, false) }, 'plan');
  if (currentSet(other) !== currentSet()) swapHands(other, currentSet());
  const parked = { gear: other.gear, hands: other.weaponSets?.other || {} };
  for (const field of loadFields) if (other[field] !== undefined) parked[field] = other[field];
  const next = swapLoadout({ ...build }, 'plan');
  next.loadouts = { view: 'plan', other: parked };
  adoptGear(build, swapLoadout(next, 'now'));
  clearPassiveMemo();
  savePlan();
  undoNotice(loadText('nowDone'), () => {
    if (build !== plan) return;
    adoptGear(build, before);
    savePlan();
    say(localeText('Alteração desfeita'));
  });
}
function copyPlanned() {
  const plan = swapLoadout({ ...build }, 'plan');
  const parked = { gear: { ...plan.gear }, hands: { ...(plan.weaponSets?.other || {}) } };
  for (const field of loadFields) if (plan[field] !== undefined) parked[field] = JSON.parse(JSON.stringify(plan[field]));
  plan.loadouts = { view: 'plan', other: parked };
  adoptGear(build, swapLoadout(plan, 'now'));
}

// In the list of a slot: mark the planned piece as owned, or bring it to the current equipment.
function loadRow(slot, equipped) {
  const now = loadView() === 'now';
  const x = now ? byId.get(build.loadouts.other.gear[slot]) : equipped;
  if (!x || (now && x === equipped)) return '';
  if (!now && ownedPiece(x.id)) return '<p class="helper haveRow" translate="no">' + icon('check') + esc(loadText('had')) + '</p>';
  return (
    '<button type="button" class="haveRow" ' +
    (now ? 'data-use-planned="' : 'data-have="') +
    slot +
    '" translate="no">' +
    (now ? '<span class="tiny">' + pic(x) + '</span><span><small>' + esc(loadText('usePlan')) + '</small><b>' + esc(x.n) + '</b></span>' : icon('check') + '<span><b>' + esc(loadText('have')) + '</b></span>') +
    '</button>'
  );
}
function showLoadout(view) {
  if (loadView() === view) return;
  swapLoadout(build, view);
  clearPassiveMemo();
  savePlan();
  redrawTree?.();
  if ($('simulation').open) {
    if ($('workbench')) refreshSim();
    else openStats();
  }
}
function loadTabs(place = '') {
  return (
    '<div class="loadTabs ' +
    place +
    '" role="group" aria-label="' +
    attr(loadText('group')) +
    '" title="' +
    attr(loadText('hint')) +
    '" translate="no">' +
    ['plan', 'now']
      .map(
        (view) =>
          '<button type="button" data-loadout="' +
          view +
          '" aria-pressed="' +
          (loadView() === view) +
          '">' +
          esc(loadText(view)) +
          '<small>' +
          loadCount(view) +
          '</small></button>',
      )
      .join('') +
    '</div>'
  );
}
// Above the equipment: the two tabs, and the way to start the empty one.
function loadBar() {
  const start = loadView() === 'now' && !loadCount('now');
  return (
    '<div class="loadBar">' +
    loadTabs() +
    (start
      ? '<p translate="no">' +
        esc(loadText('empty')) +
        (loadCount('plan') ? ' <button type="button" class="link" data-copy-planned>' + esc(loadText('copyAll')) + '</button>' : '') +
        '</p>'
      : '') +
    '</div>'
  );
}
// The damage of a skill with the equipment that is not in view.
function otherDamage(g) {
  const view = otherView();
  if (!loadCount(view)) return null;
  const value = withLoadout(view, () => withSkillView(g, () => damageValue(statEngine(g).damage)));
  return value == null ? null : { view, value };
}
function otherShort(g) {
  const other = otherDamage(g);
  return other ? '<span class="otherShort" translate="no">' + esc(loadText(other.view)) + ' <b>' + damageNumber(other.value) + '</b></span>' : '';
}
// "Current 1,200 · Planned 3,400", always in this order.
function damageBoth(g, here) {
  const other = otherDamage(g);
  if (!other || here == null) return '';
  const values = { [loadView()]: here, [other.view]: other.value };
  const change = values.now ? (100 * (values.plan - values.now)) / values.now : 0;
  return (
    '<div class="bothDamage" translate="no">' +
    ['now', 'plan']
      .map((view) => '<button type="button" data-loadout="' + view + '" aria-pressed="' + (loadView() === view) + '"><small>' + esc(loadText(view)) + '</small><b>' + damageNumber(values[view]) + '</b></button>')
      .join('<i>→</i>') +
    (Math.abs(change) >= 0.05 ? '<span class="' + (change > 0 ? 'up' : 'down') + '">' + (change > 0 ? '+' : '') + damageNumber(change) + '%</span>' : '') +
    '</div>'
  );
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-loadout],[data-copy-planned],[data-have],[data-use-planned]');
  if (!button) return;
  const { loadout, have, usePlanned } = button.dataset;
  if (loadout) return showLoadout(loadout);
  const before = { ...build };
  if ('copyPlanned' in button.dataset) copyPlanned();
  else copyPiece(have || usePlanned, 'now');
  $('supportPicker').close();
  clearPassiveMemo();
  savePlan();
  const plan = build;
  undoNotice(loadText('copied'), () => {
    if (build !== plan) return;
    adoptGear(build, before);
    savePlan();
    say(localeText('Alteração desfeita'));
  });
});
