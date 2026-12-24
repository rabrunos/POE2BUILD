'use strict';
// Common concepts merge inflections and translations. Unknown effects are still indexed below.
const effectGroups = [
  ['Cargas de poder', /\b(?:power charges?|cargas? de poder)\b/, 'carga de poder power charge'],
  ['Cargas de frenesi', /\b(?:frenzy charges?|cargas? de frenesi)\b/, 'carga de frenesi frenzy charge'],
  [
    'Cargas de tolerância',
    /\b(?:endurance charges?|cargas? de (?:tolerancia|resistencia))\b/,
    'carga de tolerancia endurance charge carga de resistencia',
  ],
  ['Cargas', /\b(?:charges?|cargas?)\b/],
  ['Vida', /\b(life|vida)\b/, 'hp'],
  [
    'Regeneração de vida',
    /\b(?:life|vida)\b[^.!?\n]{0,52}\bregen|\bregen\w*[^.!?\n]{0,52}\b(?:life|vida)\b/,
    'regen hp regen vida life regen',
  ],
  ['Regeneração', /\bregen/, 'regen'],
  ['Mana', /\bmana\b/],
  ['Regeneração de mana', /\bmana\b[^.!?\n]{0,52}\bregen|\bregen\w*[^.!?\n]{0,52}\bmana\b/, 'mana regen'],
  ['Espírito', /\b(?:spirit|espirito)\b/],
  ['Roubo de vida', /leech\w*[^.!?\n]{0,60}\blife\b|\blife leech|\broubo de vida/, 'life leech'],
  ['Roubo de mana', /leech\w*[^.!?\n]{0,60}\bmana\b|\bmana leech|\broubo de mana/, 'mana leech'],
  ['Escudo de energia', /energy shield|escudo de energia/, 'es'],
  ['Armadura', /\barmou?r\b|\barmadura\b/],
  ['Evasão', /\bevasion\b|\bevasao\b/],
  ['Velocidade de ataque', /attack(?: and cast)? speed|velocidade de ataque/, 'attack speed'],
  ['Velocidade de movimento', /movement speed|velocidade de movimento/],
  ['Velocidade de conjuração', /cast speed|velocidade de conjuracao/],
  ['Resistências', /\bresistanc|\bresistenc/],
  ['Força', /\bstrength\b|\bforca\b/],
  ['Destreza', /\bdexterity\b|\bdestreza\b/],
  ['Inteligência', /\bintelligenc|\binteligencia/],
  ['Aliados', /\ball(?:y|ies)\b|\baliad[oa]s?\b/],
  ['Bloqueio', /\bblock(?:ing)?\b|\bbloqueio\b/],
  ['Dano crítico', /critical (?:hit )?(?:damage|bonus|multiplier)/],
  ['Chance de crítico', /critical (?:hit )?chance|chance de (?:acerto |golpe )?critico/],
  ['Lacaios', /\b(?:minions?|lacaios?)\b/],
  ['Estandartes', /\b(?:banners?|estandartes?)\b/],
];
let effectIndex = new Map(),
  activeEffects = new Set(),
  pendingEffects = new Set(),
  matchEvery = true,
  pendingEvery = true,
  effectLimit = 60;
function effectTemplate(str) {
  return str
    .replace(/\([+-]?\d+(?:[.,]\d+)?[—–-][+-]?\d+(?:[.,]\d+)?\)|\d+(?:[.,]\d+)?|§/g, '#')
    .replace(/#[–—-]#/g, '#')
    .replace(/\s+/g, ' ')
    .trim();
}
function prepareEffects() {
  const next = new Map();
  const rank = new Map(effectGroups.map(([key], i) => ['group:' + key, i]));
  const insert = (x, id, label, group, alias = '') => {
    if (!next.has(id))
      next.set(id, {
        id,
        label,
        group,
        rank: rank.get(id) ?? 999,
        search: norm([label, alias].join(' ')),
        ids: new Set(),
      });
    next.get(id).ids.add(x.id);
  };
  for (const x of [...gems, ...items]) {
    const item = x.kind === 'I',
      ref = data.ref[x.source];
    const story = item
      ? [x.ptName, x.e, x.n]
      : [x.ptDesc, x.d, x.de, ref?.desc, x.n, x.e, x.te, x.tags, x.uiTags, ...x.alt.map((a) => a.desc)];
    const rows = item
      ? displayMods(x)
      : [
          ...(x.readLines || x.lines).map((l) => l[1]),
          ...(x.readHead || x.table[0] || []).slice(1),
          ...x.alt.flatMap((a) => a.lines.map((l) => l[1])),
        ];
    const original = item ? [...x.en, ...x.m] : x.lines.map((l) => l[1]);
    const rawStats = ref?.lines || [];
    const evidence = [...story, ...original, ...rows, ...rawStats].filter(Boolean);
    // Normalize once per record so a charge and a charge type are recognized in every locale.
    const body = evidence.map(norm).join('\n');
    x.effectText = body;
    for (const [key, pattern, aliases] of effectGroups)
      if (pattern.test(body))
        insert(
          x,
          'group:' + key,
          localeText(key),
          0,
          [key, aliases, dictionary.get(key), uiLanguage === 'pt' ? englishGroup(key) : ''].join(' '),
        );
    const line = (str, group = 2) => {
      let label = effectTemplate(str);
      if (
        !/[a-zÀ-ž]{3}/i.test(label) ||
        /^(tier|nivel|level|category|categoria|grau|requires level|requer nivel):? #/i.test(norm(label))
      )
        return;
      insert(x, 'line:' + norm(label), label, group);
    };
    for (const value of rows) line(value);
    for (const value of rawStats) line(value, 3);
    for (const value of x.types) insert(x, 'tag:' + norm(value), localeText(value), 1, value);
    // Extract previously unseen named mechanics from source descriptions, including future releases.
    for (const sentence of new Set([item ? null : x.de, ref?.desc, ...(item ? x.en : [])])) {
      if (!sentence) continue;
      for (const hit of sentence.matchAll(/\b[A-Z][a-z]+(?: (?:of |the )?[A-Z][a-z]+){1,3}\b/g)) {
        const term = hit[0];
        if (
          term === x.e ||
          /^(?:You|Grants|Gain|Adds|Supported|Requires|If|Your|This|The|On|While|When|Using) /.test(term)
        )
          continue;
        if (!effectGroups.some(([, test]) => test.test(norm(term)))) insert(x, 'term:' + norm(term), term, 1);
      }
    }
  }
  // Include the effects of granted skills on the granting equipment as well.
  for (const g of gems)
    if (g.owners?.length) for (const id of g.owners) byId.get(id).effectText += '\n' + g.effectText;
  for (const row of next.values())
    for (const id of row.ids)
      if (id.startsWith('H:')) for (const owner of byId.get(id).owners) row.ids.add(owner);
  effectIndex = next;
  for (const key of new Set([...activeEffects, ...pendingEffects]))
    if (key.startsWith('query:')) addCustomEffect(key.slice(6), key.slice(6));
  for (const key of pendingEffects) if (!next.has(key)) pendingEffects.delete(key);
  if ($('effectModal').open) drawEffects();
  for (const key of activeEffects) if (!next.has(key)) activeEffects.delete(key);
}
function englishGroup(key) {
  return (
    {
      'Cargas de poder': 'power charges',
      'Cargas de frenesi': 'frenzy charges',
      'Cargas de tolerância': 'endurance charges',
      'Regeneração de vida': 'life regeneration',
      'Regeneração de mana': 'mana regeneration',
      Vida: 'life',
      Espírito: 'spirit',
      Armadura: 'armour',
      Aliados: 'allies',
    }[key] || ''
  );
}
function passesEffects(x, selection = activeEffects, every = matchEvery) {
  if (!selection.size) return true;
  for (const key of selection) if (!!effectIndex.get(key)?.ids.has(x.id) !== every) return !every;
  return every;
}
function effectChips() {
  const tags = [...activeEffects].map((k) => tag(effectIndex.get(k).label, 'effect', k));
  if (tags.length > 1)
    tags.unshift(
      '<button class="link" data-effect-mode>' +
        localeText(matchEvery ? 'Todos os termos' : 'Qualquer termo') +
        '</button>',
    );
  return tags;
}
function chargeConcept(search) {
  const key = norm(search)
    .replace(/\bcargas\b/g, 'carga')
    .replace(/\bcharges\b/g, 'charge');
  return {
    __proto__: null,
    'carga de poder': 'Cargas de poder',
    'power charge': 'Cargas de poder',
    'frenzy charge': 'Cargas de frenesi',
    'carga de frenesi': 'Cargas de frenesi',
    'endurance charge': 'Cargas de tolerância',
    'carga de tolerancia': 'Cargas de tolerância',
    'carga de resistencia': 'Cargas de tolerância',
  }[key];
}
function addCustomEffect(value, display) {
  const id = 'query:' + value;
  const ids = new Set(catalog.filter((x) => x.effectText.includes(value)).map((x) => x.id));
  if (!ids.size) return;
  const row = { id, ids, search: value, label: '“' + display + '”', group: 0 };
  effectIndex.set(id, row);
  return row;
}
function drawEffects() {
  for (const k of effectIndex.keys())
    if (k.startsWith('query:') && !pendingEffects.has(k) && !activeEffects.has(k)) effectIndex.delete(k);
  const value = norm($('effectQuery').value);
  const terms = words(value);
  const charge = chargeConcept(value);
  const ranked = [...effectIndex.values()]
    .filter(
      (row) =>
        !row.id.startsWith('query:') &&
        (charge ? effectGroups.find(([k]) => k === charge)[1].test(row.search) : contains(row.search, terms)),
    )
    .sort((a, b) => a.group - b.group || a.rank - b.rank || b.ids.size - a.ids.size || cmp(a.label, b.label));
  const btn = (row) =>
    '<button type="button" data-effect="' +
    attr(row.id) +
    '" aria-pressed="' +
    pendingEffects.has(row.id) +
    '"><span>' +
    esc(row.label) +
    '</span><small>' +
    row.ids.size +
    '</small></button>';
  let html = '';
  if (value && !charge) {
    // Any text in a description can also become a filter, even if it is not a named stat.
    const row = addCustomEffect(value, $('effectQuery').value.trim());
    if (row && !ranked.some((r) => r.search === value && r.ids.size === row.ids.size)) {
      html += '<div class="topicGrid">' + btn(row) + '</div>';
    }
  }
  const visible = ranked.filter((r) => !r.id.startsWith('query:')).slice(0, effectLimit);
  for (const [i, label] of [
    'Temas',
    'Tipo ou marcador',
    'Linhas do catálogo',
    'Path of Building',
  ].entries()) {
    const section = visible.filter((r) => r.group === i);
    if (section.length)
      html +=
        '<h3>' +
        localeText(label) +
        '</h3><div class="' +
        (i < 2 ? 'topicGrid' : 'lineGrid') +
        '">' +
        section.map(btn).join('') +
        '</div>';
  }
  if (ranked.length > effectLimit)
    html += '<button class="secondary wide" id="moreEffects">' + localeText('Mais resultados') + '</button>';
  $('effectList').innerHTML = html || '<p>' + localeText('Nenhum resultado') + '</p>';
  updateEffects();
}
function updateEffects() {
  $('effectEvery').setAttribute('aria-pressed', pendingEvery);
  $('effectSome').setAttribute('aria-pressed', !pendingEvery);
  $('effectChosen').innerHTML = [...pendingEffects]
    .map((k) => tag(effectIndex.get(k).label, 'effectDraft', k))
    .join('');
  $('effectChosen').hidden = !pendingEffects.size;
  for (const b of $('effectList').querySelectorAll('[data-effect]'))
    b.setAttribute('aria-pressed', pendingEffects.has(b.dataset.effect));
  const n = matching(chosen, all, false, pendingEffects, pendingEvery).length;
  $('effectApply').textContent = localeText('Ver') + ' ' + qty(n, 'resultado', 'resultados');
}
$('openEffects').onclick = () => {
  pendingEffects = new Set(activeEffects);
  pendingEvery = matchEvery;
  effectLimit = 60;
  $('effectQuery').value = '';
  drawEffects();
  $('effectModal').showModal();
  $('effectList').scrollTop = 0;
  if (!small.matches) $('effectQuery').focus();
};
$('effectQuery').oninput = () => {
  effectLimit = 60;
  drawEffects();
  $('effectList').scrollTop = 0;
};
$('effectClear').onclick = () => {
  pendingEffects.clear();
  updateEffects();
};
$('effectEvery').onclick = () => {
  pendingEvery = true;
  updateEffects();
};
$('effectSome').onclick = () => {
  pendingEvery = false;
  updateEffects();
};
$('effectApply').onclick = () => {
  activeEffects = new Set(pendingEffects);
  matchEvery = pendingEvery;
  $('effectModal').close();
  render();
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'moreEffects') {
    effectLimit += 100;
    drawEffects();
  } else if (b.dataset.effect) {
    const id = b.dataset.effect;
    if (pendingEffects.has(id)) pendingEffects.delete(id);
    else pendingEffects.add(id);
    updateEffects();
  } else if ('effectMode' in b.dataset) {
    matchEvery = !matchEvery;
    render();
  }
});
