'use strict';
// Read a build of Path of Building: the code people share, or the XML inside it. Everything becomes
// the same object as a JSON export and passes the same checks. What has no place here is reported.
const pobWords = {
  done: ['Build do Path of Building importada', 'Path of Building build imported', 'Build de Path of Building importada', 'Build de Path of Building importé', 'Path-of-Building-Build importiert'],
  missed: ['Ficou de fora', 'Left out', 'Quedó fuera', 'Laissé de côté', 'Nicht übernommen'],
  missedNote: [
    'Confira estes pontos no Path of Building.',
    'Check these in Path of Building.',
    'Revisa estos puntos en Path of Building.',
    'Vérifie ces points dans Path of Building.',
    'Prüfe diese Punkte in Path of Building.',
  ],
  others: [
    'O código tem outras versões desta build. Entrou a que estava aberta.',
    'The code has other versions of this build. The one that was open came in.',
    'El código tiene otras versiones de esta build. Entró la que estaba abierta.',
    'Le code contient d’autres versions de ce build. Celle qui était ouverte a été prise.',
    'Der Code enthält weitere Versionen dieses Builds. Übernommen wurde die geöffnete.',
  ],
  first: [
    'Este código é do Path of Exile 1',
    'This code is for Path of Exile 1',
    'Este código es de Path of Exile 1',
    'Ce code est pour Path of Exile 1',
    'Dieser Code gehört zu Path of Exile 1',
  ],
  link: [
    'Este site não deixa outras páginas lerem a build. Abra o link, copie o código do Path of Building e cole aqui.',
    'This site does not let other pages read the build. Open the link, copy the Path of Building code and paste it here.',
    'Este sitio no deja que otras páginas lean la build. Abre el enlace, copia el código de Path of Building y pégalo aquí.',
    'Ce site ne laisse pas d’autres pages lire le build. Ouvre le lien, copie le code Path of Building et colle-le ici.',
    'Diese Seite lässt andere Seiten den Build nicht lesen. Öffne den Link, kopiere den Path-of-Building-Code und füge ihn hier ein.',
  ],
  nodes: ['Pontos da árvore', 'Points of the tree', 'Puntos del árbol', 'Points de l’arbre', 'Punkte des Baums'],
  full: ['Sem encaixe livre', 'No free slot', 'Sin hueco libre', 'Aucun emplacement libre', 'Kein freier Platz'],
  intro: [
    'Cole o link ou o código que você recebeu. Também vale o código do Path of Building 2.',
    'Paste the link or code you got. The code of Path of Building 2 works too.',
    'Pega el enlace o código que recibiste. También sirve el código de Path of Building 2.',
    'Colle le lien ou le code reçu. Le code de Path of Building 2 marche aussi.',
    'Füge den erhaltenen Link oder Code ein. Auch der Code von Path of Building 2 geht.',
  ],
  how: ['Trazer o seu personagem do jogo', 'Bring your character from the game', 'Traer tu personaje del juego', 'Récupérer ton personnage du jeu', 'Deinen Charakter aus dem Spiel holen'],
  step1: [
    'No PC, instale o {site} e abra uma build nova.',
    'On the PC, install {site} and open a new build.',
    'En el PC, instala {site} y abre una build nueva.',
    'Sur PC, installe {site} et ouvre un nouveau build.',
    'Installiere {site} am PC und öffne einen neuen Build.',
  ],
  step2: [
    'Em Import/Export Build, clique em Authorize with Path of Exile e entre com a sua conta no site do jogo.',
    'In Import/Export Build, click Authorize with Path of Exile and sign in on the site of the game.',
    'En Import/Export Build, pulsa Authorize with Path of Exile e inicia sesión en el sitio del juego.',
    'Dans Import/Export Build, clique sur Authorize with Path of Exile et connecte-toi sur le site du jeu.',
    'Klicke in Import/Export Build auf Authorize with Path of Exile und melde dich auf der Website des Spiels an.',
  ],
  step3: [
    'Clique em Start, escolha o personagem e use os dois botões: Passive Tree and Jewels e Items and Skills.',
    'Click Start, choose the character and use both buttons: Passive Tree and Jewels, and Items and Skills.',
    'Pulsa Start, elige el personaje y usa los dos botones: Passive Tree and Jewels e Items and Skills.',
    'Clique sur Start, choisis le personnage et utilise les deux boutons : Passive Tree and Jewels et Items and Skills.',
    'Klicke auf Start, wähle den Charakter und nutze beide Knöpfe: Passive Tree and Jewels und Items and Skills.',
  ],
  step4: [
    'Em Build Sharing, clique em Generate e depois em Copy.',
    'In Build Sharing, click Generate and then Copy.',
    'En Build Sharing, pulsa Generate y luego Copy.',
    'Dans Build Sharing, clique sur Generate puis sur Copy.',
    'Klicke in Build Sharing auf Generate und dann auf Copy.',
  ],
  step5: [
    'Cole aqui e escolha onde colocar: uma build nova ou os itens atuais desta.',
    'Paste it here and choose where to put it: a new build or the current items of this one.',
    'Pégalo aquí y elige dónde ponerlo: una build nueva o los objetos actuales de esta.',
    'Colle-le ici et choisis où le mettre : un nouveau build ou les objets actuels de celui-ci.',
    'Füge ihn hier ein und wähle, wohin damit: ein neuer Build oder die aktuellen Gegenstände von diesem.',
  ],
};
const pobText = (key) => wording(pobWords[key]);
// How to get a character of the game into the import window, with the names of the buttons there.
const pobGuide = () =>
  '<details class="pobGuide"><summary>' +
  esc(pobText('how')) +
  '</summary><ol>' +
  ['step1', 'step2', 'step3', 'step4', 'step5']
    .map((step) => '<li>' + esc(pobText(step)).replace('{site}', '<a href="https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases/latest" target="_blank" rel="noopener">Path of Building 2</a>') + '</li>')
    .join('') +
  '</ol></details>';

// Elements, attributes and text. Path of Building writes nothing else.
function readXML(source) {
  const entities = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
  const plain = (text) =>
    text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (name ? (entities[name] ?? all) : String.fromCodePoint(hex ? parseInt(hex, 16) : +dec)));
  const root = { tag: '', attrs: {}, children: [], text: '' };
  const open = [root];
  const pattern = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const [, raw, closing, tag, attrs, alone, text] of source.matchAll(pattern)) {
    const at = open.at(-1);
    if (raw != null) at.text += raw;
    else if (text != null) at.text += plain(text);
    else if (closing) {
      if (open.length > 1) open.pop();
    } else if (tag) {
      const node = { tag, attrs: {}, children: [], text: '' };
      for (const [, name, a, b] of attrs.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.attrs[name] = plain(a ?? b);
      at.children.push(node);
      if (!alone) open.push(node);
    }
  }
  return root;
}
const childrenOf = (node, tag) => (node?.children || []).filter((child) => child.tag === tag);
const childOf = (node, tag) => childrenOf(node, tag)[0];
// The set that is open in the program, by its id or by its place in the list.
const openSet = (list, id) => list.find((set) => set.attrs.id === id) || list[0];

async function pobSource(text) {
  const source = text.trim();
  if (source[0] === '<') return source;
  const bytes = textToBytes(source.replace(/\s+/g, '').replace(/=+$/, ''));
  return new TextDecoder().decode(await convertBytes(bytes, new DecompressionStream('deflate')));
}
// A zlib header in Base64 always starts with these letters.
const pobCode = /(?:^|\s)(e[AFJNMI-P][\w+/=-]{150,})(?:\s|$)/;
// Pages that keep codes, and where each one has the plain text.
const pobSites = [
  [/^https:\/\/pobb\.in\/(?:pob\/)?([\w-]+(?:\/[\w-]+)*)/, 'https://pobb.in/$1/raw'],
  [/^https:\/\/maxroll\.gg\/poe2\/pob\/([\w-]+)/, 'https://maxroll.gg/poe2/api/pob/$1'],
  [/^https:\/\/pob\.codes\/b\/([\w-]+)/, 'https://api.pob.codes/$1/raw'],
  [/^https:\/\/(?:poe2?\.ninja)(?:\/poe2)?\/pob\/([\w-]+)/, 'https://poe.ninja/poe2/pob/raw/$1'],
  [/^https:\/\/poe2db\.tw\/(?:\w+\/)?pob\/([\w-]+)/, 'https://poe2db.tw/pob/$1/raw'],
  [/^https:\/\/pastebin\.com\/(\w+)/, 'https://pastebin.com/raw/$1'],
];
const pobMessage = (text) => Object.assign(Error(text), { shown: text });
// The XML of a pasted text, or nothing when it is not from Path of Building.
async function findPob(text) {
  const source = text.trim();
  if (/^(?:<\?xml[\s\S]{0,200})?<PathOfBuilding/.test(source)) return source;
  const link = source.match(/https:\/\/\S+/)?.[0];
  const site = link && pobSites.find(([pattern]) => pattern.test(link));
  if (site) {
    let body = '';
    try {
      const response = await fetch(link.match(site[0])[0].replace(site[0], site[1]), { signal: AbortSignal.timeout(9000) });
      if (response.ok) body = await response.text();
    } catch {}
    if (!body) throw pobMessage(pobText('link'));
    return pobSource(body);
  }
  const code = source.match(pobCode)?.[1] || (/^e[\w+/=\s-]{200,}$/.test(source) ? source : '');
  return code ? pobSource(code) : null;
}

const pobSlots = {
  ...{ Helmet: 'helm', 'Body Armour': 'body', Gloves: 'gloves', Boots: 'boots', Amulet: 'neck', Belt: 'belt' },
  ...{ 'Ring 1': 'ring1', 'Ring 2': 'ring2', 'Flask 1': 'life', 'Flask 2': 'mana' },
  ...{ 'Charm 1': 'charm1', 'Charm 2': 'charm2', 'Charm 3': 'charm3' },
};
// "{range:0.5}(10-20)% increased Damage" as the game would write it.
function settledLine(line) {
  const spots = line.match(/\{range:([\d.,]+)\}/)?.[1].split(',').map(Number);
  if (/^(?:Prefix|Suffix): /.test(line)) return line;
  let i = 0;
  return line
    .replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, a, b) => {
      const digits = Math.max(...[a, b].map((n) => (n.split('.')[1] || '').length));
      const at = spots ? (spots[i++] ?? spots[0]) : 1;
      return String(+(+a + (b - a) * at).toFixed(digits));
    })
    .replace(/\{(?:range|corruptedRange):[^}]*\}/g, '');
}
// Lines of other variants of the same item stay out.
function itemLines(node) {
  const wanted = ['variant', 'variantAlt', 'variantAlt2', 'variantAlt3', 'variantAlt4', 'variantAlt5'].map((key) => node.attrs[key]).filter(Boolean);
  const lines = node.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const chosen = lines.find((line) => /^Selected Variant: /.test(line))?.slice(18);
  if (chosen && !wanted.length) wanted.push(chosen);
  return lines
    .filter((line) => {
      const of = line.match(/\{variant:([\d,]+)\}/)?.[1].split(',');
      return !of || !wanted.length || of.some((n) => wanted.includes(n));
    })
    .map(settledLine);
}
// The values of a unique item, kept only where they differ from the best.
function uniqueRolls(x, lines) {
  const texts = lines.map((line) => cleanItemLine(line).text),
    rolls = {};
  const range = /\(([+-]?\d+(?:\.\d+)?)[—–-]([+-]?\d+(?:\.\d+)?)\)/g;
  x.en.forEach((line, i) => {
    const spans = [...line.matchAll(range)];
    if (!spans.length) return;
    const pattern = line
      .split(/\([+-]?\d+(?:\.\d+)?[—–-][+-]?\d+(?:\.\d+)?\)/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('(-?[\\d.]+)')
      .replace(/^\\\+/, '[+]?');
    const found = texts.map((text) => text.match(new RegExp('^' + pattern + '$', 'i'))).find(Boolean);
    found?.slice(1).forEach((value, j) => {
      const [, a, b] = spans[j];
      if (+value !== +b && +value >= Math.min(a, b) && +value <= Math.max(a, b)) rolls[i + '.' + j] = +value;
    });
  });
  return rolls;
}

// Runes, a corrupted modifier and the anointed notable of a unique item.
function uniqueExtras(x, lines) {
  const b = craftBaseOf(x);
  const extras = { runes: [], enchant: '', anoint: '' };
  for (const line of lines) {
    const rune = line.match(/^Rune: (.+)$/)?.[1];
    const { text, marks } = cleanItemLine(line);
    if (rune) {
      if (b && crafting.byRune.has(rune)) extras.runes.push(rune);
    } else if (!marks.includes('enchant') || marks.includes('rune')) continue;
    else if (/^Allocates /.test(text)) extras.anoint = text.slice(10);
    else {
      const found = b && englishLine(text);
      extras.enchant ||= (found && tierWith(b, found, (s) => s === 'corrupted')?.id) || '';
    }
  }
  return extras.runes.length || extras.enchant || extras.anoint ? extras : null;
}

async function readPobBuild(source) {
  const root = readXML(source);
  const pob = childOf(root, 'PathOfBuilding2');
  if (!pob) throw childOf(root, 'PathOfBuilding') ? pobMessage(pobText('first')) : Error('Not a build');
  await loadCrafting();
  const info = childOf(pob, 'Build')?.attrs || {};
  const missed = [];
  const plan = { name: '', notes: '', gear: {}, gems: [], supports: {}, rolls: {}, quality: {}, extras: {}, tuning: {}, level: bound(+info.level || startLevel, 1, 100) };
  plan.notes = (childOf(pob, 'Notes')?.text || '').replace(/\^(?:x[\da-f]{6}|\d)/gi, '').trim().slice(0, 50000);

  // The tree first, because two passives change what the hands can hold.
  const treeNode = childOf(pob, 'Tree'),
    specs = childrenOf(treeNode, 'Spec');
  const spec = specs[(+treeNode?.attrs.activeSpec || 1) - 1] || specs[0];
  if (spec) {
    const index = await loadPassiveIndex();
    const wanted = (spec.attrs.treeVersion || '').replace('_', '.');
    const tree = index.some((entry) => entry.version === wanted) ? wanted : index[0].version;
    const data = await loadPassives(tree);
    const numbers = (text) => (text?.match(/\d+/g) || []).map(Number);
    const cls = Object.keys(data.classes).find((name) => norm(name) === norm(info.className || ''));
    const asc = cls && Object.keys(data.classes[cls]).find((name) => norm(name) === norm(info.ascendClassName || ''));
    if (cls) {
      const attributes = {},
        sets = {};
      const override = childOf(childOf(spec, 'Overrides'), 'AttributeOverride')?.attrs || {};
      for (const key of ['str', 'dex', 'int']) for (const id of numbers(override[key + 'Nodes'])) attributes[id] = key;
      for (const n of [1, 2]) for (const id of numbers(childOf(spec, 'WeaponSet' + n)?.attrs.nodes)) sets[id] = n;
      const nodes = numbers(spec.attrs.nodes).filter((id) => {
        const node = data.nodes.get(id);
        return node && !['start', 'asc'].includes(node.kind) && !node.classesStart;
      });
      const checked = checkedPassives({ cls, asc: asc || '', ids: nodes, attributes, sets, tree });
      plan.passives = checked;
      const lost = nodes.filter((id) => !checked.ids.includes(id));
      if (lost.length)
        missed.push(
          pobText('nodes') +
            ' · ' +
            lost.length +
            ' · ' +
            [...new Set(lost.map((id) => passiveText(data.nodes.get(id), checked).name))].slice(0, 6).join(', '),
        );
    }
  }

  // Items by their number, then the places of the set that is open.
  const itemsNode = childOf(pob, 'Items');
  const texts = new Map(childrenOf(itemsNode, 'Item').map((node) => [node.attrs.id, node]));
  const read = new Map();
  const itemOf = (id) => {
    if (!id || id === '0' || !texts.has(id)) return null;
    if (!read.has(id)) {
      const lines = itemLines(texts.get(id));
      const found = readItemText(lines.join('\n'));
      const x = found?.unique || (found && byId.get(writeMade(found)));
      const title = lines[1] || id;
      if (!x) missed.push(title);
      for (const line of found?.unknown || []) missed.push(title + ' · ' + line);
      read.set(id, x ? { x, lines, unique: !!found.unique } : null);
    }
    return read.get(id);
  };
  const put = (gear, slot, id, set) => {
    const item = itemOf(id);
    if (!item) return;
    const { x, lines, unique } = item;
    if (!slotsFor(x, plan).includes(slot) || ((slot === 'main' || slot === 'off') && conflict(x, slot, gear, plan))) return missed.push(x.n);
    gear[slot] = x.id;
    if (!unique) return;
    const place = slot + (set === 2 ? '2' : '') + '.' + x.id;
    for (const [key, value] of Object.entries(uniqueRolls(x, lines))) plan.rolls[place + '.' + key] = value;
    const quality = lines.map((line) => line.match(itemTextWords.quality)?.[1]).find(Boolean);
    if (quality && +quality !== fullQuality) plan.quality[place] = +quality;
    const extras = uniqueExtras(x, lines);
    if (extras) plan.extras[place] = extras;
  };
  const itemSet = openSet(childrenOf(itemsNode, 'ItemSet'), itemsNode?.attrs.activeItemSet);
  const active = +(itemSet?.attrs.weaponSet || 1) === 2 || itemSet?.attrs.useSecondWeaponSet === 'true' ? 2 : 1;
  const hands = { 1: {}, 2: {} };
  for (const { attrs } of childrenOf(itemSet || itemsNode, 'Slot')) {
    const hand = attrs.name?.match(/^Weapon ([12])( Swap)?$/);
    if (hand) put(hands[hand[2] ? 2 : 1], hand[1] === '1' ? 'main' : 'off', attrs.itemId, hand[2] ? 2 : 1);
    else if (Object.hasOwn(pobSlots, attrs.name)) {
      // A flask can be in the place of the other kind.
      const item = pobSlots[attrs.name],
        kind = ['life', 'mana'].includes(item) && itemOf(attrs.itemId);
      put(plan.gear, kind ? slotsFor(kind.x, plan)[0] : item, attrs.itemId, 1);
    } else if (attrs.itemId !== '0' && !/^Jewel /.test(attrs.name || '') && itemOf(attrs.itemId)) missed.push(itemOf(attrs.itemId).x.n);
  }
  Object.assign(plan.gear, hands[active]);
  const jewels = Object.keys(slots).filter((slot) => /^jewel\d/.test(slot));
  for (const { attrs } of childrenOf(childOf(spec, 'Sockets'), 'Socket')) {
    if (!itemOf(attrs.itemId)) continue;
    const slot = jewels.find((name) => !plan.gear[name]);
    if (slot) put(plan.gear, slot, attrs.itemId, 1);
    else missed.push(itemOf(attrs.itemId).x.n + ' · ' + pobText('full'));
  }
  const other = hands[3 - active],
    bound2 = {};

  // Each group has skills and the supports linked to them.
  const byGame = new Map();
  for (const g of gems)
    for (const key of [g.pob?.[2], g.pob?.[0]]) if (key) byGame.set(g.kind + key, byGame.get(g.kind + key) || g);
  const granted = liveSkills({ gems: [], gear: plan.gear, weaponSets: { other } });
  const gemOf = ({ skillId, gemId, nameSpec = '' }, fromItem) => {
    const support = /Support/.test(gemId || '') || /^Support/.test(skillId || '');
    for (const kind of support ? ['S'] : fromItem ? ['H', 'G'] : ['G', 'H']) {
      const g = byGame.get(kind + skillId) || byGame.get(kind + gemId) || gems.find((x) => x.kind === kind && norm(x.e) === norm(nameSpec));
      if (g && (kind !== 'H' || granted.has(g.id))) return g;
    }
    return null;
  };
  const skillsNode = childOf(pob, 'Skills');
  const skillSet = openSet(childrenOf(skillsNode, 'SkillSet'), skillsNode?.attrs.activeSkillSet) || skillsNode;
  const main = childrenOf(skillSet, 'Skill')[(+info.mainSocketGroup || 1) - 1];
  let title = null;
  for (const group of childrenOf(skillSet, 'Skill')) {
    if (group.attrs.removed === 'true') continue;
    const fromItem = /^Item:/.test(group.attrs.source || '');
    const actives = [],
      supports = [];
    for (const { attrs } of childrenOf(group, 'Gem')) {
      const g = gemOf(attrs, fromItem);
      if (!g) {
        if (attrs.nameSpec) missed.push(attrs.nameSpec);
      } else if (g.kind === 'S') supports.push(g);
      else {
        // One copy of each skill fits in a build.
        if (plan.supports[g.id]) continue;
        actives.push(g);
        plan.supports[g.id] = [];
        if (g.kind === 'G') plan.gems.push(g.id);
        const level = Math.round(+attrs.level);
        if (level && level !== 20 && g.kind === 'G') plan.tuning[g.id] = { lv: level };
        if (g.kind === 'G' && (group.attrs.set1 === 'false') !== (group.attrs.set2 === 'false')) bound2[g.id] = group.attrs.set1 === 'false' ? 2 : 1;
      }
    }
    if (group === main) title = actives[(+group.attrs.mainActiveSkill || 1) - 1] || actives[0] || null;
    for (const s of supports) {
      const room = (g) => plan.supports[g.id].length < 5 && !plan.supports[g.id].includes(s.id);
      const g = actives.find((a) => room(a) && compatible(a, s) && accepted(a).has(s.u)) || actives.find(room);
      if (g) plan.supports[g.id].push(s.id);
      else if (actives.length) missed.push(s.n);
    }
  }
  if (Object.keys(other).length || Object.keys(bound2).length || active === 2) plan.weaponSets = { active, other, skills: bound2 };
  for (const [id, list] of Object.entries(plan.supports)) if (!list.length) delete plan.supports[id];

  const { cls, asc } = plan.passives || {};
  plan.name = [asc || cls || 'Path of Building', title?.n].filter(Boolean).join(' · ').slice(0, 80);
  const format = plan.weaponSets || plan.passives?.sets ? 'atlas-poe2-build-2' : 'atlas-poe2-build-1';
  const more = specs.length > 1 || childrenOf(itemsNode, 'ItemSet').length > 1 || childrenOf(skillsNode, 'SkillSet').length > 1;
  return { file: { format, version: data.version, source: 'pob', plan }, missed: [...new Set(missed)], more };
}
// Say what came in and what did not.
function pobReport({ file: { plan }, missed, more }, where = '') {
  const counts = [
    [localeText('Equipamentos'), Object.keys(plan.gear).length + Object.keys(plan.weaponSets?.other || {}).length],
    [localeText('Habilidades'), plan.gems.length],
    [localeText('Suportes'), Object.values(plan.supports).flat().length],
    [pobText('nodes'), plan.passives?.ids.length || 0],
  ];
  showGeneral(
    pobText('done'),
    '<div class="shareBox pobReport"><h3>' +
      esc(where === 'now' ? loadText('nowOf') : plan.name) +
      '</h3><p>' +
      (where === 'now' ? counts.slice(0, 1) : counts).map(([label, n]) => esc(label) + ' <b>' + n + '</b>').join(' · ') +
      '</p>' +
      (more ? '<p class="note">' + esc(pobText('others')) + '</p>' : '') +
      (missed.length
        ? '<h3>' + esc(pobText('missed')) + ' · ' + missed.length + '</h3><p>' + esc(pobText('missedNote')) + '</p><ul translate="no">' + missed.map((line) => '<li>' + esc(line) + '</li>').join('') + '</ul>'
        : '') +
      '<div class="shareActions"><button class="primary" id="pobSeen">' +
      esc(localeText('Ver build')) +
      '</button></div></div>',
  );
  $('pobSeen').onclick = () => $('general').close();
}
