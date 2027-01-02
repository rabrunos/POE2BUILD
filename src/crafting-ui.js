'use strict';
// The editor of normal, magic and rare items. It changes a plan and only touches the build at the end.
const crWords = {
  create: ['Criar item', 'Create item', 'Crear objeto', 'Créer un objet', 'Gegenstand erstellen'],
  kinds: ['Comum, mágico ou raro', 'Normal, magic or rare', 'Normal, mágico o raro', 'Normal, magique ou rare', 'Normal, magisch oder selten'],
  edit: ['Editar item', 'Edit item', 'Editar objeto', 'Modifier l’objet', 'Gegenstand bearbeiten'],
  mine: ['Meus itens', 'My items', 'Mis objetos', 'Mes objets', 'Meine Gegenstände'],
  uniques: ['Itens únicos', 'Unique items', 'Objetos únicos', 'Objets uniques', 'Einzigartige Gegenstände'],
  pickBase: ['Escolha a base', 'Choose the base', 'Elige la base', 'Choisis la base', 'Basis wählen'],
  searchBase: ['Buscar base…', 'Search bases…', 'Buscar base…', 'Chercher une base…', 'Basis suchen…'],
  changeBase: ['Trocar base', 'Change base', 'Cambiar base', 'Changer de base', 'Basis ändern'],
  n: ['Comum', 'Normal', 'Normal', 'Normal', 'Normal'],
  m: ['Mágico', 'Magic', 'Mágico', 'Magique', 'Magisch'],
  r: ['Raro', 'Rare', 'Raro', 'Rare', 'Selten'],
  models: ['Modelos prontos', 'Ready-made sets', 'Modelos listos', 'Modèles prêts', 'Fertige Vorlagen'],
  prefixes: ['Prefixos', 'Prefixes', 'Prefijos', 'Préfixes', 'Präfixe'],
  suffixes: ['Sufixos', 'Suffixes', 'Sufijos', 'Suffixes', 'Suffixe'],
  addPrefix: ['Adicionar prefixo', 'Add prefix', 'Añadir prefijo', 'Ajouter un préfixe', 'Präfix hinzufügen'],
  addSuffix: ['Adicionar sufixo', 'Add suffix', 'Añadir sufijo', 'Ajouter un suffixe', 'Suffix hinzufügen'],
  implicit: ['Implícito da base', 'Base implicit', 'Implícito de la base', 'Implicite de la base', 'Impliziter Basiswert'],
  sockets: ['Encaixes', 'Sockets', 'Engarces', 'Châsses', 'Fassungen'],
  socket: ['Encaixe vazio', 'Empty socket', 'Engarce vacío', 'Châsse vide', 'Leere Fassung'],
  corrupted: ['Corrompido', 'Corrupted', 'Corrupto', 'Corrompu', 'Verderbt'],
  addEnchant: [
    'Encantamento da corrupção',
    'Corruption enchantment',
    'Encantamiento de corrupción',
    'Enchantement de corruption',
    'Verderbte Verzauberung',
  ],
  quality: ['Qualidade %', 'Quality %', 'Calidad %', 'Qualité %', 'Qualität %'],
  catalyst: ['Catalisador', 'Catalyst', 'Catalizador', 'Catalyseur', 'Katalysator'],
  none: ['Nenhum', 'None', 'Ninguno', 'Aucun', 'Keiner'],
  name: ['Nome, se quiser', 'Name, if you like', 'Nombre, si quieres', 'Nom, si tu veux', 'Name, falls gewünscht'],
  most: ['Tudo no máximo', 'All at maximum', 'Todo al máximo', 'Tout au maximum', 'Alles auf Maximum'],
  least: ['Tudo no mínimo', 'All at minimum', 'Todo al mínimo', 'Tout au minimum', 'Alles auf Minimum'],
  searchMod: ['Buscar efeito…', 'Search effects…', 'Buscar efecto…', 'Chercher un effet…', 'Effekt suchen…'],
  affix: ['Normais', 'Regular', 'Normales', 'Ordinaires', 'Gewöhnlich'],
  desecrated: ['Profanados', 'Desecrated', 'Profanados', 'Profanés', 'Entweiht'],
  essence: ['Essências', 'Essences', 'Esencias', 'Essences', 'Essenzen'],
  influence: ['Influência de runa', 'Rune influence', 'Influencia de runa', 'Influence runique', 'Runeneinfluss'],
  alloy: ['Ligas de verísio', 'Verisium alloys', 'Aleaciones de verisio', 'Alliages de vérisium', 'Verisium-Legierungen'],
  genesis: ['Árvore do Gênese', 'Genesis Tree', 'Árbol del Génesis', 'Arbre de la Genèse', 'Genesisbaum'],
  blood: ['Marcados com sangue', 'Bloodmarked', 'Marcados con sangre', 'Marqués de sang', 'Blutgezeichnet'],
  old: ['Não caem mais', 'No longer drop', 'Ya no aparecen', 'N’existent plus', 'Nicht mehr erhältlich'],
  emotion: ['Emoções líquidas', 'Liquid emotions', 'Emociones líquidas', 'Émotions liquides', 'Flüssige Emotionen'],
  taken: [
    'O item já tem um modificador deste tipo',
    'The item already has a modifier of this type',
    'El objeto ya tiene un modificador de este tipo',
    'L’objet a déjà un modificateur de ce type',
    'Der Gegenstand hat bereits einen Modifikator dieser Art',
  ],
  difference: ['Diferença na build', 'Change to the build', 'Cambio en la build', 'Effet sur le build', 'Änderung am Build'],
  same: ['Nada muda nos valores calculados', 'No calculated value changes', 'No cambia ningún valor calculado', 'Aucune valeur calculée ne change', 'Kein berechneter Wert ändert sich'],
  paste: ['Colar item do jogo', 'Paste item from the game', 'Pegar objeto del juego', 'Coller un objet du jeu', 'Gegenstand aus dem Spiel einfügen'],
  pasteHint: [
    'No PC, dentro do jogo, passe o mouse sobre o item e aperte Ctrl+C. Não aparece nada na tela, mas o texto já foi copiado. Depois cole aqui.',
    'In the game on PC, point at the item and press Ctrl+C. Nothing shows on the screen, but the text is copied. Then paste it here.',
    'En el juego en PC, pasa el ratón sobre el objeto y pulsa Ctrl+C. No aparece nada en pantalla, pero el texto ya está copiado. Luego pégalo aquí.',
    'Dans le jeu sur PC, pointe l’objet et appuie sur Ctrl+C. Rien ne s’affiche, mais le texte est copié. Colle-le ensuite ici.',
    'Zeige im Spiel am PC auf den Gegenstand und drücke Strg+C. Es erscheint keine Meldung, aber der Text ist kopiert. Füge ihn dann hier ein.',
  ],
  pasteMore: [
    'O jogo precisa estar em inglês ou no idioma desta página. Para usar no celular, mande o texto para você mesmo e copie de lá.',
    'The game must be in English or in the language of this page. To use it on the phone, send the text to yourself and copy it there.',
    'El juego debe estar en inglés o en el idioma de esta página. Para usarlo en el móvil, envíate el texto y cópialo allí.',
    'Le jeu doit être en anglais ou dans la langue de cette page. Sur téléphone, envoie-toi le texte et copie-le de là.',
    'Das Spiel muss auf Englisch oder in der Sprache dieser Seite laufen. Für das Handy schick dir den Text selbst und kopiere ihn dort.',
  ],
  pasteBad: [
    'A base deste item não está na lista',
    'The base of this item is not in the list',
    'La base de este objeto no está en la lista',
    'La base de cet objet n’est pas dans la liste',
    'Die Basis dieses Gegenstands ist nicht in der Liste',
  ],
  unknown: ['Não reconheci', 'Not recognised', 'No reconocido', 'Non reconnu', 'Nicht erkannt'],
  loose: ['Linha escrita à mão', 'Line written by hand', 'Línea escrita a mano', 'Ligne écrite à la main', 'Von Hand geschriebene Zeile'],
  addLoose: ['Escrever linha em inglês', 'Write a line in English', 'Escribir una línea en inglés', 'Écrire une ligne en anglais', 'Zeile auf Englisch schreiben'],
  offline: [
    'Não foi possível carregar os modificadores. Confira a conexão.',
    'The modifiers could not be loaded. Check the connection.',
    'No se pudieron cargar los modificadores. Revisa la conexión.',
    'Impossible de charger les modificateurs. Vérifie la connexion.',
    'Die Modifikatoren konnten nicht geladen werden. Prüfe die Verbindung.',
  ],
  forget: ['Apagar dos meus itens', 'Remove from my items', 'Borrar de mis objetos', 'Retirer de mes objets', 'Aus meinen Gegenständen entfernen'],
  more: ['Mostrar mais', 'Show more', 'Mostrar más', 'Afficher plus', 'Mehr anzeigen'],
  physical: ['Dano físico', 'Physical damage', 'Daño físico', 'Dégâts physiques', 'Physischer Schaden'],
  elemental: ['Dano elemental', 'Elemental damage', 'Daño elemental', 'Dégâts élémentaires', 'Elementarschaden'],
  fire: ['Fogo', 'Fire', 'Fuego', 'Feu', 'Feuer'],
  cold: ['Gelo', 'Cold', 'Hielo', 'Froid', 'Kälte'],
  lightning: ['Raio', 'Lightning', 'Rayo', 'Foudre', 'Blitz'],
  chaos: ['Caos', 'Chaos', 'Caos', 'Chaos', 'Chaos'],
  spell: ['Magia', 'Spells', 'Hechizos', 'Sorts', 'Zauber'],
  minions: ['Lacaios', 'Minions', 'Esbirros', 'Créatures', 'Kreaturen'],
  life: ['Vida e resistências', 'Life and resistances', 'Vida y resistencias', 'Vie et résistances', 'Leben und Widerstände'],
  defence: ['Defesa', 'Defences', 'Defensas', 'Défenses', 'Verteidigung'],
  mana: ['Mana e inteligência', 'Mana and intelligence', 'Maná e inteligencia', 'Mana et intelligence', 'Mana und Intelligenz'],
  spirit: ['Espírito', 'Spirit', 'Espíritu', 'Esprit', 'Wille'],
  attack: ['Ataque', 'Attacks', 'Ataque', 'Attaques', 'Angriff'],
};
const crText = (key) => wording(crWords[key]);

// Modifiers to look for, in order, when a ready-made set fills an item. Each one enters at its best
// tier, and the ones that the base cannot have or that no longer fit are left out.
const hits = ['#% increased Attack Speed', '+#% to Critical Damage Bonus', '#% increased Critical Hit Chance'];
const skillLevels = ['+# to Level of all Melee Skills', '+# to Level of all Projectile Skills'];
const resists = ['+#% to Fire Resistance', '+#% to Cold Resistance', '+#% to Lightning Resistance', '+#% to Chaos Resistance'];
const allDefences = ['Armour', 'Evasion Rating', 'Energy Shield', 'Armour and Evasion', 'Armour and Energy Shield', 'Evasion and Energy Shield', 'Armour, Evasion and Energy Shield'];
const defenceLines = [
  ...allDefences.map((name) => '#% increased ' + name),
  ...['+# to Armour', '+# to Evasion Rating', '+# to maximum Energy Shield'],
  ...['+# to Armour|+# to Evasion Rating', '+# to Armour|+# to maximum Energy Shield', '+# to Evasion Rating|+# to maximum Energy Shield'],
  ...allDefences.map((name) => '#% increased ' + name + '|+# to maximum Life'),
];
const casts = ['#% increased Cast Speed', '#% increased Critical Hit Chance for Spells', '#% increased Critical Spell Damage Bonus'];
const spellModel = (name, element) => [
  name,
  ['+# to Level of all ' + element + ' Spell Skills', '#% more Spell Damage', `Gain #% of Damage as Extra ${element} Damage`, '#% more Spell Damage|+# to maximum Mana', ...casts],
];
const addedToAttacks = ['Physical Damage', 'Lightning damage', 'Cold damage', 'Fire damage'].map((name) => `Adds # to # ${name} to Attacks`);
const weaponModels = [
  ['physical', ['#% increased Physical Damage', 'Adds # to # Physical Damage', '#% increased Physical Damage|+# to Accuracy Rating', ...skillLevels, ...hits]],
  ['elemental', ['Adds # to # Lightning Damage', 'Adds # to # Cold Damage', 'Adds # to # Fire Damage', ...skillLevels, ...hits]],
];
const casterModels = [
  ['spell', ['+# to Level of all Spell Skills', '#% more Spell Damage', '#% more Spell Damage|+# to maximum Mana', ...casts]],
  spellModel('fire', 'Fire'),
  spellModel('cold', 'Cold'),
  spellModel('lightning', 'Lightning'),
  ['chaos', ['+# to Level of all Chaos Spell Skills', '#% more Spell Damage', '#% more Spell Damage|+# to maximum Mana', ...casts]],
];
const armourModels = [
  ['life', ['+# to maximum Life', '#% increased Movement Speed', ...defenceLines, ...resists]],
  ['defence', ['#% increased Movement Speed', ...defenceLines, '+# to maximum Life', ...resists]],
];
const craftModels = {
  Staff: casterModels,
  Wand: casterModels,
  Focus: [['spell', ['+# to Level of all Spell Skills', '#% more Spell Damage', '#% increased Energy Shield', '+# to maximum Energy Shield', ...casts]], ...armourModels.slice(1)],
  Sceptre: [
    ['minions', ['+# to Level of all Minion Skills', '#% increased Spirit', 'Allies in your Presence deal #% increased Damage', 'Minions have #% increased maximum Life', 'Allies in your Presence have #% increased Attack Speed', 'Allies in your Presence have #% increased Cast Speed', '#% increased Presence Area of Effect']],
    ['spirit', ['#% increased Spirit', '#% increased Spirit|+# to maximum Mana', '+# to maximum Mana', '#% increased Mana Regeneration Rate', '+# to Intelligence']],
  ],
  Gloves: [...armourModels, ['attack', [...addedToAttacks, '#% increased Attack Speed', '+# to Level of all Melee Skills', '#% increased Critical Hit Chance']]],
  Quiver: [['attack', ['#% increased Damage with Bow Skills', ...addedToAttacks, '+# to Level of all Projectile Skills', '#% increased Attack Speed', '#% increased Critical Damage Bonus for Attack Damage', 'Bow Attacks have +#% Surpassing chance to fire an additional Projectile']]],
  Ring: [
    ['life', ['+# to maximum Life', '#% increased Rarity of Items found', '+# to maximum Mana', ...resists.slice(0, 3)]],
    ['attack', [...addedToAttacks, ...resists.slice(0, 3)]],
    ['spell', ['#% increased Spell Damage', '+# to maximum Mana', '+# to maximum Life', '#% increased Cast Speed', '#% increased Critical Hit Chance for Spells', '+# to Intelligence']],
    ['minions', ['Minions deal #% increased Damage', 'Minions have #% increased maximum Life', '+# to maximum Life', 'Minions have #% increased Attack and Cast Speed', ...resists]],
  ],
  Amulet: [
    ['life', ['#% increased maximum Life', '+# to maximum Life', '+# to Spirit', ...resists.slice(0, 3)]],
    ['spirit', ['+# to Spirit', '+# to maximum Life', '#% increased maximum Life', '+# to all Attributes', '+#% to all Elemental Resistances', '+#% to Chaos Resistance']],
    ['attack', ['+# to Spirit', '+# to maximum Life', '+# to Accuracy Rating', ...skillLevels, '#% increased Critical Damage Bonus', '#% increased Critical Hit Chance']],
    ['spell', ['#% increased Spell Damage', '+# to Spirit', '+# to maximum Mana', '+# to Level of all Spell Skills', '#% increased Cast Speed', '#% increased Critical Damage Bonus']],
  ],
  Belt: [['life', ['+# to maximum Life', '+# to Armour', '+# to maximum Mana', ...resists.slice(0, 3)]]],
  Jewel: [],
  'Life Flask': [['life', ['#% increased Amount Recovered', 'Gains # Charges per Second']]],
  'Mana Flask': [['mana', ['#% increased Amount Recovered', 'Gains # Charges per Second']]],
  Charm: [],
};
const modelsFor = (type) =>
  craftModels[type] || (['Helmet', 'Body Armour', 'Boots'].includes(type) || isShield(type) ? armourModels : weaponModels);

// The items the person made, kept in this browser for the next build.
const madeStore = 'atlas-items-1';
const myItems = () => [].concat(localRead(madeStore, []) || []).filter((id) => typeof id === 'string' && craftPattern.test(id));
const keepItem = (id, old) => saveLocal(madeStore, [id, ...myItems().filter((x) => x !== id && x !== old)].slice(0, 80));
const forgetItem = (id) => saveLocal(madeStore, myItems().filter((x) => x !== id));

let craft = null;
const craftBase = () => crafting.byBase.get(craft.plan.base);
const typeLabel = (type) => (uiLanguage === 'pt' ? craftTypes[type][0] : localeText(craftTypes[type][0]));
const craftTypesFor = (slot) =>
  Object.keys(craftTypes).filter((type) => !slot || slotsFor({ t: craftTypes[type][0], c: craftGroup(type) }).includes(slot));

async function openCrafter({ slot = '', id = '' } = {}) {
  try {
    await loadCrafting();
  } catch {
    return say(crText('offline'));
  }
  // The notables that an amulet can allocate come from the tree.
  if (!passiveData) await loadPassives().catch(() => {});
  const plan = id ? readMade(id) : null;
  craft = { slot, id, plan, view: plan ? 'edit' : 'bases', query: '', shown: 40, source: '' };
  const types = craftTypesFor(slot);
  const worn = byId.get(build.gear[slot]);
  craft.type = plan
    ? craftBase().t
    : types.find((type) => craftTypes[type][0] === worn?.t) || (slot === 'off' && types.find(isShield)) || types[0];
  drawCrafter();
  if (!$('crafter').open) $('crafter').showModal();
}

const optionOf = (mod, b = craftBase()) => modOptions(b).find((option) => option.tiers.some(({ row }) => row === mod.row));

const groupsOf = (list, b = craftBase()) => list.map((mod) => findCraftMod(mod.id, b)?.family.g);
function modCount(p) {
  const b = craftBase();
  return craft.plan.mods.filter((mod) => findCraftMod(mod.id, b)?.family.p === p).length;
}
// Returns why a modifier cannot enter, or nothing when it can.
function modBlocked(option, kind) {
  const list = kind === 'enchant' ? craft.plan.enchants : craft.plan.mods;
  if (groupsOf(list).includes(option.tiers[0].family.g)) return crText('taken');
  return '';
}
function addMod(option, kind) {
  const list = kind === 'enchant' ? craft.plan.enchants : craft.plan.mods;
  list.push({ id: option.tiers[0].row[0], values: [] });
}
function fitRarity(rarity) {
  const { plan } = craft;
  plan.rarity = rarity;
  const b = craftBase(),
    room = craftRoom(plan, b);
  // Keep the first ones when fewer fit.
  plan.mods = plan.mods.filter((mod) => room[findCraftMod(mod.id, b).family.p]-- > 0);
}
function fillModel(at) {
  const b = craftBase(),
    [, wanted] = modelsFor(b.t)[at];
  craft.plan.rarity = craftRarities(b.t).at(-1);
  craft.plan.mods = [];
  const room = craftRoom(craft.plan, b);
  for (const text of wanted) {
    const option = modOptions(b).find((o) => ['', 'flask', 'charm', 'jewel'].includes(o.s) && o.lines.join('|') === text);
    if (!option || room[option.p] < 1 || modBlocked(option)) continue;
    room[option.p]--;
    addMod(option);
  }
}
// Keep what the new base also accepts.
function changeBase(key) {
  const b = crafting.byBase.get(key);
  const old = craft.plan;
  craft.plan = { rarity: craftRarities(b.t).at(-1), base: key, mods: [], enchants: [], runes: [], custom: [] };
  craft.type = b.t;
  if (!old) return;
  const fits = ({ id }) => {
    const found = findCraftMod(id, b);
    return found && rolls(found.family, b, id);
  };
  Object.assign(craft.plan, { mods: old.mods.filter(fits), enchants: old.enchants.filter(fits), corrupted: old.corrupted });
  Object.assign(craft.plan, { custom: old.custom, name: old.name });
  craft.plan.runes = old.runes.filter((name) => runeLines(name, b).length).slice(0, b.s || 0);
  if (takesCatalyst(b)) craft.plan.catalyst = old.catalyst;
  fitRarity(craftRarities(b.t).includes(old.rarity) ? old.rarity : craft.plan.rarity);
}

// The numbers of a base in a few words.
function baseSummary(b) {
  const a = b.a || {},
    out = [];
  for (const el of elements) if (a[el + 'Max']) out.push(wording(weaponDamage[el]) + ' ' + a[el + 'Min'] + '–' + a[el + 'Max']);
  if (a.AttackRateBase) out.push(fmtNum(a.AttackRateBase) + ' ' + wording(weaponWords.rate), fmtNum(a.CritChanceBase) + '% ' + wording(weaponWords.crit));
  for (const k of defKeys) if (a[k]) out.push(localeText(metricLabels[k]) + ' ' + a[k]);
  if (a.BlockChance) out.push(localeText('Bloqueio') + ' ' + a.BlockChance + '%');
  if (a.spirit) out.push(localeText('Espírito') + ' ' + a.spirit);
  return out.join(' · ');
}
// Implicit text with its whole range.
const rangeText = (text) => craftLine(text).replace(craftAmounts, (all, a, z) => (a === undefined ? all : `(${a}–${z})`));
function tierText(tier) {
  let next = 2;
  return tier.family.l.map((text) =>
    craftLine(
      text.replace(/#/g, () => {
        const value = tier.row[next++];
        return isRange(value) ? `(${value.join('-')})` : value;
      }),
    ).replace(craftAmounts, (all, a, z) => (a === undefined ? all : `(${a}–${z})`)),
  );
}

// The face of an item: picture, numbers and every line, as the game shows it.
function itemFace(x, row) {
  const groups = ['enchant', 'rune', 'implicit', 'explicit'];
  const off = new Set(row?.off || []);
  return (
    '<div class="face rarity-' +
    x.rarity +
    '"><div class="faceArt">' +
    basePicture(x.base) +
    '</div><h3 translate="no">' +
    esc(x.n) +
    '</h3><p class="faceBase" translate="no">' +
    esc([x.n !== x.b && x.b, localeText(x.t), crText(x.rarity)].filter(Boolean).join(' · ')) +
    '</p>' +
    (row?.summary.length ? '<p class="faceStats">' + row.summary.map((s) => '<span>' + esc(s) + '</span>').join('') + '</p>' : '') +
    (x.uiReq ? '<p class="faceReq" translate="no">' + esc(x.uiReq) + '</p>' : '') +
    groups
      .map((kind) => {
        const lines = x.rows.map((line, i) => ({ line, i })).filter(({ line }) => line.kind === kind);
        return lines.length
          ? '<ul class="lines-' +
              kind +
              '" translate="no">' +
              lines.map(({ i }) => '<li' + (off.has(i) && !row.inactive ? ' class="pending"' : '') + '>' + esc(x.uiMods[i]) + '</li>').join('') +
              '</ul>'
          : '';
      })
      .join('') +
    (x.plan.corrupted ? '<p class="faceCorrupted">' + esc(crText('corrupted')) + '</p>' : '') +
    '</div>'
  );
}
// Work out an item by itself, away from the build.
function itemRow(x, slot) {
  const original = build;
  try {
    build = { ...emptyPlan(), passives: undefined, gear: { [slot]: x.id } };
    return gearTotals().items[0];
  } finally {
    build = original;
  }
}
const craftSlot = () => craft.slot || craftSlotOf(craftBase());

// What the build gains or loses with the item in its slot.
function craftDifference(x, slot) {
  const read = () => {
    const t = gearTotals();
    const out = ['life', 'mana', 'spirit', ...defKeys, 'fire', 'cold', 'lightning', 'chaos', 'str', 'dex', 'int'].map((k) => [
      localeText(metricLabels[k] || 'Espírito'),
      Math.round(t[k] * 100) / 100,
    ]);
    for (const g of skillListBuild().slice(0, 8)) {
      const value = damageValue(statEngine(g, undefined, t).damage);
      if (value != null) out.push([g.n, value, true]);
    }
    return new Map(out.map(([name, value, damage]) => [name, { value, damage }]));
  };
  const original = build;
  const before = read();
  let after;
  try {
    const gear = { ...original.gear };
    if (conflict(x, slot)) delete gear[slot === 'main' ? 'off' : 'main'];
    gear[slot] = x.id;
    build = { ...original, gear };
    after = read();
  } finally {
    build = original;
  }
  return [...new Set([...before.keys(), ...after.keys()])]
    .map((name) => {
      const a = before.get(name)?.value || 0,
        z = after.get(name)?.value || 0;
      return { name, a, z, damage: (before.get(name) || after.get(name)).damage };
    })
    .filter(({ a, z }) => Math.abs(a - z) > 0.004);
}
function differenceHTML(x) {
  let rows;
  try {
    rows = craftDifference(x, craftSlot());
  } catch {
    return '';
  }
  const number = (n, damage) => (damage ? damageNumber(n) : fmtNum(n));
  return (
    '<h4>' +
    esc(crText('difference')) +
    '</h4>' +
    (rows.length
      ? rows
          .map(({ name, a, z, damage }) => {
            const up = z > a;
            return (
              '<div class="delta ' +
              (up ? 'up' : 'down') +
              '"><span translate="no">' +
              esc(name + (damage ? ' · DPS' : '')) +
              '</span><b>' +
              (up ? '+' : '−') +
              number(Math.abs(z - a), damage) +
              '</b></div>'
            );
          })
          .join('')
      : '<p class="helper">' + esc(crText('same')) + '</p>')
  );
}

const craftButton = (action, label, extra = '', name = 'secondary') =>
  '<button type="button" class="' + name + '" data-craft="' + action + '" ' + extra + '>' + label + '</button>';
const craftTitle = () =>
  crText(craft.id ? 'edit' : 'create') + (craft.slot ? ' · ' + localeText(slotName(craft.slot)) : '');

function basesHTML() {
  const types = craftTypesFor(craft.slot);
  const terms = words(craft.query);
  const list = crafting.bases
    .filter((b) => (terms.length ? types.includes(b.t) : b.t === craft.type))
    .filter((b) => contains(norm([b.n, craftBaseName(b), typeLabel(b.t), ...(b.m || []).map(craftLine)].join(' ')), terms))
    .sort((x, y) => y.q[0] - x.q[0] || cmp(craftBaseName(x), craftBaseName(y)));
  const mine = terms.length
    ? []
    : myItems()
        .map((id) => byId.get(id))
        .filter((x) => x && types.includes(x.base.t));
  return (
    '<label class="search">' +
    icon('search') +
    '<input type="search" data-craft-query autocomplete="off" value="' +
    attr(craft.query) +
    '" placeholder="' +
    attr(crText('searchBase')) +
    '" aria-label="' +
    attr(crText('searchBase')) +
    '"></label>' +
    '<div class="craftScroll">' +
    (types.length > 1 && !terms.length
      ? '<div class="craftChips">' +
        types
          .map(
            (type) =>
              '<button type="button" data-craft="type:' + type + '" aria-pressed="' + (type === craft.type) + '">' + esc(typeLabel(type)) + '</button>',
          )
          .join('') +
        '</div>'
      : '') +
    '<div class="craftTop">' +
    craftButton('paste', icon('copy') + esc(crText('paste'))) +
    '</div>' +
    (mine.length
      ? '<h4>' + esc(crText('mine')) + '</h4><div class="baseList">' + mine.map(myRow).join('') + '</div>'
      : '') +
    '<h4>' +
    esc(crText('pickBase')) +
    ' · ' +
    list.length +
    '</h4><div class="baseList">' +
    (list
      .slice(0, craft.shown)
      .map(
        (b) =>
          '<button type="button" class="baseRow" data-craft="base:' +
          attr(baseKey(b)) +
          '"><span class="tiny">' +
          basePicture(b) +
          '</span><span><b translate="no">' +
          esc(craftBaseName(b)) +
          '</b><small>' +
          esc([baseSummary(b), localRequirement(b.q)].filter(Boolean).join(' · ')) +
          '</small>' +
          [...(b.m || []), ...(b.v ? [b.v[0] + (b.v.length > 1 ? ' …' : '')] : [])]
            .map((text) => '<small class="imp" translate="no">' + esc(rangeText(text)) + '</small>')
            .join('') +
          '</span>' +
          icon('chevron-right') +
          '</button>',
      )
      .join('') || '<p class="helper">' + localeText('Nenhum resultado') + '</p>') +
    (list.length > craft.shown ? craftButton('more', esc(crText('more')), '', 'secondary wide') : '') +
    '</div></div>'
  );
}
const myRow = (x) =>
  '<div class="baseRow mine rarity-' +
  x.rarity +
  '"><button type="button" data-craft="mine:' +
  attr(x.id) +
  '"><span class="tiny">' +
  basePicture(x.base) +
  '</span><span translate="no"><b>' +
  esc(x.n) +
  '</b><small>' +
  esc(x.uiMods.slice(0, 3).join(' · ')) +
  '</small></span></button><button type="button" class="quiet" data-craft="forget:' +
  attr(x.id) +
  '" aria-label="' +
  attr(crText('forget')) +
  '" title="' +
  attr(crText('forget')) +
  '">' +
  icon('x') +
  '</button></div>';

// One control for each range. The slider and the number change the same value.
function tuneHTML(ranges, place) {
  return ranges
    .map((r, at) => {
      if (r.lo === r.hi) return '';
      const numbers = ' min="' + r.lo + '" max="' + r.hi + '" step="' + stepFor(r) + '" value="' + r.now + '" data-tune-at="' + place + ':' + at + '"';
      // The best value is always on the right.
      const flip = r.best === r.lo ? ' class="flip"' : '';
      return (
        '<div class="tune"><small>' + r.worst + '</small><input type="range"' + flip + numbers + ' aria-label="' + attr(r.worst + ' – ' + r.best) + '"><small>' + r.best + '</small><input type="number" inputmode="decimal"' + numbers + ' aria-label="' + attr(r.worst + ' – ' + r.best) + '"></div>'
      );
    })
    .join('');
}
function sourceNote(mod, b) {
  const { s } = mod.family;
  if (!s || ['jewel', 'charm', 'flask', 'corrupted'].includes(s)) return '';
  const givers = s === 'essence' ? craftGivers(crafting.essences, b, mod.row[0]) : s === 'emotion' ? craftGivers(crafting.emotions, b, mod.row[0]) : [];
  return givers.length ? craftName(givers[0][0]) : crText(s);
}
function modHTML(mod, place) {
  const b = craftBase();
  const found = findCraftMod(mod.id, b);
  const option = optionOf(found);
  const { lines, ranges } = craftLines(found.family, found.row, mod.values);
  const note = sourceNote(found, b);
  return (
    '<div class="craftMod"><div class="craftModHead"><div translate="no">' +
    lines.map((line) => '<p>' + esc(craftLine(line)) + '</p>').join('') +
    (note ? '<small>' + esc(note) + '</small>' : '') +
    '</div><button type="button" class="quiet" data-craft="drop:' +
    place +
    '" aria-label="' +
    attr(localeText('Remover')) +
    '">' +
    icon('x') +
    '</button></div>' +
    (option && option.tiers.length > 1
      ? '<select data-tier="' +
        place +
        '" translate="no" aria-label="' +
        attr(localeText('Nível')) +
        '">' +
        option.tiers
          .map(
            ({ row }, i) =>
              '<option value="' +
              attr(row[0]) +
              '"' +
              (row === found.row ? ' selected' : '') +
              '>T' +
              (i + 1) +
              ' · ' +
              row
                .slice(2)
                .map((v) => (isRange(v) ? v.join('–') : v))
                .join(' / ') +
              ' · ' +
              esc(localeText('Nível')) +
              ' ' +
              row[1] +
              '</option>',
          )
          .join('') +
        '</select>'
      : '') +
    tuneHTML(ranges, place) +
    '</div>'
  );
}
function affixHTML(p) {
  const b = craftBase(),
    room = craftRoom(craft.plan, b)[p],
    used = modCount(p),
    kind = p ? 'suffix' : 'prefix';
  return (
    '<section><div class="craftHead"><h4>' +
    esc(crText(p ? 'suffixes' : 'prefixes')) +
    '</h4><small>' +
    used +
    ' / ' +
    room +
    '</small></div>' +
    craft.plan.mods.map((mod, i) => (findCraftMod(mod.id, b).family.p === p ? modHTML(mod, 'mods.' + i) : '')).join('') +
    (used < room ? craftButton('pick:' + kind, icon('plus') + esc(crText(p ? 'addSuffix' : 'addPrefix')), '', 'secondary addMod') : '') +
    '</section>'
  );
}
function editHTML() {
  const { plan } = craft,
    b = craftBase();
  const implicit = implicitLines(b, plan);
  const models = modelsFor(b.t);
  const sockets = (b.s || 0) + (plan.corrupted && b.s ? 1 : 0);
  const section = (title, body) => '<section><h4>' + esc(crText(title)) + '</h4>' + body + '</section>';
  return (
    '<div class="craftGrid"><div class="craftSide" id="craftSide"></div><div class="craftForm">' +
    '<div class="craftRow"><div class="craftChips rarities">' +
    craftRarities(b.t)
      .map((r) => '<button type="button" class="rarity-' + r + '" data-craft="rarity:' + r + '" aria-pressed="' + (plan.rarity === r) + '">' + esc(crText(r)) + '</button>')
      .join('') +
    '</div>' +
    craftButton('bases', icon('arrows-exchange') + esc(crText('changeBase'))) +
    '</div>' +
    (models.length
      ? section(
          'models',
          '<div class="craftChips">' +
            models.map(([name], i) => '<button type="button" data-craft="model:' + i + '">' + esc(crText(name)) + '</button>').join('') +
            '</div>',
        )
      : '') +
    (implicit.source.length || b.v
      ? section(
          'implicit',
          '<div class="craftMod"><div class="craftModHead"><div translate="no" id="craftImplicit">' +
            implicit.lines.map((line) => '<p>' + esc(craftLine(line)) + '</p>').join('') +
            '</div></div>' +
            (b.v
              ? '<select data-craft-variant translate="no">' +
                b.v.map((text, i) => '<option value="' + i + '"' + ((plan.variant || 0) === i ? ' selected' : '') + '>' + esc(rangeText(text)) + '</option>').join('') +
                '</select>'
              : '') +
            tuneHTML(implicit.ranges, 'implicit') +
            '</div>',
        )
      : '') +
    (plan.rarity === 'n' ? '' : affixHTML(0) + affixHTML(1)) +
    (sockets
      ? section(
          'sockets',
          '<div class="craftSockets">' +
            Array.from({ length: sockets }, (_, i) => {
              const name = plan.runes[i];
              if (!name) return i > plan.runes.length ? '' : craftButton('pick:rune', icon('plus') + esc(crText('socket')), '', 'secondary addMod');
              return (
                '<div class="craftMod rune">' +
                runePicture(name) +
                '<div translate="no"><p>' +
                esc(craftName(name)) +
                '</p>' +
                runeLines(name, b)
                  .map((line) => '<small>' + esc(craftLine(line)) + '</small>')
                  .join('') +
                '</div><button type="button" class="quiet" data-craft="drop:runes.' +
                i +
                '" aria-label="' +
                attr(localeText('Remover')) +
                '">' +
                icon('x') +
                '</button></div>'
              );
            }).join('') +
            '</div>',
        )
      : '') +
    '<section><label class="toggle"><input type="checkbox" data-craft-corrupt' +
    (plan.corrupted ? ' checked' : '') +
    '><span></span>' +
    esc(crText('corrupted')) +
    '</label>' +
    (plan.corrupted
      ? plan.enchants.map((mod, i) => modHTML(mod, 'enchants.' + i)).join('') +
        (plan.enchants.length < 2 && modOptions(b).some((o) => o.s === 'corrupted')
          ? craftButton('pick:enchant', icon('plus') + esc(crText('addEnchant')), '', 'secondary addMod')
          : '')
      : '') +
    '</section>' +
    '<section class="craftFields">' +
    (takesQuality(b) || (takesCatalyst(b) && plan.catalyst)
      ? '<label class="statinput"><span>' +
        esc(crText('quality')) +
        '</span><input type="number" min="0" max="40" data-craft-quality value="' +
        (plan.quality ?? fullQuality) +
        '"></label>'
      : '') +
    (takesCatalyst(b)
      ? '<label class="statinput"><span>' +
        esc(crText('catalyst')) +
        '</span><select data-craft-catalyst><option value="">' +
        esc(crText('none')) +
        '</option>' +
        Object.entries(catalysts)
          .map(([key, [, , text]]) => '<option value="' + key + '"' + (plan.catalyst === key ? ' selected' : '') + '>' + esc(wording(text)) + '</option>')
          .join('') +
        '</select></label>'
      : '') +
    (b.t === 'Amulet' ? anointField(plan.anoint, 'data-craft-anoint') : '') +
    '<label class="statinput craftName"><span>' +
    esc(crText('name')) +
    '</span><input type="text" maxlength="60" autocomplete="off" data-craft-name value="' +
    attr(plan.name || '') +
    '"></label></section>' +
    plan.custom
      .map(
        (line, i) =>
          '<div class="craftMod"><div class="craftModHead"><div><p translate="no">' +
          esc(craftLine(line)) +
          '</p><small>' +
          esc(crText('loose')) +
          '</small></div><button type="button" class="quiet" data-craft="drop:custom.' +
          i +
          '" aria-label="' +
          attr(localeText('Remover')) +
          '">' +
          icon('x') +
          '</button></div></div>',
      )
      .join('') +
    '<form class="craftLoose" data-craft-loose><input type="text" maxlength="200" autocomplete="off" placeholder="' +
    attr(crText('addLoose')) +
    '" aria-label="' +
    attr(crText('addLoose')) +
    '"><button class="secondary" aria-label="' +
    attr(localeText('Adicionar')) +
    '">' +
    icon('plus') +
    '</button></form></div></div>'
  );
}
function drawCraftSide() {
  const side = $('craftSide');
  if (!side) return;
  const x = byId.get(writeMade(craft.plan));
  side.innerHTML =
    itemFace(x, itemRow(x, craftSlot())) +
    '<div class="craftRow">' +
    craftButton('most', esc(crText('most')), '', 'link') +
    craftButton('least', esc(crText('least')), '', 'link') +
    '</div><div id="craftDelta" class="craftDelta"></div>';
  clearTimeout(craft.timer);
  craft.timer = setTimeout(() => {
    if ($('craftDelta')) $('craftDelta').innerHTML = differenceHTML(x);
  }, 90);
}

function pickHTML() {
  const b = craftBase(),
    { kind } = craft;
  const terms = words(craft.query);
  let chips = '',
    body = '';
  if (kind === 'rune') {
    const names = ['Runas|Runes|Runas|Runes|Runen', 'Núcleos de alma|Soul cores|Núcleos de alma|Noyaux d’âme|Seelenkerne', 'Ídolos|Idols|Ídolos|Idoles|Götzen'];
    const list = crafting.runes.filter((rune) => runeLines(rune[0], b).length);
    const kindOf = (rune) => (rune[1] > 2 ? 2 : rune[1]);
    const kinds = [...new Set(list.map(kindOf))].sort();
    chips = kinds.map((k) => ['rune' + k, wording(names[k])]);
    body = list
      .filter((rune) => !craft.source || craft.source === 'rune' + kindOf(rune))
      .filter((rune) => contains(norm([rune[0], craftName(rune[0]), ...runeLines(rune[0], b), ...runeLines(rune[0], b).map(craftLine)].join(' ')), terms))
      .sort((x, y) => x[1] - y[1] || x[4] - y[4] || y[2] - x[2] || cmp(craftName(x[0]), craftName(y[0])))
      .map((rune) => {
        const full = rune[4] && craft.plan.runes.filter((name) => name === rune[0]).length >= rune[4];
        return (
          '<button type="button" class="baseRow" data-craft="rune:' +
          attr(rune[0]) +
          '"' +
          (full ? ' disabled' : '') +
          '><span class="tiny">' +
          runePicture(rune[0]) +
          '</span><span translate="no"><b>' +
          esc(craftName(rune[0])) +
          '</b>' +
          runeLines(rune[0], b)
            .map((line) => '<small class="imp">' + esc(craftLine(line)) + '</small>')
            .join('') +
          '<small>' +
          esc(localeText('Nível') + ' ' + rune[2]) +
          '</small></span>' +
          icon('plus') +
          '</button>'
        );
      })
      .join('');
  } else {
    const p = kind === 'suffix' ? 1 : 0;
    const all = modOptions(b).filter((o) => (kind === 'enchant' ? o.s === 'corrupted' : o.s !== 'corrupted' && o.p === p));
    const plain = ['', 'jewel', 'charm', 'flask'];
    const nameOf = (s) => (plain.includes(s) ? 'affix' : s);
    const sources = [...new Set(all.map((o) => nameOf(o.s)))];
    if (sources.length > 1) chips = sources.map((s) => [s, crText(s)]);
    const shown = all.filter((o) => (craft.source ? nameOf(o.s) === craft.source : terms.length || nameOf(o.s) === sources[0]));
    body = shown
      .filter((o) => contains(norm([o.lines.join(' '), ...tierText(o.tiers[0])].join(' ')), terms))
      .map((o) => {
        const why = modBlocked(o, kind);
        const note = sourceNote(o.tiers[0], b);
        return (
          '<button type="button" class="baseRow modRow" data-craft="mod:' +
          attr(o.key) +
          '"' +
          (why ? ' disabled title="' + attr(why) + '"' : '') +
          '><span translate="no">' +
          tierText(o.tiers[0])
            .map((line) => '<b>' + esc(line) + '</b>')
            .join('') +
          (note ? '<small class="imp">' + esc(note) + '</small>' : '') +
          (why ? '<small>' + esc(why) + '</small>' : '') +
          '</span>' +
          icon('plus') +
          '</button>'
        );
      })
      .join('');
    if (!craft.source && !terms.length && sources.length > 1) craft.shownSource = sources[0];
  }
  const active = craft.source || (terms.length || kind === 'rune' ? '' : craft.shownSource);
  return (
    '<label class="search">' +
    icon('search') +
    '<input type="search" data-craft-query autocomplete="off" value="' +
    attr(craft.query) +
    '" placeholder="' +
    attr(crText('searchMod')) +
    '" aria-label="' +
    attr(crText('searchMod')) +
    '"></label><div class="craftScroll">' +
    (chips.length
      ? '<div class="craftChips">' +
        chips.map(([key, label]) => '<button type="button" data-craft="source:' + key + '" aria-pressed="' + (active === key) + '">' + esc(label) + '</button>').join('') +
        '</div>'
      : '') +
    '<div class="baseList">' +
    (body || '<p class="helper">' + localeText('Nenhum resultado') + '</p>') +
    '</div></div>'
  );
}
const pasteHTML = () =>
  '<form class="craftScroll craftPaste" data-craft-paste><p>' +
  esc(crText('pasteHint')) +
  '</p><p class="helper">' +
  esc(crText('pasteMore')) +
  '</p><textarea rows="12" spellcheck="false" autocomplete="off" aria-label="' +
  attr(crText('paste')) +
  '"></textarea><p class="warn" id="pasteError" hidden></p><button class="primary">' +
  esc(localeText('Importar')) +
  '</button></form>';

// On phones the item and its fields share one scroll.
const craftScroller = () => $('crafter').querySelector(small.matches ? '.craftScroll,.craftGrid' : '.craftScroll,.craftForm');
function drawCrafter(keep) {
  const dialog = $('crafter');
  const old = craftScroller();
  const top = keep && old ? old.scrollTop : 0;
  const { view } = craft;
  const title =
    view === 'pick'
      ? crText({ prefix: 'addPrefix', suffix: 'addSuffix', enchant: 'addEnchant', rune: 'sockets' }[craft.kind])
      : view === 'paste'
        ? crText('paste')
        : craftTitle();
  const back = view === 'pick' || view === 'paste' || (view === 'bases' && craft.plan);
  dialog.dataset.view = view;
  $('craftBox').innerHTML =
    '<div class="flex dhead">' +
    (back ? '<button type="button" class="quiet" data-craft="back" aria-label="' + attr(localeText('Voltar')) + '">' + icon('arrow-left') + '</button>' : '') +
    '<h2 id="craftTitle">' +
    esc(title) +
    '</h2><button type="button" class="quiet" data-craft="close" aria-label="' +
    attr(localeText('Fechar')) +
    '">' +
    icon('x') +
    '</button></div>' +
    { bases: basesHTML, edit: editHTML, pick: pickHTML, paste: pasteHTML }[view]() +
    (view === 'edit'
      ? '<div class="dfoot craftFoot">' + craftButton('save', icon('check') + esc(localeText(craft.id ? 'Salvar' : 'Equipar')), '', 'primary') + '</div>'
      : '');
  const now = craftScroller();
  if (now) now.scrollTop = top;
  if (view === 'edit') drawCraftSide();
}
function craftGo(view, more = {}) {
  Object.assign(craft, { view, query: '', shown: 40, source: '' }, more);
  drawCrafter();
  if (!small.matches) $('crafter').querySelector('[data-craft-query],textarea')?.focus();
}
function setExtremes(best) {
  const { plan } = craft,
    b = craftBase();
  const pick = (ranges) => (best ? [] : ranges.map((r) => r.worst));
  for (const mod of [...plan.mods, ...plan.enchants]) {
    const { family, row } = findCraftMod(mod.id, b);
    mod.values = pick(craftLines(family, row).ranges);
  }
  plan.implicit = pick(implicitLines(b, plan).ranges);
}
// Puts the item of a text in the editor. A unique item goes straight to the build.
function pasteItem(text) {
  const plan = readItemText(text);
  if (!plan) return false;
  if (plan.unique) {
    $('crafter').close();
    addToPlan(plan.unique);
    return 'unique';
  }
  craft.plan = plan;
  craft.type = craftBase().t;
  if (plan.unknown) say(crText('unknown') + ' · ' + plan.unknown.join(' · '));
  return true;
}
function saveCraft() {
  const id = writeMade(craft.plan),
    x = byId.get(id);
  let { slot } = craft;
  const places = slotsFor(x);
  if (!places.includes(slot)) slot = places.find((s) => !build.gear[s] && !conflict(x, s)) || places[0];
  keepItem(id, craft.id);
  clearTimeout(craft.timer);
  $('crafter').close();
  if ($('sheetModal').open) $('sheetModal').close();
  equip(x, slot);
}
const craftActions = {
  close: () => $('crafter').close(),
  back: () => (craft.plan ? craftGo('edit') : craftGo('bases')),
  bases: () => craftGo('bases'),
  paste: () => craftGo('paste'),
  more: () => ((craft.shown += 60), drawCrafter(true)),
  type: (type) => ((craft.type = type), (craft.shown = 40), drawCrafter()),
  base: (key) => (changeBase(key), craftGo('edit')),
  mine: (id) => ((craft.plan = readMade(id)), (craft.type = craftBase().t), craftGo('edit')),
  forget: (id) => (forgetItem(id), drawCrafter(true)),
  rarity: (r) => (fitRarity(r), drawCrafter(true)),
  model: (at) => (fillModel(+at), drawCrafter(true)),
  pick: (kind) => craftGo('pick', { kind }),
  source: (key) => ((craft.source = craft.source === key ? '' : key), drawCrafter()),
  mod(key) {
    addMod(
      modOptions(craftBase()).find((o) => o.key === key),
      craft.kind,
    );
    craftGo('edit');
  },
  rune: (name) => (craft.plan.runes.push(name), craftGo('edit')),
  drop(place) {
    const [list, at] = place.split('.');
    craft.plan[list].splice(+at, 1);
    drawCrafter(true);
  },
  most: () => (setExtremes(true), drawCrafter(true)),
  least: () => (setExtremes(false), drawCrafter(true)),
  save: saveCraft,
};
function tuneValue(el) {
  const [place, at] = el.dataset.tuneAt.split(':');
  const { plan } = craft,
    b = craftBase();
  const value = bound(el.value === '' ? el.min : el.value, +el.min, +el.max);
  const box = el.closest('.craftMod');
  let lines, ranges;
  if (place === 'implicit') {
    ({ ranges } = implicitLines(b, plan));
    plan.implicit = ranges.map((r, i) => (i === +at ? value : r.now));
    ({ lines } = implicitLines(b, plan));
  } else {
    const [list, n] = place.split('.');
    const mod = plan[list][+n];
    const { family, row } = findCraftMod(mod.id, b);
    ({ ranges } = craftLines(family, row, mod.values));
    mod.values = ranges.map((r, i) => (i === +at ? value : r.now));
    ({ lines } = craftLines(family, row, mod.values));
  }
  box.querySelectorAll('.craftModHead p').forEach((p, i) => (p.textContent = craftLine(lines[i])));
  for (const other of box.querySelectorAll('[data-tune-at="' + el.dataset.tuneAt + '"]')) if (other !== el) other.value = value;
  drawCraftSide();
}
function bindCrafter() {
  const dialog = $('crafter');
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('[data-craft]');
    if (!button) return;
    const [action, ...rest] = button.dataset.craft.split(':');
    craftActions[action](rest.join(':'));
  });
  dialog.addEventListener('input', (e) => {
    const el = e.target;
    if ('tuneAt' in el.dataset) tuneValue(el);
    else if ('craftName' in el.dataset) {
      craft.plan.name = plainText(el.value, 60);
      drawCraftSide();
    } else if ('craftQuery' in el.dataset) {
      craft.query = el.value;
      craft.shown = 40;
      const at = el.selectionStart;
      drawCrafter();
      const input = dialog.querySelector('[data-craft-query]');
      input.focus();
      input.setSelectionRange(at, at);
    }
  });
  dialog.addEventListener('change', (e) => {
    const el = e.target,
      { plan } = craft;
    if ('tuneAt' in el.dataset && el.type === 'number') {
      el.value = bound(el.value, +el.min, +el.max);
      tuneValue(el);
    } else if ('tier' in el.dataset) {
      const [list, at] = el.dataset.tier.split('.');
      plan[list][+at] = { id: el.value, values: [] };
      drawCrafter(true);
    } else if ('craftVariant' in el.dataset) {
      plan.variant = +el.value;
      plan.implicit = [];
      drawCrafter(true);
    } else if ('craftCorrupt' in el.dataset) {
      plan.corrupted = el.checked;
      if (!el.checked) {
        plan.enchants = [];
        plan.runes = plan.runes.slice(0, craftBase().s || 0);
      }
      drawCrafter(true);
    } else if ('craftQuality' in el.dataset) {
      plan.quality = el.value = bound(Math.round(el.value), 0, 40);
      drawCraftSide();
    } else if ('craftAnoint' in el.dataset) {
      plan.anoint = notableTitle(el.value) || undefined;
      if (el.value && !plan.anoint) say(extraText('search'));
      drawCraftSide();
    } else if ('craftCatalyst' in el.dataset) {
      plan.catalyst = el.value;
      drawCrafter(true);
    }
  });
  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    if ('craftLoose' in e.target.dataset) {
      const line = plainText(e.target.querySelector('input').value, 200);
      if (!line) return;
      craft.plan.custom.push(line);
      drawCrafter(true);
    } else if ('craftPaste' in e.target.dataset) {
      const done = pasteItem(e.target.querySelector('textarea').value);
      if (done === true) craftGo('edit');
      else if (!done) {
        $('pasteError').textContent = crText('pasteBad');
        $('pasteError').hidden = false;
      }
    }
  });
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-craft-slot],[data-craft-edit]');
    if (!button) return;
    if (button.closest('dialog#supportPicker')) $('supportPicker').close();
    openCrafter({ slot: button.dataset.craftSlot || '', id: button.dataset.craftEdit || '' });
  });
}
// Above the unique items of the picker: make one, or wear one made before.
function craftRows(slot, terms, worn) {
  if (!craftTypesFor(slot).length) return '';
  const mine = myItems()
    .map((id) => byId.get(id))
    .filter((x) => x && x !== worn && slotsFor(x).includes(slot) && contains(x.full, terms));
  return (
    (terms.length
      ? ''
      : '<button class="craftNew" data-craft-slot="' +
        slot +
        '">' +
        icon('plus') +
        '<span><b>' +
        esc(crText('create')) +
        '</b><small>' +
        esc(crText('kinds')) +
        '</small></span>' +
        icon('chevron-right') +
        '</button>') +
    (mine.length ? '<h4>' + esc(crText('mine')) + '</h4>' + mine.map((x) => gearPickerRow(x, slot, terms)).join('') : '') +
    (terms.length ? '' : '<h4>' + esc(crText('uniques')) + '</h4>')
  );
}
function madeCard(x) {
  const worn = Object.keys(build.gear).find((slot) => build.gear[slot] === x.id);
  const row = itemRow(x, worn || craftSlotOf(x.base));
  return (
    '<article data-card="' +
    attr(x.id) +
    '" data-variant="0"><div class="madeSheet">' +
    itemFace(x, row) +
    '<div class="actions"><button class="primary" data-craft-slot="' +
    (worn || '') +
    '" data-craft-edit="' +
    attr(x.id) +
    '">' +
    icon('edit') +
    esc(crText('edit')) +
    '</button>' +
    (worn ? '' : '<button class="secondary" data-add="' + attr(x.id) + '">' + icon('plus') + 'Equipar</button>') +
    '<button class="secondary" data-copymade="' +
    attr(x.id) +
    '">' +
    icon('copy') +
    'Path of Building</button></div></div></article>'
  );
}
document.addEventListener?.('click', (e) => {
  const button = e.target.closest?.('[data-copymade]');
  if (button) copyText(itemAsText(byId.get(button.dataset.copymade)), 'Copiado');
});
bindCrafter();
