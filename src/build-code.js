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
  return JSON.stringify(sorted(shortPlan(plannedFirst(plan))));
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
function importPrompt() {
  showGeneral(
    'Importar build',
    '<form class="shareBox" id="codeForm"><p>Cole o link ou o código que você recebeu. A build entra como uma nova cópia.</p><p class="note">' +
      esc(pobText('how')) +
      '</p>' +
      '<textarea id="codeInput" rows="4" required spellcheck="false" autocomplete="off" aria-label="Link ou código" placeholder="Link ou código"></textarea>' +
      '<label class="statinput"><span>' +
      esc(loadText('where')) +
      '</span><select id="codeWhere" translate="no"><option value="">' +
      esc(loadText('newBuild')) +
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
    if (source[0] === '{') return JSON.parse(source);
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
