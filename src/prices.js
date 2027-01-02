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
const shortNumber = (n, digits = 2) => new Intl.NumberFormat(document.documentElement.lang || 'en', { maximumSignificantDigits: digits }).format(n);
// From one divine on, prices are in divine. Below that, in exalted.
function priceOf(name) {
  const [value] = prices?.items[name] || [];
  if (!value) return null;
  const exalted = value * prices.rates.exalted;
  return value >= 1 ? { coin: 'divine', amount: value, exalted } : { coin: 'exalted', amount: exalted, divine: value };
}
// Any element with the English name of a unique item in data-price, and a .coin inside.
function paintPrices(root) {
  if (!prices) return;
  for (const el of root.querySelectorAll('[data-price]')) {
    const price = priceOf(el.dataset.price);
    el.hidden = !price;
    if (!price) continue;
    const tag = el.querySelector('.coin');
    tag.innerHTML = '<b>' + (price.amount < 1 ? '&lt; 1' : '≈ ' + shortNumber(price.amount)) + '</b>' + coinArt(price.coin);
    tag.tabIndex = 0;
  }
}
// The name of the coin, what one is worth and what this price is in the other coin.
function coinHint(el) {
  const price = priceOf(el.closest('[data-price]').dataset.price);
  if (!price) return '';
  const row = (n, coin, m, other) => '<p class="exchange"><b>' + shortNumber(n, 4) + '</b>' + coinArt(coin) + ' = <b>' + shortNumber(m, 4) + '</b>' + coinArt(other) + '</p>';
  const date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'short', timeStyle: 'short' });
  return (
    '<strong>' +
    plainMarkup(coinName(price.coin)) +
    '</strong>' +
    (price.coin === 'divine' ? row(price.amount, 'divine', price.exalted, 'exalted') : row(price.amount, 'exalted', price.divine, 'divine')) +
    row(1, 'divine', prices.rates.exalted, 'exalted') +
    '<small>' +
    plainMarkup(['poe.ninja', prices.league, date.format(new Date(prices.at))].join(' · ')) +
    '</small>'
  );
}
