'use strict';
// One face for every item, in the order of the game: name and base in the colour of the rarity, the
// numbers, what it requires and its lines by origin, one in each row.
const cardWords = {
  u: ['Único', 'Unique', 'Único', 'Unique', 'Einzigartig'],
  needs: ['Requer', 'Requires', 'Requiere', 'Requiert', 'Benötigt'],
  quality: ['Qualidade', 'Quality', 'Calidad', 'Qualité', 'Qualität'],
  Physical: ['Dano físico', 'Physical Damage', 'Daño físico', 'Dégâts physiques', 'Physischer Schaden'],
  Fire: ['Dano de fogo', 'Fire Damage', 'Daño de fuego', 'Dégâts de feu', 'Feuerschaden'],
  Cold: ['Dano de gelo', 'Cold Damage', 'Daño de hielo', 'Dégâts de froid', 'Kälteschaden'],
  Lightning: ['Dano de raio', 'Lightning Damage', 'Daño de rayo', 'Dégâts de foudre', 'Blitzschaden'],
  Chaos: ['Dano de caos', 'Chaos Damage', 'Daño de caos', 'Dégâts de chaos', 'Chaosschaden'],
  crit: ['Chance de crítico', 'Critical Hit Chance', 'Probabilidad de crítico', 'Chances de coup critique', 'Kritische Trefferchance'],
  rate: ['Ataques por segundo', 'Attacks per Second', 'Ataques por segundo', 'Attaques par seconde', 'Angriffe pro Sekunde'],
  implicit: ['Implícito', 'Implicit', 'Implícito', 'Implicite', 'Implizit'],
  desecrated: ['Profanado', 'Desecrated', 'Profanado', 'Profané', 'Entweiht'],
  alloy: ['Liga de verísio', 'Verisium alloy', 'Aleación de verisio', 'Alliage de vérisium', 'Verisium-Legierung'],
  essence: ['Essência', 'Essence', 'Esencia', 'Essence', 'Essenz'],
  emotion: ['Emoção líquida', 'Liquid emotion', 'Emoción líquida', 'Émotion liquide', 'Flüssige Emotion'],
  influence: ['Influência de runa', 'Rune influence', 'Influencia de runa', 'Influence runique', 'Runeneinfluss'],
  genesis: ['Árvore do Gênese', 'Genesis Tree', 'Árbol del Génesis', 'Arbre de la Genèse', 'Genesisbaum'],
  blood: ['Marcado com sangue', 'Bloodmarked', 'Marcado con sangre', 'Marqué de sang', 'Blutgezeichnet'],
  price: ['Preço aproximado', 'Approximate price', 'Precio aproximado', 'Prix approximatif', 'Ungefährer Preis'],
  prefix: ['Prefixo', 'Prefix', 'Prefijo', 'Préfixe', 'Präfix'],
  suffix: ['Sufixo', 'Suffix', 'Sufijo', 'Suffixe', 'Suffix'],
  fractured: ['Fraturado', 'Fractured', 'Fracturado', 'Fracturé', 'Frakturiert'],
};
const cardText = (key) => wording(cardWords[key]);
const rarityOf = (x) => (x.made ? x.rarity : 'u');
const rarityName = (x) => (x.made ? crText(x.rarity) : cardText('u'));
const rarityClass = (x) => (x?.kind === 'I' ? 'rarity-' + rarityOf(x) : '');

// A line without its numbers. The catalog writes "1 additional" and "Slots" where the game files
// have "an additional" and "Slot".
const implicitKey = (line) =>
  line
    .toLowerCase()
    .replace(/\ban additional/g, '1 additional')
    .replace(/\(?[+-]?\d+(?:\.\d+)?(?:[—–-]-?\d+(?:\.\d+)?)?\)?/g, '#')
    .replace(/(\w)s\b/g, '$1');
// Where each line of a unique item comes from. Skills come first, then the implicit lines of its base.
function uniqueKinds(x) {
  const left = (data.bases[baseName(x)]?.implicit || []).map(implicitKey);
  let first = true;
  return x.en.map((line) => {
    if (/^Grants Skill:/.test(line)) return 'skill';
    const at = first ? left.indexOf(implicitKey(line)) : -1;
    if (at < 0) {
      first = false;
      return 'explicit';
    }
    left.splice(at, 1);
    return 'implicit';
  });
}
// Prefix or suffix and its tier, T1 being the best one this base can have.
function tierTag(mod, b) {
  const option = modOptions(b).find((o) => o.p === mod.family.p && o.tiers.some(({ row }) => row === mod.row));
  const at = option?.tiers.findIndex(({ row }) => row === mod.row);
  return cardText(mod.family.p ? 'suffix' : 'prefix') + (option?.tiers.length > 1 ? ' T' + (at + 1) : '');
}
// Every line with its origin: { text, kind, tag, mark, parts }.
function cardLines(x, slot, row, texts, tiers) {
  const added = (list) =>
    list.map(({ local, en, kind, forge }) => ({ text: local, kind, tag: forge ? forgeText('title') : kind === 'rune' ? extraText('rune') : extraText(/^Allocates /.test(en) ? 'anoint' : 'corruption') }));
  if (!x.made) {
    const kinds = uniqueKinds(x);
    const lines = (texts || displayMods(x)).map((text, i) => ({
      ...{ text, i, kind: kinds[i] || 'explicit', tag: kinds[i] === 'implicit' ? cardText('implicit') : '' },
      parts: row?.parts.filter((part) => part.i === i),
    }));
    const forged = slot && typeof forgeOf === 'function' && forgeOf(x, slot);
    const gone = forged ? forgeLines(x, forged).gone : new Set();
    return [...lines.filter(({ i }) => !gone.has(i)), ...(slot && typeof extraRows === 'function' ? added(extraRows(x, slot)) : [])];
  }
  const places = new Map();
  return x.rows.map((line, i) => {
    // Lines of one modifier follow each other.
    const at = line.mod ? places.get(line.mod) || 0 : 0;
    if (line.mod) places.set(line.mod, at + 1);
    const parts = line.mod && craftLines(line.mod.family, line.mod.row, line.mod.values).ranges.filter((r) => r.line === at && r.lo !== r.hi).map((r) => ({ ...r, val: r.now, bare: true }));
    const from = line.mod?.fractured ? 'fractured' : line.mod?.family.s;
    const own = line.kind === 'explicit' && cardWords[from] && from;
    const tag = own ? cardText(own) : line.kind === 'implicit' ? cardText('implicit') : line.kind === 'rune' ? extraText('rune') : line.kind === 'enchant' ? extraText(line.anoint ? 'anoint' : 'corruption') : '';
    const full = [tag, tiers && line.kind === 'explicit' && line.mod && tierTag(line.mod, x.base)].filter(Boolean).join(' · ');
    return { text: x.uiMods[i], i, kind: line.kind === 'implicit' && /^Grants Skill:/.test(line.en) ? 'skill' : line.kind, tag: full, mark: own, parts };
  });
}
// The numbers stand out. A range shows the value in use and then the range, as the game does with Alt.
function cardLine(text, parts = []) {
  const left = [...parts];
  const pattern = /([+]?)\(([+-]?\d+(?:[.,]\d+)?)[—–-]([+-]?\d+(?:[.,]\d+)?)\)(%?)|(?<![\w.])[+-]?\d+(?:[.,]\d+)*%?/g;
  let html = '',
    from = 0;
  for (const found of text.matchAll(pattern)) {
    const [all, sign, a, z, unit] = found;
    html += esc(text.slice(from, found.index));
    from = found.index + all.length;
    if (a === undefined) {
      // The text of an item made here already has the value. Add the range of its tier.
      const at = left.findIndex((part) => part.bare && part.val === Math.abs(parseFloat(all.replace(',', '.'))));
      const [part] = at < 0 ? [] : left.splice(at, 1);
      html += '<b>' + esc(all) + '</b>' + (part ? '<small>' + esc('(' + part.lo + '–' + part.hi + ')') + '</small>' : '');
      continue;
    }
    const [lo, hi] = [a, z].map((n) => +n.replace(',', '.')).sort((p, q) => p - q);
    const at = left.findIndex((part) => part.lo === lo && part.hi === hi);
    const range = '(' + a + (z < 0 ? ' – ' : '–') + z + ')';
    if (at < 0) html += '<b>' + esc(sign + range + unit) + '</b>';
    else {
      const [{ val }] = left.splice(at, 1);
      html += '<b>' + esc((val < 0 ? '' : sign) + val + unit) + '</b><small>' + esc(range) + '</small>';
    }
  }
  return html + esc(text.slice(from));
}
// The editor also shows which lines the calculation leaves out.
function cardRows(x, { slot, row, texts, hide, marked, tiers } = {}) {
  const off = new Set((marked && !row.inactive && row.off) || []);
  const lines = cardLines(x, slot, row, texts, tiers).filter((line) => !hide?.(line));
  return ['enchant', 'rune', 'skill', 'implicit', 'explicit']
    .map((kind) => {
      const list = lines.filter((line) => line.kind === kind);
      return (
        list.length &&
        '<ul class="from-' +
          kind +
          '" translate="no">' +
          list
            .map(
              ({ text, parts, tag, mark, i }) =>
                '<li' +
                (mark || off.has(i) ? ' class="' + [mark && 'mark-' + mark, off.has(i) && 'uncounted'].filter(Boolean).join(' ') + '"' : '') +
                (off.has(i) ? ' title="' + attr(localeText('efeito fora da conta')) + '"' : '') +
                '><span>' +
                cardLine(text, parts) +
                '</span>' +
                (tag ? '<em>' + esc(tag) + '</em>' : '') +
                '</li>',
            )
            .join('') +
          '</ul>'
      );
    })
    .filter(Boolean)
    .join('');
}
// Damage, critical chance, speed and defences with the quality and the lines of the item itself.
// What those lines change is in another colour.
function cardNumbers(x, row) {
  if (!row || row.inactive) return '';
  const { local, w, def, quality, base } = row,
    out = [];
  const put = (label, value, changed) => out.push('<div><dt>' + esc(label) + '</dt><dd' + (changed ? ' class="changed"' : '') + '>' + esc(value) + '</dd></div>');
  if ((w || def) && quality) put(cardText('quality'), '+' + fmtNum(quality) + '%', true);
  if (w) {
    for (const el of elements)
      if (local[el + 'Max']) put(cardText(el), fmtNum(local[el + 'Min']) + '–' + fmtNum(local[el + 'Max']), local[el + 'Max'] !== base[el + 'Max']);
    put(cardText('crit'), fmtNum(local.crit) + '%', local.crit !== base.CritChanceBase);
    put(cardText('rate'), fmtNum(local.rate), local.rate !== base.AttackRateBase);
  }
  for (const k of ['BlockChance', ...defKeys])
    if (row.defences?.[k]) put(localeText(k === 'BlockChance' ? 'Bloqueio' : metricLabels[k]), fmtNum(row.defences[k]) + (k === 'BlockChance' ? '%' : ''), row.defences[k] !== base[k]);
  if (row.spirit) put(localeText('Espírito'), fmtNum(row.spirit), row.spirit !== base.spirit);
  return out.length ? '<dl class="cardNumbers">' + out.join('') + '</dl>' : '';
}
// Work out an item by itself, away from the build.
function itemRow(x, slot = slotsFor(x)[0]) {
  const original = build;
  try {
    build = { ...emptyPlan(), passives: undefined, gear: { [slot]: x.id } };
    return gearTotals().items[0];
  } finally {
    build = original;
  }
}
// src/prices.js fills it in.
const priceRow = (x) => '<p class="cardPrice" data-price="' + attr(x.e) + '" hidden>' + esc(cardText('price')) + ' <span class="coin"></span></p>';
// Beside the text: the item with nothing in front, and its runes below.
function cardSide(x, slot) {
  const runes = crafting ? runesOf(x, slot) : [];
  return (
    '<div class="cardSide"><div class="cardArt">' +
    pic(x) +
    '</div>' +
    (runes.length ? '<div class="cardRunes">' + runes.map((name) => '<figure class="runeHint" tabindex="0" data-rune="' + attr(name) + '" data-gives="' + attr(runeGives(x, slot, name).join('\n')) + '">' + runePicture(name) + '<figcaption translate="no">' + esc(craftName(name)) + '</figcaption></figure>').join('') + '</div>' : '') +
    '</div>'
  );
}
// The whole card. With a place, the values, quality and runes are the ones of the build.
function itemCard(x, { slot, row = slot ? gearTotals().items.find((piece) => piece.slot === slot) : itemRow(x), art = '', note = '', marked, side = '' } = {}) {
  const forged = slot && typeof forgeOf === 'function' && forgeOf(x, slot);
  const needs = forged ? forgeNeeds(x, forged) : x.uiReq || x.r,
    base = forged ? forgeName(forged) : x.b;
  const corrupted = x.plan?.corrupted || (slot && build.extras?.[extraKey(x, slot)]?.enchant);
  return (
    '<div class="itemCard rarity-' +
    rarityOf(x) +
    '"><header translate="no"><h3>' +
    esc(x.n) +
    '</h3>' +
    (base && base !== x.n ? '<p>' + esc(base) + '</p>' : '') +
    '</header>' +
    (side ? '<div class="cardBody"><div class="cardText">' : '') +
    art +
    '<p class="cardKind"><strong translate="no">' +
    esc(rarityName(x)) +
    '</strong> · ' +
    esc(localeText(x.t)) +
    (note ? ' · ' + esc(note) : '') +
    '</p>' +
    cardNumbers(x, row) +
    (needs ? '<p class="cardNeeds" translate="no">' + esc(cardText('needs')) + ' ' + cardLine(needs) + '</p>' : '') +
    cardRows(x, { slot, row, marked, tiers: true }) +
    (corrupted ? '<p class="cardCorrupted">' + esc(crText('corrupted')) + '</p>' : '') +
    (x.made ? '' : priceRow(x)) +
    (side ? '</div>' + side + '</div>' : '') +
    '</div>'
  );
}
