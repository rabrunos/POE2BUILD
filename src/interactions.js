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
// In the order of the game: two rows, and the two classes of a column share their attributes.
const classNames = {
  Ranger: 'Patrulheira',
  Warrior: 'Guerreiro',
  Druid: 'Druida',
  Witch: 'Bruxa',
  Mercenary: 'Mercenário',
  Monk: 'Monge',
  Huntress: 'Caçadora',
  Marauder: 'Espoliador',
  Templar: 'Templário',
  Sorceress: 'Feiticeira',
  Duelist: 'Duelista',
  Shadow: 'Sombra',
};
// The game shows these two in grey until they can be played.
const classSoon = ['Marauder', 'Templar'];
const classList = Object.keys(classNames).filter((k) => !classSoon.includes(k));
// In the order of the emblems in assets/classes.webp.
const classEmblems = ['Warrior', 'Duelist', 'Mercenary', 'Ranger', 'Huntress', 'Druid', 'Witch', 'Sorceress', 'Monk', 'Shadow', ...classSoon];
// The classes picked in the filter. None and all of them both show everything.
const pickedClasses = new Set();
const classFilter = () => pickedClasses.size > 0 && pickedClasses.size < classList.length;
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
const classMark = (k) =>
  classNames[k] ? `<i class="classMark" data-class="${k}" style="--n:${classEmblems.indexOf(k)}"></i>` : '';
const classHint =
  'A classe indica o grupo de gemas recomendado. Outras classes também podem usá-las.';
function classPicker() {
  const everything = !classFilter();
  const html =
    `<div class="classTop"><span class="label">${esc(localeText('Classe'))}<button type="button" class="hintMark" data-class-hint title="${attr(localeText(classHint))}" aria-label="${attr(localeText(classHint))}">?</button></span><button type="button" class="everyClass" data-pick-class="" aria-pressed="${everything}" title="${attr(localeText('Todas as classes'))}">${esc(localeText('Todas'))}</button></div>` +
    Object.keys(classNames)
      .map((k) => {
        const soon = classSoon.includes(k);
        const name = attr(classLabel(k) + (soon ? ' · ' + localeText('Ainda não está no jogo') : ''));
        return `<button type="button" ${soon ? 'class="soon" aria-disabled="true"' : `data-pick-class="${k}" aria-pressed="${pickedClasses.has(k)}"`} aria-label="${name}" title="${name}">${classMark(k)}<small>${esc(classLabel(k))}</small></button>`;
      })
      .join('');
  for (const el of document.querySelectorAll('.classPick')) {
    // Drawing again must not take the keyboard focus away.
    const held = el.contains(document.activeElement) ? document.activeElement.dataset.pickClass : null;
    el.innerHTML = html;
    if (held !== null) el.querySelector(`[data-pick-class="${held}"]`)?.focus({ preventScroll: true });
  }
}
// Each class adds to the ones already picked. The button for all of them clears the choice.
function pickClass(k) {
  if (!k) pickedClasses.clear();
  else if (!pickedClasses.delete(k)) pickedClasses.add(k);
  if (classFilter()) refineSkills();
  else render();
}
let relatedOnly = '';
function connectSkills(pool) {
  // Role is always that of the suggested skill, relative to the open one.
  const add = (a, b, reason, role, priority = 2) => {
    if (a === b || a.e === b.e) return;
    const rel = a.related.get(b.id) || { reasons: [], roles: new Map(), priority: -Infinity };
    if (!rel.roles.has(reason)) {
      if (priority > rel.priority) rel.reasons.unshift(reason);
      else rel.reasons.push(reason);
    }
    const previous = rel.roles.get(reason);
    rel.roles.set(reason, previous && previous !== 'mention' && previous !== role ? 'both' : role);
    if (role !== 'mention' && rel.role && rel.role !== 'mention' && rel.role !== role) rel.role = 'both';
    else if (!rel.role || rel.role === 'mention') rel.role = role;
    rel.priority = Math.max(rel.priority, priority);
    rel.reason = rel.reasons[0];
    rel.direct = rel.priority === 5;
    a.related.set(b.id, rel);
  };
  for (const a of pool) {
    a.related = new Map();
    const ref = data.ref[a.source];
    a.evidence = [...new Set([a.de, ref?.desc].filter(Boolean))].join(' ');
    // Negative clauses are restrictions, never evidence for a positive role.
    a.mechanicText = a.evidence.replace(
      /\b(?:cannot|can't|does not|do not|can no longer|never)\b[^.!?;]*/gi,
      '',
    );
    const detailed = a.stale || a.updatedDesc ? [] : english.details?.[a.id]?.lines || [];
    a.mechanicStats = [
      ...(ref?.lines || []),
      ...detailed.filter(([type]) => type === 'm').map(([, line]) => line),
    ]
      .filter((line) => !/^cannot |^never |^does not /i.test(line))
      .join('\n');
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
        !/^(Flameblast|Frostbolt|Frostwall|Contagion|Bonestorm|Earthshatter|Boneshatter|Incinerate|Voltaic|Fusillade|Twister)$/.test(
          b.e,
        ))
    )
      continue;
    const mentions = new RegExp(
      '(?:^|[^A-Za-z])' + b.e.replace(/[.*+?^$()|[\]\\]/g, '\\$&') + 's?(?:$|[^A-Za-z])',
    );
    for (const a of pool)
      if (mentions.test(a.mechanicText)) {
        add(a, b, 'Citada na descrição', 'mention', 5);
        add(b, a, 'Cita esta habilidade', 'mention', 5);
      }
  }
  function pair(gives, uses, giver, user, qualifies = () => true, priority = 2) {
    const sources = pool.filter(gives),
      targets = pool.filter(uses);
    for (const a of sources)
      for (const b of targets)
        if (qualifies(a, b)) {
          add(b, a, giver, 'provides', priority);
          add(a, b, user, 'uses', priority);
        }
  }
  const has = (t) => (g) => g.traits.has(t),
    says = (r) => (g) => r.test(g.mechanicText);
  pair(
    says(/(?:kicks? up|creat\w*|form\w*|summon\w*) (?:\w+ ){0,3}Whirlwinds?\b/i),
    says(/(?:consum\w*|touch\w*) (?:\w+ ){0,2}Whirlwinds?\b/i),
    'Cria um redemoinho',
    'Consome o redemoinho',
    undefined,
    4,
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
  // A mere mention has no direction. These explicit actions identify the setup.
  for (const [producer, consumer, action] of [
    ['Frostbolt', 'Ice Nova', /targeting near a Frostbolt/i],
    ['Frostbolt', 'Snap', /cast on a Frostbolt/i],
    ['Tempest Bell', 'Gathering Storm', /explodes Tempest Bells/i],
    ['Ball Lightning', 'Lightning Warp', /used on Ball Lightning/i],
    ['Shield Wall', 'Shield Charge', /Shield Charge will .*shatter/i],
    ['Solar Orb', 'Flameblast', /Flameblast can target a Solar Orb/i],
    ['Lunar Blessing', 'Wolf Pack', /bonus Cold damage .*Wolf Pack/i],
    ['Lunar Blessing', 'Werewolf Pack', /Buffed by Lunar Blessing/i],
    ['Lunar Blessing', 'Azmerian Wolf', /Buffed by Lunar Blessing/i],
  ]) {
    for (const a of pool.filter((g) => g.e === producer)) {
      for (const [id, rel] of a.related) {
        const b = byId.get(id);
        if (b.e !== consumer || !rel.direct || !(action.test(a.mechanicText) || action.test(b.mechanicText)))
          continue;
        add(a, b, rel.reason, 'uses', 5);
        add(b, a, b.related.get(a.id).reason, 'provides', 5);
      }
    }
  }
  inferSynergies(pool, pair);
  for (const [kind, label] of [
    ['Power', 'Cargas de poder'],
    ['Frenzy', 'Cargas de frenesi'],
    ['Endurance', 'Cargas de tolerância'],
  ]) {
    const generates = new RegExp('(?:gain|grant|generat)\\w* [^.!?]{0,32}' + kind + ' Charges?', 'i');
    const consumes = new RegExp(
      '(?:expend|spend|consum)\\w* (?:(?:a|an|all|your|current|one|two|three|up to|[0-9]+) )*' +
        kind +
        ' Charges?',
      'i',
    );
    pair(
      says(generates),
      (g) =>
        g.traits.has('SkillConsumes' + kind + 'ChargesOnUse') ||
        /maintaining the Buff Consumes Charges/i.test(g.evidence) ||
        consumes.test(g.mechanicText),
      localeText('Gera') + ' · ' + localeText(label),
      localeText('Consome') + ' · ' + localeText(label),
    );
  }
  // New named resources can be linked before the first curated rule exists.
  // Require an exact capitalized resource phrase and complementary actions.
  const resources = new Map();
  for (const g of pool) {
    for (const [, verb, term] of g.mechanicText.matchAll(
      /\b([Cc]reates?|[Gg]enerates?|[Cc]onsumes?|[Ss]pends?) (?:a |an |the |your |all |one |two |three |[0-9]+ )?([A-Z][a-z]+(?: [A-Z][a-z]+){1,2})\b/g,
    )) {
      // Existing families have stricter element and charge checks above.
      if (/ (?:Charges?|Infusions?|Infusion Remnants?)$/.test(term)) continue;
      const key = term.replace(/s$/, '');
      if (!resources.has(key)) resources.set(key, { sources: new Set(), uses: new Set() });
      resources.get(key)[/^(?:create|generate)/i.test(verb) ? 'sources' : 'uses'].add(g);
    }
  }
  for (const [term, { sources, uses }] of resources)
    for (const a of sources)
      for (const b of uses) {
        if (a.related.has(b.id) && a.related.get(b.id).role !== 'mention') continue;
        add(b, a, localeText('Gera') + ' · ' + term, 'provides');
        add(a, b, localeText('Consome') + ' · ' + term, 'uses');
      }
  for (const a of pool) {
    a.related = new Map(
      [...a.related].sort(([i, r], [j, s]) => s.priority - r.priority || cmp(byId.get(i).n, byId.get(j).n)),
    );
    a.interactionKeywords = [...a.related.values()].flatMap((r) => r.reasons.map(localeText));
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
}
function passesInteractionFilters(x) {
  if ($('withVideo').checked && !hasTutorial(x)) return false;
  if (relatedOnly && !byId.get(relatedOnly)?.related?.has(x.id)) return false;
  const w = $('weapon').value,
    c = classFilter(),
    only = $('onlyWeapon').checked,
    linked = $('withLinks').checked;
  if (!w && !c && !only && !linked) return true;
  const ofClass = (g) => g.tracks.some((k) => pickedClasses.has(k));
  const match = (g) =>
    (!w || g.arms.includes(w)) &&
    (!c || ofClass(g)) &&
    (!only || g.arms.length === 1) &&
    (!linked || g.related?.size);
  if (x.kind === 'S') return x.connections?.some(match);
  if (x.kind === 'I')
    return (
      (!w || x.arms.includes(w)) &&
      (!only || x.arms.length === 1) &&
      ((!c && !linked) ||
        (!linked && ofClass(x)) ||
        x.connections.some((g) => (!c || ofClass(g)) && (!linked || g.related.size)))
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
  classPicker();
  $('linkFilter').setAttribute('aria-pressed', $('withLinks').checked);
}
function interactionChips() {
  const a = [];
  if ($('withVideo').checked) a.push(tag(localeText('Com vídeo'), 'withVideo'));
  if (relatedOnly) a.push(tag(localeText('Sinergias') + ' · ' + byId.get(relatedOnly)?.n, 'related'));
  if ($('weapon').value) a.push(tag($('weapon').selectedOptions[0].textContent, 'weapon'));
  if (classFilter()) {
    if (pickedClasses.size > 3) a.push(tag(localeText('Classe') + ' · ' + pickedClasses.size, 'class'));
    else for (const k of classList) if (pickedClasses.has(k)) a.push(tag(classLabel(k), 'class', k));
  }
  if ($('onlyWeapon').checked) a.push(tag(localeText('Exclusivas da arma'), 'onlyWeapon'));
  if ($('withLinks').checked) a.push(tag(localeText('Com sinergias'), 'withLinks'));
  return a;
}
function resetExtraFilters() {
  relatedOnly = '';
  $('withVideo').checked = false;
  $('weapon').value = '';
  pickedClasses.clear();
  $('onlyWeapon').checked = $('withLinks').checked = false;
}
function removeExtraFilter(key, id) {
  if (key === 'related') relatedOnly = '';
  else if (key === 'withVideo' || key === 'onlyWeapon' || key === 'withLinks') $(key).checked = false;
  else if (key === 'weapon') $(key).value = '';
  else if (key === 'class') id ? pickedClasses.delete(id) : pickedClasses.clear();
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
          classMark(k) +
          esc(classLabel(k)) +
          '</button>',
      )
      .join('') +
    '</div>';
  if (x.arms.length + x.tracks.length > 2) {
    const plural = (count, label) =>
      count + ' ' + (uiLanguage === 'de' ? label : label.toLocaleLowerCase(uiTag));
    const summary = [
      x.arms.length &&
        (x.arms.length === 1 ? weaponLabel(x.arms[0]) : plural(x.arms.length, localeText('Armas'))),
      x.tracks.length &&
        (x.tracks.length === 1 ? classLabel(x.tracks[0]) : plural(x.tracks.length, wording('Classes|Classes|Clases|Classes|Klassen'))),
    ]
      .filter(Boolean)
      .join(' · ');
    out =
      '<details class="relFold"><summary>' +
      icon('sword') +
      '<span>' +
      esc(summary) +
      '</span>' +
      icon('chevron-down') +
      '</summary>' +
      out +
      '</details>';
  }
  if (!x.related?.size) return x.arms.length || x.tracks.length ? out : '';
  const groups = synergyGroups(x);
  const sections = groups.map(({ role, entries }) => {
    const cards = entries.map(({ skill: other, rel }) => {
      const title = relationTitle(x, other, rel);
      const kind = other.kind === 'H' ? icon('sword') : '';
      return `<button class="synCard" data-flow="${role}" data-open="${attr(other.id)}" title="${attr(title)}" aria-label="${attr(title)}">
        <span class="tiny">${pic(other)}</span><span><b translate="no">${kind}${esc(other.n)}</b>
        <small>${esc(relationLabel(rel, true))}</small></span></button>`;
    });
    const limit = groups.length === 1 ? 4 : 2;
    return `<section class="synGroup" data-flow="${role}">${flowHeading(role, cards.length)}
      <div class="synGrid">${cards.slice(0, limit).join('')}</div>
      ${
        cards.length > limit
          ? `<details><summary><span class="synMore">+ ${cards.length - limit}</span><span class="synLess">${esc(localeText('Fechar'))}</span>${icon('chevron-down')}</summary>
        <div class="synGrid">${cards.slice(limit).join('')}</div></details>`
          : ''
      }</section>`;
  });
  return (
    out +
    '<section class="relations"><div class="flex"><h3>' +
    wording(
      'Sinergias possíveis|Possible synergies|Posibles sinergias|Synergies possibles|Mögliche Synergien',
    ) +
    ' · ' +
    x.related.size +
    '</h3><button data-related="' +
    attr(x.id) +
    '">' +
    localeText('Ver todas') +
    icon('arrow-right') +
    '</button></div>' +
    sections.join('') +
    '</section>'
  );
}
// Label groups from the selected skill's perspective, sources first.
const flowLabels = {
  provides: 'Recebe de|Benefits from|Recibe de|Bénéficie de|Profitiert von',
  uses: 'Contribui para|Helps|Contribuye a|Aide|Unterstützt',
  mention: 'Menções|Mentions|Menciones|Mentions|Erwähnungen',
};
const flowLabel = (role) => wording(flowLabels[role]);
const flowArrows = { provides: '←', uses: '→', mention: '·' };
function synergyGroups(origin, skills = Array.from(origin.related.keys(), (id) => byId.get(id))) {
  const groups = Object.keys(flowLabels).map((role) => ({ role, entries: [] }));
  for (const skill of skills) {
    const link = origin.related.get(skill.id);
    if (!link) continue;
    for (const { role, entries } of groups) {
      if (link.role === role) entries.push({ skill, rel: link });
      else if (link.role === 'both' && role !== 'mention') {
        const reasons = link.reasons.filter((r) => [role, 'both'].includes(link.roles.get(r)));
        if (reasons.length) entries.push({ skill, rel: { ...link, role, reasons, reason: reasons[0] } });
      }
    }
  }
  return groups.filter((group) => group.entries.length);
}
function flowHeading(role, count) {
  return `<h4 class="flowMark" translate="no" data-flow="${role}"><span aria-hidden="true">${flowArrows[role]}</span>${flowLabel(role)} · ${count}</h4>`;
}
function relationTitle(current, other, rel) {
  const path = current.n + ' ' + flowArrows[rel.role] + ' ' + other.n;
  return [path, flowLabel(rel.role) + ' · ' + other.n, relationLabel(rel)].join('\n');
}
function relationLabel(rel, compact = false) {
  if (!rel) return '';
  const prefix =
    rel.priority < 0
      ? wording('Tática|Tactic|Táctica|Tactique|Taktik')
      : rel.direct || compact
        ? ''
        : localeText('Possível');
  return [...(prefix ? [prefix] : []), rel.reasons.map((reason) => localeText(reason)).join(' / ')].join(
    ' · ',
  );
}
function refineSkills() {
  if (scope === 'A' && !relatedOnly && !filterSlot && !chosen.size && !$('withSkill').checked) {
    const w = $('weapon').value;
    const relevant = (kind) => gems.some((g) => g.kind === kind && g.arms.includes(w));
    setKind(!w || relevant('G') ? 'G' : relevant('H') ? 'H' : 'I');
  } else render();
}
$('quickWeapon').onchange = () => {
  $('weapon').value = $('quickWeapon').value;
  refineSkills();
};
$('weapon').onchange = refineSkills;
$('onlyWeapon').onchange = $('withLinks').onchange = refineSkills;
$('withVideo').onchange = () => render();
$('linkFilter').onclick = () => {
  $('withLinks').checked = !$('withLinks').checked;
  refineSkills();
};
document.addEventListener('click', (e) => {
  // A touch screen has no tooltip.
  if (e.target.closest('[data-class-hint]')) return say(localeText(classHint));
  const picked = e.target.closest('[data-pick-class]');
  if (picked) return pickClass(picked.dataset.pickClass);
  const btn = e.target.closest('[data-arm],[data-track],[data-related]');
  if (!btn) return;
  const { arm, track, related } = btn.dataset;
  browse(related ? 'A' : 'G');
  if (arm) $('weapon').value = arm;
  if (track) pickedClasses.add(track);
  if (related) relatedOnly = related;
  render();
});
