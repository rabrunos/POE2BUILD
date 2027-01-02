'use strict';
// The card of a gem, in the same shape as the one of an item: what it asks for, what it is and what it does.
function gemCard(x) {
  const lines = x.readLines || x.lines || [];
  const plain = lines.filter(([kind, , label]) => kind === 'p' && !label);
  const sections = new Map();
  for (const [kind, text, label] of lines) {
    if (kind === 'p' && !label) continue;
    if (!sections.has(label)) sections.set(label, []);
    sections.get(label).push({ text, quality: kind === 'q' });
  }
  const about = x.d || x.desc;
  return (
    '<div class="itemCard gemCard gem-' +
    x.kind +
    '"><header translate="no"><h3>' +
    esc(x.n) +
    '</h3>' +
    (x.uiTags || x.tags ? '<p>' + esc(x.uiTags || x.tags) + '</p>' : '') +
    '</header><div class="cardBody"><div class="cardText"><p class="cardKind"><strong>' +
    esc(localeText(singular[x.kind])) +
    '</strong></p>' +
    (plain.length
      ? '<dl class="cardNumbers" translate="no">' +
        plain
          .map(([, text]) => {
            const [label, ...value] = text.split(/:\s+|：/);
            return '<div><dt>' + esc(value.length ? label : '') + '</dt><dd>' + esc(value.length ? value.join(': ') : text) + '</dd></div>';
          })
          .join('') +
        '</dl>'
      : '') +
    (about ? '<p class="gemAbout" translate="no">' + esc(about) + '</p>' : '') +
    [...sections]
      .map(
        ([label, list]) =>
          '<ul class="from-explicit" translate="no">' +
          (label && sections.size > 1 ? '<li class="gemPart">' + esc(label) + '</li>' : '') +
          list
            .map(({ text, quality }) => '<li' + (quality ? ' class="gemQuality"' : '') + '><span>' + cardLine(text) + '</span>' + (quality ? '<em>' + esc(cardText('quality')) + '</em>' : '') + '</li>')
            .join('') +
          '</ul>',
      )
      .join('') +
    '</div><div class="cardSide"><div class="cardArt">' +
    pic(x) +
    '</div></div></div></div>'
  );
}
