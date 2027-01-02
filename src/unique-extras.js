'use strict';
// Runes, corruption and the anointed notable of a unique item. Like its values and quality, they belong
// to the place in the build: build.extras['main.I:451'] = { runes: [], enchant: '', anoint: '' }.
const extraWords = {
  rune: ['Runa', 'Rune', 'Runa', 'Rune', 'Rune'],
  corruption: ['Corrupção', 'Corruption', 'Corrupción', 'Corruption', 'Verderbnis'],
  anoint: ['Unção', 'Anoint', 'Unción', 'Onction', 'Salbung'],
  none: ['Nenhuma', 'None', 'Ninguna', 'Aucune', 'Keine'],
  search: ['Nome do nó notável', 'Name of the notable', 'Nombre del nodo notable', 'Nom du nœud notable', 'Name des bedeutenden Knotens'],
  allocates: ['Aloca {0}', 'Allocates {0}', 'Asigna {0}', 'Alloue {0}', 'Weist {0} zu'],
  load: ['Runas e corrupção', 'Runes and corruption', 'Runas y corrupción', 'Runes et corruption', 'Runen und Verderbnis'],
};
const extraText = (key) => wording(extraWords[key]);
const extraKey = (x, slot) => slotKey(slot) + '.' + x.id;
// The base of a unique item, in the data of the editor.
function craftBaseOf(x) {
  if (x.made) return x.base;
  if (!crafting) return null;
  const name = baseName(x);
  return crafting.bases.find((b) => b.n === (crafting.renamed?.[name] || name)) || null;
}
// The notables of the tree by name, in English and in the language of the page.
let notableCache;
function notableNames() {
  if (typeof passiveData === 'undefined' || !passiveData) return new Map();
  if (notableCache?.of !== passiveData) {
    const names = new Map();
    for (const n of passiveData.nodes.values()) {
      if (n.kind !== 'notable' || n.ascendancyName) continue;
      const { english: title, name } = passiveText(n, { cls: '', asc: '' });
      if (!names.has(title)) names.set(title, { name, oils: n.recipe });
    }
    notableCache = { of: passiveData, names };
  }
  return notableCache.names;
}
const anointText = (title) => extraText('allocates').replace('{0}', notableNames().get(title)?.name || title);
// A name in either language back to English.
function notableTitle(text) {
  const wanted = norm(text);
  for (const [title, { name }] of notableNames()) if (norm(title) === wanted || norm(name) === wanted) return title;
  return '';
}
// The lines that the extras add, in the order of the game.
function extraRows(x, slot, extras = build.extras?.[extraKey(x, slot)]) {
  if (!extras || x.made) return [];
  const rows = [];
  const way = forgeOf(x, slot, extras);
  if (way) rows.push(...forgeLines(x, way).added.map((en) => ({ en, kind: /^Grants Skill:/.test(en) ? 'skill' : 'implicit', forge: true })));
  if (extras.anoint) rows.push({ en: 'Allocates ' + extras.anoint, kind: 'enchant' });
  const b = craftBaseOf(x);
  if (b) {
    const enchant = extras.enchant && crafting.byMod.get('corrupted:' + extras.enchant);
    if (enchant) rows.push(...craftLines(enchant.family, enchant.row).lines.map((en) => ({ en, kind: 'enchant' })));
    const scales = craftScales(x.en);
    for (const name of extras.runes || []) rows.push(...runeRows(name, b, scales));
  }
  return rows.map((row) => ({ ...row, local: craftLine(row.en) }));
}
// Only what the data knows comes in with an import.
function checkedExtras(value) {
  const out = {};
  for (const [key, extras] of Object.entries(value || {})) {
    const x = byId.get(key.match(/^[a-z]+\d*\.(I:.+)$/)?.[1]);
    if (!x || !extras || typeof extras !== 'object') continue;
    const clean = {
      runes: (Array.isArray(extras.runes) ? extras.runes : []).filter((name) => crafting?.byRune.has(name)).slice(0, 6),
      enchant: crafting?.byMod.has('corrupted:' + extras.enchant) ? extras.enchant : '',
      anoint: typeof extras.anoint === 'string' ? plainText(extras.anoint, 60) : '',
    };
    if (forgeOf(x, '', extras)) clean.forge = extras.forge;
    if (!noExtras(clean)) out[key] = clean;
  }
  return out;
}

// Choices under the values of a piece, in the character stats.
function extrasHTML(x, slot) {
  if (x.made) return '';
  const key = extraKey(x, slot),
    extras = build.extras?.[key] || {};
  if (!crafting) return '<div class="extras"><button type="button" class="link" data-extras-load>' + icon('plus') + esc(extraText('load')) + '</button></div>';
  const b = craftBaseOf(x);
  const pick = (name, label, choices, value) =>
    '<label class="statinput extra"><span>' +
    esc(label) +
    '</span><select translate="no" data-extra="' +
    name +
    '" data-extra-key="' +
    attr(key) +
    '"><option value="">' +
    esc(extraText('none')) +
    '</option>' +
    choices.map(([id, text]) => '<option value="' + attr(id) + '"' + (id === value ? ' selected' : '') + '>' + esc(text) + '</option>').join('') +
    '</select></label>';
  const out = [];
  const ways = forgeWays(x);
  if (ways.length) out.push(pick('forge', forgeText('title'), ways.map((way) => [way.id, [forgeName(way), ...forgeSummary(x, way)].join(' · ')]), extras.forge));
  const most = b?.s || 0;
  if (most) {
    const runes = crafting.runes
      .filter(([name]) => runeLines(name, b).length)
      .map(([name]) => [name, craftName(name) + ' · ' + runeLines(name, b).map(craftLine).join(' · ')])
      .sort((a, c) => cmp(a[1], c[1]));
    const used = extras.runes || [];
    for (let i = 0; i < Math.min(used.length + 1, most); i++) out.push(pick('rune' + i, extraText('rune') + ' ' + (i + 1), runes, used[i]));
  }
  const enchants = b ? modOptions(b).filter((option) => option.s === 'corrupted') : [];
  if (enchants.length)
    out.push(
      pick(
        'enchant',
        extraText('corruption'),
        enchants.map(({ tiers: [{ family, row }] }) => [row[0], craftLines(family, row).lines.map(craftLine).join(' · ')]).sort((a, c) => cmp(a[1], c[1])),
        extras.enchant,
      ),
    );
  if (x.t === 'Amuletos') out.push(anointField(extras.anoint, 'data-extra="anoint" data-extra-key="' + attr(key) + '"'));
  const lines = extraRows(x, slot).map((row) => '<li>' + esc(row.local) + '</li>');
  return '<div class="extras" data-extras="' + slot + '">' + out.join('') + (lines.length ? '<ul translate="no">' + lines.join('') + '</ul>' : '') + '</div>';
}
function anointField(title, mark) {
  const names = [...notableNames()];
  return (
    '<label class="statinput extra"><span>' +
    esc(extraText('anoint')) +
    '</span><input type="text" list="notableList" autocomplete="off" translate="no" placeholder="' +
    attr(extraText('search')) +
    '" value="' +
    attr(title ? notableNames().get(title)?.name || title : '') +
    '" ' +
    mark +
    '></label>' +
    (names.length
      ? '<datalist id="notableList">' + names.map(([, { name, oils }]) => '<option value="' + attr(name) + '">' + esc(oils?.join(' · ') || '') + '</option>').join('') + '</datalist>'
      : '')
  );
}
function saveExtra(el) {
  const { extra, extraKey: key } = el.dataset;
  const next = { runes: [], enchant: '', anoint: '', ...(build.extras?.[key] || {}) };
  next.runes = [...next.runes];
  if (extra.startsWith('rune')) {
    next.runes[+extra.slice(4)] = el.value;
    next.runes = next.runes.filter(Boolean);
  } else if (extra === 'anoint') {
    next.anoint = notableTitle(el.value);
    if (el.value && !next.anoint) return say(extraText('search'));
  } else next[extra] = el.value;
  build.extras = { ...build.extras, [key]: next };
  if (noExtras(next)) delete build.extras[key];
  const box = el.closest('.extras'),
    slot = box.dataset.extras;
  box.outerHTML = extrasHTML(byId.get(build.gear[slot]), slot);
  savePlan();
  updateTotals();
}
document.addEventListener('change', (e) => {
  if (e.target.dataset?.extra) saveExtra(e.target);
});
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-extras-load]');
  if (!button) return;
  button.disabled = true;
  await loadCrafting();
  if (!passiveData) await loadPassives().catch(() => {});
  openStats();
});
