'use strict';
// Short form of a build for codes and links. Decoding returns the same object as a JSON
// export, so both pass the same checks. Fields added to a plan later are kept as they are.
const shortFields = {
  gear: 'g',
  gems: 'a',
  supports: 's',
  skillOrder: 'o',
  socketPositions: 'p',
  weaponSets: 'w',
  rolls: 'r',
  quality: 'q',
  extras: 'e',
  loadouts: 'k',
  tuning: 'u',
  level: 'c',
  combat: 'f',
};
const longFields = Object.fromEntries(Object.entries(shortFields).map(([long, short]) => [short, long]));
// Four characters per entry. They come from the source name, not from the position in the
// catalog, so old links keep working when entries are added or reordered.
function shortId(x) {
  let hash = 0x811c9dc5;
  for (const c of x.kind + x.source) hash = Math.imul(hash ^ c.codePointAt(0), 0x01000193) >>> 0;
  return bytesToText([hash >>> 16, hash >>> 8, hash].map((n) => (n ^ (hash >>> 24)) & 255));
}
function shorten(value) {
  const id = (text) => (byId.has(text) ? shortId(byId.get(text)) : '');
  // Item roll keys look like helm.I:12.0.1
  const word = (text) =>
    text.replace(/^([a-z]+\d*\.)?([IGSH]:.+?)((?:\.\d+)*)$/, (all, slot = '', key, rest) =>
      id(key) ? slot + '~' + id(key) + rest : all,
    );
  if (typeof value === 'string') return word(value);
  if (Array.isArray(value))
    return value.every((v) => v === null || id(v))
      ? '*' + value.map((v) => (v === null ? '....' : id(v))).join('')
      : value.map(shorten);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [word(k), shorten(v)]));
}
function expander() {
  const ids = new Map(catalog.map((x) => [shortId(x), x.id]));
  const id = (text) => {
    if (!ids.has(text)) throw Error('Unknown entry');
    return ids.get(text);
  };
  const word = (text) => text.replace(/~([\w-]{4})/, (_, key) => id(key));
  return function expand(value) {
    if (typeof value === 'string')
      return value[0] === '*'
        ? (value.slice(1).match(/.{4}/g) || []).map((key) => (key === '....' ? null : id(key)))
        : word(value);
    if (Array.isArray(value)) return value.map(expand);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [word(k), expand(v)]));
  };
}

// Node numbers are sorted and stored as gaps. One digit per node holds its attribute and weapon set.
const nodeAttributes = ['', 'str', 'dex', 'int'];
function shortPassives({ cls, asc, ids, attributes = {}, sets = {}, release, tree = firstTree, ...rest }) {
  if (tree !== firstTree) rest.tree = tree;
  const nodes = [...ids].sort((a, b) => a - b);
  const bytes = [];
  nodes.forEach((id, i) => {
    let gap = id - (nodes[i - 1] || 0);
    for (; gap > 127; gap = Math.floor(gap / 128)) bytes.push((gap % 128) + 128);
    bytes.push(gap);
  });
  const marks = nodes
    .map((id) => (Math.max(0, nodeAttributes.indexOf(attributes[id])) + 4 * (sets[id] || 0)).toString(12))
    .join('')
    .replace(/0+$/, '');
  return [cls, asc || '', bytesToText(bytes), marks, ...(Object.keys(rest).length ? [rest] : [])];
}
function longPassives([cls, asc, text, marks, rest]) {
  const plan = { cls, asc, ids: [], attributes: {}, sets: {}, ...rest };
  let last = 0,
    gap = 0,
    scale = 1;
  for (const byte of textToBytes(text)) {
    gap += (byte & 127) * scale;
    scale *= 128;
    if (byte > 127) continue;
    plan.ids.push((last += gap));
    gap = 0;
    scale = 1;
  }
  plan.ids.forEach((id, i) => {
    const mark = parseInt(marks[i] || '0', 12);
    if (mark % 4) plan.attributes[id] = nodeAttributes[mark % 4];
    if (mark > 3) plan.sets[id] = Math.floor(mark / 4);
  });
  if (!Object.keys(plan.sets).length) delete plan.sets;
  return plan;
}

const isEmpty = (v) => v == null || v === '' || (typeof v === 'object' && !Object.keys(v).length);
function shortPlan(plan, withNotes = true) {
  const { name, notes, passives, importedFrom, ...rest } = plan;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Leave out what an import works out again by itself.
  if (same(rest.skillOrder, [...liveSkills(plan)])) delete rest.skillOrder;
  if (rest.socketPositions) {
    const moved = Object.entries(rest.socketPositions).filter(
      ([id, at]) => plan.supports[id]?.length && !same(at, socketLayout(plan.supports[id])),
    );
    rest.socketPositions = Object.fromEntries(moved);
  }
  rest.supports = Object.fromEntries(Object.entries(plan.supports).filter(([, ids]) => ids.length));
  const out = { n: name };
  for (const [key, value] of Object.entries(rest))
    if (!isEmpty(value)) out[shortFields[key] || key] = shorten(value);
  if (passives?.cls) out.t = shortPassives(passives);
  if (withNotes && notes) out.i = notes;
  return out;
}
const buildCode = (plan, withNotes, withNow) =>
  packCode({ b: 1, v: atlasVersion, d: data.version, ...shortPlan(plannedFirst(plan, withNow), withNotes) });
async function readBuildCode(code) {
  const { b, v, d, n, t, i, ...rest } = await unpackCode(code);
  if (b !== 1) throw Error('Not a build');
  const plan = { name: n, notes: i || '', gear: {}, gems: [], supports: {} };
  const expand = expander();
  for (const [key, value] of Object.entries(rest)) plan[longFields[key] || key] = expand(value);
  if (t) plan.passives = longPassives(t);
  const format = plan.weaponSets || plan.passives?.sets ? 'atlas-poe2-build-2' : 'atlas-poe2-build-1';
  return { format, buildVersion: v, version: d, plan };
}
// Compare builds by content, whatever the order or origin of their fields.
function planKey(plan) {
  const sorted = (v) =>
    Array.isArray(v)
      ? v.map(sorted)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, sorted(v[k])]),
          )
        : v;
  return JSON.stringify(sorted({ ...shortPlan(plannedFirst(plan)), uid: 0 }));
}

// The code sits after #, so it never leaves the browser.
const buildLink = (code) => new URL('./' + uiSlug + '/build/#' + code, document.baseURI).href;
const buildShare = (code) => ({
  title: build.name,
  text: build.name + ' · Path of Exile 2',
  url: buildLink(code),
});
// Some apps cut long messages. Discord stops at 2,000 characters.
const longLink = 1900;
async function shareBuild() {
  const share = buildShare(await buildCode(build));
  if (canShare() && share.url.length <= longLink) return shareLink(share);
  return exportPrompt();
}
async function exportPrompt(withNotes = true, withNow = true) {
  const code = await buildCode(build, withNotes, withNow);
  const share = buildShare(code);
  const long = share.url.length > longLink;
  showGeneral(
    localeText('Exportar') + ' · ' + build.name,
    '<div class="shareBox"><h3>Link</h3><p>Quem abrir o link recebe uma cópia pronta desta build.</p>' +
      shareControls(share) +
      '<p class="' +
      (long ? 'warn' : 'note') +
      '"><span translate="no">' +
      share.url.length.toLocaleString(uiTag) +
      '</span> <span>' +
      (long
        ? 'caracteres. Alguns aplicativos cortam mensagens acima de 2.000. Se isso acontecer, envie o arquivo.'
        : 'caracteres') +
      '</span></p>' +
      (build.notes
        ? '<label class="toggle"><input id="codeNotes" type="checkbox"' +
          (withNotes ? ' checked' : '') +
          '><span></span>Incluir anotações</label>'
        : '') +
      (loadCount('now')
        ? '<label class="toggle"><input id="codeNow" type="checkbox"' + (withNow ? ' checked' : '') + '><span></span>' + esc(loadText('include')) + '</label>'
        : '') +
      '<h3>Código</h3><p>Para colar em Importar, sem abrir link.</p><textarea id="buildCode" readonly translate="no" aria-label="Código" rows="3">' +
      esc(code) +
      '</textarea><button class="secondary" data-copycode>' +
      icon('copy') +
      'Copiar código</button><h3>Arquivo</h3><p>Cópia de segurança completa em JSON.</p><button class="secondary" data-savejson>' +
      icon('download') +
      'Baixar arquivo</button></div>',
  );
  const redraw = () => exportPrompt($('codeNotes')?.checked ?? true, $('codeNow')?.checked ?? true);
  for (const id of ['codeNotes', 'codeNow']) if ($(id)) $(id).onchange = redraw;
}
const importWords = {
  intro: [
    'Cole o link, o código ou o conteúdo do arquivo JSON. Também vale o código do Path of Building 2.',
    'Paste the link, the code or the contents of the JSON file. The code of Path of Building 2 works too.',
    'Pega el enlace, el código o el contenido del archivo JSON. También sirve el código de Path of Building 2.',
    'Colle le lien, le code ou le contenu du fichier JSON. Le code de Path of Building 2 marche aussi.',
    'Füge den Link, den Code oder den Inhalt der JSON-Datei ein. Auch der Code von Path of Building 2 geht.',
  ],
  input: ['Link, código ou JSON', 'Link, code or JSON', 'Enlace, código o JSON', 'Lien, code ou JSON', 'Link, Code oder JSON'],
  known: ['Você já tem esta build', 'You already have this build', 'Ya tienes esta build', 'Tu as déjà ce build', 'Diesen Build hast du schon'],
  mine: ['Na sua lista', 'In your list', 'En tu lista', 'Dans ta liste', 'In deiner Liste'],
  theirs: ['No que você importou', 'In what you imported', 'En lo que importaste', 'Dans ce que tu importes', 'Im Import'],
  update: ['Atualizar a que já tenho', 'Update the one I have', 'Actualizar la que tengo', 'Mettre à jour celui que j’ai', 'Vorhandenen aktualisieren'],
  another: ['Criar uma nova', 'Create a new one', 'Crear una nueva', 'En créer un nouveau', 'Neuen erstellen'],
  note: [
    'Atualizar troca só o que veio. Itens atuais, árvore e anotações ficam se não vierem. Dá para desfazer.',
    'Updating replaces only what came. Current items, tree and notes stay when they do not come. You can undo it.',
    'Actualizar cambia solo lo que vino. Los objetos actuales, el árbol y las notas se quedan si no vienen. Se puede deshacer.',
    'La mise à jour ne remplace que ce qui arrive. Objets actuels, arbre et notes restent s’ils n’arrivent pas. Tu peux annuler.',
    'Aktualisieren ersetzt nur, was mitkommt. Aktuelle Gegenstände, Baum und Notizen bleiben sonst. Du kannst es rückgängig machen.',
  ],
  updated: ['Build atualizada', 'Build updated', 'Build actualizada', 'Build mis à jour', 'Build aktualisiert'],
  open: ['Atualizar a build aberta', 'Update the open build', 'Actualizar la build abierta', 'Mettre à jour le build ouvert', 'Offenen Build aktualisieren'],
};
const importWord = (key) => wording(importWords[key]);
// Ask once when the list already has this build. Closing the window gives up.
function askImport(known, tmp) {
  const side = (title, plan) =>
    '<div><small>' + esc(title) + '</small><b translate="no">' + esc(plan.name) + '</b>' + [[localeText('Nível'), levelOf(plannedFirst(plan))], ...planCounts(plannedFirst(plan))].map(([label, n]) => '<span>' + esc(label) + ' <b>' + n + '</b></span>').join('') + '</div>';
  showGeneral(
    importWord('known'),
    '<div class="shareBox importChoice"><div class="importSides">' +
      side(importWord('mine'), known) +
      side(importWord('theirs'), tmp) +
      '</div><p class="note">' +
      esc(importWord('note')) +
      '</p><div class="shareActions"><button type="button" class="primary" data-import-as="update">' +
      esc(importWord('update')) +
      '</button><button type="button" class="secondary" data-import-as="new">' +
      esc(importWord('another')) +
      '</button></div></div>',
  );
  const dialog = $('general');
  return new Promise((resolve) => {
    let choice = null;
    dialog.addEventListener('close', () => resolve(choice), { once: true });
    for (const button of $('contentG').querySelectorAll('[data-import-as]'))
      button.onclick = () => {
        choice = button.dataset.importAs;
        dialog.close();
      };
  });
}
function importPrompt() {
  showGeneral(
    'Importar build',
    '<form class="shareBox" id="codeForm"><p>' +
      esc(importWord('intro')) +
      '</p>' +
      pobGuide() +
      '<textarea id="codeInput" rows="4" required spellcheck="false" autocomplete="off" aria-label="' +
      attr(importWord('input')) +
      '" placeholder="' +
      attr(importWord('input')) +
      '"></textarea>' +
      '<label class="statinput"><span>' +
      esc(loadText('where')) +
      '</span><select id="codeWhere" translate="no"><option value="">' +
      esc(loadText('newBuild')) +
      '</option><option value="update">' +
      esc(importWord('open') + ' · ' + build.name) +
      '</option><option value="now">' +
      esc(loadText('nowOf') + ' · ' + build.name) +
      '</option></select></label>' +
      '<div class="shareActions"><button class="primary">Importar</button><button type="button" class="secondary" data-pickfile>' +
      icon('upload') +
      'Escolher arquivo</button></div></form>',
  );
  if (!small.matches) $('codeInput').focus();
  $('codeForm').onsubmit = async (e) => {
    e.preventDefault();
    const button = e.target.querySelector('.primary');
    button.disabled = true;
    const done = await importText($('codeInput').value, $('codeWhere').value);
    button.disabled = false;
    // The report of a Path of Building code takes the place of this window.
    if (done === true) $('general').close();
  };
}
// Accepts a link, the surrounding message, a bare code or the text of a JSON export.
async function importText(text, where = '') {
  const source = text.trim();
  let pob;
  const done = await importPlan(async () => {
    // The text may come with words around it, or inside the marks of a chat.
    if (/"(?:plan|format)"\s*:/.test(source)) return JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1));
    const xml = await findPob(source);
    if (xml) return (pob = await readPobBuild(xml)).file;
    const named = source.match(/(?:^|#)plan[?&]\S+/)?.[0];
    if (named) return (await readNamedBuild(named)).file;
    const code = source.match(/#(?:build=)?([zj][\w-]+)/)?.[1] || source.replace(/\s+/g, '');
    return readBuildCode(code);
  }, where);
  if (!done || !pob) return done;
  if (view !== 'plan') goBuild();
  pobReport(pob, where);
  return 'report';
}
async function openBuildLink(code) {
  if (await importText(code)) goBuild();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-copycode]')) copyText($('buildCode').value, 'Código copiado');
});
