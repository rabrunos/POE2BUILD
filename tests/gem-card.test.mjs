import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atlas } from '../scripts/build_pages.mjs';

const card = (language) =>
  atlas(language, {
    modules: ['gem-card'],
    names: 'gems, gemCard',
  });
const text = (html) => html.replace(/<[^>]+>/g, '|');

test('the card of a gem has what it asks for, what it is and what it does', () => {
  const app = card('en');
  const html = app.gemCard(app.gems.find((x) => x.e === 'Boneshatter'));
  assert.match(html, /^<div class="itemCard gemCard gem-G"><header translate="no"><h3>Boneshatter<\/h3>/);
  assert.match(html, /<dt>Cost<\/dt><dd>/);
  assert.match(html, /class="gemAbout"/);
  assert.match(html, /<li class="gemPart">Shockwave<\/li>/);
  assert.match(html, /<li class="gemQuality">/);
});

test('every gem has a card in each language', () => {
  for (const language of ['pt', 'en', 'ja']) {
    const app = card(language);
    for (const x of app.gems) {
      const html = app.gemCard(x);
      assert.ok(html.includes('<li') || html.includes('gemAbout'), x.id);
      assert.doesNotMatch(text(html), /undefined|NaN|\[object/, x.id);
    }
  }
});
