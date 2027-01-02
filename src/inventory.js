'use strict';
// Inventory coordinates share one scale in the sidebar and on the full build page.
const equipmentLayout = {
  main: [9, 36, 73, 150],
  helm: [144, 5, 72, 69],
  off: [278, 36, 73, 150],
  neck: [225, 35, 43, 43],
  ring1: [91, 119, 39, 39],
  body: [139, 84, 82, 105],
  ring2: [230, 119, 39, 39],
  gloves: [9, 197, 74, 74],
  belt: [113, 200, 134, 45],
  boots: [277, 197, 74, 74],
  charm1: [116, 253, 38, 38],
  charm2: [161, 253, 38, 38],
  charm3: [206, 253, 38, 38],
  life: [22, 281, 47, 64],
  jewel1: [92, 304, 38, 38],
  jewel2: [138, 304, 38, 38],
  jewel3: [184, 304, 38, 38],
  other: [230, 304, 38, 38],
  mana: [291, 281, 47, 64],
};
const slotShapes = {
  helm: 'M7 35V20Q7 7 24 5Q41 7 41 20V35L30 42L29 29L37 23L27 25L24 38L21 25L11 23L19 29L18 42Z M24 5V21 M7 19L17 16L24 20L31 16L41 19 M16 9L19 15M32 9L29 15',
  body: 'M17 5Q24 16 31 5L42 10L46 18L36 21L34 32L37 40L24 45L11 40L14 32L12 21L2 18L6 10Z M16 6L12 21L24 25L36 21L32 6M14 28L24 32L34 28M14 34L24 38L34 34M24 12V25M7 12L13 14M35 14L41 12',
  main: 'M24 2L29 10L27 32H21L19 10Z M24 9V30M13 28L18 32H30L35 28L34 34L27 36H21L14 34Z M22 36V42H26V36M21 44L24 46L27 44',
  off: 'M24 3Q34 9 42 9V22Q41 35 24 45Q7 35 6 22V9Q14 9 24 3Z M24 9L36 14V22Q35 30 24 38Q13 30 12 22V14Z M24 10V38M12 17L24 22L36 17',
  ring: 'M14 18L9 10L16 4H32L39 10L34 18L24 24Z M9 10H39M16 4L24 24L32 4M12 16A16 16 0 1 0 36 16M16 21A10 10 0 1 0 32 21',
  neck: 'M5 5Q10 21 24 22Q38 21 43 5M10 17L7 22M38 17L41 22M24 22L35 31L24 45L13 31Z M24 27L29 32L24 38L19 32Z M17 21L14 25M31 21L34 25',
  gloves:
    'M12 29L6 17L10 14L17 21L12 7L17 5L23 18L21 4H26L29 18L30 6L35 7L34 21L39 14L43 17L38 28L35 32L36 41L17 45L16 35Z M12 29L26 25L38 28M16 35L35 32M19 39L33 36',
  boots:
    'M15 5L37 8L33 30L40 36V42H6L5 37L15 31L20 22Z M16 12L36 15M19 19L35 22M15 31L21 36L33 30M6 37L22 38H40',
  belt: 'M2 16L16 18V30L2 28Z M46 16L32 18V30L46 28Z M24 12L32 18V30L24 36L16 30V18Z M24 19L28 24L24 29L20 24Z M7 22H10M38 22H41',
  life: 'M18 5H30V10H18ZM20 10V17C20 20 10 24 10 32A14 12 0 1 0 38 32C38 24 28 20 28 17V10M12 29Q19 26 24 29T36 29M18 35H30M24 30V40',
  mana: 'M17 5H31V10H17ZM20 10V17L10 30L16 43H32L38 30L28 17V10M10 30H38M22 30L24 43L26 30',
  charm: 'M19 9A5 5 0 1 1 29 9A5 5 0 1 1 19 9M24 14L36 22L33 35L24 44L15 35L12 22Z M24 20L29 28L24 35L19 28Z',
  jewel: 'M24 4L40 15V32L24 44L8 32V15Z M24 4L32 24L24 44L16 24Z M8 15L16 24L8 32M40 15L32 24L40 32',
  other: 'M9 24H39M24 9V39',
};
function slotIcon(slot) {
  const name = slot.replace(/\d+$/, '');
  return (
    '<svg viewBox="0 0 48 48" aria-hidden="true" class="ghost ' +
    name +
    '" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    slotShapes[name] +
    '"/></svg>'
  );
}
function dragMarkup(x) {
  return x.kind === 'H' ? '' : 'draggable="true" data-drag="' + attr(x.id) + '"';
}
function compactSpirit(t, b) {
  const label = localeText('Espírito') + ' ' + localeText('livre');
  const info = [
    label + ' · ' + fmtNum(b.free),
    fmtNum(b.used) + ' ' + localeText('reservado') + ' · ' + fmtNum(t.spirit) + ' ' + localeText('total'),
    b.unknown ? b.unknown + ' ' + localeText('sem valor') : '',
    localeText('Atributos'),
  ]
    .filter(Boolean)
    .join('\n');
  const reserved = bound((100 * b.used) / (t.spirit || 1), 0, 100);
  return `<button class="budgetButton${b.free < 0 ? ' short' : ''}" data-gear
    title="${attr(info)}" aria-label="${attr(info)}">
    <span>${esc(label)}</span><strong>${fmtNum(b.free)}${b.unknown ? ' ?' : ''}</strong>
    <span class="gauge"><span style="width:${reserved}%"></span></span>
  </button>`;
}
function inventoryHTML(compact, meter = '') {
  const count = Object.keys(build.gear).length;
  const pocket = (slot, pos = '') => {
      const item = byId.get(build.gear[slot]),
        title = localeText(slotName(slot));
      // The current equipment shows what is still missing from the plan.
      const wanted = !item && loadView() === 'now' && byId.get(build.loadouts.other.gear[slot]);
      const owned = item && loadView() === 'plan' && loadCount('now') && ownedPiece(item.id);
      const label = title + (item ? ' · ' + item.n : wanted ? ' · ' + loadText('missing') + ' · ' + wanted.n : '') + (owned ? ' · ' + loadText('had') : '');
      return (
        '<div class="socketBox ' +
        slot +
        (item ? ' occupied ' + rarityClass(item) : wanted ? ' wanted' : '') +
        (pos && '" style="' + pos) +
        '" data-pocket="' +
        slot +
        '">' +
        '<button class="pocket" aria-label="' +
        attr(label) +
        '" ' +
        (item ? dragMarkup(item) : '') +
        ' data-slotpick="' +
        slot +
        '" aria-haspopup="dialog"' +
        '>' +
        (item || wanted ? pic(item || wanted) : slotIcon(slot)) +
        '</button>' +
        (item ? socketRings(item, slot) : '') +
        (owned ? '<span class="ownedMark" aria-hidden="true">' + icon('check') + '</span>' : '') +
        (item
          ? '<div class="gearActions"><button data-slotpick="' +
            slot +
            '" aria-label="' +
            attr(localeText('Trocar') + ' · ' + title) +
            '">' +
            icon('arrows-exchange') +
            '</button><button data-unequip="' +
            slot +
            '" aria-label="' +
            attr(localeText('Remover') + ' · ' + title) +
            '">' +
            icon('x') +
            '</button></div>'
          : '') +
        '</div>'
      );
    };
  const board = Object.entries(equipmentLayout)
    .map(([slot, [left, top, width, height]]) =>
      pocket(slot, `left:${left / 3.6}%;top:${top / 3.54}%;width:${width / 3.6}%;height:${height / 3.54}%`),
    )
    .join('');
  // Jewels beyond the third, and one more place when every other is taken.
  const shown = jewelPlaces().filter((slot) => !equipmentLayout[slot]);
  return (
    '<div class="loadout ' +
    (compact ? 'mini' : 'large') +
    '"><div class="board"><div class="sigil"></div>' +
    meter +
    handTabs('main') +
    handTabs('off') +
    exchangeButton('weapons', 'onBoard') +
    board +
    '</div>' +
    (shown.length ? '<div class="moreJewels">' + shown.map((slot) => pocket(slot)).join('') + '</div>' : '') +
    '</div>' +
    '<div class="gearLegend"><span>' +
    icon('sword') +
    ' ' +
    count +
    ' / ' +
    (Object.keys(equipmentLayout).length + shown.length) +
    '</span><span class="gearMessage">' +
    localeText('Clique ou arraste para equipar') +
    '</span></div>'
  );
}
function skillSockets(g, sidebar = false) {
  return socketsFor(g.id)
    .map((id, index) => {
      const s = byId.get(id);
      const skill = attr(g.id);
      if (!s) {
        const action = sidebar
          ? 'data-pick-support="' + skill + '" data-position="' + index + '"'
          : 'data-focusgem';
        const label = attr(localeText('Buscar suporte') + ' · ' + g.n + ' · ' + (index + 1));
        return (
          '<button class="vacant" ' +
          action +
          ' aria-label="' +
          label +
          '" title="' +
          label +
          '">' +
          icon('plus') +
          '</button>'
        );
      }
      const open = sidebar ? 'data-open' : 'data-opensup';
      const remove = sidebar ? 'data-targetskill="' + skill + '" data-sup' : 'data-socket';
      const name = attr(s.n);
      const label = attr(localeText('Remover') + ' · ' + s.n);
      return (
        '<div><button class="tiny" title="' +
        name +
        '" aria-label="' +
        name +
        '" ' +
        open +
        '="' +
        attr(id) +
        '">' +
        pic(s) +
        '</button><button ' +
        remove +
        '="' +
        attr(id) +
        '" title="' +
        label +
        '" aria-label="' +
        label +
        '">' +
        icon('x') +
        '</button></div>'
      );
    })
    .join('');
}
function rackSkill(g, granted) {
  const id = attr(g.id),
    name = attr(g.n),
    remove = attr(localeText('Remover gema') + ' · ' + g.n);
  const actions = granted
    ? ''
    : `<span class="gemActions">
    <button data-ungem="${id}" aria-label="${remove}" title="${remove}" aria-expanded="false">${icon('x')}</button>
    <button data-confirm-gem="${id}" hidden aria-label="${remove}">${localeText('Remover')}</button>
  </span>`;
  return (
    '<div class="miniSkill flex gemstate" data-gem-target="' +
    id +
    '">' +
    '<button class="tiny" data-sim="' +
    id +
    '" title="' +
    name +
    '" aria-label="' +
    name +
    '">' +
    pic(g) +
    '</button>' +
    '<div class="rackLinks"><h3><button class="rackName" data-sim="' +
    id +
    '" translate="no" title="' +
    name +
    '">' +
    esc(g.n) +
    '</button>' +
    skillMark(g) +
    actions +
    '</h3>' +
    '<div class="sockets">' +
    skillSockets(g, true) +
    '</div></div></div>'
  );
}
function showSupportPicker(g, index) {
  const links = build.supports[g.id] || [];
  const available = gems.filter((s) => s.kind === 'S' && !links.includes(s.id) && !canLink(g, s, links));
  showGemPicker(
    available,
    true,
    (id) => {
      if (build.supports[g.id]?.includes(id) || canLink(g, byId.get(id)) || socketsFor(g.id)[index] !== null)
        return;
      linkSupport(g.id, id, index);
    },
    g,
  );
}
function showSkillPicker() {
  const equipped = allBuildIDs();
  const available = gems.filter((g) => g.kind === 'G' && !equipped.has(g.id));
  showGemPicker(available, false, (id) => addToPlan(byId.get(id)));
}
async function showGearPicker(slot) {
  if (!Object.hasOwn(slots, slot)) return;
  if (myItems().length) await loadCrafting().catch(() => {});
  const current = byId.get(build.gear[slot]);
  const available = items.filter((item) => slotsFor(item).includes(slot) && item !== current);
  showGemPicker(
    available,
    false,
    (id) => {
      const item = byId.get(id);
      if (item && item.kind === 'I' && slotsFor(item).includes(slot)) equip(item, slot);
    },
    null,
    slot,
  );
}
function gearPickerRow(item, slot, terms) {
  const other = slot === 'main' ? 'off' : 'main';
  const conflictItem = conflict(item, slot) && byId.get(build.gear[other]);
  const mods = displayMods(item);
  const matches = mods.filter((line) => terms.some((word) => norm(line).includes(word)));
  const summary = Array.from(new Set([...matches, ...mods])).slice(0, 2);
  return `<div class="gearPickRow ${rarityClass(item)}"><button data-pick-one="${attr(item.id)}">
  <span class="tiny">${pic(item)}</span>
  <span translate="no"><b>${esc(item.n)}</b><small class="gearBase">${esc(item.b)}${item.uiReq || item.r ? ' · ' + esc(item.uiReq || item.r) : ''}${item.made ? '' : `<span class="rowPrice" data-price="${attr(item.e)}" hidden> · <b></b></span>`}</small>
  <small class="gearSummary">${esc(summary.join(' · '))}</small>
  ${conflictItem ? '<strong class="gearWarn">' + esc(localeText('Remover')) + ' · ' + esc(conflictItem.n) + '</strong>' : ''}</span>${icon('plus')}</button>
  ${mods.length > 2 ? `<details><summary>${localeText('Efeitos')} · ${mods.length}</summary><div class="itemCard bare">${cardRows(item)}</div></details>` : ''}</div>`;
}
function showGemPicker(available, support, chooseOne, target, slot) {
  const dialog = $('supportPicker'),
    input = $('supportSearch'),
    list = $('supportOptions');
  const equipped = slot && byId.get(build.gear[slot]);
  dialog.classList.toggle('gearPicking', !!slot);
  const heading = slot ? localeText(slotName(slot)) : '';
  $('supportTitle').textContent = slot
    ? heading
    : localeText(support ? 'Gemas de suporte' : 'Adicionar gema');
  input.placeholder = localeText(
    support ? 'Buscar nome ou efeito do suporte…' : 'Buscar nome, descrição ou efeito…',
  );
  input.setAttribute(
    'aria-label',
    slot ? heading : localeText(support ? 'Buscar suporte' : 'Buscar habilidades'),
  );
  available.sort((a, b) => cmp(a.n, b.n));
  function search() {
    const terms = words(input.value);
    const choices = available.filter((s) => contains(s.full, terms));
    const empty = '<p class="helper">' + localeText('Nenhum resultado') + '</p>';
    if (slot) {
      $('supportTitle').textContent = heading + ' · ' + choices.length;
      const currentRow = equipped
        ? `<div class="gearPickRow worn ${rarityClass(equipped)}"><button class="gearPresent" data-current-item="${attr(equipped.id)}"><span class="tiny">${pic(equipped)}</span><span><small>${localeText('Na build')}</small><b translate="no">${esc(equipped.n)}</b></span>${icon('chevron-right')}</button>
          ${socketPanel(equipped, slot)}
          <details><summary>${localeText('Efeitos')} · ${displayMods(equipped).length}</summary>${itemCard(equipped, { slot })}</details></div>`
        : '';
      list.innerHTML =
        currentRow +
        loadRow(slot, equipped) +
        craftRows(slot, terms, equipped) +
        (choices.map((item) => gearPickerRow(item, slot, terms)).join('') || empty);
    } else
      list.innerHTML =
        choices
          .map(
            (s) =>
              '<button data-pick-one="' +
              attr(s.id) +
              '"><span class="tiny">' +
              pic(s) +
              '</span><span><b translate="no">' +
              esc(s.n) +
              '</b><small>' +
              esc(s.d) +
              '</small>' +
              (target ? '<span data-impact="' + attr(s.id) + '"></span>' : '') +
              '</span>' +
              icon('plus') +
              '</button>',
          )
          .join('') || '<p class="helper">' + localeText('Nenhum resultado') + '</p>';
    list.scrollTop = 0;
    hydrate(list);
    paintPrices(list);
    if (target) previewImpacts(list, target);
  }
  input.value = '';
  input.oninput = search;
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      list.querySelector('[data-pick-one]')?.click();
    }
  };
  list.onclick = (e) => {
    if (e.target.closest('[data-current-item]') && equipped) {
      dialog.close();
      if (equipped.made) openCrafter({ slot, id: equipped.id });
      else sheet(equipped);
      return;
    }
    const id = e.target.closest('[data-pick-one]')?.dataset.pickOne;
    if (!id || !dialog.open) return;
    dialog.close();
    chooseOne(id);
  };
  search();
  dialog.showModal();
  list.scrollTop = 0;
  input.focus();
}
function toggleGemRemoval(button) {
  const confirm = button.nextElementSibling;
  confirm.hidden = !confirm.hidden;
  button.setAttribute('aria-expanded', String(!confirm.hidden));
  if (!confirm.hidden) confirm.focus({ preventScroll: true });
}
function dismissGemRemoval(except) {
  const active = document.querySelector('[data-ungem][aria-expanded="true"]');
  if (active && !active.parentElement.contains(except)) toggleGemRemoval(active);
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const active = document.querySelector('[data-ungem][aria-expanded="true"]');
  if (active) {
    toggleGemRemoval(active);
    active.focus({ preventScroll: true });
  }
});
document.addEventListener('focusin', (e) => dismissGemRemoval(e.target));
document.addEventListener('click', (e) => dismissGemRemoval(e.target), true);
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-pick-support]');
  if (button) showSupportPicker(byId.get(button.dataset.pickSupport), Number(button.dataset.position));
});

function renderRack() {
  if (buildMode) return;
  const el = $('rack'),
    scroll = el.scrollTop,
    t = gearTotals(),
    b = budget(t);
  const options = saved.list
    .map(
      (plan, i) =>
        '<option value="' +
        i +
        '" ' +
        (i === saved.index ? 'selected' : '') +
        '>' +
        esc(plan.name) +
        '</option>',
    )
    .join('');
  const granted = nativeSkills(true);
  const list = skillListBuild()
    .map((g) => rackSkill(g, granted.has(g.id)))
    .join('');
  el.innerHTML =
    '<div class="rackhead"><div>' +
    icon('shield') +
    '<select aria-label="' +
    attr(localeText('Build atual')) +
    '" id="rackBuild" translate="no">' +
    options +
    '</select></div>' +
    treeButton(build.passives, true) +
    '<button class="link" data-fullbuild>' +
    localeText('Abrir') +
    icon('arrow-right') +
    '</button></div>' +
    loadTabs('mini') +
    inventoryHTML(true, compactSpirit(t, b)) +
    '<div class="miniskills" data-gem-zone><div class="flex"><h3>' +
    localeText('Habilidades') +
    '</h3><button class="link" data-pickgem>' +
    icon('plus') +
    localeText('Adicionar') +
    '</button></div>' +
    list +
    '<div class="gemTarget" data-gem-zone>' +
    icon('diamond') +
    ' ' +
    localeText('Arraste uma gema aqui') +
    '</div></div>';
  $('rackBuild').onchange = (e) => {
    saved.index = +e.target.value;
    build = saved.list[saved.index];
    savePlan();
  };
  hydrate(el);
  showFit();
  el.scrollTop = scroll;
}
function showFit() {
  for (const slot of $('rack').querySelectorAll('[data-pocket]')) {
    slot.classList.toggle('fits', current?.kind === 'I' && slotsFor(current).includes(slot.dataset.pocket));
    slot.classList.toggle('targeted', filterSlot === slot.dataset.pocket);
  }
}
function gearSnapshot() {
  return JSON.parse(
    JSON.stringify({
      gear: build.gear,
      skillOrder: orderedSkills(build),
      supports: build.supports,
      socketPositions: build.socketPositions || {},
      rolls: build.rolls,
      quality: build.quality,
      extras: build.extras || {},
    }),
  );
}
function undoNotice(message, undo) {
  say(message);
  const btn = document.createElement('button');
  btn.className = 'undoGear';
  btn.textContent = localeText('Desfazer');
  btn.onclick = undo;
  $('toast').append(btn);
  // Time to read it and decide.
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6500);
}
function gearNotice(message, snapshot) {
  let undoGear = { owner: build, set: currentSet(), view: loadView(), snapshot };
  undoNotice(message, () => {
    if (undoGear?.owner !== build || undoGear.set !== currentSet() || undoGear.view !== loadView()) return;
    Object.assign(build, undoGear.snapshot);
    undoGear = null;
    savePlan();
    say(localeText('Alteração desfeita'));
  });
}
function removeGear(slot) {
  const item = byId.get(build.gear[slot]);
  if (!item) return;
  const snap = gearSnapshot();
  delete build.gear[slot];
  savePlan();
  gearNotice(item.n + ' · ' + localeText('Removido'), snap);
}
function hideGearHint() {
  $('gearHint').hidden = true;
}
function previewGear(el) {
  if (drag || !el || !el.isConnected) return hideGearHint();
  const slot = el.dataset.pocket,
    tip = $('gearHint');
  const worn = byId.get(build.gear[slot]);
  const wanted = !worn && loadView() === 'now' && byId.get(build.loadouts.other.gear[slot]);
  if (worn) tip.innerHTML = itemCard(worn, { slot });
  else if (wanted) tip.innerHTML = withLoadout('plan', () => itemCard(wanted, { slot, note: loadText('missing') }));
  else tip.innerHTML = '<p class="emptyHint"><b>' + esc(localeText(slotName(slot))) + '</b> ' + esc(localeText('Escolher equipamento')) + '</p>';
  paintPrices(tip);
  tip.hidden = false;
  // Beside the piece, on the side with more room, and always whole on the screen.
  const r = el.getBoundingClientRect(),
    w = tip.offsetWidth;
  const left = r.left > innerWidth - r.right ? r.left - w - 10 : r.right + 10;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, left)) + 'px';
  tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, r.top)) + 'px';
}
for (const name of ['pointerover', 'focusin'])
  document.addEventListener(name, (e) => {
    const p = e.target.closest('[data-pocket]');
    if (e.pointerType !== 'touch' && p && !p.contains(e.relatedTarget)) previewGear(p);
  });
for (const name of ['pointerout', 'focusout'])
  document.addEventListener(name, (e) => {
    const p = e.target.closest('[data-pocket]');
    if (p && !p.contains(e.relatedTarget)) hideGearHint();
  });
window.addEventListener('scroll', hideGearHint, true);
document.addEventListener('click', (e) => {
  hideGearHint();
  if (e.target.closest('[data-fullbuild]')) goBuild();
  if (e.target.closest('[data-quick-add]')) {
    const x = byId.get(e.target.closest('[data-quick-add]').dataset.quickAdd);
    if (x.kind === 'I') {
      const available = slotsFor(x).find((k) => !build.gear[k] && !conflict(x, k));
      if (available && !filterSlot) return equip(x, available);
    }
    addToPlan(x);
  }
});
let drag = null;
function validTarget(el) {
  if (!drag || !el) return false;
  const { x, from } = drag,
    k = el.dataset.pocket;
  if (x.kind === 'I')
    return (
      k &&
      k !== from &&
      slotsFor(x).includes(k) &&
      (!from || !build.gear[k] || slotsFor(byId.get(build.gear[k])).includes(from))
    );
  if (x.kind === 'G') return el.hasAttribute('data-gem-zone') && !build.gems.includes(x.id);
  const id = el.dataset.gemTarget;
  return !!id && !(build.supports[id] || []).includes(x.id) && !canLink(byId.get(id), x);
}
const dropSelector = '[data-pocket],[data-gem-zone],[data-gem-target]';
function finishDrag() {
  drag = null;
  document.body.classList.remove('dragging');
  document
    .querySelectorAll('.canDrop,.dropOver,.dragOrigin')
    .forEach((el) => el.classList.remove('canDrop', 'dropOver', 'dragOrigin'));
}
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest('[data-drag]');
  if (!el) return;
  const x = byId.get(el.dataset.drag);
  if (!x) return;
  const from = el.closest('[data-pocket]')?.dataset.pocket;
  drag = { x, from };
  hideGearHint();
  e.dataTransfer.effectAllowed = from ? 'move' : 'copy';
  e.dataTransfer.setData('text/plain', x.n);
  document.body.classList.add('dragging');
  el.classList.add('dragOrigin');
  document
    .querySelectorAll(dropSelector)
    .forEach((box) => box.classList.toggle('canDrop', !!validTarget(box)));
  if (x.kind !== 'I') $('rack').scrollTop = $('rack').scrollHeight;
});
document.addEventListener('dragover', (e) => {
  if (!drag) return;
  const el = e.target.closest(dropSelector);
  if (el?.classList.contains('dropOver')) {
    e.preventDefault();
    e.dataTransfer.dropEffect = drag.from ? 'move' : 'copy';
    return;
  }
  document.querySelectorAll('.dropOver').forEach((x) => x.classList.remove('dropOver'));
  if (!validTarget(el)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = drag.from ? 'move' : 'copy';
  el.classList.add('dropOver');
});
document.addEventListener('dragend', finishDrag);
window.addEventListener('blur', finishDrag);
document.addEventListener('drop', (e) => {
  if (!drag) return;
  const el = e.target.closest(dropSelector);
  e.preventDefault();
  if (!validTarget(el)) {
    finishDrag();
    return;
  }
  const { x, from } = drag,
    k = el.dataset.pocket;
  finishDrag();
  if (x.kind === 'G') return addToPlan(x);
  if (x.kind === 'S')
    return linkSupport(
      el.dataset.gemTarget,
      x.id,
      Number(e.target.closest('[data-position]')?.dataset.position),
    );
  if (!from) return equip(x, k);
  const snap = gearSnapshot(),
    other = build.gear[k];
  if (other) build.gear[from] = other;
  else delete build.gear[from];
  build.gear[k] = x.id;
  for (const field of ['quality', 'rolls', 'extras']) {
    const dict = build[field];
    if (!dict) continue;
    const copy = { ...dict },
      match = (s, id, key) => key === s + '.' + id || key.startsWith(s + '.' + id + '.');
    for (const key of Object.keys(copy))
      if ([from, k].some((s) => [x.id, other].some((id) => id && match(s, id, key)))) delete dict[key];
    for (const [key, v] of Object.entries(copy)) {
      if (match(from, x.id, key)) dict[k + key.slice(from.length)] = v;
      else if (other && match(k, other, key)) dict[from + key.slice(k.length)] = v;
    }
  }
  savePlan();
  gearNotice(x.n + ' · ' + localeText(slotName(k)), snap);
});
