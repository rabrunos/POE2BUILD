'use strict';
// src/language.js picks the language before this file runs.
const poe2db = (slug) => 'https://poe2db.tw/' + languages[uiLanguage].db + '/' + slug;
const dictionary = new Map();
const localeText = (text) => dictionary.get(text) || text;
// Takes one text written in every language of wordOrder, as a list or separated by |.
function wording(row) {
  if (typeof row === 'string') row = row.split('|');
  const at = wordOrder.indexOf(uiLanguage);
  return (at < 0 ? dictionary.get(row[1]) : row[at]) || row[1] || row[0];
}
// ui.json lists each label by its Portuguese text. Newer languages list everything by the English text.
function fillDictionary(labels, words = {}) {
  const at = wordOrder.indexOf(uiLanguage) - 1;
  for (const [key, values] of Object.entries(labels))
    dictionary.set(key, (at < 0 ? words[values[0]] : values[at]) || values[0]);
  for (const [key, value] of Object.entries(words)) if (!dictionary.has(key)) dictionary.set(key, value);
}
let pack = {},
  english = {};
function displayMods(x) {
  return x.uiMods || x.m;
}
function localizeData() {
  if (uiLanguage === 'pt') return;
  for (const x of items) {
    x.ptName ??= x.n;
    const z = pack.items?.[x.id];
    x.n = z?.n || x.e;
    x.uiMods = !x.updatedMods && z?.m?.length === x.en.length ? z.m : x.en;
    x.b = z?.b || baseName(x);
    x.uiReq =
      z?.r ||
      x.r.replace(/Nível|For|Des|Int/g, (m) => ({ Nível: 'Level', For: 'Str', Des: 'Dex', Int: 'Int' })[m]);
  }
  for (const g of gems) {
    g.ptName ??= g.n;
    g.ptDesc ??= g.d;
    const z = pack.gems?.[g.id],
      en = english.gems?.[g.id];
    const stats = pack.details?.[g.id] || english.details?.[g.id];
    g.n = z?.n || g.e;
    g.d = (!g.updatedDesc && (z?.d || en?.d)) || g.de || data.ref[g.source]?.desc || g.ptDesc;
    g.uiTags = z?.tags || en?.tags || g.te || g.tags;
    g.uiTier = z?.tier || g.tier?.replace(/^Nível:/, 'Tier:');
    const fallback = data.ref[g.source]?.lines;
    g.readLines =
      (!g.stale && stats?.lines) || (fallback?.length ? fallback.map((s) => ['m', s, '']) : g.lines);
    g.readHead = stats?.head || english.details?.[g.id]?.head;
  }
}
// Patch history uses short Portuguese labels: "Dano de fogo · Nv. 20 · 5 a 8".
function historyLine(text) {
  if (uiLanguage === 'pt' || !text) return text;
  const [label, ...values] = text.split(' · ');
  if (!dictionary.has(label)) return text;
  const rest = values.map((value) =>
    value
      .replace(/(\d) a (\d)/g, '$1–$2')
      .replace(/Nv\. ?/g, localeText('Nv.') + ' ')
      .replace(' nos níveis ', ' · ' + localeText('Nv.') + ' ')
      .replace(' por segundo', ' /s')
      .replace(' (redução)', '')
      .replace(' de crítico', ''),
  );
  return [localeText(label), ...rest].join(' · ');
}
function translateLabel(text) {
  const plain = text.trim().replace(/\s+/g, ' ');
  if (!plain) return text;
  let result = localeText(plain);
  if (result === plain) {
    if (plain.endsWith(' adicionada à build'))
      return plain.slice(0, -' adicionada à build'.length) + ' · ' + localeText('Na build');
    if (plain.startsWith('Vínculos de ') && plain.endsWith(' atualizados'))
      return localeText('Vínculos atualizados') + ' · ' + plain.slice(12, -12);
    result = plain
      .split(/(\s+[·•]\s+)/)
      .map((part) => {
        const direct = dictionary.get(part);
        if (direct) return direct;
        const slots = part.match(/^(\d+) de 5$/);
        if (slots) return slots[1] + ' / 5';
        const label = part.match(/^(.+?)((?: \(?%\)?| %\/s| \/s)?(?: [-+]?\d.*)?)$/);
        if (label && dictionary.has(label[1])) return localeText(label[1]) + label[2];
        const prefix = part.match(
          /^(Equipar|Vincular|Trocar|Remover|Encaixar|Retira|Nv\.|Nível|Versão|Na base desde|Alteração em|Até o nível|Para|Ver|faltam|Jogo|Anel|Patuá|Joia|Origem|Habilidade|Compatíveis|Histórico|Nome copiado|Primeira aparição na amostra do PoB|Adicionado|Equipado|Custo|Reserva|Total|Dano de ataque|Dano físico|Espírito) (.+)$/,
        );
        if (prefix) return localeText(prefix[1]) + ' ' + prefix[2];
        return part.replace(
          /^([-+0-9,./ ]+) (livres?|reservado|total|sem valor|espírito|compatíveis|resultados?|itens|gemas ativas|suportes)$/,
          (_, n, key) => n + ' ' + localeText(key),
        );
      })
      .join('');
  }
  return plain === result ? text : text.replace(text.trim(), () => result);
}
const translatedAttrs = ['placeholder', 'aria-label', 'title', 'aria-valuetext'];
function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (
      !root.parentElement ||
      root.parentElement.closest(
        'textarea,script,style,[translate=no],#whichBuild,#language,.description,.mods,.toneI,.toneG,.toneH,.toneS',
      )
    )
      return;
    const out = translateLabel(root.data);
    if (root.data !== out) root.data = out;
    return;
  }
  if (
    root.nodeType !== Node.ELEMENT_NODE ||
    root.matches('[translate=no],textarea,script,style,#language,#whichBuild')
  ) {
    if (root.tagName === 'TEXTAREA' && root.placeholder) root.placeholder = translateLabel(root.placeholder);
    return;
  }
  for (const attr of translatedAttrs) {
    if (!root.hasAttribute(attr)) continue;
    const text = root.getAttribute(attr),
      next = translateLabel(text);
    if (next !== text) root.setAttribute(attr, next);
  }
  for (const child of root.childNodes) translateTree(child);
}
async function setupLanguage() {
  document.body.append($('gearHint'));
  for (const a of document.querySelectorAll('[data-db]')) a.href = poe2db(a.dataset.db);
  $('language').onchange = (e) => {
    try {
      // The page reloads in the new language with the same search open.
      sessionStorage.setItem(
        'atlas.return',
        JSON.stringify({
          buildMode,
          scope,
          onlyFav,
          q: $('query').value,
          weapon: $('weapon').value,
          classes: [...pickedClasses],
          only: $('onlyWeapon').checked,
          links: $('withLinks').checked,
          withVideo: $('withVideo').checked,
          relatedOnly,
          current: current?.id,
          effects: [...activeEffects],
          every: matchEvery,
          sort: $('sort').value,
        }),
      );
    } catch {}
    switchLanguage(e.target.value);
  };
  if (uiLanguage === 'pt') {
    // Secondary skill mechanics use the same source lines in every language.
    english.details = await readResource('locales/en/details.json').catch(() => ({}));
    return;
  }
  const resource = async (loc, key) => {
    try {
      return await readResource('locales/' + loc + '/' + key + '.json');
    } catch {
      return {};
    }
  };
  async function loadPack(loc) {
    const [items, gems, details] = await Promise.all([
      loc === 'en' ? {} : resource(loc, 'items'),
      resource(loc, 'gems'),
      resource(loc, 'details'),
    ]);
    return { items, gems, details };
  }
  const [labels, words, en, local] = await Promise.all([
    readResource('locales/ui.json').catch(() => ({})),
    wordOrder.includes(uiLanguage) ? {} : resource(uiLanguage, 'ui'),
    loadPack('en'),
    uiLanguage === 'en' ? null : loadPack(uiLanguage),
  ]);
  fillDictionary(labels, words);
  english = en;
  pack = local || en;
  if (!localRead(storageKey, null)) build.name = localeText('Minha build');
  translateTree(document.body);
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const el = record.target,
          key = record.attributeName;
        const value = el.getAttribute(key);
        if (value && value !== translateLabel(value)) el.setAttribute(key, translateLabel(value));
      } else for (const node of record.addedNodes) if (node.isConnected) translateTree(node);
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: translatedAttrs,
  });
}
function restoreView() {
  let state;
  try {
    state = JSON.parse(sessionStorage.getItem('atlas.return'));
    sessionStorage.removeItem('atlas.return');
  } catch {}
  if (!state) return;
  if (state.buildMode) return goBuild();
  onlyFav = state.onlyFav;
  for (const key of state.effects || []) {
    if (key.startsWith('query:')) addCustomEffect(key.slice(6), key.slice(6));
    if (effectIndex.has(key)) activeEffects.add(key);
  }
  matchEvery = state.every ?? true;
  $('query').value = state.q;
  $('weapon').value = state.weapon;
  for (const k of state.classes || []) if (classNames[k]) pickedClasses.add(k);
  $('onlyWeapon').checked = state.only;
  $('withLinks').checked = state.links;
  $('withVideo').checked = !!state.withVideo;
  relatedOnly = byId.has(state.relatedOnly) ? state.relatedOnly : '';
  $('sort').value = state.sort;
  setKind(Object.hasOwn(labels, state.scope) ? state.scope : 'A');
  const old = byId.get(state.current);
  if (results.includes(old) && !small.matches) choose(old);
}
