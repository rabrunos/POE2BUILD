'use strict';
// The card beside a piece of the equipment. As in the game, it is short while the mouse is over the
// piece. Holding Alt keeps it there and adds ranges, origins, tiers and the explained words. The pin
// leaves it on the screen, and a pinned card can be dragged by its title.
const hintWords = {
  hold: ['segura e mostra os detalhes', 'keeps it open and shows the details', 'lo mantiene abierto y muestra los detalles', 'le garde ouvert et montre les détails', 'hält die Karte offen und zeigt Details'],
  pin: ['Fixar', 'Pin', 'Fijar', 'Épingler', 'Anheften'],
};
const hintText = (key) => wording(hintWords[key]);
const pinIcon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v6"/></svg>';
let hintFrom = null;
const hintHeld = () => $('gearHint').classList.contains('detailed');
function hideGearHint() {
  const tip = $('gearHint');
  clearTimeout(hintTimer);
  hintFrom = null;
  tip.hidden = true;
  tip.classList.remove('detailed');
}
// Beside the piece, on the side with more room, and always whole on the screen.
function placeHint() {
  const tip = $('gearHint');
  // In the list, the buttons at the end of the row stay free.
  const row = hintFrom.closest('.row');
  const r = (row || hintFrom).getBoundingClientRect();
  const room = Math.max(r.left, innerWidth - r.right) - 18;
  tip.style.maxWidth = row ? Math.max(360, Math.min(660, room)) + 'px' : '';
  const w = tip.offsetWidth;
  const left = r.left > innerWidth - r.right ? r.left - w - 10 : r.right + 10;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, left)) + 'px';
  tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, r.top)) + 'px';
}
function previewGear(el) {
  if (hintHeld()) return;
  if (drag || !el?.isConnected) return hideGearHint();
  const slot = el.dataset.pocket,
    tip = $('gearHint');
  const listed = byId.get(el.dataset.item);
  const worn = byId.get(build.gear[slot]);
  const wanted = !worn && loadView() === 'now' && byId.get(build.loadouts.other.gear[slot]);
  const card = (x, note) => itemCard(x, { slot, note, side: cardSide(x, slot) });
  if (listed) tip.innerHTML = listed.kind === 'I' ? itemCard(listed, { side: cardSide(listed) }) : gemCard(listed);
  else if (worn) tip.innerHTML = card(worn);
  else if (wanted) tip.innerHTML = withLoadout('plan', () => card(wanted, loadText('missing')));
  else tip.innerHTML = '<p class="emptyHint"><b>' + esc(localeText(slotName(slot))) + '</b> ' + esc(localeText('Escolher equipamento')) + '</p>';
  if (listed || worn || wanted)
    tip.innerHTML +=
      '<p class="holdHint"><kbd>Alt</kbd> ' + esc(hintText('hold')) + '</p><button type="button" class="cardButton" data-pin-card title="' + attr(hintText('pin')) + '" aria-label="' + attr(hintText('pin')) + '">' + pinIcon + '</button>';
  observeArtwork(tip);
  paintPrices(tip);
  hintFrom = el;
  tip.hidden = false;
  placeHint();
}
// The places of the equipment, and the records of the list while the mouse rests on them.
let hintTimer;
for (const name of ['pointerover', 'focusin'])
  document.addEventListener(name, (e) => {
    const p = e.target.closest?.('[data-pocket]' + (name === 'pointerover' ? ', #list .item[data-item]' : ''));
    if (e.pointerType === 'touch' || !p || p.contains(e.relatedTarget)) return;
    clearTimeout(hintTimer);
    if (p.dataset.item && $('gearHint').hidden) hintTimer = setTimeout(() => p.matches(':hover') && !document.documentElement.classList.contains('gliding') && previewGear(p), 220);
    else previewGear(p);
  });
for (const name of ['pointerout', 'focusout'])
  document.addEventListener(name, (e) => {
    const p = e.target.closest?.('[data-pocket], #list .item[data-item]');
    if (!p || p.contains(e.relatedTarget)) return;
    clearTimeout(hintTimer);
    // From one record to the next, the card only changes.
    if (!hintHeld() && !(p.dataset.item && e.relatedTarget?.closest?.('#list .item[data-item]'))) hideGearHint();
  });
window.addEventListener('scroll', () => !hintHeld() && hideGearHint(), true);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (hintHeld()) return hideGearHint();
    return [...document.querySelectorAll('.pinnedCard')].at(-1)?.remove();
  }
  const tip = $('gearHint');
  if (e.key !== 'Alt' || tip.hidden || !hintFrom || !tip.querySelector('.itemCard')) return;
  // Without this the browser moves to its menu.
  e.preventDefault();
  if (e.repeat || hintHeld()) return;
  tip.classList.add('detailed');
  placeHint();
  explainTerms(tip).then(() => hintHeld() && placeHint());
});
function releaseHint() {
  if (!hintHeld()) return;
  hideBubble();
  const from = hintFrom;
  $('gearHint').classList.remove('detailed');
  if (from?.isConnected && from.matches(':hover')) placeHint();
  else hideGearHint();
}
document.addEventListener('keyup', (e) => {
  if (e.key !== 'Alt' || !hintHeld()) return;
  e.preventDefault();
  releaseHint();
});
window.addEventListener('blur', releaseHint);

function pinCard() {
  const tip = $('gearHint'),
    { left, top } = tip.getBoundingClientRect();
  const pinned = document.createElement('section');
  pinned.className = 'pinnedCard detailed';
  pinned.append(tip.querySelector('.itemCard'));
  const close = Object.assign(document.createElement('button'), { type: 'button', className: 'cardButton', innerHTML: icon('x'), title: localeText('Fechar') });
  close.setAttribute('aria-label', localeText('Fechar'));
  close.onclick = () => pinned.remove();
  pinned.append(close);
  pinned.style.left = left + 'px';
  pinned.style.top = top + 'px';
  document.body.append(pinned);
  hideGearHint();
}
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest?.('[data-pin-card]')) pinCard();
  },
  true,
);
document.addEventListener('pointerdown', (e) => {
  const pinned = e.target.closest?.('.pinnedCard');
  if (!pinned) return;
  // The one in use stays in front of the others.
  if (pinned !== [...document.querySelectorAll('.pinnedCard')].at(-1)) document.body.append(pinned);
  const title = e.target.closest('header');
  if (!title || e.button) return;
  e.preventDefault();
  const from = [e.clientX - pinned.offsetLeft, e.clientY - pinned.offsetTop];
  const move = (m) => {
    pinned.style.left = Math.max(60 - pinned.offsetWidth, Math.min(innerWidth - 60, m.clientX - from[0])) + 'px';
    pinned.style.top = Math.max(0, Math.min(innerHeight - 40, m.clientY - from[1])) + 'px';
  };
  title.setPointerCapture(e.pointerId);
  title.addEventListener('pointermove', move);
  title.addEventListener('pointerup', () => title.removeEventListener('pointermove', move), { once: true });
});
// The cards inside the window of a place open one at a time.
document.addEventListener('toggle', (e) => e.target.open && e.target.matches?.('.gearPickRow details') && explainTerms(e.target), true);
