'use strict';
// Almanac pages are complete without this file. It adds sharing, tabs and search.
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
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-share]');
  if (button) share(button);
});

// Versions of a gem are separate pages. Swap them in place, so the reader keeps the scroll position.
const versions = new Map();
function loadVersion(url) {
  if (!versions.has(url)) {
    const page = fetch(url).then(async (response) => {
      if (!response.ok) throw Error(response.status);
      return new DOMParser().parseFromString(await response.text(), 'text/html');
    });
    page.catch(() => versions.delete(url));
    versions.set(url, page);
  }
  return versions.get(url);
}
function prepareVersions() {
  for (const a of document.querySelectorAll('.grades a:not([aria-current])'))
    loadVersion(a.href).then(
      (page) => (new Image().src = page.querySelector('.hero img').getAttribute('src')),
      () => {},
    );
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('.grades a');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  if (a.hasAttribute('aria-current')) return;
  const url = a.href;
  try {
    const page = await loadVersion(url);
    const scroll = window.scrollY;
    document.querySelector('main').replaceWith(document.importNode(page.querySelector('main'), true));
    document.title = page.title;
    document.querySelector('link[rel=canonical]').href = page.querySelector('link[rel=canonical]').href;
    document.body.className = page.body.className;
    history.replaceState(null, '', url);
    window.scrollTo({ top: scroll, behavior: 'instant' });
    document.querySelector('.grades [aria-current]').focus({ preventScroll: true });
    prepareVersions();
  } catch {
    location.assign(url);
  }
});
prepareVersions();

const find = document.getElementById('find');
if (find) {
  const plain = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, '')
      .toLowerCase()
      .replace(/[-_\s]+/g, ' ')
      .trim();
  const sections = [...document.querySelectorAll('section[data-of]')].map((element) => ({
    element,
    kind: element.dataset.of,
    jump: document.querySelector('.jump [href$="#' + element.id + '"]'),
    entries: [...element.querySelectorAll('[data-s]')].map((a) => ({ a, text: a.dataset.s })),
  }));
  const tabs = document.querySelector('.tabs');
  let kind = 'I';
  function show() {
    const terms = plain(find.value).split(' ').filter(Boolean);
    let total = 0;
    for (const s of sections) {
      let count = 0;
      // A search looks through every tab.
      for (const { a, text } of s.entries) {
        const match = terms.every((term) => text.includes(term));
        a.hidden = !match;
        count += match;
      }
      const visible = terms.length ? count > 0 : s.kind === kind;
      s.element.hidden = s.jump.hidden = !visible;
      if (visible) total += count;
    }
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', !terms.length && tab.dataset.tab === kind);
    document.getElementById('none').hidden = total > 0;
  }
  function follow() {
    const target = sections.find((s) => s.element.id === decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    find.value = '';
    kind = target.kind;
    show();
    target.element.scrollIntoView();
  }
  tabs.hidden = false;
  tabs.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    kind = tab.dataset.tab;
    find.value = '';
    show();
    window.scrollTo(0, 0);
  });
  find.addEventListener('input', show);
  window.addEventListener('hashchange', follow);
  show();
  follow();
}
