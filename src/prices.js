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
  return value >= 1 ? { coin: 'divine', amount: value } : { coin: 'exalted', amount: exalted };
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
// The price in the two main coins, and then what one of each is worth in the other.
const costWords = {
  pt: 'Custa em média',
  en: 'Average cost',
  es: 'Cuesta de media',
  fr: 'Coûte en moyenne',
  de: 'Kostet im Schnitt',
  ru: 'Средняя цена',
  ja: '平均価格',
  ko: '평균 가격',
  th: 'ราคาเฉลี่ย',
  tw: '平均價格',
  cn: '平均价格',
};
function costHint(divines) {
  const { exalted } = prices.rates;
  const cost = (n, coin) => '<p class="exchange"><b>' + shortNumber(n, 3) + '</b>' + coinArt(coin) + plainMarkup(coinName(coin)) + '</p>';
  const rate = (coin, m, other) => '<p class="exchange"><b>1</b>' + coinArt(coin) + ' = <b>' + shortNumber(m, m < 1 ? 2 : 4) + '</b>' + coinArt(other) + '</p>';
  const date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'short', timeStyle: 'short' });
  return (
    '<strong>' +
    (costWords[pageLanguage()] || costWords.en) +
    '</strong>' +
    cost(divines * exalted, 'exalted') +
    cost(divines, 'divine') +
    '<div class="rates">' +
    rate('exalted', 1 / exalted, 'divine') +
    rate('divine', exalted, 'exalted') +
    '</div><small>' +
    plainMarkup(['poe.ninja', prices.league, date.format(new Date(prices.at))].join(' · ')) +
    '</small>'
  );
}
function coinHint(el) {
  const [value] = prices?.items[el.closest('[data-price]').dataset.price] || [];
  return value ? costHint(value) : '';
}
