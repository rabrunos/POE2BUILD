'use strict';
// The app release and the Path of Building data release have independent versions.
const atlasVersion = '3.12.1';
const buildLabels = [
  'Criado por|Created by|Creado por|Créé par|Erstellt von',
  'Arquivo de origem|Source file|Archivo de origen|Fichier source|Quelldatei',
  'Sem versão|Unversioned|Sin versión|Sans version|Ohne Version',
  'Versão anterior|Older version|Versión anterior|Version antérieure|Ältere Version',
  'Versão mais nova|Newer version|Versión posterior|Version plus récente|Neuere Version',
  'Versão atual|Current version|Versión actual|Version actuelle|Aktuelle Version',
];
function setupCredits() {
  $('creditLabel').textContent = wording(buildLabels[0]);
  $('aboutVersion').textContent = 'v' + atlasVersion;
}
function exportMetadata() {
  return { buildVersion: atlasVersion, exportedAt: new Date().toISOString(), version: data.version };
}
function importOrigin({ buildVersion, exportedAt, source }) {
  const validVersion = typeof buildVersion === 'string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(buildVersion);
  const date = typeof exportedAt === 'string' && exportedAt.length <= 30 ? new Date(exportedAt) : null;
  return {
    buildVersion: validVersion ? buildVersion : null,
    exportedAt: date && Number.isFinite(date.getTime()) ? date.toISOString() : null,
    ...(source === 'pob' ? { source } : {}),
  };
}
function originLabel(origin) {
  if (!origin) return '';
  if (origin.source === 'pob') return 'Path of Building';
  const { buildVersion: v, exportedAt: date } = importOrigin(origin);
  const [, source, unknown, older, newer, currentVersion] = buildLabels.map(wording);
  const status = !v
    ? unknown
    : later(atlasVersion, v)
      ? older
      : later(v, atlasVersion)
        ? newer
        : currentVersion;
  const dateLabel = date && new Date(date).toLocaleDateString(uiTag);
  return [source, v && 'v' + v, status, dateLabel].filter(Boolean).join(' · ');
}
const storageKey = 'poe2-montador-2';
// A build keeps its number in files, codes and links, so an import can find the one it came from.
const newPlanId = () => Math.random().toString(36).slice(2, 12).padEnd(10, '0');
const emptyPlan = (name = localeText('Minha build')) => ({
  uid: newPlanId(),
  name,
  gear: {},
  gems: [],
  supports: {},
  notes: '',
});
let saved = localRead(storageKey, null);
if (!saved?.list?.length) saved = { list: [emptyPlan()], index: 0 };
for (const plan of saved.list) plan.uid ??= newPlanId();
let build = saved.list[saved.index] || saved.list[0];
const slots = {
  main: 'Mão principal',
  off: 'Mão secundária',
  helm: 'Elmo',
  body: 'Peitoral',
  gloves: 'Luvas',
  boots: 'Botas',
  neck: 'Amuleto',
  belt: 'Cinto',
  ring1: 'Anel 1',
  ring2: 'Anel 2',
  life: 'Frasco de vida',
  mana: 'Frasco de mana',
  charm1: 'Patuá 1',
  charm2: 'Patuá 2',
  charm3: 'Patuá 3',
  jewel1: 'Joia 1',
  jewel2: 'Joia 2',
  jewel3: 'Joia 3',
  // The ones after the third show up when the first ones are in use.
  ...Object.fromEntries([4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => ['jewel' + n, 'Joia ' + n])),
  other: 'Extra',
};
function slotName(k) {
  return slots[k] || 'Extra';
}
function two(x) {
  return (
    !!x && (/Duas Mãos/.test(x.t) || ['Cajados', 'Bastões', 'Arcos', 'Bestas', 'Talismãs', 'Armadilhas'].includes(x.t))
  );
}
// Two passives change what the hands can hold.
function holdRules(p = build) {
  const ids = p.passives?.ids;
  if (!ids?.length || typeof passiveData === 'undefined' || !passiveData) return {};
  const names = new Set(ids.map((id) => passiveData.nodes.get(id)).map((n) => n && passiveText(n, p.passives).english));
  return { giant: names.has("Giant's Blood"), staffFocus: names.has('Instruments of Power') };
}
const giantWeapon = (x) => /^(?:Maças|Espadas|Machados) de Duas Mãos$/.test(x?.t);
function slotsFor(x, p = build) {
  if (giantWeapon(x) && holdRules(p).giant) return ['main', 'off'];
  let t = x.t;
  return (
    {
      Anéis: ['ring1', 'ring2'],
      Amuletos: ['neck'],
      Cintos: ['belt'],
      Elmos: ['helm'],
      Peitorais: ['body'],
      Luvas: ['gloves'],
      Botas: ['boots'],
      Patuás: ['charm1', 'charm2', 'charm3'],
      Joias: Object.keys(slots).filter((slot) => slot.startsWith('jewel')),
      'Frascos de Vida': ['life'],
      'Frascos de Mana': ['mana'],
    }[t] ||
    (/Escudos|Tarjas|Broquéis|Aljavas|Focos/.test(t)
      ? ['off']
      : x.c === 'Armas' || two(x)
        ? two(x)
          ? ['main']
          : ['main', 'off']
        : ['other'])
  );
}
function conflict(x, slot, gear = build.gear, p = build) {
  const a = slot === 'main' ? x : byId.get(gear.main),
    b = slot === 'off' ? x : byId.get(gear.off);
  return (
    (slot === 'main' || slot === 'off') &&
    a &&
    b &&
    ((two(a) && !(a.t === 'Arcos' && b.t === 'Aljavas')) || two(b) || (b.t === 'Aljavas' && a.t !== 'Arcos')) &&
    !(giantWeapon(a) && b.t !== 'Aljavas' && (!two(b) || giantWeapon(b)) && holdRules(p).giant) &&
    !(a.t === 'Cajados' && b.t === 'Focos' && holdRules(p).staffFocus)
  );
}
function nativeSkills(all = false) {
  let h = new Map();
  const ids = all
    ? [
        ...new Set([
          ...Object.entries(build.gear)
            .filter(([s]) => s !== 'main' && s !== 'off')
            .map(([, id]) => id),
          ...[1, 2].flatMap((n) => Object.values(handsFor(build, n))).filter(Boolean),
        ]),
      ]
    : Object.values(build.gear);
  for (let id of ids) {
    const x = byId.get(id);
    if (!x) continue;
    for (let k of x.keys) {
      const key = idOf(k),
        old = h.get(key) || { lev: 0, names: [] };
      old.lev = Math.max(old.lev, x.s[k]);
      old.names.push(x.n);
      h.set(key, old);
    }
  }
  return h;
}
function allBuildIDs() {
  return new Set([...allGearIDs(build), ...liveSkills(build), ...Object.values(build.supports).flat()]);
}
// Keep socket positions separate from the dense support list used by the calculator.
function socketLayout(links, previous) {
  const slots = Array(5).fill(null);
  if (Array.isArray(previous))
    previous.slice(0, 5).forEach((id, i) => {
      if (links.includes(id) && !slots.includes(id)) slots[i] = id;
    });
  for (const id of links) if (!slots.includes(id)) slots[slots.indexOf(null)] = id;
  return slots;
}
function socketsFor(id) {
  return socketLayout(build.supports[id] || [], build.socketPositions?.[id]);
}
function savePlan() {
  hideGearHint();
  syncTree();
  const live = liveSkills(build);
  build.skillOrder = orderedSkills(build, live);
  if (build.weaponSets)
    for (const id of Object.keys(build.weaponSets.skills))
      if (!build.gems.includes(id)) delete build.weaponSets.skills[id];
  for (let k of Object.keys(build.supports)) if (!live.has(k)) delete build.supports[k];
  build.socketPositions = Object.fromEntries(Object.keys(build.supports).map((id) => [id, socketsFor(id)]));
  if (!saveLocal(storageKey, saved)) say('Armazenamento indisponível. Exporte sua build para preservá-la.');
  nav();
  if (!buildMode) renderRack();
  if (buildMode) drawBuild();
  if (!buildMode || shelfOpen()) refreshList();
}
// Draw the same rows again, with the marks of what is in the build.
function refreshList() {
  const top = $('list').scrollTop;
  if ($('inBuild').checked) return render(true);
  allBuildSet = allBuildIDs();
  const n = rendered;
  $('list').innerHTML = '';
  rendered = 0;
  do {
    addRows();
  } while (rendered < n && rendered < visibleRows.length);
  $('list').scrollTop = top;
  detail();
}
function compatible(g, s) {
  return (
    g &&
    s &&
    s.kind === 'S' &&
    (g.target.has(s.u) || g.alt?.some((a) => a.allow.includes(s.u)) || (!g.target.size && !g.excluded))
  );
}
// The jewel places in use and the next empty one.
function jewelPlaces(gear = build.gear) {
  const all = Object.keys(slots).filter((slot) => slot.startsWith('jewel'));
  const empty = all.find((slot) => !gear[slot]);
  const planned = loadView() === 'now' ? build.loadouts.other.gear : {};
  return all.filter((slot, i) => i < 3 || gear[slot] || slot === empty || planned[slot]);
}
function slotPicker(x) {
  const sl = x.t === 'Joias' ? jewelPlaces() : slotsFor(x);
  if (filterSlot && sl.includes(filterSlot) && !build.gear[filterSlot] && !conflict(x, filterSlot))
    return equip(x, filterSlot);
  if (sl.length === 1 && !build.gear[sl[0]] && !conflict(x, sl[0])) return equip(x, sl[0]);
  showGeneral(
    'Equipar ' + x.n,
    '<p>Escolha a posição. Ao trocar a peça, os suportes de habilidades que saírem da build também serão retirados.</p>' +
      sl
        .map((s) => {
          const other = s === 'main' ? 'off' : 'main';
          return (
            '<button class="pick" data-equip="' +
            attr(x.id) +
            '" data-slot="' +
            s +
            '"><b>' +
            slotName(s) +
            '</b><span>' +
            esc(build.gear[s] ? 'Trocar ' + byId.get(build.gear[s]).n : 'Livre') +
            (conflict(x, s) ? '<br>Retira ' + esc(byId.get(build.gear[other]).n) : '') +
            '</span>' +
            icon('chevron-right') +
            '</button>'
          );
        })
        .join(''),
  );
}
function equip(x, s) {
  if (!slotsFor(x).includes(s)) return;
  const snapshot = gearSnapshot();
  if (conflict(x, s)) delete build.gear[s === 'main' ? 'off' : 'main'];
  build.gear[s] = x.id;
  $('general').close();
  savePlan();
  gearNotice(x.n + ' · ' + slotName(s), snapshot);
  if ($('sheetModal').open) sheet(x, 0, 0, false);
}
function orderedSkills(p, live = liveSkills(p)) {
  return [...new Set([...(p.skillOrder || []).filter((id) => live.has(id)), ...live])];
}
const skillListBuild = () =>
  orderedSkills(build)
    .map((id) => byId.get(id))
    // Skills of an item that only the other equipment has stay out of view.
    .filter((g) => g && (g.kind !== 'H' || !build.loadouts || grantSets(g, build).length));
function connect(s) {
  const targets = skillListBuild();
  if (!targets.length)
    return showGeneral(
      'Vincular suporte',
      '<p>Adicione uma gema de habilidade ou equipe um item com habilidade. Depois escolha qual vai receber o suporte.</p><button class="primary" data-links="' +
        attr(s.id) +
        '">Ver habilidades compatíveis</button>',
    );
  const ok = targets.filter((g) => compatible(g, s));
  if (!ok.length)
    return showGeneral(
      'Vincular suporte',
      '<p>Nenhuma habilidade da build está na lista de compatibilidade deste suporte.</p><button class="primary" data-links="' +
        attr(s.id) +
        '">Ver compatíveis</button>',
    );
  showGeneral(
    'Vincular ' + s.n,
    '<p>Escolha qual habilidade recebe o suporte. A lista combina os vínculos do PoE2DB e as restrições de tipo disponíveis no PoB.</p>' +
      ok
        .map((g) => {
          const ls = build.supports[g.id] || [],
            has = ls.includes(s.id),
            disabled = canLink(g, s);
          return (
            '<button class="pick" data-targetskill="' +
            attr(g.id) +
            '" data-sup="' +
            attr(s.id) +
            '" ' +
            (disabled ? 'disabled' : '') +
            '><span class="tiny">' +
            pic(g) +
            '</span><b>' +
            esc(g.n) +
            '</b><small>' +
            (has
              ? 'Retirar'
              : disabled
                ? esc(disabled)
                : g.target.size
                  ? 'Vincular · ' + ls.length + '/5'
                  : 'Compatibilidade não verificada') +
            '</small>' +
            icon(has ? 'minus' : 'plus') +
            '</button>'
          );
        })
        .join(''),
  );
}
function linkSupport(a, b, index) {
  let ar = (build.supports[a] ??= []);
  if (ar.includes(b)) ar.splice(ar.indexOf(b), 1);
  else if (!canLink(byId.get(a), byId.get(b))) {
    const slots = socketsFor(a);
    if (Number.isInteger(index) && slots[index] === null) {
      slots[index] = b;
      (build.socketPositions ??= {})[a] = slots;
    }
    ar.push(b);
  } else return;
  $('general').close();
  savePlan();
  say('Vínculos de ' + byId.get(a).n + ' atualizados');
}
function addToPlan(x) {
  if (x.kind === 'I') return slotPicker(x);
  if (x.kind === 'S') return connect(x);
  if (x.kind === 'G') {
    if (build.gems.includes(x.id)) return goBuild();
    build.gems.push(x.id);
    savePlan();
    say(x.n + ' adicionada à build');
    if ($('sheetModal').open) sheet(x, 0, 0, false);
  }
}
function skillPlan(x, granted) {
  const source = granted
    ? '<small class="skillSource">' +
      (granted.lev ? localeText('Nv.') + ' ' + granted.lev + ' · ' : '') +
      esc(granted.names.join(', ')) +
      '</small>'
    : '';
  return (
    '<div class="buildskill">' +
    rackSkill(x, granted) +
    source +
    withSkillView(x, () => planStats(x)) +
    '</div>'
  );
}
function drawBuild() {
  const h = nativeSkills(true),
    g = build.gear;
  const skills = skillListBuild(),
    supports = Object.values(build.supports).flat().length;
  const slotHTML = inventoryHTML(false);
  $('plan').innerHTML =
    '<div class="planhead"><div><label for="whichBuild" class="sub">Build atual</label><div class="flex"><select id="whichBuild">' +
    saved.list
      .map(
        (x, j) =>
          '<option value="' +
          j +
          '" ' +
          (j === saved.index ? 'selected' : '') +
          '>' +
          esc(x.name) +
          '</option>',
      )
      .join('') +
    '</select><button class="quiet" title="Renomear" data-name>' +
    icon('edit') +
    '</button></div>' +
    (build.importedFrom
      ? '<small class="importOrigin" translate="no">' + esc(originLabel(build.importedFrom)) + '</small>'
      : '') +
    '</div><div class="planbuttons"><button class="primary" data-new>' +
    icon('plus') +
    'Nova build</button><button class="secondary" data-ai translate="no">' +
    icon('sparkles') +
    esc(aiText('title')) +
    '</button>' +
    treeButton(build.passives) +
    '<button class="secondary" data-sharebuild>' +
    icon('share') +
    'Compartilhar</button><button class="secondary" data-export>' +
    icon('download') +
    'Exportar</button><button class="secondary" data-pob title="Levar ao Path of Building">PoB · XML</button><button class="secondary" data-import>' +
    icon('upload') +
    'Importar</button><button class="quiet" data-delete title="Excluir build">' +
    icon('trash') +
    '</button></div></div>' +
    '<div class="planbody"><section class="box"><div class="flex"><h2>Equipamentos</h2><small>' +
    qty(Object.keys(g).length, 'selecionado', 'selecionados') +
    '</small></div><div class="fullInventory">' +
    slotHTML +
    '</div></section>' +
    '<section class="box"><div class="flex"><h2>Habilidades e suportes</h2><button class="link" data-pickgem>' +
    icon('plus') +
    'Adicionar gema</button></div><p class="note">' +
    qty(h.size, 'habilidade de item', 'habilidades de itens') +
    ' · ' +
    qty(build.gems.length, 'gema ativa', 'gemas ativas') +
    ' · ' +
    qty(supports, 'suporte', 'suportes') +
    '</p>' +
    (skills.length
      ? skills.map((x) => skillPlan(x, h.get(x.id))).join('')
      : empty(
          'Escolha uma habilidade',
          'Equipe um item ou adicione uma gema. Seus vínculos de suporte aparecerão aqui.',
          '<button class="secondary" data-pickgem>Adicionar gema</button>',
        )) +
    '<label class="sub" for="notes">Anotações</label><textarea id="notes" placeholder="Classe, ascensão, estratégia, passivas…">' +
    esc(build.notes) +
    '</textarea><p class="note">Planejamento de equipamento e vínculos. Valores parciais. Confira requisitos e efeitos condicionais no jogo. Exporte a build para usá-la em outro navegador.</p></section></div>';
  const body = $('plan').querySelector('.planbody');
  body.insertAdjacentHTML('beforebegin', loadBar() + gearHTML());
  body.insertAdjacentHTML('beforeend', treeCard());
  hydrate($('plan'));
  drawTreeCard();
  $('whichBuild').onchange = (e) => {
    saved.index = +e.target.value;
    build = saved.list[saved.index];
    savePlan();
  };
  $('notes').oninput = (e) => {
    build.notes = e.target.value;
    saveLocal(storageKey, saved);
  };
  nav();
}
function goBuild() {
  hideGearHint();
  closeAll();
  const favorites = onlyFav;
  onlyFav = false;
  showView('plan');
  syncTree();
  drawBuild();
  if (favorites) render();
}
function renamePlan(isNew) {
  showGeneral(
    isNew ? 'Criar build' : 'Renomear build',
    '<form id="planForm"><label class="search"><input id="planName" maxlength="80" required placeholder="Nome da build" value="' +
      (isNew ? '' : esc(build.name)) +
      '"></label><button class="primary wide">Salvar</button></form>',
  );
  $('planName').focus();
  $('planForm').onsubmit = (e) => {
    e.preventDefault();
    const val = $('planName').value.trim();
    if (!val) return;
    if (isNew) {
      build = emptyPlan(val);
      saved.index = saved.list.push(build) - 1;
    } else build.name = val;
    $('general').close();
    savePlan();
  };
}
function downloadBlob(file, content, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3200);
}
function buildFile() {
  const { importedFrom, ...plan } = plannedFirst(build);
  const names = Object.fromEntries([...allBuildIDs()].map((k) => [k, byId.get(k)?.e]));
  return {
    format: plan.weaponSets || plan.passives?.sets ? 'atlas-poe2-build-2' : 'atlas-poe2-build-1',
    ...exportMetadata(),
    plan,
    names,
  };
}
function exportBuild() {
  downloadBlob(
    'PoE2-' + build.name.replace(/[^a-z0-9À-ÿ-]+/gi, '-') + '-v' + atlasVersion + '.json',
    JSON.stringify(buildFile(), null, 2),
  );
}
// Files, codes and links all pass through these checks.
async function readPlan(imp) {
  const v = imp.plan;
  if (usesCrafting(v)) await loadCrafting();
  // The tree can let a hand hold more.
  if (v.passives?.ids?.length && v.gear?.off) await loadPassives(treeOf(v.passives)).catch(() => {});
  if (
    !['atlas-poe2-build-1', 'atlas-poe2-build-2'].includes(imp.format) ||
    !v.name ||
    typeof v.name !== 'string' ||
    typeof v.notes !== 'string' ||
    !Array.isArray(v.gems)
  )
    throw Error();
  const tmp = emptyPlan(v.name.slice(0, 80));
  tmp.uid = /^[\w-]{6,24}$/.test(v.uid) ? v.uid : undefined;
  tmp.importedFrom = importOrigin(imp);
  tmp.notes = v.notes.slice(0, 50000);
  for (const [slot, id] of Object.entries(v.gear)) {
    let x = byId.get(id);
    if (!Object.hasOwn(slots, slot) || x?.kind !== 'I' || !slotsFor(x, v).includes(slot)) throw Error();
    tmp.gear[slot] = id;
  }
  for (const k of v.gems) {
    if (byId.get(k)?.kind !== 'G') throw Error();
    if (!tmp.gems.includes(k)) tmp.gems.push(k);
  }
  if (v.weaponSets) readSets(tmp, v.weaponSets, v);
  if (imp.format === 'atlas-poe2-build-2' && !v.weaponSets && !v.passives?.sets)
    throw Error('Missing set data');
  const live = liveSkills(tmp);
  if (Array.isArray(v.skillOrder)) tmp.skillOrder = orderedSkills(v, live);
  for (const [k, ar] of Object.entries(v.supports)) {
    if (!live.has(k) || !Array.isArray(ar) || ar.length > 5 || ar.some((id) => byId.get(id)?.kind !== 'S'))
      throw Error();
    tmp.supports[k] = [...new Set(ar)];
    (tmp.socketPositions ??= {})[k] = socketLayout(tmp.supports[k], v.socketPositions?.[k]);
  }
  importSettings(tmp, v, live);
  const loadouts = readLoadouts(v.loadouts, v);
  if (loadouts) tmp.loadouts = loadouts;
  if (v.passives) {
    await loadPassives(treeOf(v.passives));
    tmp.passives = checkedPassives(v.passives);
    if (!tmp.passives || tmp.passives.ids.length !== v.passives.ids?.length) throw Error();
    for (const [id, n] of Object.entries(v.passives.sets || {}))
      if (tmp.passives.sets?.[id] !== n) throw Error('Invalid passive binding');
  }
  return tmp;
}
// The build of the list that an import is a version of: by its number, or by its name when it has none.
function sameBuild(tmp) {
  const at = tmp.uid ? saved.list.findIndex((plan) => plan.uid === tmp.uid) : -1;
  if (at >= 0) return at;
  const named = (plan) => norm(plan.name) === norm(tmp.name);
  return named(build) ? saved.index : saved.list.findIndex(named);
}
function freeName(name) {
  const used = new Set(saved.list.map((plan) => plan.name));
  let next = name;
  for (let n = 2; used.has(next); n++) next = name.replace(/ \(\d+\)$/, '').slice(0, 74) + ' (' + n + ')';
  return next;
}
// Show again how to undo the last update, for when a window was covering it.
let updateNotice = null;
// Put an import in the place of a build. What the import does not bring stays as it was.
function updatePlan(at, tmp) {
  const old = saved.list[at],
    from = saved.index,
    view = loadView(old),
    mine = JSON.parse(JSON.stringify(plannedFirst(old)));
  const next = { ...tmp, uid: old.uid };
  // The name and notes written here stay, unless the import is a newer copy of this same build.
  if (tmp.uid !== old.uid) Object.assign(next, { name: old.name, notes: old.notes || tmp.notes });
  const keep = (...fields) => fields.forEach((field) => mine[field] !== undefined && (next[field] = mine[field]));
  if (!Object.keys(next.gear).length && !Object.keys(next.weaponSets?.other || {}).length)
    keep('gear', 'weaponSets', 'rolls', 'quality', 'extras');
  if (!next.gems.length && !Object.keys(next.supports).length) keep('gems', 'supports', 'skillOrder', 'socketPositions');
  for (const field of ['notes', 'passives', 'level', 'combat', 'tuning']) if (isEmpty(next[field])) keep(field);
  if (!next.loadouts && mine.loadouts) {
    if (currentSet(next) !== currentSet(mine)) swapHands(next, currentSet(mine));
    next.loadouts = mine.loadouts;
  }
  swapLoadout(next, view);
  const open = (plan, index) => {
    saved.list[at] = plan;
    saved.index = index;
    build = saved.list[index];
    clearPassiveMemo();
    savePlan();
  };
  open(next, at);
  updateNotice = () =>
    undoNotice(importWord('updated') + ' · ' + next.name, () => {
      if (saved.list[at] !== next) return;
      open(old, from);
      say(localeText('Alteração desfeita'));
    });
  updateNotice();
}
async function importPlan(readFile, where = '') {
  updateNotice = null;
  try {
    const tmp = await readPlan(await readFile());
    if (where === 'now') {
      takeAsCurrent(tmp);
      return true;
    }
    if (where === 'update') {
      updatePlan(saved.index, tmp);
      return true;
    }
    // Opening the same link twice selects the copy that is already here.
    const known = saved.list.findIndex((plan) => planKey(plan) === planKey(tmp));
    const older = known < 0 ? sameBuild(tmp) : -1;
    if (older >= 0) {
      const choice = await askImport(saved.list[older], tmp);
      if (!choice) return false;
      if (choice === 'update') {
        updatePlan(older, tmp);
        return true;
      }
      // Another copy is another build from now on.
      tmp.uid = undefined;
      tmp.name = freeName(tmp.name);
    }
    tmp.uid ??= newPlanId();
    saved.index = known < 0 ? saved.list.push(tmp) - 1 : known;
    build = saved.list[saved.index];
    savePlan();
    say(known < 0 ? 'Build importada como nova cópia' : 'Esta build já estava na sua lista');
    return true;
  } catch (error) {
    syncTree();
    say(error?.shown || 'Build inválida ou com registros ausentes nesta base. Suas builds foram preservadas.');
  }
}
// A file goes the same way as a pasted code: an export of this site or a build saved by Path of Building.
$('restore').onchange = async (e) => {
  const file = e.target.files[0];
  const text = file && file.size < 1200000 ? await file.text() : '';
  if (file && (await importText(text, $('codeWhere')?.value || '')) === true && $('general').open) $('general').close();
  e.target.value = '';
};
