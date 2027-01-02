'use strict';
// Almanac pages are complete without this file. It adds favorites, sharing and search, and opens entries
// without leaving the list: beside it on wide screens, in its place on phones.

// The address changes while reading, so the base of the relative links has to stay put.
{
  const base = document.querySelector('base');
  base.href = base.href;
}
const home = new URL(uiSlug + '/', document.baseURI);
// The same limit as in css/almanac.css.
const wide = matchMedia('(min-width: 801px)');
const [addText, removeText, closeText, previousText, nextText] = document
  .querySelector('main')
  .dataset.words.split('|');
const footer = document.querySelector('body > footer');

const isHome = (url) => url.origin === home.origin && url.pathname === home.pathname;
const isEntry = (url) =>
  url.origin === home.origin &&
  url.pathname.startsWith(home.pathname) &&
  /^(?:item|skill|support|item-skill)\/[^/]+\/$/.test(url.pathname.slice(home.pathname.length));
const addressOf = (url) => url.origin + url.pathname;

// Favorites are shared with the planner, which writes them in the same place.
const favoritesKey = 'poe2-atlas-favoritos-v1';
function readFavorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(favoritesKey)) || []);
  } catch {
    return new Set();
  }
}
let favorites = readFavorites();
function paintStars(root = document) {
  for (const button of root.querySelectorAll('button[data-fav]')) {
    const on = favorites.has(button.dataset.fav);
    if (button.getAttribute('aria-pressed') === String(on)) continue;
    button.setAttribute('aria-pressed', on);
    button.title = on ? removeText : addText;
    button.setAttribute('aria-label', button.title);
    button.firstElementChild.className = 'ti ico-' + (on ? 'star-filled' : 'star');
  }
}
function toggleFavorite(id) {
  favorites = readFavorites();
  if (!favorites.delete(id)) favorites.add(id);
  try {
    localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
    const [, entries = 0] = JSON.parse(localStorage.getItem('atlas.counts')) || [];
    localStorage.setItem('atlas.counts', JSON.stringify([favorites.size, entries]));
  } catch {}
  document.getElementById('favcount').textContent = favorites.size;
  paintStars();
}
// Another tab, or a page kept by the back button, may have changed them.
function refreshFavorites() {
  favorites = readFavorites();
  document.getElementById('favcount').textContent = favorites.size;
  paintStars();
}
window.addEventListener('storage', (e) => e.key === favoritesKey && refreshFavorites());
window.addEventListener('pageshow', (e) => e.persisted && refreshFavorites());

async function share(button) {
  const url = document.querySelector('link[rel=canonical]').href;
  const text = button.dataset.share;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: text, text, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    const label = button.textContent;
    button.textContent = button.dataset.done;
    setTimeout(() => (button.textContent = label), 2200);
  } catch {
    window.prompt(text, url);
  }
}

const pages = new Map();
function loadPage(url) {
  if (!pages.has(url)) {
    const page = fetch(url).then(async (response) => {
      if (!response.ok) throw Error(response.status);
      return new DOMParser().parseFromString(await response.text(), 'text/html');
    });
    page.catch(() => pages.delete(url));
    pages.set(url, page);
  }
  return pages.get(url);
}
const headOf = (page) => ({
  title: page.title,
  canonical: page.querySelector('link[rel=canonical]').getAttribute('href'),
});
function useHead({ title, canonical }) {
  document.title = title;
  document.querySelector('link[rel=canonical]').href = canonical;
}

const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[-_\s]+/g, ' ')
    .trim();

// The list with its search, tabs and groups.
function setupList(main, head) {
  main.classList.add('browse');
  const find = main.querySelector('#find');
  const tabs = main.querySelector('.tabs');
  const star = `<button type="button" class="star" aria-pressed="false" aria-label="${addText}" title="${addText}"><i class="ti ico-star"></i></button>`;
  const byAddress = new Map();
  const sections = [...main.querySelectorAll('section[data-of]')].map((element) => ({
    element,
    kind: element.dataset.of,
    jump: main.querySelector('.jump [href$="#' + element.id + '"]'),
    rows: [...element.querySelectorAll('.row')].map((row) => {
      const link = row.firstElementChild;
      if (link.dataset.fav) {
        row.insertAdjacentHTML('beforeend', star);
        row.lastElementChild.dataset.fav = link.dataset.fav;
      }
      byAddress.set(link.href, row);
      return row;
    }),
  }));
  let kind = 'I',
    current = null;
  function show() {
    const terms = plain(find.value).split(' ').filter(Boolean);
    let total = 0;
    for (const s of sections) {
      let count = 0;
      // A search looks through every tab.
      for (const row of s.rows) {
        const match = terms.every((term) => row.dataset.s.includes(term));
        row.hidden = !match;
        count += match;
      }
      const visible = terms.length ? count > 0 : s.kind === kind;
      s.element.hidden = s.jump.hidden = !visible;
      if (visible) total += count;
    }
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', !terms.length && tab.dataset.tab === kind);
    main.querySelector('#none').hidden = total > 0;
  }
  const scroller = () => (wide.matches ? main : document.scrollingElement);
  const shown = (row) => !row.hidden && !row.closest('section').hidden;
  tabs.hidden = false;
  tabs.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    kind = tab.dataset.tab;
    find.value = '';
    show();
    scroller().scrollTo(0, 0);
  });
  find.addEventListener('input', show);
  paintStars(main);
  show();
  return {
    main,
    head,
    // Go to one group, such as belts.
    jump(id) {
      const target = sections.find((s) => s.element.id === id);
      if (!target) return;
      find.value = '';
      kind = target.kind;
      show();
      target.element.scrollIntoView();
    },
    // Mark the entry that is open. Versions of a gem share one row.
    mark(addresses) {
      current?.classList.remove('open');
      current?.firstElementChild.removeAttribute('aria-current');
      current = addresses.map((a) => byAddress.get(a)).find(Boolean) || null;
      current?.classList.add('open');
      current?.firstElementChild.setAttribute('aria-current', 'true');
      if (current && !shown(current) && !find.value.trim()) {
        kind = current.closest('section').dataset.of;
        show();
      }
    },
    // Previous and next follow what the list shows now, search included.
    around() {
      if (!current || !shown(current)) return null;
      const rows = sections.filter((s) => !s.element.hidden).flatMap((s) => s.rows.filter((row) => !row.hidden));
      const at = rows.indexOf(current);
      return [rows[at - 1], rows[at + 1]].map((row) => row?.firstElementChild);
    },
    // Scroll only when the open entry is out of sight.
    reveal(center) {
      if (!current || !shown(current) || !wide.matches) return;
      const pane = main.getBoundingClientRect(),
        row = current.getBoundingClientRect(),
        top = main.querySelector('.finder').offsetHeight + 12;
      if (!center && row.top >= pane.top + top && row.bottom <= pane.bottom - 12) return;
      main.scrollTop += row.top - pane.top - (center ? (pane.height - row.height) / 2 : top);
    },
    // Columns change when the entry opens or closes. Keep its row under the pointer.
    steady(change) {
      const before = current && shown(current) && wide.matches && current.getBoundingClientRect().top;
      change();
      if (typeof before === 'number') main.scrollTop += current.getBoundingClientRect().top - before;
    },
  };
}

const first = document.querySelector('main');
let list = null,
  entry = null,
  listScroll = 0,
  visit = 0;
const places = new Map();
const placeOf = () => (wide.matches ? entry.scrollTop : window.scrollY);

function prepare(main, page) {
  main.classList.add('reader');
  main.dataset.tone = page.body.className.match(/tone\w/)[0];
  paintStars(main);
  return main;
}
function arrange() {
  const split = wide.matches && entry;
  document.body.className = entry ? (split ? 'split ' : 'page ') + entry.dataset.tone : 'index';
  if (list) list.main.hidden = Boolean(entry) && !split;
  (wide.matches && list ? list.main : document.body).append(footer);
}
// The bar of the entry: back to the list, the neighbours and, beside the list, a button to close it.
function dress() {
  paintPrices(entry);
  explainTerms(entry);
  const near = entry.querySelector('.near');
  const crumbs = entry.querySelector('.crumbs');
  const around = list?.around();
  const [previous, next] = around || [near.querySelector('[rel=prev]'), near.querySelector('[rel=next]')];
  // Beside the list they would only repeat it.
  near.hidden = Boolean(around);
  const name = (a) => a.querySelector('b')?.textContent || a.lastChild.textContent;
  const step = (a, label, icon) =>
    a
      ? Object.assign(document.createElement('a'), {
          href: a.href,
          className: 'step',
          title: label + ': ' + name(a),
          ariaLabel: label + ': ' + name(a),
          innerHTML: `<i class="ti ico-${icon}"></i>`,
        })
      : Object.assign(document.createElement('span'), {
          className: 'step',
          innerHTML: `<i class="ti ico-${icon}"></i>`,
        });
  const close = Object.assign(document.createElement('a'), {
    href: home.href,
    className: 'step close',
    title: closeText,
    ariaLabel: closeText,
    innerHTML: '<i class="ti ico-x"></i>',
  });
  crumbs.querySelector('.steps')?.remove();
  const steps = Object.assign(document.createElement('span'), { className: 'steps' });
  steps.append(step(previous, previousText, 'chevron-left'), step(next, nextText, 'chevron-right'), close);
  crumbs.append(steps);
}
function follow() {
  const versions = [...entry.querySelectorAll('.grades a')];
  // Load the other versions, so switching is instant.
  for (const a of versions)
    if (!a.hasAttribute('aria-current'))
      loadPage(a.href).then(
        (page) => (new Image().src = page.querySelector('.hero img').getAttribute('src')),
        () => {},
      );
  list?.mark([addressOf(location), ...versions.map((a) => a.href)]);
  dress();
}

// how: 'push' adds a step to the back button, 'replace' does not, 'back' is the back button itself.
async function openEntry(url, { how = 'push', still = false } = {}) {
  const turn = ++visit;
  const wait = setTimeout(() => entry?.classList.add('waiting'), 150);
  let page;
  try {
    page = await loadPage(url);
  } catch {
    if (turn === visit) location.assign(url);
    return;
  } finally {
    clearTimeout(wait);
  }
  if (turn !== visit) return;
  history.scrollRestoration = 'manual';
  const scroll = still ? placeOf() : how === 'back' ? places.get(url) || 0 : 0;
  if (entry) places.set(entry.dataset.url, placeOf());
  else listScroll = window.scrollY;
  const depth = history.state?.depth ?? (entry ? undefined : 0);
  const state = { depth: how === 'push' && depth !== undefined ? depth + 1 : depth };
  if (how === 'push') history.pushState(state, '', url);
  else if (how === 'replace') history.replaceState(state, '', url);
  const main = prepare(document.importNode(page.querySelector('main'), true), page);
  main.dataset.url = url;
  const swap = () => {
    if (entry) entry.replaceWith(main);
    else list.main.after(main);
    entry = main;
    arrange();
  };
  if (list && !entry) {
    list.mark([url, ...[...main.querySelectorAll('.grades a')].map((a) => a.href)]);
    list.steady(swap);
  } else swap();
  useHead(headOf(page));
  follow();
  if (wide.matches) {
    entry.scrollTop = scroll;
    list?.reveal();
  } else window.scrollTo({ top: scroll, behavior: 'instant' });
  if (still) entry.querySelector('.grades [aria-current]').focus({ preventScroll: true });
  else if (!wide.matches) {
    const title = entry.querySelector('h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
function showList(group) {
  visit++;
  if (entry) {
    places.set(entry.dataset.url, placeOf());
    list.steady(() => {
      entry.remove();
      entry = null;
      arrange();
    });
    list.mark([]);
    useHead(list.head);
    if (!wide.matches) window.scrollTo({ top: listScroll, behavior: 'instant' });
  }
  if (group) list.jump(group);
}
let nextGroup;
function goHome(group) {
  const depth = history.state?.depth;
  if (depth) {
    // Undo the steps taken since the list, so the back button does not repeat them.
    nextGroup = group;
    history.go(-depth);
    return;
  }
  history.pushState({ depth: 0 }, '', home.href);
  showList(group);
}
async function addList() {
  try {
    const page = await loadPage(home.href);
    if (list) return;
    const main = document.importNode(page.querySelector('main'), true);
    entry.before(main);
    list = setupList(main, headOf(page));
    arrange();
    follow();
    list.reveal(true);
    // Groups get their real height once they are on screen.
    requestAnimationFrame(() => list.reveal(true));
  } catch {
    document.body.classList.replace('split', 'page');
  }
}

window.addEventListener('popstate', async () => {
  const group = nextGroup;
  nextGroup = undefined;
  if (isEntry(location)) {
    if (addressOf(location) !== entry?.dataset.url) await openEntry(addressOf(location), { how: 'back' });
    return;
  }
  if (!entry) return;
  if (!list) return location.reload();
  showList(group);
});
wide.addEventListener('change', () => {
  arrange();
  if (entry && !list && wide.matches) addList();
  else if (entry) {
    follow();
    list?.reveal(true);
  }
});
window.addEventListener('hashchange', () => {
  if (list && !entry) list.jump(decodeURIComponent(location.hash.slice(1)));
});

document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button?.dataset.share) return share(button);
  if (button?.dataset.fav) return toggleFavorite(button.dataset.fav);
  const a = e.target.closest('a[href]');
  // Ctrl or middle click still opens the link in a new browser tab.
  if (!a || a.target || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const url = new URL(a.href);
  if (isEntry(url)) {
    e.preventDefault();
    if (addressOf(url) === addressOf(location)) return;
    const version = Boolean(a.closest('.grades'));
    openEntry(addressOf(url), { how: version || a.closest('.steps, .near') ? 'replace' : 'push', still: version });
  } else if (isHome(url) && list && entry) {
    e.preventDefault();
    const group = decodeURIComponent(url.hash.slice(1));
    if (group && wide.matches) list.jump(group);
    else goHome(group);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && entry && list && wide.matches && !e.target.closest('input, select')) goHome();
});
// A mouse resting on an entry is about to open it.
let hover;
document.addEventListener('pointerover', (e) => {
  clearTimeout(hover);
  const a = e.pointerType === 'mouse' && e.target.closest('a[href]');
  if (a && isEntry(new URL(a.href))) hover = setTimeout(() => loadPage(a.href).catch(() => {}), 70);
});

if (document.body.classList.contains('index')) {
  list = setupList(first, headOf(document));
  arrange();
  list.jump(decodeURIComponent(location.hash.slice(1)));
} else {
  entry = prepare(first, document);
  entry.dataset.url = addressOf(location);
  arrange();
  follow();
  if (wide.matches) addList();
}
loadPrices();
