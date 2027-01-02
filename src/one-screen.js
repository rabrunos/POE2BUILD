'use strict';
// The catalog and the build are two ends of one screen. Going to the build pushes the list to the left
// and grows the equipment that was beside it. In the build, the list comes back over the left edge.
const screenWords = {
  show: ['Itens e gemas', 'Items and gems', 'Objetos y gemas', 'Objets et gemmes', 'Gegenstände und Gemmen'],
  hide: ['Recolher a lista', 'Hide the list', 'Ocultar la lista', 'Masquer la liste', 'Liste ausblenden'],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let gliding = null;
// Change the screen and let the browser move each part from where it was. Without that, it just changes.
function glide(change) {
  if (!document.startViewTransition || calm.matches) return change();
  const root = document.documentElement;
  root.classList.add('gliding');
  const now = (gliding = document.startViewTransition(change));
  // A new move ends the one before it, which is not an error.
  now.ready.catch(() => {});
  now.finished.finally(() => gliding === now && root.classList.remove('gliding'));
}
function drawShelfTab() {
  const label = wording(screenWords[shelf ? 'hide' : 'show']);
  const tab = $('shelfTab');
  tab.setAttribute('aria-expanded', shelf);
  tab.title = label;
  tab.setAttribute('aria-label', label);
  tab.innerHTML = icon(shelf ? 'chevron-left' : 'layout-list') + (shelf ? '' : '<span>' + esc(label) + '</span>');
}
function toggleShelf(open = !shelf) {
  glide(() => {
    openShelf(open);
    if (open && !small.matches) $('query').focus({ preventScroll: true });
  });
}
$('shelfTab').onclick = () => toggleShelf();
$('shelfShade').onclick = () => toggleShelf(false);
drawShelfTab();
