'use strict';
// Skill data uses Staff for the melee quarterstaff. Casting staves have a different base type.
const weaponNames = {
  Staff: 'Bastão',
  'One Hand Mace': 'Maça de uma mão',
  'Two Hand Mace': 'Maça de duas mãos',
  'One Hand Sword': 'Espada de uma mão',
  'Two Hand Sword': 'Espada de duas mãos',
  'One Hand Axe': 'Machado de uma mão',
  'Two Hand Axe': 'Machado de duas mãos',
  Bow: 'Arco',
  Crossbow: 'Besta',
  Spear: 'Lança',
  Talisman: 'Talismã',
  Dagger: 'Adaga',
  None: 'Desarmado',
  Flail: 'Mangual',
  Claw: 'Garra',
  Shield: 'Escudo',
  Wand: 'Varinha',
  Sceptre: 'Cetro',
  CastingStaff: 'Cajado',
  Focus: 'Foco',
  Quiver: 'Aljava',
};
const weaponSlots = {
  'Machados de Uma Mão': 'One Hand Axe',
  'Machados de Duas Mãos': 'Two Hand Axe',
  Bastões: 'Staff',
  Cajados: 'CastingStaff',
  Cetros: 'Sceptre',
  Varinhas: 'Wand',
  Arcos: 'Bow',
  Bestas: 'Crossbow',
  Lanças: 'Spear',
  Adagas: 'Dagger',
  Talismãs: 'Talisman',
  Aljavas: 'Quiver',
  Focos: 'Focus',
  'Maças de Uma Mão': 'One Hand Mace',
  'Maças de Duas Mãos': 'Two Hand Mace',
  'Espadas de Uma Mão': 'One Hand Sword',
  'Espadas de Duas Mãos': 'Two Hand Sword',
};
const classNames = {
  Duelist: 'Duelista',
  Monk: 'Monge',
  Huntress: 'Caçadora',
  Witch: 'Bruxa',
  Sorceress: 'Feiticeira',
  Ranger: 'Patrulheira',
  Warrior: 'Guerreiro',
  Druid: 'Druida',
  Mercenary: 'Mercenário',
  Shadow: 'Sombra',
};
const classByWeapon = {
  Staff: 'Monk',
  Spear: 'Huntress',
  Crossbow: 'Mercenary',
  Bow: 'Ranger',
  Talisman: 'Druid',
  Dagger: 'Shadow',
  'One Hand Mace': 'Warrior',
  'Two Hand Mace': 'Warrior',
  'One Hand Sword': 'Duelist',
  'Two Hand Sword': 'Duelist',
};
const weaponLabel = (k) => localeText(weaponNames[k] || k);
const classLabel = (k) => localeText(classNames[k] || k);
let relatedOnly = '';
function connectSkills(pool) {
  const add = (a, b, reason, direct = false) => {
    if (a === b || a.e === b.e) return;
    if (!a.related.has(b.id) || direct) a.related.set(b.id, { reason, direct });
  };
  for (const a of pool) {
    a.related = new Map();
    a.evidence = [a.de, data.ref[a.source]?.desc].filter(Boolean).join(' ');
    a.traits = new Set([
      ...(a.skillTypes || data.affinities?.[a.id]?.types || []),
      ...(a.te || '').split(/,\s*/),
    ]);
  }
  // Explicit names are stronger evidence than matching tags. Skip ambiguous common words.
  for (const b of pool) {
    if (
      !b.e ||
      (!b.e.includes(' ') &&
        !/^(Frostbolt|Frostwall|Contagion|Bonestorm|Earthshatter|Boneshatter|Incinerate|Voltaic|Fusillade|Twister)$/.test(
          b.e,
        ))
    )
      continue;
    const mentions = new RegExp(
      '(?:^|[^A-Za-z])' + b.e.replace(/[.*+?^$()|[\]\\]/g, '\\$&') + 's?(?:$|[^A-Za-z])',
    );
    for (const a of pool)
      if (mentions.test(a.evidence)) {
        add(a, b, 'Citada na descrição', true);
        add(b, a, 'Cita esta habilidade', true);
      }
  }
  function pair(gives, uses, giver, user, qualifies = () => true) {
    const sources = pool.filter(gives),
      targets = pool.filter(uses);
    for (const a of sources)
      for (const b of targets)
        if (qualifies(a, b)) {
          add(b, a, giver);
          add(a, b, user);
        }
  }
  const has = (t) => (g) => g.traits.has(t),
    says = (r) => (g) => r.test(g.evidence);
  pair(
    says(/(?:kicks? up|creat\w*|form\w*|summon\w*) (?:\w+ ){0,3}Whirlwinds?\b/i),
    says(/(?:consum\w*|touch\w*) (?:\w+ ){0,2}Whirlwinds?\b/i),
    'Cria um redemoinho',
    'Consome o redemoinho',
  );
  pair(
    says(/(?:creat\w*|call(?:s)? forth|summon\w*) [^.!?]{0,44}Ice Crystals?\b/i),
    says(/(?:Ice Crystals? (?:hit|with|explode)|hit an Ice Crystal|destroy\w* (?:\w+ ){0,3}Ice Crystals?)/i),
    'Cria cristais de gelo',
    'Detona cristais de gelo',
  );
  pair(
    has('Strike'),
    says(/Build Combo by successfully Striking/i),
    'Golpe que gera combo',
    'Requer combo de golpes',
    (a, b) => !a.arms.length || !b.arms.length || a.arms.some((w) => b.arms.includes(w)),
  );
  pair(
    has('Detonator'),
    (g) => g.traits.has('CreatesGasCloud') || /Detonator Skills/i.test(g.evidence),
    'Detonador',
    'Pode ser detonado',
  );
  pair(
    has('GeneratesInfusion'),
    has('ConsumesInfusion'),
    'Gera infusão · confira o elemento',
    'Consome infusão · confira o elemento',
  );
  pair(
    has('CreatesBuriedBlades'),
    says(/(?:detonat|consum|trigger)\w* [^.!?]{0,36}Buried Blades/i),
    'Cria lâminas enterradas',
    'Usa lâminas enterradas',
  );
  for (const [kind, label] of [
    ['Power', 'Cargas de poder'],
    ['Frenzy', 'Cargas de frenesi'],
    ['Endurance', 'Cargas de tolerância'],
  ]) {
    const generates = new RegExp('(?:gain|grant|generat)\\w* [^.!?]{0,32}' + kind + ' Charges?', 'i');
    const consumes = new RegExp('consum\\w* [^.!?]{0,32}' + kind + ' Charges?', 'i');
    pair(
      says(generates),
      (g) => g.traits.has('SkillConsumes' + kind + 'ChargesOnUse') || consumes.test(g.evidence),
      localeText('Gera') + ' · ' + localeText(label),
      localeText('Consome') + ' · ' + localeText(label),
    );
  }
  // New named resources can be linked before the first curated rule exists.
  // Require an exact capitalized resource phrase and complementary actions.
  const resources = new Map();
  for (const g of pool) {
    for (const [, verb, term] of g.evidence.matchAll(
      /\b([Cc]reates?|[Gg]enerates?|[Cc]onsumes?|[Ss]pends?) (?:a |an |the |your |all |one |two |three |[0-9]+ )?([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\b/g,
    )) {
      const key = term.replace(/s$/, '');
      if (!resources.has(key)) resources.set(key, { sources: new Set(), uses: new Set() });
      resources.get(key)[/^(?:create|generate)/i.test(verb) ? 'sources' : 'uses'].add(g);
    }
  }
  for (const [term, { sources, uses }] of resources)
    for (const a of sources)
      for (const b of uses) {
        add(b, a, localeText('Gera') + ' · ' + term);
        add(a, b, localeText('Consome') + ' · ' + term);
      }
  for (const a of pool) {
    a.related = new Map(
      [...a.related].sort(
        ([i, r], [j, s]) => Number(s.direct) - Number(r.direct) || cmp(byId.get(i).n, byId.get(j).n),
      ),
    );
    a.interactionKeywords = [...a.related.values()].flatMap((r) => [r.reason, localeText(r.reason)]);
  }
}
function prepareInteractions() {
  const pool = gems.filter((x) => x.kind !== 'S');
  for (const x of items) {
    const weapon = weaponSlots[x.t] || (/Escudos|Tarjas|Broquéis/.test(x.t) ? 'Shield' : '');
    x.arms = weapon ? [weapon] : [];
    x.tracks = x.arms.map((k) => classByWeapon[k]).filter(Boolean);
  }
  for (const x of pool) {
    const info = data.affinities?.[x.id];
    x.arms = unique(
      x.weapons?.length ? x.weapons : x.kind === 'H' ? x.owners.flatMap((id) => byId.get(id).arms) : [],
    );
    if (!x.arms.length && /RequiresShield|ShieldAttack/.test((x.skillTypes || info?.types || []).join(' ')))
      x.arms = ['Shield'];
    x.arms.sort((a, b) => cmp(weaponLabel(a), weaponLabel(b)));
    x.tracks = info?.classes?.length
      ? [...info.classes]
      : unique(x.arms.map((k) => classByWeapon[k]).filter(Boolean));
    x.tracks.sort((a, b) => cmp(classLabel(a), classLabel(b)));
  }
  connectSkills(pool);
  const supports = new Map(gems.filter((x) => x.kind === 'S').map((x) => [x.u, x]));
  for (const s of supports.values()) s.connections = [];
  for (const x of pool)
    for (const u of new Set([...x.allow, ...x.alt.flatMap((a) => a.allow)]))
      supports.get(u)?.connections.push(x);
  for (const x of items) x.connections = x.keys.map((k) => byId.get(idOf(k)));
  for (const x of catalog)
    if (x.arms)
      x.interactionKeywords = [
        ...(x.kind === 'I' ? [] : x.interactionKeywords),
        ...x.arms.map(weaponLabel),
        ...x.tracks.map(classLabel),
      ];
  const options = (ids, keys, label, title) => {
    const sel = $(ids[0]),
      old = sel.value;
    const values = unique(keys).sort((a, b) => cmp(label(a), label(b)));
    const html =
      '<option value="">' +
      esc(localeText(title)) +
      '</option>' +
      values.map((k) => '<option value="' + attr(k) + '">' + esc(label(k)) + '</option>').join('');
    for (const id of ids) {
      $(id).innerHTML = html;
      $(id).value = values.includes(old) ? old : '';
    }
  };
  options(
    ['weapon', 'quickWeapon'],
    catalog.flatMap((x) => x.arms || []),
    weaponLabel,
    'Todas as armas',
  );
  options(
    ['classTrack', 'quickClass'],
    catalog.flatMap((x) => x.tracks || []),
    classLabel,
    'Todas as classes',
  );
}
function passesInteractionFilters(x) {
  if ($('withVideo').checked && !hasTutorial(x)) return false;
  if (relatedOnly && !byId.get(relatedOnly)?.related?.has(x.id)) return false;
  const w = $('weapon').value,
    c = $('classTrack').value,
    only = $('onlyWeapon').checked,
    linked = $('withLinks').checked;
  if (!w && !c && !only && !linked) return true;
  const match = (g) =>
    (!w || g.arms.includes(w)) &&
    (!c || g.tracks.includes(c)) &&
    (!only || g.arms.length === 1) &&
    (!linked || g.related?.size);
  if (x.kind === 'S') return x.connections?.some(match);
  if (x.kind === 'I')
    return (
      (!w || x.arms.includes(w)) &&
      (!only || x.arms.length === 1) &&
      ((!c && !linked) ||
        (!linked && x.tracks.includes(c)) ||
        x.connections.some((g) => (!c || g.tracks.includes(c)) && (!linked || g.related.size)))
    );
  return match(x);
}
function quickCategories() {
  $('quickKinds').innerHTML = Object.keys(labels)
    .map(
      (k) =>
        '<button class="quickTab" data-kind="' +
        k +
        '" aria-pressed="' +
        (scope === k) +
        '" title="' +
        attr(localeText(labels[k])) +
        '">' +
        icon(glyph[k]) +
        '<span>' +
        esc(localeText({ A: 'Tudo', I: 'Itens', G: 'Gemas', S: 'Suporte', H: 'De item' }[k])) +
        '</span></button>',
    )
    .join('');
  $('quickWeapon').value = $('weapon').value;
  $('quickClass').value = $('classTrack').value;
  $('linkFilter').setAttribute('aria-pressed', $('withLinks').checked);
}
function interactionChips() {
  const a = [];
  if ($('withVideo').checked) a.push(tag(localeText('Com vídeo'), 'withVideo'));
  if (relatedOnly) a.push(tag(localeText('Sinergias') + ' · ' + byId.get(relatedOnly)?.n, 'related'));
  for (const id of ['weapon', 'classTrack'])
    if ($(id).value) a.push(tag($(id).selectedOptions[0].textContent, id));
  if ($('onlyWeapon').checked) a.push(tag(localeText('Exclusivas da arma'), 'onlyWeapon'));
  if ($('withLinks').checked) a.push(tag(localeText('Com sinergias'), 'withLinks'));
  return a;
}
function resetExtraFilters() {
  relatedOnly = '';
  $('withVideo').checked = false;
  $('weapon').value = $('classTrack').value = '';
  $('onlyWeapon').checked = $('withLinks').checked = false;
}
function removeExtraFilter(key) {
  if (key === 'related') relatedOnly = '';
  else if (key === 'withVideo' || key === 'onlyWeapon' || key === 'withLinks') $(key).checked = false;
  else if (key === 'weapon' || key === 'classTrack') $(key).value = '';
  else return false;
  return true;
}
function interactionHTML(x) {
  if (x.kind === 'S') return '';
  let out =
    '<div class="relTags">' +
    x.arms
      .map(
        (k) =>
          '<button data-arm="' +
          attr(k) +
          '" title="' +
          attr(localeText('Ver habilidades desta arma')) +
          '">' +
          icon('sword') +
          ' ' +
          esc(weaponLabel(k)) +
          '</button>',
      )
      .join('') +
    x.tracks
      .map(
        (k) =>
          '<button data-track="' +
          attr(k) +
          '" title="' +
          attr(localeText('Afinidade, sem restrição de classe')) +
          '">' +
          esc(classLabel(k)) +
          '</button>',
      )
      .join('') +
    '</div>';
  if (x.arms.length + x.tracks.length > 2) {
    const classes = { pt: 'Classes', en: 'Classes', es: 'Clases', fr: 'Classes', de: 'Klassen' };
    const plural = (count, label) =>
      count + ' ' + (uiLanguage === 'de' ? label : label.toLocaleLowerCase(uiLanguage));
    const summary = [
      x.arms.length && (x.arms.length === 1 ? weaponLabel(x.arms[0]) : plural(x.arms.length, localeText('Armas'))),
      x.tracks.length && (x.tracks.length === 1 ? classLabel(x.tracks[0]) : plural(x.tracks.length, classes[uiLanguage])),
    ].filter(Boolean).join(' · ');
    out = '<details class="relFold"><summary>' + icon('sword') +
      '<span>' + esc(summary) + '</span>' + icon('chevron-down') + '</summary>' + out + '</details>';
  }
  if (!x.related?.size) return x.arms.length || x.tracks.length ? out : '';
  const links = [...x.related].map(([id, rel]) =>
    linkRecord(byId.get(id), (rel.direct ? '' : localeText('Possível') + ' · ') + localeText(rel.reason)),
  );
  return (
    out +
    '<section class="relations"><div class="flex"><h3>' +
    localeText('Sinergias') +
    ' · ' +
    links.length +
    '</h3><button data-related="' +
    attr(x.id) +
    '">' +
    localeText('Ver todas') +
    icon('arrow-right') +
    '</button></div>' +
    links.slice(0, 2).join('') +
    (links.length > 2
      ? '<details><summary>+ ' + (links.length - 2) + '</summary>' + links.slice(2).join('') + '</details>'
      : '') +
    '</section>'
  );
}
function refineSkills() {
  if (scope === 'A' && !relatedOnly && !filterSlot && !chosen.size && !$('withSkill').checked) {
    const w = $('weapon').value;
    const relevant = (kind) => gems.some((g) => g.kind === kind && g.arms.includes(w));
    setKind(!w || relevant('G') ? 'G' : relevant('H') ? 'H' : 'I');
  } else render();
}
for (const [id, other] of [
  ['weapon', 'quickWeapon'],
  ['classTrack', 'quickClass'],
]) {
  $(other).onchange = () => {
    $(id).value = $(other).value;
    refineSkills();
  };
  $(id).onchange = refineSkills;
}
$('onlyWeapon').onchange = $('withLinks').onchange = refineSkills;
$('withVideo').onchange = () => render();
$('linkFilter').onclick = () => {
  $('withLinks').checked = !$('withLinks').checked;
  refineSkills();
};
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-arm],[data-track],[data-related]');
  if (!btn) return;
  const { arm, track, related } = btn.dataset;
  browse(related ? 'A' : 'G');
  if (arm) $('weapon').value = arm;
  if (track) $('classTrack').value = track;
  if (related) relatedOnly = related;
  render();
});
