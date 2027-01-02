'use strict';
// Builds written with names, for people and AI assistants that cannot make a code. The guide is llms.txt.
// Example: #plan&class=Warrior&weapon1=Name_of_the_item&skill=Skill:Support,Support&tree=Notable,Notable
const namedSlots = {
  ...{ weapon: 'main', weapon1: 'main', offhand: 'off', offhand1: 'off', weapon2: 'main2', offhand2: 'off2' },
  ...{ helmet: 'helm', helm: 'helm', body: 'body', gloves: 'gloves', boots: 'boots', amulet: 'neck', belt: 'belt' },
  ...{ ring: 'ring1', ring1: 'ring1', ring2: 'ring2', lifeflask: 'life', manaflask: 'mana' },
  ...{ charm1: 'charm1', charm2: 'charm2', charm3: 'charm3', ...Object.fromEntries(Object.keys(slots).filter((slot) => slot.startsWith('jewel')).map((slot) => [slot, slot])) },
};
const treeLimits = { points: 123, set: 24, asc: 8 };
const mainAttribute = {
  ...{ Warrior: 'str', Duelist: 'str', Mercenary: 'str', Druid: 'str', Ranger: 'dex', Huntress: 'dex' },
  ...{ Monk: 'dex', Shadow: 'dex', Witch: 'int', Sorceress: 'int' },
};
// Names match without accents, spaces, apostrophes or case, so a link never needs them.
const plainName = (s) => norm(s).replace(/[^\p{L}\p{N}]+/gu, '');
function nameFinder(entries, namesOf) {
  const names = new Map();
  for (const entry of entries)
    for (const name of namesOf(entry)) {
      const key = plainName(name || '');
      if (key) names.set(key, [...(names.get(key) || []), entry]);
    }
  // Without its number, a support means the highest grade.
  const graded = (key) =>
    ['v', 'iv', 'iii', 'ii', 'i'].map((grade) => key + grade).find((k) => names.has(k));
  // A name that is one or two letters away still counts when only one fits.
  const near = (key) => {
    if (key.length < 5) return;
    const close = [...names.keys()].filter((k) => Math.abs(k.length - key.length) < 3 && typing(k, key) < 3);
    return close.length === 1 ? close[0] : undefined;
  };
  return (text) => {
    const key = plainName(text),
      exact = names.get(key) || names.get(graded(key));
    if (exact) return { found: exact };
    const other = near(key);
    return other ? { found: names.get(other), guessed: true } : { found: [] };
  };
}
// Letters to change, add or remove between two names. Stops counting at 3.
function typing(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...next) > 2) return 3;
    row = next;
  }
  return row[b.length];
}
// Reach every target with few points. Each step adds the target that is closest to what is already there.
function growPassives(base, targets) {
  const plan = { ...base, ids: [], sets: {} };
  const has = new Set();
  let waiting = [...targets];
  for (const order of [[0], [1, 2]])
    for (;;) {
      let best = null;
      for (const group of order) {
        const wanted = waiting.filter((t) => t.group === group);
        if (!wanted.length) continue;
        const routes = passivePaths(setView(plan, group), false, group);
        for (const target of wanted)
          for (const id of target.ids) {
            const route = [];
            let at = id;
            for (; at != null && !has.has(at); at = routes.get(at)) {
              if (!routes.has(at)) break;
              if (routes.get(at) !== null) route.push(at);
            }
            if (at != null && !has.has(at)) continue;
            if (!best || route.length < best.route.length) best = { target, route, group };
          }
      }
      if (!best) break;
      waiting = waiting.filter((t) => t !== best.target);
      for (const id of best.route.reverse()) {
        plan.ids.push(id);
        has.add(id);
        if (best.group && !passiveData.nodes.get(id).ascendancyName) plan.sets[id] = best.group;
      }
    }
  return { plan, missed: waiting };
}
function treeCost(plan) {
  const [shared, one, two, asc] = setPoints(plan);
  return { shared, one, two, asc, total: shared + Math.max(one, two) };
}
// The list is in order of importance. When the points run out, the last targets go first.
function fitPassives(base, targets, limit) {
  const dropped = [];
  let list = [...targets];
  const setLimit = base.asc === 'Witchhunter' ? 124 : treeLimits.set;
  for (;;) {
    const { plan, missed } = growPassives(base, list);
    const cost = treeCost(plan);
    const over = (t) =>
      t.asc
        ? cost.asc > treeLimits.asc
        : (t.group === 1 && cost.one > setLimit) ||
          (t.group === 2 && cost.two > setLimit) ||
          (cost.total > limit && (!t.group || (t.group === 1 ? cost.one >= cost.two : cost.two >= cost.one)));
    const last = list.filter((t) => !missed.includes(t)).findLast(over);
    if (!last) return { plan, missed, dropped, cost };
    dropped.push(last);
    list = list.filter((t) => t !== last);
  }
}
// Rare:Akoyan_Club:increased_Physical_Damage,increased_Attack_Speed.T2,Iron_Rune
// A modifier is its text without the numbers. It enters at the best tier, or at the one after the dot.
const madeRarity = { rare: 'r', magic: 'm', normal: 'n' };
const modWord = (option) => option.lines.join(' ').replace(/[#%+-]/g, ' ');
function readNamedItem(value, issues) {
  const [kind, baseText = '', mods = ''] = value.split(':');
  const base = nameFinder(crafting.bases, (b) => [b.n, craftBaseName(b)])(baseText).found[0];
  if (!base) return void issues.unknown.push(baseText);
  const plan = { rarity: madeRarity[kind.toLowerCase()], base: baseKey(base), mods: [], enchants: [], runes: [], custom: [] };
  if (!craftRarities(base.t).includes(plan.rarity)) plan.rarity = 'm';
  const room = craftRoom(plan, base),
    options = modOptions(base),
    groups = new Set();
  const corrupted = nameFinder(options.filter((o) => o.s === 'corrupted'), (o) => [modWord(o)]);
  const regular = nameFinder(options.filter((o) => o.s !== 'corrupted'), (o) => [modWord(o)]);
  const rune = nameFinder(crafting.runes.filter((r) => runeLines(r[0], base).length), (r) => [r[0], craftName(r[0])]);
  for (const wanted of mods.split(',').map((s) => s.trim()).filter(Boolean)) {
    const [, name, tier = 1] = wanted.match(/^(.*?)(?:\.T(\d+))?$/i);
    const stone = rune(name);
    const enchant = /^corrupted /i.test(name) && corrupted(name.slice(10));
    const mod = enchant || regular(name);
    if (stone.found.length && !stone.guessed) {
      if (plan.runes.length < (base.s || 0)) plan.runes.push(stone.found[0][0]);
      else issues.place.push(name);
    } else if (enchant && enchant.found.length && plan.enchants.length < 2) {
      plan.corrupted = true;
      plan.enchants.push({ id: enchant.found[0].tiers[0].row[0], values: [] });
    } else if (!enchant && mod.found.length) {
      // The same text can be a prefix and a suffix. Use the one that still fits.
      const option = mod.found.find((o) => room[o.p] > 0 && !groups.has(o.tiers[0].family.g));
      if (!option) issues.place.push(craftBaseName(base) + ' · ' + name);
      else {
        room[option.p]--;
        groups.add(option.tiers[0].family.g);
        const { row } = option.tiers[Math.min(option.tiers.length, Math.max(1, +tier)) - 1];
        plan.mods.push({ id: row[0], values: [] });
        if (mod.guessed) issues.guessed.push(name + ' → ' + modWord(option).replace(/\s+/g, ' ').trim());
      }
    } else issues.unknown.push(name);
  }
  return byId.get(writeMade(plan));
}
function namedItem(x, word) {
  const kind = Object.keys(madeRarity).find((k) => madeRarity[k] === x.rarity);
  const options = modOptions(x.base);
  const write = (mod) => {
    const option = options.find((o) => o.tiers.some(({ row }) => row[0] === mod.id));
    const tier = option ? option.tiers.findIndex(({ row }) => row[0] === mod.id) + 1 : 1;
    return option && word(modWord(option)) + (tier > 1 ? '.T' + tier : '');
  };
  const list = [
    ...x.plan.mods.map(write),
    ...x.plan.enchants.map((mod) => 'Corrupted_' + write(mod)),
    ...x.plan.runes.map(word),
  ].filter(Boolean);
  return [kind[0].toUpperCase() + kind.slice(1), word(x.eb), ...(list.length ? [list] : [])].join(':');
}
async function readNamedBuild(text) {
  const given = [...new URLSearchParams(text.replace(/^#?plan[?&]?/, ''))].map(([key, value]) => [
    key.toLowerCase().replace(/[^a-z0-9]/g, ''),
    value.replace(/_/g, ' ').trim(),
  ]);
  const first = (key) => given.find(([k]) => k === key)?.[1] || '';
  const issues = { unknown: [], guessed: [], place: [], support: [], path: [], limit: [] };
  const list = (value) => value.split(',').map((s) => s.trim()).filter(Boolean);
  const resolve = (finder, name) => {
    const { found, guessed } = finder(name);
    if (!found.length) issues.unknown.push(name);
    else if (guessed) issues.guessed.push(name + ' → ' + (found[0].n || found[0].name));
    return found;
  };
  const byName = (kind) => nameFinder(catalog.filter((x) => x.kind === kind), (x) => [x.e, x.n, x.u]);
  const plan = { name: first('name') || first('class') || localeText('Nova build'), notes: first('notes') };
  Object.assign(plan, { gear: {}, gems: [], supports: {}, skillOrder: [] });
  const level = Math.round(+first('level'));
  if (level) plan.level = bound(level, 1, 100);
  const sets = { active: 1, other: {}, skills: {} };

  const item = byName('I');
  const isMade = (value) => /^(?:rare|magic|normal):/i.test(value);
  if (given.some(([key, value]) => namedSlots[key] && isMade(value))) await loadCrafting();
  for (const [key, value] of given) {
    const slot = namedSlots[key];
    if (!slot || !value) continue;
    const x = isMade(value) ? readNamedItem(value, issues) : resolve(item, value)[0];
    if (!x) continue;
    const [hand, second] = slot.match(/^(main|off)(2?)$/)?.slice(1) || [slot, ''];
    const gear = second ? sets.other : plan.gear;
    if (!slotsFor(x).includes(hand) || conflict(x, hand, gear)) issues.place.push(x.n);
    else gear[hand] = x.id;
  }

  const skill = byName('G'),
    granted = byName('H'),
    support = byName('S');
  const holder = emptyPlan(plan.name);
  Object.assign(holder, { gear: plan.gear, weaponSets: sets });
  const live = liveSkills(holder);
  for (const [key, value] of given) {
    const group = { skill: 0, skill1: 1, skill2: 2 }[key];
    if (group === undefined) continue;
    const [name, links = ''] = value.split(':');
    let g = granted(name).found.find((x) => live.has(x.id));
    if (!g && !(g = resolve(skill, name)[0])) continue;
    if (g.kind === 'G') {
      const again = plan.gems.includes(g.id);
      if (!again) plan.gems.push(g.id);
      // The same skill under both sets works with both.
      if (group && !again) sets.skills[g.id] = group;
      else if (sets.skills[g.id] !== group) delete sets.skills[g.id];
    }
    if (!plan.skillOrder.includes(g.id)) plan.skillOrder.push(g.id);
    const linked = (plan.supports[g.id] ??= []);
    for (const wanted of list(links)) {
      const s = resolve(support, wanted)[0];
      if (!s || linked.includes(s.id)) continue;
      const clash = linked.some((id) => families(byId.get(id)).some((k) => families(s).includes(k)));
      if (!compatible(g, s) || !accepted(g).has(s.u) || clash || linked.length >= 5)
        issues.support.push(g.n + ' · ' + s.n);
      else linked.push(s.id);
    }
  }
  if (Object.keys(sets.other).length || Object.keys(sets.skills).length) plan.weaponSets = sets;

  let cost = null;
  const ascendancy = plainName(first('ascendancy')),
    wantedClass = plainName(first('class'));
  if (ascendancy || wantedClass || given.some(([k]) => /^tree[12]?$/.test(k))) {
    // Names come from the newest tree.
    const tree = (await loadPassiveIndex())[0].version;
    await loadPassives(tree);
    const classes = Object.entries(passiveData.classes);
    const asc = classes.flatMap(([, all]) => Object.keys(all)).find((k) => plainName(k) === ascendancy) || '';
    const cls =
      classes.find(([, all]) => Object.hasOwn(all, asc))?.[0] ||
      classes.find(([k]) => [k, classLabel(k)].some((name) => plainName(name) === wantedClass))?.[0];
    if (ascendancy && !asc) issues.unknown.push(first('ascendancy'));
    if (!cls) issues.unknown.push(first('class') || 'class');
    else {
      const base = { cls, asc, tree, ids: [], attributes: {} };
      const nodes = [...passiveData.nodes.values()]
        .filter((n) => ['notable', 'key', 'jewel'].includes(n.kind) && (nodeAvailable(n, base) || n.unlockConstraint?.nodes))
        .map((n) => ({ ...passiveText(n, base), id: n.id, kind: n.kind, asc: !!n.ascendancyName }));
      const passive = nameFinder(nodes, (n) => [n.english, n.name, String(n.id)]);
      const targets = [];
      for (const [key, value] of given) {
        const group = { tree: 0, tree1: 1, tree2: 2 }[key];
        if (group === undefined) continue;
        for (const name of list(value)) {
          const found = resolve(passive, name);
          if (!found.length) continue;
          // Keystones, jewel sockets and the ascendancy never belong to a single set.
          const shared = found[0].asc || found[0].kind !== 'notable';
          targets.push({ name: found[0].name, ids: found.map((n) => n.id), asc: found[0].asc, group: shared ? 0 : group });
        }
      }
      const fit = (points) => fitPassives(base, targets, points);
      let result = fit(plan.level ? passivePoints(plan.level) : treeLimits.points);
      // Without a level, the build gets the first one that pays for its points.
      if (!plan.level) for (plan.level = startLevel; passivePoints(plan.level) < result.cost.total; ) plan.level++;
      cost = result.cost;
      issues.path.push(...result.missed.map((t) => t.name));
      issues.limit.push(...result.dropped.map((t) => t.name));
      const attribute = ['str', 'dex', 'int'].find((k) => k === first('attributes').toLowerCase().slice(0, 3));
      for (const id of result.plan.ids)
        if (passiveData.nodes.get(id).kind === 'attr') base.attributes[id] = attribute || mainAttribute[cls] || 'str';
      plan.passives = { ...result.plan, attributes: base.attributes };
      if (!Object.keys(plan.passives.sets).length) delete plan.passives.sets;
    }
  }
  const format = plan.weaponSets || plan.passives?.sets ? 'atlas-poe2-build-2' : 'atlas-poe2-build-1';
  return { file: { format, buildVersion: atlasVersion, version: data.version, plan }, issues, cost };
}
const aiWords = {
  title: ['Montar com IA', 'Build with AI', 'Crear con IA', 'Créer avec une IA', 'Mit KI bauen'],
  lead: [
    'Diga como quer jogar, copie o pedido e cole em uma IA que abra links, como ChatGPT, Claude ou Gemini. Ela lê o guia deste site e devolve um link com a build pronta.',
    'Say how you want to play, copy the request and paste it into an AI that opens links, such as ChatGPT, Claude or Gemini. It reads this site’s guide and returns a link with the finished build.',
    'Di cómo quieres jugar, copia la petición y pégala en una IA que abra enlaces, como ChatGPT, Claude o Gemini. Lee la guía de este sitio y devuelve un enlace con la build lista.',
    'Dites comment vous voulez jouer, copiez la demande et collez-la dans une IA qui ouvre les liens, comme ChatGPT, Claude ou Gemini. Elle lit le guide du site et renvoie un lien avec le build prêt.',
    'Beschreibe, wie du spielen willst, kopiere die Anfrage und füge sie in eine KI ein, die Links öffnet, etwa ChatGPT, Claude oder Gemini. Sie liest die Anleitung dieser Seite und gibt einen Link mit dem fertigen Build zurück.',
  ],
  sample: [
    'Ex.: guerreiro com maça de uma mão nos dois conjuntos, sem escudo',
    'E.g. Warrior with one-handed maces in both weapon sets, no shield',
    'Ej.: guerrero con mazas de una mano en los dos conjuntos, sin escudo',
    'Ex. : guerrier avec des masses à une main dans les deux ensembles, sans bouclier',
    'Z. B. Krieger mit Einhandstreitkolben in beiden Waffensets, ohne Schild',
  ],
  current: [
    'Partir da minha build atual',
    'Start from my current build',
    'Partir de mi build actual',
    'Partir de mon build actuel',
    'Von meinem aktuellen Build ausgehen',
  ],
  copy: ['Copiar pedido', 'Copy request', 'Copiar petición', 'Copier la demande', 'Anfrage kopieren'],
  copied: ['Pedido copiado', 'Request copied', 'Petición copiada', 'Demande copiée', 'Anfrage kopiert'],
  ask: [
    'Monte uma build de Path of Exile 2 para mim e devolva o link pronto para abrir. Antes de começar, leia este guia e use o formato de link dele:',
    'Make a Path of Exile 2 build for me and return the link ready to open. Before you start, read this guide and use its link format:',
    'Crea una build de Path of Exile 2 para mí y devuelve el enlace listo para abrir. Antes de empezar, lee esta guía y usa su formato de enlace:',
    'Crée un build Path of Exile 2 pour moi et renvoie le lien prêt à ouvrir. Avant de commencer, lis ce guide et utilise son format de lien :',
    'Erstelle einen Path-of-Exile-2-Build für mich und gib den fertigen Link zurück. Lies vorher diese Anleitung und nutze ihr Linkformat:',
  ],
  wish: ['Meu pedido:', 'My request:', 'Mi petición:', 'Ma demande :', 'Meine Anfrage:'],
  base: ['Parta desta build:', 'Start from this build:', 'Parte de esta build:', 'Pars de ce build :', 'Gehe von diesem Build aus:'],
  report: [
    'Build aberta com avisos',
    'Build opened with warnings',
    'Build abierta con avisos',
    'Build ouvert avec des avertissements',
    'Build mit Hinweisen geöffnet',
  ],
  fix: [
    'O resto entrou na build. Copie os avisos e mande para a IA corrigir, ou ajuste por aqui.',
    'The rest is in the build. Copy the warnings and send them to the AI, or adjust it here.',
    'El resto está en la build. Copia los avisos y envíalos a la IA, o ajústala aquí.',
    'Le reste est dans le build. Copiez les avertissements pour l’IA ou corrigez-le ici.',
    'Der Rest ist im Build. Kopiere die Hinweise für die KI oder passe ihn hier an.',
  ],
  copyReport: ['Copiar avisos', 'Copy warnings', 'Copiar avisos', 'Copier les avertissements', 'Hinweise kopieren'],
  reportCopied: ['Avisos copiados', 'Warnings copied', 'Avisos copiados', 'Avertissements copiés', 'Hinweise kopiert'],
  unknown: ['Nomes não encontrados', 'Names not found', 'Nombres no encontrados', 'Noms introuvables', 'Namen nicht gefunden'],
  guessed: ['Nomes entendidos como', 'Names read as', 'Nombres entendidos como', 'Noms compris comme', 'Namen verstanden als'],
  place: [
    'Itens que não cabem nessa posição',
    'Items that do not fit that slot',
    'Objetos que no van en ese espacio',
    'Objets qui ne vont pas à cet emplacement',
    'Gegenstände, die dort nicht passen',
  ],
  support: [
    'Suportes que não servem nessa habilidade',
    'Supports that do not fit that skill',
    'Asistencias que no sirven para esa habilidad',
    'Gemmes de soutien incompatibles',
    'Unterstützungen, die nicht passen',
  ],
  path: ['Passivas sem caminho', 'Passives without a path', 'Pasivas sin camino', 'Passifs sans chemin', 'Passive ohne Weg'],
  limit: [
    'Passivas que passaram do limite de pontos',
    'Passives beyond the point limit',
    'Pasivas por encima del límite de puntos',
    'Passifs au-delà de la limite de points',
    'Passive über dem Punktelimit',
  ],
};
const aiText = (key) => wording(aiWords[key]);

// The same build written with names. The tree keeps its notables, keystones and jewel sockets.
function namedBuild(plan) {
  const word = (s) =>
    String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '_')
      .replace(/^_|_$/g, '');
  const itemWord = (id) => (byId.get(id).made ? namedItem(byId.get(id), word) : word(byId.get(id).e));
  const parts = [['name', word(plan.name)]];
  const passives = plan.passives?.cls && passiveData?.version === treeOf(plan.passives) ? plan.passives : null;
  if (passives) {
    parts.push(['class', word(passives.cls)]);
    if (passives.asc) parts.push(['ascendancy', word(passives.asc)]);
  }
  if (plan.level) parts.push(['level', plan.level]);
  const places = { main: 'weapon', off: 'offhand', helm: 'helmet', neck: 'amulet', life: 'lifeflask', mana: 'manaflask' };
  for (const n of [1, 2])
    for (const [slot, id] of Object.entries(handsFor(plan, n)))
      if (id) parts.push([places[slot] + n, itemWord(id)]);
  for (const [slot, id] of Object.entries(plan.gear))
    if (slot !== 'main' && slot !== 'off' && slot !== 'other') parts.push([places[slot] || slot, itemWord(id)]);
  for (const id of orderedSkills(plan)) {
    const links = (plan.supports[id] || []).map((s) => word(byId.get(s).e));
    if (id[0] === 'G' || links.length)
      parts.push(['skill' + (plan.weaponSets?.skills[id] || ''), word(byId.get(id).e) + (links.length ? ':' + links : '')]);
  }
  if (passives) {
    const groups = [[], [], []];
    for (const id of passives.ids) {
      const n = passiveData.nodes.get(id);
      if (n.kind === 'jewel') groups[0].push(id);
      else if (['notable', 'key'].includes(n.kind)) groups[passives.sets?.[id] || 0].push(word(passiveText(n, passives).english));
    }
    groups.forEach((list, n) => list.length && parts.push(['tree' + (n || ''), list]));
  }
  return 'plan&' + parts.map(([key, value]) => key + '=' + value).join('&');
}
function aiPrompt() {
  const some = build.gems.length || Object.keys(build.gear).length || build.passives?.ids?.length;
  showGeneral(
    aiText('title'),
    `<form class="shareBox" id="aiForm" translate="no"><p>${esc(aiText('lead'))}</p>
      <textarea id="aiWish" rows="4" aria-label="${attr(aiText('wish'))}" placeholder="${attr(aiText('sample'))}"></textarea>
      ${some ? `<label class="toggle"><input id="aiBase" type="checkbox"><span></span>${esc(aiText('current'))}</label>` : ''}
      <div class="shareActions"><button class="primary">${icon('copy')}${esc(aiText('copy'))}</button></div></form>`,
  );
  if (!small.matches) $('aiWish').focus();
  $('aiForm').onsubmit = (e) => {
    e.preventDefault();
    const wish = $('aiWish').value.trim() || aiText('sample').replace(/^\S+( :|\. B\.)?\s/, '');
    const guide = new URL('./llms.txt', document.baseURI).href;
    const from = $('aiBase')?.checked ? '\n\n' + aiText('base') + ' ' + buildLink(namedBuild(build)) : '';
    copyText(aiText('ask') + ' ' + guide + '\n\n' + aiText('wish') + ' ' + wish + from, aiText('copied'));
  };
}
function namedReport({ issues }) {
  const kinds = Object.keys(issues).filter((kind) => issues[kind].length);
  if (!kinds.length) return;
  showGeneral(
    aiText('report'),
    `<div class="shareBox aiReport" translate="no"><p>${esc(aiText('fix'))}</p>${kinds
      .map((kind) => `<h3>${esc(aiText(kind))}</h3><ul>${issues[kind].map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`)
      .join('')}<div class="shareActions"><button class="secondary" id="copyReport">${icon('copy')}${esc(aiText('copyReport'))}</button></div></div>`,
  );
  const text = kinds.map((kind) => aiText(kind) + ':\n' + issues[kind].map((s) => '- ' + s).join('\n')).join('\n\n');
  $('copyReport').onclick = () => copyText(text, aiText('reportCopied'));
}
async function openNamedBuild(text) {
  let read;
  if (!(await importPlan(async () => (read = await readNamedBuild(text)).file))) return;
  goBuild();
  namedReport(read);
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-ai]')) aiPrompt();
});
