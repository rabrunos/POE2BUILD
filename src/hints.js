'use strict';
// Small explanations over the page: what a coin is worth and what a word of the game means. The
// planner and the pages of the almanac share this file, so it only needs src/language.js.
const pageLanguage = () => Object.keys(languages).find((key) => languages[key].tag === document.documentElement.lang) || 'en';
const plainMarkup = (text) => String(text).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// The two coins that prices use. Everything in the market is worth some amount of exalted.
const coins = {
  divine: {
    short: 'div',
    art: 'WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lNb2RWYWx1ZXMiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/2986e220b3/CurrencyModValues.png',
    names: {
      ...{ pt: 'Orbe Divino', en: 'Divine Orb', es: 'Orbe divino', fr: 'Orbe divin', de: 'Göttliche Sphäre', ru: 'Божественная сфера' },
      ...{ ja: '神のオーブ', ko: '신성한 오브', tw: '神聖石', cn: '神圣石' },
    },
  },
  exalted: {
    short: 'ex',
    art: 'WzI1LDE0LHsiZiI6IjJESXRlbXMvQ3VycmVuY3kvQ3VycmVuY3lBZGRNb2RUb1JhcmUiLCJzY2FsZSI6MSwicmVhbG0iOiJwb2UyIn1d/ad7c366789/CurrencyAddModToRare.png',
    names: {
      ...{ pt: 'Orbe Exaltado', en: 'Exalted Orb', es: 'Orbe exaltado', fr: 'Orbe exalté', de: 'Erhabene Sphäre', ru: 'Сфера возвышения' },
      ...{ ja: '高貴なオーブ', ko: '엑잘티드 오브', tw: '崇高石', cn: '崇高石' },
    },
  },
};
const coinName = (id) => coins[id].names[pageLanguage()] || coins[id].names.en;
const coinArt = (id) =>
  '<img class="coinArt" src="https://web.poecdn.com/gen/image/' + coins[id].art + '" alt="' + plainMarkup(coinName(id)) + '" data-coin-art="' + id + '" referrerpolicy="no-referrer" decoding="async">';
// Without the picture, the short name that players use.
document.addEventListener?.(
  'error',
  (e) => {
    const id = e.target.dataset?.coinArt;
    if (id) e.target.replaceWith(coins[id].short);
  },
  true,
);

// The glossary of the game, kept by the RePoE project. It is read once, when a card needs it.
const termFolders = { pt: 'Portuguese/', es: 'Spanish/', fr: 'French/', de: 'German/', ru: 'Russian/', ja: 'Japanese/', ko: 'Korean/', th: 'Thai/', tw: 'Traditional Chinese/', cn: 'Traditional Chinese/' };
let termsLoad;
function loadTerms() {
  return (termsLoad ??= fetch('https://raw.githubusercontent.com/repoe-fork/poe2/master/data/' + encodeURI(termFolders[pageLanguage()] || '') + 'keywords.json')
    .then((response) => (response.ok ? response.json() : Promise.reject(Error(response.status))))
    .then(termIndex)
    .catch(() => null));
}
// Every form of a word, from its title and from the places where other texts mention it.
function termIndex(words) {
  const seen = new Map();
  const note = (form, id, weight) => {
    form = form.trim().toLowerCase();
    if (form.length < 2 || !words[id]?.definition || /[[\]|]/.test(form)) return;
    if (!seen.has(form)) seen.set(form, new Map());
    seen.get(form).set(id, (seen.get(form).get(id) || 0) + weight);
  };
  for (const [id, { term, definition }] of Object.entries(words)) {
    if (term) note(term, id, 3);
    for (const [, other, text] of definition.matchAll(/\[([^\]|]+)(?:\|([^\]]+))?\]/g)) note(text || other, other, 1);
  }
  const forms = new Map();
  for (const [form, ids] of seen) {
    const [id, weight] = [...ids].sort((a, b) => b[1] - a[1])[0];
    if (weight > 1) forms.set(form, id);
  }
  const list = [...forms.keys()].sort((a, b) => b.length - a.length).map((form) => form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const spaced = !['ja', 'th', 'tw', 'cn'].includes(pageLanguage());
  // Korean puts particles right after a word.
  const end = pageLanguage() === 'ko' ? '' : '(?![\\p{L}\\p{N}])';
  return { words, forms, pattern: new RegExp(spaced ? '(?<![\\p{L}\\p{N}])(?:' + list.join('|') + ')' + end : list.join('|'), 'giu') };
}
// Mark the known words in the lines of the cards inside an element.
async function explainTerms(root) {
  const lines = [...root.querySelectorAll('.itemCard li > span:not([data-termed])')];
  if (!lines.length) return;
  const bank = await loadTerms();
  if (!bank) return;
  for (const line of lines) {
    if (line.dataset.termed) continue;
    line.dataset.termed = '1';
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('small')) texts.push(walker.currentNode);
    for (const node of texts) {
      const parts = [];
      let from = 0;
      for (const { 0: word, index } of node.data.matchAll(bank.pattern)) {
        parts.push(node.data.slice(from, index), Object.assign(document.createElement('u'), { className: 'term', textContent: word }));
        parts.at(-1).dataset.term = bank.forms.get(word.toLowerCase());
        from = index + word.length;
      }
      if (parts.length) node.replaceWith(...parts, node.data.slice(from));
    }
  }
}
function termHint(el, { words }) {
  const { term, definition } = words[el.dataset.term];
  const text = plainMarkup(definition.replace(/\r/g, '').trim())
    .replace(/\[([^\]|]+)\|([^\]]+)\]/g, '<b>$2</b>')
    .replace(/\[([^\]]+)\]/g, '<b>$1</b>');
  return '<strong>' + plainMarkup(term || el.textContent) + '</strong><p>' + text + '</p>';
}

// One bubble for all of them, next to what the mouse is over, or to what the finger touched.
let bubble;
let bubbleOf = null;
function hideBubble() {
  bubbleOf = null;
  if (!bubble || bubble.hidden) return;
  bubble.hidePopover?.();
  bubble.hidden = true;
}
async function showBubble(el) {
  if (bubbleOf === el) return;
  bubbleOf = el;
  const html = el.classList.contains('coin') ? coinHint(el) : el.classList.contains('runeHint') ? runeHint(el) : termHint(el, await loadTerms());
  if (bubbleOf !== el || !html) return;
  bubble ??= Object.assign(document.createElement('div'), { id: 'bubble', role: 'tooltip' });
  // A window of the page covers everything outside it. A popover inside it stays on top.
  (el.closest('dialog[open]') || document.body).append(bubble);
  bubble.popover = 'manual';
  bubble.innerHTML = html;
  bubble.hidden = false;
  bubble.showPopover?.();
  const r = el.getBoundingClientRect();
  const [w, h] = [bubble.offsetWidth, bubble.offsetHeight];
  // The runes sit at the edge of the card, so beside them it covers nothing of the item.
  const beside = el.classList.contains('runeHint') && r.right + w + 20 < innerWidth;
  const left = beside ? r.right + 12 : r.left + r.width / 2 - w / 2;
  const above = beside ? Math.max(8, r.top + r.height / 2 - h / 2) : r.top - h - 8;
  bubble.style.left = Math.max(8, Math.min(innerWidth - w - 8, left)) + 'px';
  bubble.style.top = Math.min(innerHeight - h - 8, above >= 8 ? above : r.bottom + 8) + 'px';
}
const explained = (target) => target?.closest?.('.term, .coin, .runeHint');
document.addEventListener?.('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const el = explained(e.target);
  if (el) showBubble(el);
  else if (bubbleOf) hideBubble();
});
document.addEventListener?.('click', (e) => {
  const el = explained(e.target);
  if (!el || bubbleOf === el) return hideBubble();
  showBubble(el);
});
document.addEventListener?.('focusin', (e) => e.target.matches?.('.coin:focus-visible, .runeHint:focus-visible') && showBubble(e.target));
document.addEventListener?.('focusout', (e) => e.target === bubbleOf && hideBubble());
document.addEventListener?.('keydown', (e) => e.key === 'Escape' && hideBubble());
if (typeof window !== 'undefined') window.addEventListener('scroll', hideBubble, true);
