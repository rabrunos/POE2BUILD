'use strict';

// catalog.js declares its own history(), so keep the browser API under another name.
const browserHistory = window.history;
// The app rewrites the address while it starts. Remember what the link asked for.
const linkedHash = location.hash;
// Preserve the shared, ordered script scope of the standalone Atlas.
let data;
const assetVersion = new URL(document.currentScript.src).search;
const appScripts = [
  'i18n',
  'pob-reader',
  'changes',
  'crafting',
  'catalog',
  'weapon-sets',
  'loadouts',
  'build',
  'codec',
  'build-code',
  'damage',
  'combat',
  'actors',
  'combat-ui',
  'equipment',
  'item-card',
  'hints',
  'prices',
  'skill-stats',
  'damage-ui',
  'planner',
  'synergies',
  'interactions',
  'effects',
  'videos',
  'passives',
  'effect-grammar',
  'skill-effects',
  'passive-effects',
  'named-build',
  'tree',
  'inventory',
  'gem-card',
  'gear-hint',
  'item-text',
  'pob-import',
  'unique-extras',
  'forge',
  'rune-sockets',
  'crafting-ui',
  'updates',
  'one-screen',
  'share',
];
const artRequests = new Map();

async function readResource(path) {
  const response = await fetch(path, { credentials: 'same-origin' });
  if (!response.ok) throw new Error(path + ' · HTTP ' + response.status);
  return response.json();
}

async function readCatalog() {
  const { resources, gemOrder, ...meta } = await readResource('data/catalog.json');
  let current = 0;
  const indicator = document.getElementById('progress');
  indicator.max = Object.values(resources).flat().length;
  await Promise.all(
    Object.entries(resources).map(async ([key, paths]) => {
      const chunks = await Promise.all(
        paths.map(async (path) => {
          const value = await readResource(path);
          indicator.value = ++current;
          return value;
        }),
      );
      meta[key] = Array.isArray(chunks[0]) ? chunks.flat() : Object.assign({}, ...chunks);
    }),
  );
  const indexed = new Map(meta.gems.map((g) => [g.id, g]));
  meta.gems = gemOrder.map((id) => indexed.get(id));
  if (meta.gems.some((g) => !g) || !meta.items.length || !meta.raw.length)
    throw new Error('Catálogo incompleto');
  return meta;
}

// Each image pack is read once, only when a picture approaches the viewport.
const artwork = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const img = entry.target;
      if (!img.isConnected || entry.isIntersecting) artwork.unobserve(img);
      if (!img.isConnected || !entry.isIntersecting) continue;
      const key = img.dataset.picture,
        path = data.art[key];
      if (!artRequests.has(path)) artRequests.set(path, readResource(path));
      artRequests
        .get(path)
        .then((pack) => {
          if (img.isConnected && pack[key]) img.src = pack[key];
        })
        .catch(() => {
          artRequests.delete(path);
          if (img.isConnected) img.remove();
        });
    }
  },
  { rootMargin: '180px' },
);

function observeArtwork(element) {
  for (const img of element.querySelectorAll('img[data-picture]:not([src])')) artwork.observe(img);
}

// Detach observers for rows discarded by a search or a change of tab.
const removedArt = new MutationObserver((records) => {
  for (const record of records)
    for (const el of record.removedNodes) {
      if (el.nodeType !== 1 || el.isConnected) continue;
      if (el.matches('img[data-picture]')) artwork.unobserve(el);
      for (const img of el.querySelectorAll('img[data-picture]')) artwork.unobserve(img);
    }
});
function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = false;
    script.src = './src/' + name + '.js' + assetVersion;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Falha ao carregar ' + name));
    document.head.append(script);
  });
}
async function startAtlas() {
  try {
    data = await readCatalog();
    document.getElementById('loadState').textContent = 'Organizando itens e habilidades…';
    await Promise.all(appScripts.map(loadScript));
    removedArt.observe(document.body, { subtree: true, childList: true });
    await Promise.all([setupLanguage(), setupTutorials()]);
    if (usesCrafting(saved)) await loadCrafting().catch(() => {});
    if (build.passives?.ids?.length) await loadPassives(treeOf(build.passives)).catch(() => {});
    setupCredits();
    const init = boot();
    document.body.removeAttribute('aria-busy');
    document.getElementById('loading').remove();
    loadPrices();
    await init;
    restoreView();
    await openLinked(linkedHash);
  } catch (error) {
    console.error(error);
    const feedback = document.getElementById('loadState');
    if (!feedback) return;
    feedback.textContent = 'Não foi possível carregar o catálogo. Confira a conexão e tente de novo.';
    document.getElementById('progress').hidden = true;
    const retry = document.getElementById('retry');
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
}
startAtlas();
