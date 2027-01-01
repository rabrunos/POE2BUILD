'use strict';
// Almanac pages are complete without this file. It adds sharing, tabs and search.
for (const button of document.querySelectorAll('[data-share]'))
  button.addEventListener('click', async () => {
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
  });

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
