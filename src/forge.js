'use strict';
// Runeforging a unique item: it keeps its own lines and gets another base, with other numbers and
// implicit lines. The choice is part of the extras of the piece: build.extras['main.I:451'].forge.
const forgeWords = {
  title: ['Forja rúnica', 'Runeforging', 'Forja rúnica', 'Forge runique', 'Runenschmiede'],
  none: ['Sem forja', 'Not forged', 'Sin forjar', 'Sans forge', 'Ungeschmiedet'],
  note: [
    'A forja troca a base do item. Os atributos próprios dele continuam.',
    'Forging changes the base of the item. Its own modifiers stay.',
    'La forja cambia la base del objeto. Sus modificadores propios se mantienen.',
    'La forge change la base de l’objet. Ses propres attributs restent.',
    'Das Schmieden tauscht die Basis des Gegenstands. Seine eigenen Eigenschaften bleiben.',
  ],
};
const forgeText = (key) => wording(forgeWords[key]);
// The bases that this item can become. Some have versions made for one unique item. They take the
// place of the common one.
function forgeWays(x) {
  if (x.made || x.kind !== 'I' || !crafting?.forge) return [];
  const name = baseName(x);
  const rows = (crafting.forge[crafting.renamed?.[name] || name] || []).filter((row) => !row[4] || row[4].includes(x.e));
  const own = rows.filter(([title]) => !title.startsWith('Runeforged '));
  return (own.length ? own : rows).map(([title, stats, lines, needs], i) => ({ id: String(i + 1), title, stats, lines, needs }));
}
function forgeOf(x, slot, extras = build.extras?.[extraKey(x, slot)]) {
  return (extras?.forge && forgeWays(x).find((way) => way.id === extras.forge)) || null;
}
// What a way changes in the lines: the ones of the old base that go away, by number, and the new ones
// at their best value.
function forgeLines(x, way) {
  const old = (data.bases[baseName(x)]?.implicit || []).map(implicitKey);
  const next = way.lines.map(implicitKey);
  const kinds = uniqueKinds(x);
  const grants = way.lines.find((line) => /^Grants Skill:/.test(line));
  const gone = x.en.flatMap((line, i) => {
    if (kinds[i] === 'implicit') return next.includes(implicitKey(line)) ? [] : [i];
    // A shield can change the skill that comes with it.
    return kinds[i] === 'skill' && grants && old.includes(implicitKey(line)) && !next.includes(implicitKey(line)) ? [i] : [];
  });
  const added = way.lines.filter((line, i) => !old.includes(next[i])).map((line) => line.replace(/\(([\d.]+)-([\d.]+)\)/g, '$2'));
  return { gone: new Set(gone), added };
}
// The numbers that change, such as "Armour 145 → 100", and the lines that come and go.
function forgeSummary(x, way) {
  const before = baseOf(x),
    after = way.stats,
    out = [];
  const change = (label, a, b) => a !== b && out.push(label + ' ' + a + ' → ' + b);
  for (const el of elements) {
    const range = (stats) => (stats[el + 'Max'] ? stats[el + 'Min'] + '–' + stats[el + 'Max'] : '0');
    change(cardText(el), range(before), range(after));
  }
  change(cardText('crit'), fmtNum(before.CritChanceBase || 0) + '%', fmtNum(after.CritChanceBase || 0) + '%');
  change(cardText('rate'), fmtNum(before.AttackRateBase || 0), fmtNum(after.AttackRateBase || 0));
  for (const k of defKeys) change(localeText(metricLabels[k]), before[k] || 0, after[k] || 0);
  const { gone, added } = forgeLines(x, way);
  return [...out, ...added.map((line) => '+ ' + craftLine(line)), ...[...gone].map((i) => '− ' + displayMods(x)[i])];
}
const forgeName = (way) => craftText.bases?.[way.title] || way.title;
// The new base can ask for more.
function forgeNeeds(x, way) {
  const base = crafting.byBase.get(baseName(x))?.q || way.needs;
  const now = ['Nível (\\d+)', '(\\d+) For', '(\\d+) Des', '(\\d+) Int'].map((find) => +(x.r?.match(find)?.[1] || 0));
  return localRequirement(now.map((n, i) => (i ? Math.max(0, n + way.needs[i] - base[i]) : Math.max(n, way.needs[0]))));
}
// Extras with nothing chosen are not worth keeping.
const noExtras = ({ runes = [], enchant, anoint, forge }) => !runes.length && !enchant && !anoint && !forge;
function setForge(slot, id) {
  const x = byId.get(build.gear[slot]);
  if (!x) return;
  const key = extraKey(x, slot),
    snapshot = gearSnapshot(),
    extras = { runes: [], enchant: '', anoint: '', ...build.extras?.[key], forge: id };
  if (!id) delete extras.forge;
  build.extras = { ...build.extras, [key]: extras };
  if (noExtras(extras)) delete build.extras[key];
  savePlan();
  const way = forgeOf(x, slot);
  gearNotice(x.n + ' · ' + (way ? forgeName(way) : forgeText('none')), snapshot);
}
// In the window of a place, under the sockets.
function forgePanel(x, slot) {
  const ways = forgeWays(x);
  if (!ways.length) return '';
  const now = forgeOf(x, slot);
  const choice = (id, name, lines) =>
    '<button type="button" data-forge="' +
    id +
    '" data-forge-slot="' +
    slot +
    '" aria-pressed="' +
    ((now?.id || '') === id) +
    '"><b>' +
    esc(name) +
    '</b>' +
    lines.map((line) => '<small>' + esc(line) + '</small>').join('') +
    '</button>';
  return (
    '<details class="forgePanel"' +
    (now ? ' open' : '') +
    '><summary>' +
    esc(forgeText('title')) +
    ' · <span translate="no">' +
    esc(now ? forgeName(now) : forgeText('none')) +
    '</span></summary><p class="helper">' +
    esc(forgeText('note')) +
    '</p><div class="forgeWays" translate="no">' +
    choice('', forgeText('none'), []) +
    ways.map((way) => choice(way.id, forgeName(way), forgeSummary(x, way))).join('') +
    '</div></details>'
  );
}
// The base in a text of the game or of Path of Building. Versions with the same name differ in their lines.
function forgeInText(x, lines) {
  const ways = forgeWays(x).filter((way) => lines.some((line) => [way.title, forgeName(way)].some((name) => norm(name) === norm(line))));
  const has = new Set(lines.map((line) => implicitKey(cleanItemLine(line).text)));
  const score = (way) => forgeLines(x, way).added.reduce((sum, line) => sum + (has.has(implicitKey(line)) || has.has(implicitKey(craftLine(line))) ? 1 : -1), 0);
  return ways.sort((a, b) => score(b) - score(a))[0]?.id || '';
}
document.addEventListener?.('click', (e) => {
  const button = e.target.closest?.('[data-forge-slot]');
  if (!button) return;
  const { forgeSlot, forge } = button.dataset;
  setForge(forgeSlot, forge);
  if ($('supportPicker').open) showGearPicker(forgeSlot);
});
