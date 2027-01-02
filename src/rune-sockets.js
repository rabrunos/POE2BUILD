'use strict';
// The sockets of an item, drawn over its picture as in the game. Press one to choose what goes in it.
const socketWords = {
  hint: [
    'Toque em um encaixe para colocar uma runa.',
    'Press a socket to put a rune in it.',
    'Toca un engarce para poner una runa.',
    'Touche une châsse pour y mettre une rune.',
    'Tippe auf eine Fassung, um eine Rune einzusetzen.',
  ],
  more: [
    'Encaixe a mais, de base excepcional ou corrupção',
    'Extra socket, from an exceptional base or corruption',
    'Engarce adicional, de base excepcional o corrupción',
    'Châsse en plus, d’une base exceptionnelle ou de la corruption',
    'Zusätzliche Fassung durch außergewöhnliche Basis oder Verderbnis',
  ],
  choose: ['Escolher runa', 'Choose a rune', 'Elegir runa', 'Choisir une rune', 'Rune wählen'],
  empty: ['Retirar runa', 'Remove rune', 'Quitar runa', 'Retirer la rune', 'Rune entfernen'],
};
const socketText = (key) => wording(socketWords[key]);
// The data has the most sockets a base can have. An exceptional base and corruption give one each.
const socketMost = (x) => (x.made ? x.base.s : data.bases[baseName(x)]?.sockets) || 0;
const socketUsual = (most) => (most ? Math.max(1, most - 2) : 0);
const runesOf = (x, slot) => (x.made ? x.plan.runes : build.extras?.[extraKey(x, slot)]?.runes) || [];
// Runes glow inside a socket. Their art differs in where the lit disc is.
function runeLook(name) {
  const rune = crafting.byRune.get(name);
  return rune?.[1] ? '' : ' lit' + (/PerfectRune/.test(crafting.icons[rune?.[5]]?.[0]) ? ' perfect' : '');
}
// What one of these runes gives in the item, with everything that raises it.
function runeGives(x, slot, name) {
  const rows = x.made ? x.rows.map((row, i) => ({ ...row, local: x.uiMods[i] })) : extraRows(x, slot);
  const lines = rows.filter((row) => row.kind === 'rune' && row.rune === name).map((row) => row.local);
  return lines.slice(0, lines.length / runesOf(x, slot).filter((other) => other === name).length);
}
// The items that a place of the data stands for.
function runePlaceName(place) {
  const named = { weapon: 'Armas', armour: 'Armaduras e escudos' }[place];
  if (named) return localeText(named);
  const types = Object.keys(craftTypes);
  const meant = { caster: ['Wand', 'Staff', 'Sceptre'], shield: types.filter(isShield), sword: types.filter((type) => /Sword/.test(type)) }[place];
  return (meant || types.filter((type) => type.toLowerCase() === place)).map(typeLabel).join(', ');
}
// The bubble of a rune: its effect in this item and then what it gives in the others.
function runeHint({ dataset: { rune: name, gives } }) {
  const [, , level, places] = crafting.byRune.get(name);
  const others = new Map();
  for (const [place, lines] of Object.entries(places)) {
    const text = lines.map(craftLine).join('\n');
    if (text !== gives) others.set(text, [...(others.get(text) || []), runePlaceName(place)]);
  }
  return (
    '<strong>' +
    esc(craftName(name)) +
    '</strong>' +
    (gives ? '<p class="gives">' + esc(gives) + '</p>' : '') +
    (others.size ? '<dl>' + [...others].map(([text, where]) => '<dt>' + esc(where.join(', ')) + '</dt><dd>' + esc(text) + '</dd>').join('') + '</dl>' : '') +
    (level ? '<small>' + esc(localeText('Nível') + ' ' + level) + '</small>' : '')
  );
}
// Put a rune in one of the sockets, or take it out without a name. The others close the gap.
function withRune(runes, at, name) {
  const next = [...runes];
  next[at ?? next.length] = name;
  return next.filter(Boolean);
}
// All the rings of an item. "mark" gives the attribute that says what a press does.
function ringsHTML(runes, most, mark, extra = false) {
  if (!most) return '';
  const usual = Math.max(runes.length, socketUsual(most));
  const more = extra && runes.length >= usual && usual < most;
  const tag = mark ? 'button type="button"' : 'span';
  return (
    '<div class="runeSockets">' +
    Array.from({ length: usual + (more ? 1 : 0) }, (_, at) => {
      const name = runes[at];
      const label = name ? craftName(name) : at >= usual ? socketText('more') : crText('socket');
      return (
        '<' + tag + ' class="runeSocket' + (name ? ' filled' : at >= usual ? ' more' : '') + '" ' +
        (mark ? mark(at) + ' ' : '') +
        'title="' + attr(label) + '" aria-label="' + attr(label) + '">' +
        (name ? '<span class="runeFace' + runeLook(name) + '">' + runePicture(name) + '</span>' : at >= usual ? icon('plus') : '') +
        '</' + tag.split(' ')[0] + '>'
      );
    }).join('') +
    '</div>'
  );
}
const socketRings = (x, slot, extra) => ringsHTML(runesOf(x, slot), socketMost(x), (at) => 'data-rune-slot="' + slot + '" data-rune-at="' + at + '"', extra);
// In the window of a place: the item in a good size for a finger, and what each rune gives.
function socketPanel(x, slot) {
  if (!socketMost(x)) return '';
  const b = crafting && craftBaseOf(x);
  const lines = b ? runesOf(x, slot).map((name) => '<li><b>' + esc(craftName(name)) + '</b> ' + esc(runeLines(name, b).map(craftLine).join(' · ')) + '</li>') : [];
  return (
    '<div class="socketPanel"><div class="socketArt">' +
    pic(x) +
    socketRings(x, slot, true) +
    '</div>' +
    (lines.length ? '<ul translate="no">' + lines.join('') + '</ul>' : '<p class="helper">' + esc(socketText('hint')) + '</p>') +
    '</div>'
  );
}

// What can go in the sockets of a base, by kind: runes, soul cores and idols.
const runeKindNames = ['Runas|Runes|Runas|Runes|Runen', 'Núcleos de alma|Soul cores|Núcleos de alma|Noyaux d’âme|Seelenkerne', 'Ídolos|Idols|Ídolos|Idoles|Götzen'];
const runeKind = (rune) => Math.min(rune[1], 2);
function runeChoices(b) {
  const list = crafting.runes.filter((rune) => runeLines(rune[0], b).length);
  return { list, chips: [...new Set(list.map(runeKind))].sort().map((kind) => ['rune' + kind, wording(runeKindNames[kind])]) };
}
function runeListHTML(b, runes, { source, terms, mark }) {
  return runeChoices(b)
    .list.filter((rune) => !source || source === 'rune' + runeKind(rune))
    .filter(([name]) => contains(norm([name, craftName(name), ...runeLines(name, b), ...runeLines(name, b).map(craftLine)].join(' ')), terms))
    .sort((x, y) => x[1] - y[1] || x[4] - y[4] || y[2] - x[2] || cmp(craftName(x[0]), craftName(y[0])))
    .map(([name, , level, , limit]) => {
      const full = limit && runes.filter((other) => other === name).length >= limit;
      return (
        '<button type="button" class="baseRow" ' +
        mark(name) +
        (full ? ' disabled' : '') +
        '><span class="tiny">' +
        runePicture(name) +
        '</span><span translate="no"><b>' +
        esc(craftName(name)) +
        '</b>' +
        runeLines(name, b)
          .map((line) => '<small class="imp">' + esc(craftLine(line)) + '</small>')
          .join('') +
        (level ? '<small>' + esc(localeText('Nível') + ' ' + level) + '</small>' : '') +
        '</span>' +
        icon('plus') +
        '</button>'
      );
    })
    .join('');
}

function setRune(slot, at, name) {
  const x = byId.get(build.gear[slot]);
  if (!x) return;
  const snapshot = gearSnapshot();
  const runes = withRune(runesOf(x, slot), at, name);
  if (x.made) {
    const id = writeMade({ ...readMade(x.id), runes });
    keepItem(id, x.id);
    build.gear = { ...build.gear, [slot]: id };
  } else {
    const key = extraKey(x, slot);
    const extras = { runes: [], enchant: '', anoint: '', ...build.extras?.[key], runes };
    build.extras = { ...build.extras, [key]: extras };
    if (!runes.length && !extras.enchant && !extras.anoint) delete build.extras[key];
  }
  savePlan();
  gearNotice((name ? craftName(name) : socketText('empty')) + ' · ' + x.n, snapshot);
}
// The same window as the other choices of the build. "back" returns to the window of the place.
async function showRunePicker(slot, at, back) {
  const x = byId.get(build.gear[slot]);
  if (!x) return;
  const dialog = $('supportPicker'),
    input = $('supportSearch'),
    list = $('supportOptions');
  try {
    await loadCrafting();
  } catch {
    return say(crText('offline'));
  }
  const b = craftBaseOf(x);
  if (!b) return;
  const runes = runesOf(x, slot),
    current = runes[at];
  let source = '';
  dialog.classList.remove('gearPicking');
  $('supportTitle').textContent = socketText('choose') + ' · ' + x.n;
  input.placeholder = crText('searchMod');
  input.setAttribute('aria-label', crText('searchMod'));
  const draw = () => {
    const { chips } = runeChoices(b);
    list.innerHTML =
      (current
        ? '<button type="button" class="gearPresent" data-rune-pick=""><span class="tiny">' + runePicture(current) + '</span><span translate="no"><small>' + esc(socketText('empty')) + '</small><b>' + esc(craftName(current)) + '</b></span>' + icon('x') + '</button>'
        : '') +
      (chips.length > 1
        ? '<div class="craftChips">' + chips.map(([key, label]) => '<button type="button" data-rune-kind="' + key + '" aria-pressed="' + (source === key) + '">' + esc(label) + '</button>').join('') + '</div>'
        : '') +
      '<div class="baseList">' +
      (runeListHTML(b, runes.filter((_, i) => i !== at), { source, terms: words(input.value), mark: (name) => 'data-rune-pick="' + attr(name) + '"' }) || '<p class="helper">' + localeText('Nenhum resultado') + '</p>') +
      '</div>';
  };
  input.value = '';
  input.oninput = () => (draw(), (list.scrollTop = 0));
  input.onkeydown = null;
  list.onclick = (e) => {
    const kind = e.target.closest('[data-rune-kind]');
    if (kind) {
      source = source === kind.dataset.runeKind ? '' : kind.dataset.runeKind;
      return draw();
    }
    const pick = e.target.closest('[data-rune-pick]');
    if (!pick) return;
    setRune(slot, at, pick.dataset.runePick);
    dialog.close();
    if (back) showGearPicker(slot);
  };
  draw();
  if (!dialog.open) dialog.showModal();
  // A hidden list keeps its old position, so go to the top when it is on the screen.
  list.scrollTop = 0;
  if (!small.matches) input.focus();
}
document.addEventListener?.(
  'click',
  (e) => {
    const ring = e.target.closest?.('[data-rune-slot]');
    if (!ring) return;
    e.stopPropagation();
    hideGearHint();
    const { runeSlot, runeAt } = ring.dataset;
    if ($('sheetModal').open) $('sheetModal').close();
    showRunePicker(runeSlot, +runeAt, !!ring.closest('#supportPicker'));
  },
  true,
);
