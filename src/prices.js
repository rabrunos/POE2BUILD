'use strict';
// What a unique item costs, from poe.ninja. It is the general price, whatever the item rolled. A
// browser cannot read poe.ninja from another site, so scripts/refresh_prices.mjs saves it in
// data/prices.json. The planner and the pages of the almanac share this file.
let prices = null;
let pricesLoad;
function loadPrices() {
  return (pricesLoad ??= fetch('data/prices.json', { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null)
    .then((found) => {
      prices = found?.items ? found : null;
      paintPrices(document);
    }));
}
// Players write prices as div and ex in every language.
function priceText(name) {
  const [value] = prices?.items[name] || [];
  if (!value) return '';
  const amount = (n) => new Intl.NumberFormat(document.documentElement.lang || 'en', { maximumSignificantDigits: 2 }).format(n);
  const exalted = value * prices.rates.exalted;
  return value >= 1 ? '≈ ' + amount(value) + ' div' : exalted >= 1 ? '≈ ' + amount(exalted) + ' ex' : '< 1 ex';
}
function priceNote(name) {
  const date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'short', timeStyle: 'short' });
  return ['poe.ninja', prices.league, date.format(new Date(prices.at))].join(' · ');
}
// Any element with the English name of a unique item in data-price.
function paintPrices(root) {
  if (!prices) return;
  for (const el of root.querySelectorAll('[data-price]')) {
    const text = priceText(el.dataset.price);
    el.hidden = !text;
    if (!text) continue;
    el.querySelector('b').textContent = text;
    el.title = priceNote(el.dataset.price);
  }
}
