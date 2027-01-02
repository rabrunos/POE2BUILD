'use strict';
const $ = (id) => document.getElementById(id);
const icon = (n) => '<i class="ti ico-' + n + '" aria-hidden="true"></i>';
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const cmp = new Intl.Collator(uiTag, {
  sensitivity: 'base',
  numeric: true,
}).compare;
const byName = (a, b) => cmp(a.n, b.n);
const localizedOptions = (labels) => opts(unique(labels).sort((a, b) => cmp(localeText(a), localeText(b))));
const words = (s) => norm(s).split(' ').filter(Boolean);
const contains = (v, terms) => terms.every((q) => v.includes(q));
const unique = (a) => [...new Set(a)].sort(cmp);
const qty = (n, a, b) => n + ' ' + localeText(n === 1 ? a : b);
const dlink = (slug, content, title = 'Ver no PoE2DB') =>
  '<a target="_blank" rel="noopener noreferrer" href="' +
  esc(poe2db(slug)) +
  '" aria-label="' +
  esc(title) +
  '" title="' +
  esc(title) +
  '">' +
  content +
  icon('external-link') +
  '</a>';
const small = matchMedia('(max-width:754px)');
function opts(a) {
  return a.map((t) => '<option value="' + attr(t) + '">' + esc(localeText(t)) + '</option>').join('');
}
function tag(text, type, id = '') {
  return (
    '<button class="chip" data-remove="' +
    type +
    '" data-key="' +
    esc(id) +
    '" title="Remover filtro">' +
    esc(text) +
    icon('x') +
    '</button>'
  );
}
function empty(text, body, action = '') {
  return (
    '<div class="empty">' +
    icon('search-off') +
    '<h2>' +
    text +
    '</h2><p>' +
    body +
    '</p>' +
    action +
    '</div>'
  );
}
function popFilters(show) {
  $('filters').classList.toggle('open', show);
  $('filterToggle').setAttribute('aria-expanded', show);
}
const { items, gems, raw } = data;
const labels = {
  A: 'Tudo',
  I: 'Itens únicos',
  G: 'Gemas de habilidade',
  S: 'Gemas de suporte',
  H: 'Habilidades de itens',
};
const singular = { I: 'Único', G: 'Habilidade', S: 'Suporte', H: 'De item' },
  glyph = { A: 'layout-list', I: 'sword', G: 'diamond', S: 'stack-2', H: 'sparkles' };
const when = (ver) => data.dates[ver]?.split('-').reverse().join('/') || 'Sem data';
const uniqueId = (x) => (x.kind === 'I' && !x.extra ? x.u + '/' + raw[x.v[0]][3] : x.id);
const kindButton = (k, count) =>
  '<button class="topic" data-kind="' +
  k +
  '" aria-pressed="' +
  (scope === k) +
  '">' +
  icon(glyph[k]) +
  labels[k] +
  '<small>' +
  count +
  '</small></button>';
const key = 'poe2-atlas-favoritos-v1',
  localRead = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  };
// Another tab, the almanac or a page kept by the back button may have changed the favorites.
const refreshFavorites = () => {
  favs = new Set(localRead(key, []));
  render(true);
  nav();
};
window.addEventListener('storage', (e) => e.key === key && refreshFavorites());
window.addEventListener('pageshow', (e) => e.persisted && refreshFavorites());
let favs = new Set(localRead(key, [])),
  scope = 'A',
  onlyFav = false,
  chosen = new Set(),
  draft = new Set(),
  all = false,
  andDraft = false,
  current = null,
  results = [],
  visibleRows = [],
  selectedRow = -1,
  rendered = 0,
  lang = 'pt',
  toastTimer;
// An item put together by the person is not in the catalog. Its id tells how to make it.
class Entries extends Map {
  get(id) {
    return super.get(id) || (typeof id === 'string' && id.startsWith('M:') ? madeItem(id) : undefined);
  }
}
let catalog = [],
  byId = new Entries(),
  lookup = [],
  skills = {},
  counts = {},
  skillTexts = {},
  numbers = {},
  historyNav = [],
  filterSlot = '',
  supportFor = '',
  buildMode = false,
  view = 'app',
  fromBuild = false;
const texts = raw.map((r) => norm(r.slice(0, 5).join(' ')));
// Skills of items are listed by name. The ones that are also gems keep the whole id.
const idOf = (k) => (k[1] === ':' ? k : 'H:' + k);
// Numbered versions of a gem, such as Rapid Attacks I and II, share one row and one page.
const gradeWord = / (I{1,3}|IV|V)$/;
const gradeOf = (x) => x.e.match(gradeWord)?.[1] || 'I';
const familyName = (x) => x.n.replace(gradeWord, '');
const familyKey = (x) => x.kind + '|' + x.e.replace(gradeWord, '');
let gemFamilies = new Map();
const familyOf = (x) => gemFamilies.get(familyKey(x)) || [x];
function groupFamilies() {
  const order = ['I', 'II', 'III', 'IV', 'V'];
  gemFamilies = new Map();
  for (const x of gems) {
    const key = familyKey(x);
    if (!gemFamilies.has(key)) gemFamilies.set(key, []);
    gemFamilies.get(key).push(x);
  }
  for (const list of gemFamilies.values()) list.sort((a, b) => order.indexOf(gradeOf(a)) - order.indexOf(gradeOf(b)));
}
function groupRows(list) {
  const rows = new Map();
  for (const x of list) {
    const key = x.kind === 'I' ? x.id : familyKey(x);
    if (rows.has(key)) rows.get(key).push(x);
    else rows.set(key, [x]);
  }
  return [...rows.values()].map((found) => {
    const members = familyOf(found[0]).filter((x) => found.includes(x));
    return { skill: members[0] || found[0], members };
  });
}
const rowOf = (x) => visibleRows.findIndex((entry) => entry.skill === x || entry.members?.includes(x));
const attr = (s) => esc(s);
function reindex() {
  localizeData();
  catalog = [...items, ...gems];
  byId = new Entries(catalog.map((x) => [x.id, x]));
  numbers = { A: catalog.length, I: items.length, G: 0, H: 0, S: 0 };
  skills = {};
  lookup = [];
  counts = {};
  skillTexts = {};
  for (const x of gems) {
    numbers[x.kind]++;
    x.cat =
      x.kind === 'H'
        ? 'Concedidas por itens'
        : x.kind === 'G'
          ? x.b
            ? 'Gemas de espírito'
            : 'Gemas ativas'
          : x.b
            ? 'Suportes de origem'
            : 'Suportes comuns';
    x.types = unique(
      (x.uiTags || x.tags)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    x.l = +(x.tier?.match(/\d+/)?.[0] || 0);
    x.owners = [];
    x.target = new Set(x.allow);
    x.full = norm(
      [
        x.n,
        x.e,
        x.d,
        x.de,
        x.tags,
        x.te,
        x.cat,
        x.tier,
        ...x.lines.map((v) => v[1]),
        ...x.alt.map((z) => z.desc + ' ' + z.lines.map((l) => l[1]).join(' ')),
        ...(data.ref[x.source]?.lines || []),
      ].join(' '),
    );
    if (x.kind === 'H') {
      const k = x.id.slice(2);
      lookup.push(k);
      counts[k] = 0;
      skillTexts[k] = x.full;
      skills[k] = [x.n, x.e, x.d];
    }
  }
  lookup.sort((a, b) => cmp(skills[a][0], skills[b][0]));
  for (const x of items) {
    x.cat = x.c;
    x.types = [x.t, ...x.g];
    x.keys = Object.keys(x.s)
      .filter((k) => skills[k])
      .sort((a, b) => cmp(skills[a][0], skills[b][0]));
    for (let k of x.keys) {
      counts[k]++;
      byId.get(idOf(k)).owners.push(x.id);
    }
    x.full = norm(
      [
        x.n,
        x.e,
        x.b,
        x.t,
        x.et,
        x.c,
        x.r,
        ...x.g,
        ...x.m,
        ...x.en,
        ...x.keys.map((k) => skillTexts[k]),
        ...x.v.map((v) => texts[v]),
      ].join(' '),
    );
  }
  groupFamilies();
  prepareInteractions();
  prepareEffects();
  for (const x of catalog) {
    x.full +=
      ' ' +
      norm(
        [
          x.ptName,
          x.ptDesc,
          x.uiTags,
          ...(x.uiMods || []),
          ...(x.interactionKeywords || []),
          ...(x.readLines || []).map((l) => l[1]),
        ].join(' '),
      );
    x.full = x.full.replace(/[.,;:!?()]+/g, ' ');
    x.full += ' ' + norm(x.kind === 'I' ? x.m.join(' ') : x.d + ' ' + x.lines.map((t) => t[1]).join(' '));
  }
  $('ni').textContent = numbers.I;
  $('ng').textContent = numbers.G;
  $('ns').textContent = numbers.S;
}
function pic(x) {
  if (x.made) return basePicture(x.base);
  const key = x.kind === 'I' ? 'i' + x.i : x.im;
  return data.art[key]
    ? '<img decoding="async" alt="" data-picture="' + attr(key) + '">'
    : icon(glyph[x.kind]);
}
function hydrate(el) {
  observeArtwork(el);
  observePreviews(el);
  paintPrices(el);
  // Not for a long list of closed cards.
  if (el.querySelectorAll('.itemCard').length < 4) explainTerms(el);
}
function say(msg) {
  const t = $('toast');
  clearTimeout(toastTimer);
  const parent = Array.from(document.querySelectorAll('dialog[open]')).at(-1) || document.body;
  parent.append(t);
  t.hidden = false;
  t.textContent = msg;
  toastTimer = setTimeout(hideToast, 2900);
}
function hideToast() {
  $('toast').hidden = true;
  document.body.append($('toast'));
}
function saveLocal(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
function nav() {
  const counts = [favs.size, allBuildIDs().size];
  [$('favcount').textContent, $('bcount').textContent] = counts;
  // The almanac pages show the same numbers.
  saveLocal('atlas.counts', counts);
  const active = view === 'tree' ? 'treeTab' : buildMode ? 'builder' : onlyFav ? 'favorites' : 'catalog';
  for (const id of ['favorites', 'catalog', 'builder', 'treeTab']) {
    $(id).classList.toggle('on', id === active);
    if (id === active) $(id).setAttribute('aria-current', 'page');
    else $(id).removeAttribute('aria-current');
  }
  rememberTab(active);
}
function fillTypes(keep = false) {
  const a = catalog.filter((x) => scope === 'A' || x.kind === scope),
    c = keep ? $('category').value : '',
    t = keep ? $('type').value : '';
  $('category').innerHTML =
    '<option value="">Todas as categorias</option>' + localizedOptions(a.map((x) => x.cat));
  $('category').value = c || '';
  if (!$('category').value) $('category').value = '';
  $('type').innerHTML =
    '<option value="">Todos os tipos</option>' +
    localizedOptions(
      a.filter((x) => !$('category').value || x.cat === $('category').value).flatMap((x) => x.types),
    );
  $('type').value = t;
  if (!$('type').value) $('type').value = '';
}
const fits = (x, t) =>
  !t ||
  (t === 'yes' && !!(x.last || x.patches?.length)) ||
  (t === 'no' && !(x.last || x.patches?.length)) ||
  (t === 'new' && x.first === data.version) ||
  (t === 'changed' && x.last === data.version) ||
  (t === 'patch' && !!x.patches?.length);
function matching(sk = chosen, mode = all, kind = scope, effectSet = activeEffects, every = matchEvery) {
  const q = words($('query').value),
    cat = $('category').value,
    type = $('type').value,
    l = +$('level').value,
    must = $('withSkill').checked,
    ss = [...sk],
    hist = $('hist').value,
    building = $('inBuild').checked,
    own = allBuildIDs();
  const target = byId.get(supportFor);
  const concept = chargeConcept($('query').value);
  const matchingCharge = concept && effectIndex.get('group:' + concept);
  return catalog.filter(
    (x) =>
      (kind === 'A' || kind === x.kind) &&
      (!onlyFav || favs.has(uniqueId(x))) &&
      (!building || own.has(x.id)) &&
      (!cat || x.cat === cat) &&
      (!type || x.types.includes(type)) &&
      fits(x, hist) &&
      passesInteractionFilters(x) &&
      passesEffects(x, effectSet, every) &&
      (l === 91 || (x.kind === 'I' && x.l && x.l <= l)) &&
      (!must || x.keys?.length) &&
      (!ss.length || (x.kind === 'I' && (mode ? ss.every((k) => k in x.s) : ss.some((k) => k in x.s)))) &&
      (!filterSlot || (x.kind === 'I' && slotsFor(x).includes(filterSlot))) &&
      (!target || (x.kind === 'S' && compatible(target, x))) &&
      (matchingCharge ? matchingCharge.ids.has(x.id) : contains(x.full, q)),
  );
}
// The bar of active filters always has the same height, so the list never moves. What does not fit
// in one line opens over the list.
const noFilters = 'Nenhum filtro ativo|No active filters|Sin filtros activos|Aucun filtre actif|Keine aktiven Filter';
const allFilters = 'Ver todos os filtros|Show all filters|Ver todos los filtros|Voir tous les filtres|Alle Filter zeigen';
let chipsOpen = false;
function fitChips(open = chipsOpen) {
  const box = $('chips'),
    more = $('moreChips');
  $('activeFilters').classList.remove('open');
  more.hidden = true;
  const all = [...box.children];
  const rest = () => all.filter((el) => el.offsetTop > all[0].offsetTop + 4).length;
  if (rest()) more.hidden = false;
  // The button itself takes room, so count again once it shows.
  const hidden = rest();
  chipsOpen = open && hidden > 0;
  more.innerHTML = `<span translate="no">+${hidden}</span>` + icon('chevron-down');
  more.title = wording(allFilters);
  more.setAttribute('aria-label', wording(allFilters) + ' · ' + hidden);
  more.setAttribute('aria-expanded', chipsOpen);
  $('activeFilters').classList.toggle('open', chipsOpen);
}
$('moreChips').onclick = () => fitChips(!chipsOpen);
document.addEventListener('click', (e) => {
  if (chipsOpen && e.target.isConnected && !e.target.closest('#activeFilters')) fitChips(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && chipsOpen) fitChips(false);
});
if (typeof ResizeObserver === 'function') {
  let width = 0;
  new ResizeObserver(([entry]) => {
    if (Math.abs(entry.contentRect.width - width) < 1) return;
    width = entry.contentRect.width;
    fitChips();
  }).observe($('activeFilters'));
}
function filters(totals) {
  quickCategories();
  $('kinds').innerHTML = Object.keys(labels)
    .map((k) => kindButton(k, totals[k]))
    .join('');
  const lev = +$('level').value;
  $('levelText').textContent = lev === 91 ? 'Todos' : lev;
  $('level').setAttribute('aria-valuetext', $('levelText').textContent);
  document.querySelector('.levelarea').hidden = !['A', 'I'].includes(scope);
  const a = [...interactionChips(), ...effectChips()];
  $('openEffects').setAttribute('aria-pressed', !!activeEffects.size);
  for (let id of ['category', 'type', 'hist'])
    if ($(id).value) a.push(tag($(id).selectedOptions[0].textContent, id));
  if (lev !== 91) a.push(tag('Até o nível ' + lev, 'level'));
  if ($('withSkill').checked) a.push(tag('Itens com habilidade', 'withSkill'));
  if ($('inBuild').checked) a.push(tag('Na build', 'inBuild'));
  if (filterSlot) a.push(tag(slotName(filterSlot), 'slot'));
  if (supportFor) a.push(tag('Para ' + byId.get(supportFor)?.n, 'target'));
  if (chosen.size > 1)
    a.push('<button class="link" id="combination">' + (all ? 'Todas juntas' : 'Qualquer uma') + '</button>');
  for (let k of chosen) a.push(tag(skills[k][0], 'skill', k));
  $('chips').innerHTML = a.join('') || '<span class="noFilters">' + esc(wording(noFilters)) + '</span>';
  $('clearChips').classList.toggle('off', !a.length);
  fitChips();
  $('nsk').textContent = chosen.size || lookup.length;
  $('doneFilters').textContent = 'Ver ' + qty(shownCount(), 'resultado', 'resultados');
}
function star(x) {
  const on = favs.has(uniqueId(x)),
    title = (on ? 'Remover dos favoritos' : 'Adicionar aos favoritos') + ' • ' + x.n;
  return (
    '<button data-fav="' +
    attr(x.id) +
    '" title="' +
    esc(title) +
    '" aria-label="' +
    esc(title) +
    '" aria-pressed="' +
    on +
    '" class="star' +
    (on ? ' active' : '') +
    '">' +
    icon(on ? 'star-filled' : 'star') +
    '</button>'
  );
}
function sub(x) {
  if (x.kind === 'I') return x.b + (x.l ? ' · Nv. ' + x.l : '');
  return localeText(x.b) || x.types.slice(0, 2).join(' · ') || labels[x.kind];
}
function row({ skill: x, rel, heading, members = [] }, index) {
  const several = members.length > 1;
  const origin = byId.get(relatedOnly);
  const selected = index === selectedRow;
  const ver = $('sort').value === 'last' ? x.last : x.first;
  return (
    (heading || '') +
    '<div class="row' +
    (selected ? ' selected' : '') +
    '"' +
    (rel ? ' data-flow="' + rel.role + '"' : '') +
    ' id="row' +
    index +
    '"><button class="item" ' +
    dragMarkup(x) +
    ' aria-pressed="' +
    selected +
    '" data-index="' +
    index +
    '" data-item="' +
    attr(x.id) +
    '"><span class="thumb">' +
    pic(x) +
    '</span><span class="nameblock"' +
    (rel ? ' title="' + attr(relationTitle(origin, x, rel)) + '"' : '') +
    '>' +
    '<b class="tone' +
    x.kind +
    '">' +
    esc(several ? familyName(x) : x.n) +
    '</b><small>' +
    (several ? '<span class="grades" translate="no">' + members.map(gradeOf).join(' · ') + '</span>' : '') +
    '<span class="kindlabel k' +
    x.kind +
    '">' +
    singular[x.kind] +
    '</span> ' +
    (rel ? '<span>' + esc(relationLabel(rel, true)) + '</span>' : esc(sub(x))) +
    '</small>' +
    (x.keys?.length
      ? '<span class="sk">' +
        icon('sparkles') +
        esc(skills[x.keys[0]][0]) +
        (x.keys.length > 1 ? ' +' + (x.keys.length - 1) : '') +
        '</span>'
      : '') +
    '</span><span class="lv" title="Data da amostra do PoB">' +
    ((several ? members : [x]).some((m) => allBuildSet.has(m.id))
      ? '<span class="equip">' + icon('check') + ' Na build</span>'
      : ver && ['date', 'last', 'old'].includes($('sort').value)
        ? when(ver)
        : '') +
    '</span></button>' +
    '<span class="rowEnd">' +
    (several ? icon('chevron-right') : star(x)) +
    (several || x.kind === 'H'
      ? ''
      : '<button class="quickAdd" data-quick-add="' +
        attr(x.id) +
        '" title="' +
        attr(localeText('Adicionar à build') + ' · ' + x.n) +
        '" aria-label="' +
        attr(localeText('Adicionar à build') + ' · ' + x.n) +
        '">' +
        icon('plus') +
        '</button>') +
    '</span>' +
    '</div>'
  );
}
// A skill can appear twice in a synergy list. It still counts once.
const shownCount = () => (relatedOnly ? results.length : visibleRows.length);
let allBuildSet = new Set();
function addRows() {
  const start = rendered;
  const batch = visibleRows.slice(start, start + 38);
  if (!batch.length) return;
  rendered += batch.length;
  $('list').insertAdjacentHTML('beforeend', batch.map((entry, i) => row(entry, start + i)).join(''));
  hydrate($('list'));
}
function render(keep = false) {
  const order = $('sort').value;
  allBuildSet = allBuildIDs();
  // Count every tab before narrowing the list to the current tab.
  const matches = matching(chosen, all, 'A');
  // Favorites were picked one by one, so each keeps its own row.
  const gather = (list) => (onlyFav ? list.map((skill) => ({ skill })) : groupRows(list));
  const totals = { A: 0, I: 0, G: 0, S: 0, H: 0 };
  for (const { skill } of gather(matches)) {
    totals.A++;
    totals[skill.kind]++;
  }
  results = scope === 'A' ? matches : matches.filter((x) => x.kind === scope);
  results.sort((a, b) => {
    const dates = (v) => data.dates[v] || '';
    const by =
      order === 'asc'
        ? (a.l || 1000) - (b.l || 1000)
        : order === 'desc'
          ? b.l - a.l
          : order === 'date'
            ? dates(b.first).localeCompare(dates(a.first))
            : order === 'old'
              ? (dates(a.first) || 'Z').localeCompare(dates(b.first) || 'Z')
              : order === 'last'
                ? dates(b.last).localeCompare(dates(a.last))
                : 0;
    return by || byName(a, b);
  });
  // Counts use unique skills. Navigation follows the displayed rows, including reciprocal effects.
  const origin = byId.get(relatedOnly);
  visibleRows = origin
    ? synergyGroups(origin, results).flatMap(({ role, entries }) => {
        entries[0].heading = flowHeading(role, entries.length);
        return entries;
      })
    : gather(results);
  nav();
  filters(totals);
  renderRack();
  $('count').textContent = qty(shownCount(), 'resultado', 'resultados');
  const list = $('list');
  selectedRow = keep ? rowOf(current) : -1;
  // Keep the chosen version of a grouped gem.
  if (selectedRow < 0) current = visibleRows[(selectedRow = visibleRows.length ? 0 : -1)]?.skill || null;
  historyNav = [];
  rendered = 0;
  list.innerHTML = '';
  if (results.length) {
    addRows();
    list.scrollTop = 0;
  } else if (onlyFav && !favs.size)
    list.innerHTML = empty(
      'Sua lista está vazia',
      'Marque uma estrela para salvar itens e gemas.',
      '<button class="secondary" data-back>Explorar catálogo</button>',
    );
  else
    list.innerHTML = empty(
      'Nenhum resultado',
      'Tente menos palavras ou limpe os filtros.',
      '<button class="secondary" data-reset>Limpar busca e filtros</button>',
    );
  detail();
}
$('list').addEventListener('scroll', () => {
  let e = $('list');
  if (e.scrollHeight - e.clientHeight - e.scrollTop < 520) addRows();
});
function choose(x, index = rowOf(x)) {
  if (!x) return;
  const prev = document.querySelector('.row.selected');
  if (prev) {
    prev.classList.remove('selected');
    prev.querySelector('.item').setAttribute('aria-pressed', 'false');
  }
  current = x;
  historyNav = [];
  selectedRow = index;
  const el = $('row' + index);
  if (el) {
    el.classList.add('selected');
    el.querySelector('.item').setAttribute('aria-pressed', 'true');
  }
  detail();
  if (shelfOpen()) return sheet(x);
  if (small.matches && !$('itemModal').open) {
    $('itemModal').append($('detail'));
    $('itemModal').showModal();
    $('detail').scrollTop = 0;
  }
}
$('itemModal').addEventListener('close', () => $('rack').before($('detail')));
small.addEventListener('change', () => {
  if (!small.matches && $('itemModal').open) $('itemModal').close();
});
function bold(s) {
  return esc(s).replace(/([+\-]?\(?\d+(?:[.,]\d+)?(?:[—–]-?\d+(?:[.,]\d+)?)?\)?%?)/g, '<b>$1</b>');
}
const ul = (a) => '<ul class="mods">' + a.map((t) => '<li>' + bold(t) + '</li>').join('') + '</ul>';
function showGeneral(title, body) {
  $('titleG').textContent = title;
  $('contentG').innerHTML = body;
  hydrate($('contentG'));
  $('contentG').scrollTop = 0;
  if (!$('general').open) $('general').showModal();
}
function history(x) {
  let body = '<p>Primeira aparição na amostra do PoB · ' + when(x.first) + '</p>';
  if (x.league) body += '<p>Liga registrada · ' + esc(x.league) + '</p>';
  const changes = (list, patch) =>
    [...list]
      .reverse()
      .map(
        ([v, ch]) =>
          '<div class="version"><div class="flex"><b>' +
          (patch ? 'Jogo ' + esc(v) : 'PoB ' + esc(v) + ' · ' + when(v)) +
          '</b><a rel="noopener noreferrer" target="_blank" href="' +
          (patch
            ? 'https://poe2db.tw/us/Version_' + encodeURIComponent(v) + '#:~:text=' + encodeURIComponent(x.e)
            : repoURL + '/releases/tag/v' + encodeURIComponent(v)) +
          '">Fonte ↗</a></div>' +
          ch
            .map(
              ([a, b]) =>
                '<div class="delta">' +
                (a ? '<div class="neg">− ' + bold(historyLine(a)) + '</div>' : '') +
                (b ? '<div class="pos">+ ' + bold(historyLine(b)) + '</div>' : '') +
                '</div>',
            )
            .join('') +
          '</div>',
      )
      .join('');
  if (x.patches?.length)
    body +=
      '<h3>Alterações por versão do jogo</h3><p>As mudanças abaixo são históricas. A ficha mostra os dados da base atual.</p>' +
      changes(x.patches, true);
  if (x.changes?.length)
    body +=
      '<h3>Diferenças entre amostras do PoB</h3><p>O PoB também corrige os próprios dados. A data indica quando a diferença foi observada.</p>' +
      changes(x.changes, false);
  if (!x.patches?.length && !x.changes?.length)
    body +=
      '<p>Nenhuma diferença registrada nas amostras disponíveis. Mudanças anteriores podem não estar documentadas.</p>';
  showGeneral('Histórico · ' + x.n, body);
}
function linkRecord(x, info = '', level = 0) {
  return (
    '<button class="rel" data-open="' +
    attr(x.id) +
    '" data-lvl="' +
    (level || 0) +
    '"><span class="tiny">' +
    pic(x) +
    '</span><span><b class="tone' +
    x.kind +
    '">' +
    esc(x.n) +
    '</b><small>' +
    esc(info || sub(x)) +
    '</small></span>' +
    icon('chevron-right') +
    '</button>'
  );
}
function levelStats(x, z, lev) {
  if (!z.table?.length) return '';
  const [baseHead, ...rows] = z.table;
  const head = z.readHead?.length === baseHead.length ? z.readHead : baseHead;
  const row = rows.find((r) => +r[0] === +lev) || rows.find((r) => +r[0] === 20) || rows[0];
  if (!row) return '';
  const lines = [];
  for (let i = 1; i < row.length; i++) {
    let title =
        uiLanguage !== 'pt'
          ? head[i]
          : head[i]
              .replace('Minion Level', 'Nível do lacaio')
              .replace('Requires Level', 'Nível do personagem'),
      v = row[i];
    if (!v || v === '-' || (i === 1 && v === '0')) continue;
    if (title.includes('§')) {
      let values = v.split(/,\s+/);
      if (values.length === (title.match(/§/g) || []).length)
        title = title.replace(/§/g, () => values.shift());
      else title = title.replace(/§/g, '#') + ' · ' + v;
    } else title = title + ' · ' + v;
    lines.push(title);
  }
  return (
    '<div class="leveltable"><div class="flex"><h3>Valores por nível</h3><select data-levelsel aria-label="Nível da habilidade">' +
    rows
      .map(
        (r) =>
          '<option ' +
          (r === row ? 'selected' : '') +
          ' value="' +
          esc(r[0]) +
          '">Nível ' +
          esc(r[0]) +
          '</option>',
      )
      .join('') +
    '</select></div>' +
    ul(lines) +
    (x.stale
      ? '<p class="note">Tabela da base inicial. Confira os valores alterados no histórico.</p>'
      : '') +
    '</div>'
  );
}
function gemsBody(x, lev = 0, variant = 0) {
  let z = variant ? x.alt[variant - 1] : x;
  const mode = x.alt?.length
    ? '<select data-alt aria-label="Versão da habilidade">' +
      [x, ...x.alt]
        .map(
          (v, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === variant ? 'selected' : '') +
            '>' +
            esc(
              ({
                Parry: ['Broquel ou tarja', 'Espada', 'Adaga', 'Espada de duas mãos', 'Bastão'],
                Storm_Caster: ['Frio', 'Eletricidade'],
                Decompose: ['Conjuração', 'Ativação por movimento'],
                Lightning_Bolt: ['Conjuração', 'Ativação'],
              }[x.u] || [])[i] || 'Versão ' + (i + 1),
            ) +
            '</option>',
        )
        .join('') +
      '</select>'
    : '';
  let out = mode + '<p class="description">' + esc(z.d || z.desc || x.d || '') + '</p>';
  let section = '',
    q = [],
    stats = [],
    params = [];
  for (const [kind, line, label] of z.readLines || z.lines) {
    if (kind === 'q') {
      q.push(line);
      continue;
    }
    if (kind === 'p' && !label) params.push(line);
    else {
      if (label && label !== section) {
        section = label;
        stats.push('<h4>' + esc(label) + '</h4>');
      }
      stats.push(ul([line]));
    }
  }
  if (params.length)
    out += '<div class="params">' + params.map((v) => '<div>' + bold(v) + '</div>').join('') + '</div>';
  if (z.table?.length) out += levelStats(x, z, lev);
  if (stats.length) out += '<h3>Efeitos</h3>' + stats.join('');
  if (q.length) out += '<h3>Qualidade</h3>' + ul(unique(q));
  if (x.kind === 'H' && x.owners.length)
    out += '<h3>Concedida por</h3>' + x.owners.map((i) => linkRecord(byId.get(i))).join('');
  if (x.kind !== 'S' && allBuildIDs().has(x.id))
    out +=
      '<button class="primary wide" data-sim="' +
      attr(x.id) +
      '">' +
      icon('activity') +
      'Suportes e valores</button>';
  if (x.kind !== 'S' && z.allow?.length)
    out +=
      '<button class="secondary wide" data-compat="' +
      attr(x.id) +
      '">' +
      icon('stack-2') +
      'Ver suportes compatíveis</button>';
  if (x.kind === 'S')
    out +=
      '<button class="secondary wide" data-links="' +
      attr(x.id) +
      '">' +
      icon('sparkles') +
      'Ver habilidades compatíveis</button>';
  return out;
}
function itemBody(x) {
  const variants = x.v.slice(1),
    m = lang === 'pt' ? displayMods(x) : uiLanguage === 'en' ? x.m : x.en;
  return (
    (x.keys.length
      ? '<h3>Habilidades do item</h3>' +
        x.keys
          .map((k) =>
            linkRecord(byId.get(idOf(k)), (x.s[k] ? 'Nível ' + x.s[k] + ' · ' : '') + skills[k][2], x.s[k]),
          )
          .join('')
      : '') +
    '<div class="flex modhead"><h3>Modificadores</h3><button data-lang>' +
    (lang === 'pt' ? (uiLanguage === 'en' ? 'View in Portuguese' : 'Ver em inglês') : 'Idioma atual') +
    '</button></div>' +
    '<div class="itemCard bare rarity-u">' +
    cardNumbers(x, itemRow(x)) +
    cardRows(x, { texts: m, hide: (line) => line.kind === 'skill' && x.keys.length }) +
    priceRow(x) +
    '</div><div class="tags">' +
    x.g.map((t) => '<button class="tag" data-topic="' + esc(t) + '">' + esc(t) + '</button>').join('') +
    '</div>' +
    (variants.length
      ? '<details><summary>' +
        qty(variants.length, 'outra versão na API', 'outras versões na API') +
        '</summary><p>Os atributos são da base principal.</p>' +
        variants
          .map(
            (i) =>
              '<p>' +
              esc(uiLanguage === 'pt' ? raw[i][2] + ' · ' + raw[i][3] : raw[i][3]) +
              (raw[i][4] === 'Legado' ? ' (' + esc(localeText('Legado').toLowerCase()) + ')' : '') +
              '</p>',
          )
          .join('') +
        '</details>'
      : '')
  );
}
function gradeTabs(x) {
  const list = familyOf(x);
  if (list.length < 2) return '';
  return (
    '<div class="gradeTabs" role="group" aria-label="' + attr(localeText('Versões')) + '" translate="no">' +
    list
      .map(
        (g) =>
          '<button data-grade="' +
          attr(g.id) +
          '" aria-pressed="' +
          (g === x) +
          '" title="' +
          attr(g.n) +
          '"><b>' +
          gradeOf(g) +
          '</b><small>' +
          esc((g.uiTier || g.tier || '').replace(/ \(.*/, '')) +
          '</small></button>',
      )
      .join('') +
    '</div>'
  );
}
function card(x, level = 0, variant = 0) {
  if (x.made) return madeCard(x);
  let it = x.kind === 'I',
    saved = allBuildIDs().has(x.id),
    active = x.kind === 'H';
  let badge = it ? cardText('u') + ' · ' + localeText(x.t) : singular[x.kind],
    subt = (x.n !== x.e ? x.e + ' · ' : '') + (it ? x.b : x.uiTags || x.tags || x.cat);
  return (
    '<article data-card="' +
    attr(x.id) +
    '" data-variant="' +
    variant +
    '"><div class="hero hero' +
    x.kind +
    '"><span class="sub">' +
    esc(badge) +
    '</span><div class="buttons"><button class="copy" title="Compartilhar" aria-label="Compartilhar" data-share="' +
    attr(x.id) +
    '">' +
    icon('share') +
    '</button><button class="copy" title="Copiar nome em inglês" data-copy>' +
    icon('copy') +
    '</button>' +
    star(x) +
    '</div><div class="art" ' +
    dragMarkup(x) +
    '>' +
    pic(x) +
    '</div><h2 class="tone' +
    x.kind +
    '">' +
    esc(x.n) +
    '</h2><p>' +
    esc(subt) +
    '</p>' +
    gradeTabs(x) +
    (it && (x.uiReq || x.r)
      ? '<div class="req">' +
        (x.uiReq || x.r)
          .split(', ')
          .map((r) => '<span class="' + (r.match(/For|Int|Des/) || [''])[0] + '">' + esc(r) + '</span>')
          .join('') +
        '</div>'
      : '') +
    '</div>' +
    '<div class="sheet"><div class="actions">' +
    (!active
      ? '<button class="' +
        (saved ? 'secondary' : 'primary') +
        '" data-add="' +
        attr(x.id) +
        '">' +
        icon(saved ? 'check' : 'plus') +
        (saved ? 'Na build' : it ? 'Equipar' : x.kind === 'G' ? 'Usar gema' : 'Vincular suporte') +
        '</button>'
      : '<button class="secondary" data-owner="' + attr(x.id) + '">' + icon('sword') + 'Ver itens</button>') +
    '<button class="secondary" data-history="' +
    attr(x.id) +
    '">' +
    icon('history') +
    'Histórico</button></div>' +
    (x.last || x.first
      ? '<div class="stamp" title="Data da amostra do Path of Building">' +
        (x.first ? 'Na base desde ' + when(x.first) : '') +
        (x.last ? ' · Alteração em ' + when(x.last) : '') +
        '</div>'
      : '') +
    (x.review?.length
      ? '<div class="warn">Mudanças em inglês sem correspondência segura. Confira antes de usar os atributos da base original.' +
        ul(x.review) +
        '</div>'
      : '') +
    videoSlot(x) +
    interactionHTML(x) +
    (it ? itemBody(x) : gemsBody(x, level, variant)) +
    '<div class="flex byline"><span>' +
    esc(it ? raw[x.v[0]]?.[3] || x.b : x.uiTier || x.tier || labels[x.kind]) +
    '</span>' +
    dlink(x.u, 'PoE2DB ') +
    '</div></div></article>'
  );
}
function detail() {
  $('detail').innerHTML = current ? card(current) : empty('Ficha', 'Os detalhes aparecem aqui.');
  hydrate($('detail'));
  showFit();
  $('detail').scrollTop = 0;
}
function sheet(x, level = 0, variant = 0, remember = true) {
  if (!x) return;
  if (remember && $('sheetModal').open) {
    const a = $('sheetContent').querySelector('article');
    historyNav.push([a.dataset.card, a.querySelector('[data-levelsel]')?.value || 0, +a.dataset.variant]);
  }
  $('sheetContent').innerHTML = card(x, level, variant);
  hydrate($('sheetContent'));
  $('sheetContent').scrollTop = 0;
  if (!$('sheetModal').open) $('sheetModal').showModal();
}
function closeAll() {
  for (const id of [
    'simulation',
    'effectModal',
    'general',
    'crafter',
    'skillModal',
    'sheetModal',
    'itemModal',
    'rawModal',
    'dataModal',
  ])
    if ($(id).open) $(id).close();
  historyNav = [];
}
function reset() {
  activeEffects.clear();
  matchEvery = true;
  resetExtraFilters();
  scope = 'A';
  chosen.clear();
  all = false;
  filterSlot = '';
  supportFor = '';
  $('query').value = '';
  $('level').value = 91;
  $('withSkill').checked = $('inBuild').checked = false;
  $('hist').value = '';
  fillTypes();
}
function setKind(k) {
  if (k === 'A') {
    $('withSkill').checked = false;
    $('level').value = 91;
  }
  scope = k;
  if (!['I', 'A'].includes(k)) {
    $('level').value = 91;
    $('withSkill').checked = false;
  }
  if (k !== 'I') {
    chosen.clear();
    filterSlot = '';
  }
  if (k !== 'S') supportFor = '';
  fillTypes(true);
  render();
}
// One of three screens is visible: the catalog, the build or the passive tree. The build can have the
// list of the catalog open at its left.
let shelf = false;
const shelfOpen = () => shelf && buildMode;
function showView(name) {
  view = name;
  buildMode = name === 'plan';
  document.body.dataset.view = name;
  document.body.classList.toggle('shelf', shelfOpen());
  $('app').hidden = name !== 'app' && !shelfOpen();
  $('plan').hidden = name !== 'plan';
  $('passives').hidden = name !== 'tree';
  if (name !== 'tree') closeTree();
}
function openShelf(open = true) {
  shelf = open;
  showView('plan');
  drawShelfTab();
  popFilters(false);
  if (open) refreshList();
}
// From the build, the list opens beside it.
function browse(k = 'A', options = {}) {
  closeAll();
  if (buildMode) openShelf();
  else showView('app');
  onlyFav = false;
  reset();
  scope = k;
  filterSlot = options.slot || '';
  supportFor = options.target || '';
  if (options.skill) chosen.add(options.skill);
  fillTypes();
  if (options.topic) $('type').value = options.topic;
  render();
}
function updateSkills() {
  $('any').setAttribute('aria-pressed', !andDraft);
  $('all').setAttribute('aria-pressed', andDraft);
  $('chosen').hidden = !draft.size;
  $('chosen').innerHTML = [...draft].map((k) => tag(skills[k][0], 'draft', k)).join('');
  $('summary').textContent = qty(draft.size, 'selecionada', 'selecionadas');
  $('applySkills').textContent = 'Ver ' + qty(matching(draft, andDraft, 'I').length, 'item', 'itens');
}
function listSkills() {
  const terms = words($('skillQuery').value);
  const keys = lookup.filter((k) => contains(skillTexts[k], terms));
  $('skillList').innerHTML =
    keys
      .map((k) => {
        const [n, e, d] = skills[k];
        return (
          '<label class="skillrow"><input type="checkbox" value="' +
          esc(k) +
          '" ' +
          (draft.has(k) ? 'checked' : '') +
          '><span><b>' +
          esc(n) +
          '</b><small>' +
          esc(e) +
          '</small><p>' +
          esc(d) +
          '</p></span><em>' +
          qty(counts[k], 'item', 'itens') +
          '</em></label>'
        );
      })
      .join('') || empty('Nenhuma habilidade encontrada', 'Tente buscar pelo efeito ou pelo nome em inglês.');
  $('skillList').scrollTop = 0;
  updateSkills();
}
function openSkills() {
  if (supportFor || !['A', 'I'].includes(scope)) {
    reset();
    scope = 'I';
    fillTypes();
    render();
  }
  draft = new Set(chosen);
  andDraft = all;
  $('skillQuery').value = '';
  listSkills();
  $('skillModal').showModal();
  if (!small.matches) $('skillQuery').focus();
}
$('skillQuery').oninput = listSkills;
$('skillList').onchange = (e) => {
  const x = e.target;
  if (x.checked) draft.add(x.value);
  else draft.delete(x.value);
  updateSkills();
};
$('applySkills').onclick = () => {
  chosen = new Set(draft);
  all = andDraft;
  $('skillModal').close();
  scope = 'I';
  fillTypes(true);
  render();
};
$('clearSkills').onclick = () => {
  draft.clear();
  listSkills();
};
$('any').onclick = () => {
  andDraft = false;
  updateSkills();
};
$('all').onclick = () => {
  andDraft = true;
  updateSkills();
};
$('openSkills').onclick = openSkills;
function records() {
  const terms = words($('rawQuery').value),
    type = $('rawType').value;
  const rows = raw
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => (!type || r[4] === type) && contains(texts[i], terms));
  $('rawCount').textContent = qty(rows.length, 'registro', 'registros');
  $('rawList').innerHTML =
    rows
      .map(
        ({ r, i }) =>
          '<button class="rawrow" ' +
          (r[5] === null ? 'disabled' : 'data-api="' + r[5] + '"') +
          '><span><b>' +
          esc(r[0]) +
          '</b> · ' +
          esc(r[2]) +
          '<small>' +
          esc(r[1] + ' · ' + r[3]) +
          '</small></span><em>' +
          esc(r[4]) +
          (r[5] === null ? ' · Sem ficha' : '') +
          '</em>' +
          (r[5] === null ? '' : icon('chevron-right')) +
          '</button>',
      )
      .join('') || empty('Sem registros', 'Altere a busca ou a categoria.');
  $('rawList').scrollTop = 0;
}
$('apiBtn').onclick = () => {
  $('dataModal').close();
  $('rawQuery').value = '';
  $('rawType').value = '';
  records();
  $('rawModal').showModal();
};
$('rawQuery').oninput = records;
$('rawType').onchange = records;
$('about').onclick = (e) => {
  e?.preventDefault();
  $('dataModal').showModal();
  $('dataModal').querySelector('.info').scrollTop = 0;
};
$('query').oninput = () => render();
$('level').oninput = () => render();
for (let id of ['sort', 'type', 'withSkill', 'hist', 'inBuild']) $(id).onchange = () => render();
$('category').onchange = () => {
  $('type').value = '';
  fillTypes(true);
  render();
};
const tabs = {
  catalog() {
    // Coming back from the build or the tree keeps the search that was open.
    const back = view !== 'app' && !onlyFav;
    showView('app');
    onlyFav = false;
    render(back);
  },
  favorites() {
    showView('app');
    onlyFav = true;
    reset();
    render();
  },
  builder: () => goBuild(),
  treeTab: () => openTree(),
};
for (const [id, open] of Object.entries(tabs))
  $(id).onclick = (e) => {
    // Ctrl or middle click still opens the link in a new browser tab.
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    closeAll();
    // The tree loads its data first, so it takes no part in the move.
    if (id === 'treeTab') open();
    else glide(open);
  };
$('filterToggle').onclick = () => popFilters(!$('filters').classList.contains('open'));
$('doneFilters').onclick = () => popFilters(false);
$('sheetModal').onclose = () => (historyNav = []);
function goRelated(id, level = 0) {
  if ($('general').open) $('general').close();
  sheet(byId.get(id), level);
}
function toggleStar(x) {
  const k = uniqueId(x);
  if (favs.has(k)) favs.delete(k);
  else favs.add(k);
  if (!saveLocal(key, [...favs])) say('Favoritos salvos só nesta sessão');
  document.querySelectorAll('[data-fav]').forEach((b) => {
    if (b.dataset.fav === x.id) b.outerHTML = star(x);
  });
  if (onlyFav) render(true);
  nav();
}
document.addEventListener('change', (e) => {
  if (!e.target.matches('[data-levelsel],[data-alt]')) return;
  const cardEl = e.target.closest('article'),
    x = byId.get(cardEl.dataset.card);
  const va = +(cardEl.querySelector('[data-alt]')?.value || 0);
  const lev = cardEl.querySelector('[data-levelsel]')?.value || 0;
  const p = cardEl.parentElement;
  let y = p.scrollTop;
  p.innerHTML = card(x, lev, va);
  hydrate(p);
  p.scrollTop = y;
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest('#filters,#filterToggle,dialog')) popFilters(false);
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset,
    x = byId.get(b.closest('article')?.dataset.card);
  if ('close' in a) {
    if (b.closest('dialog') === $('sheetModal') && historyNav.length) {
      let [id, l, v] = historyNav.pop();
      sheet(byId.get(id), l, v, false);
      return;
    }
    b.closest('dialog').close();
    return;
  }
  if ('kind' in a) {
    setKind(a.kind);
    return;
  }
  if ('grade' in a) {
    const panel = b.closest('article').parentElement;
    const next = byId.get(a.grade);
    if (panel === $('detail')) current = next;
    const scroll = panel.scrollTop;
    panel.innerHTML = card(next);
    hydrate(panel);
    if (panel === $('detail')) showFit();
    panel.scrollTop = scroll;
    panel.querySelector('[data-grade][aria-pressed="true"]').focus({ preventScroll: true });
    return;
  }
  if ('item' in a) {
    choose(byId.get(a.item), Number(a.index));
    return;
  }
  if ('fav' in a) {
    toggleStar(byId.get(a.fav));
    return;
  }
  if ('api' in a) {
    browse('I');
    const obj = items[+a.api];
    $('query').value = obj.e;
    render();
    choose(obj);
    return;
  }
  if ('reset' in a) {
    reset();
    render();
    return;
  }
  if ('back' in a) {
    browse();
    return;
  }
  if ('open' in a) {
    goRelated(a.open, +a.lvl);
    return;
  }
  if ('owner' in a) {
    browse('I', { skill: a.owner.slice(2) });
    return;
  }
  if ('history' in a) {
    history(byId.get(a.history));
    return;
  }
  if ('topic' in a) {
    browse('I', { topic: a.topic });
    return;
  }
  if ('compat' in a) {
    browse('S', { target: a.compat });
    return;
  }
  if ('links' in a) {
    const sup = byId.get(a.links),
      list = gems
        .filter((z) => z.kind !== 'S' && z.target.size && compatible(z, sup))
        .sort((a, b) => cmp(a.n, b.n));
    showGeneral(
      'Compatíveis · ' + sup.n,
      '<p>' +
        qty(list.length, 'habilidade identificada', 'habilidades identificadas') +
        ' nas listas do PoE2DB. Confirme as condições da gema.</p>' +
        list.map((z) => linkRecord(z, labels[z.kind])).join(''),
    );
    return;
  }
  if ('remove' in a) {
    if (a.remove === 'draft') {
      draft.delete(a.key);
      for (let el of $('skillList').querySelectorAll('input')) if (el.value === a.key) el.checked = false;
      updateSkills();
      return;
    }
    if (a.remove === 'effectDraft') {
      pendingEffects.delete(a.key);
      updateEffects();
      return;
    }
    if (a.remove === 'effect') {
      activeEffects.delete(a.key);
      render();
      return;
    }
    if (removeExtraFilter(a.remove, a.key)) {
      render();
      return;
    }
    if (a.remove === 'skill') chosen.delete(a.key);
    else if (a.remove === 'slot') filterSlot = '';
    else if (a.remove === 'target') supportFor = '';
    else if (a.remove === 'level') $('level').value = 91;
    else if (['withSkill', 'inBuild'].includes(a.remove)) $(a.remove).checked = false;
    else {
      $(a.remove).value = '';
      if (a.remove === 'category') fillTypes(true);
    }
    render();
    return;
  }
  if (b.id === 'combination') openSkills();
  if ('lang' in a) {
    lang = lang === 'pt' ? 'en' : 'pt';
    let p = b.closest('article').parentElement,
      y = p.scrollTop;
    p.innerHTML = card(x);
    hydrate(p);
    p.scrollTop = y;
  }
  if ('copy' in a) {
    try {
      await navigator.clipboard.writeText(x.e);
      say('Nome copiado · ' + x.e);
    } catch {
      window.prompt('Copie o nome em inglês', x.e);
    }
  }
  if ('add' in a) addToPlan(byId.get(a.add));
  if ('slotpick' in a) showGearPicker(a.slotpick);
  if ('pickgem' in a) showSkillPicker();
  if ('targetskill' in a) linkSupport(a.targetskill, a.sup);
  if ('equip' in a) equip(byId.get(a.equip), a.slot);
  if ('unequip' in a) removeGear(a.unequip);
  if ('ungem' in a) toggleGemRemoval(b);
  if ('confirmGem' in a && !b.hidden) {
    build.gems = build.gems.filter((k) => k !== a.confirmGem);
    savePlan();
  }
  if ('name' in a || 'new' in a) renamePlan('new' in a);
  if ('sharebuild' in a) shareBuild();
  if ('export' in a) exportPrompt();
  if ('savejson' in a) exportBuild();
  if ('import' in a) importPrompt();
  if ('pickfile' in a) $('restore').click();
  if ('delete' in a)
    showGeneral(
      'Excluir build',
      '<p>Excluir a build “' +
        esc(build.name) +
        '” e todos os seus vínculos?</p><button class="secondary" data-confirmdel>Excluir esta build</button>',
    );
  if ('confirmdel' in a) {
    saved.list.splice(saved.index, 1);
    if (!saved.list.length) saved.list.push(emptyPlan());
    saved.index = 0;
    build = saved.list[0];
    $('general').close();
    savePlan();
  }
});
for (const dlg of document.querySelectorAll('dialog'))
  dlg.addEventListener('click', (e) => {
    // Letting go of a slider outside of the editor would close it.
    if (e.target !== dlg || dlg.id === 'crafter') return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || view === 'tree') return;
  if (e.key === 'Escape') {
    if (shelfOpen() && !$('filters').classList.contains('open') && !document.querySelector('.pinnedCard')) toggleShelf(false);
    popFilters(false);
    return;
  }
  if ((e.key === '/' && !e.target.matches('input,select,textarea')) || ((e.ctrlKey || e.metaKey) && e.key === 'k')) {
    e.preventDefault();
    if (buildMode && !shelf) return toggleShelf(true);
    $('query').focus();
    $('query').select();
  }
  if (buildMode) return;
  if (
    ['ArrowDown', 'ArrowUp'].includes(e.key) &&
    !small.matches &&
    current &&
    !e.target.matches('select,input[type=range]')
  ) {
    const i = selectedRow + (e.key === 'ArrowDown' ? 1 : -1);
    if (i < 0 || i >= visibleRows.length) return;
    e.preventDefault();
    while (i >= rendered) addRows();
    choose(visibleRows[i].skill, i);
    $('row' + i).scrollIntoView({ block: 'nearest' });
  }
});
function placeholder() {
  $('query').placeholder = small.matches
    ? 'Buscar nome, descrição ou efeito…'
    : 'Buscar em tudo por nome, descrição ou efeito em português e inglês…';
}
small.addEventListener('change', placeholder);
placeholder();
