'use strict';
const treePhrases = {
  syntax: ['Como buscar', 'Search syntax', 'Cómo buscar', 'Syntaxe de recherche', 'Suchhilfe'],
  bad: [
    'Confira as aspas, grupos e operadores.',
    'Check quotes, groups and operators.',
    'Revisa comillas, grupos y operadores.',
    'Vérifiez les guillemets et les opérateurs.',
    'Anführungszeichen und Operatoren prüfen.',
  ],
  slow: [
    'Busca muito demorada. Simplifique o padrão.',
    'Search timed out. Simplify the pattern.',
    'Simplifica el patrón de búsqueda.',
    'Simplifiez la recherche.',
    'Suchmuster vereinfachen.',
  ],
  phrase: ['Frase', 'Phrase', 'Frase', 'Expression', 'Ausdruck'],
  any: ['Ou', 'Or', 'O', 'Ou', 'Oder'],
  and: ['Combinar', 'Combine', 'Combinar', 'Combiner', 'Kombinieren'],
  omit: ['Excluir', 'Exclude', 'Excluir', 'Exclure', 'Ausschließen'],
  oils: ['Unção', 'Anoint', 'Unción', 'Onction', 'Salbung'],

  title: ['Árvore de passivas', 'Passive tree', 'Árbol de pasivas', 'Arbre des passifs', 'Passivbaum'],
  save: ['Aplicar à build', 'Apply to build', 'Aplicar a la build', 'Appliquer au build', 'Übernehmen'],
  cancel: ['Cancelar', 'Cancel', 'Cancelar', 'Annuler', 'Abbrechen'],
  reset: ['Limpar pontos', 'Clear points', 'Borrar puntos', 'Effacer les points', 'Punkte löschen'],
  undo: ['Desfazer', 'Undo', 'Deshacer', 'Annuler la modification', 'Rückgängig'],
  root: ['Início da classe', 'Class start', 'Inicio de clase', 'Départ de classe', 'Klassenstart'],
  map: ['Visão geral', 'Fit tree', 'Ver todo', 'Vue générale', 'Übersicht'],
  search: [
    'Buscar passiva ou efeito…',
    'Find a passive or effect…',
    'Buscar pasiva o efecto…',
    'Passif ou effet…',
    'Passiv oder Effekt…',
  ],
  all: ['Todos os nós', 'All nodes', 'Todos los nodos', 'Tous les passifs', 'Alle Knoten'],
  asc: ['Ascensão', 'Ascendancy', 'Ascendencia', 'Ascendance', 'Aszendenz'],
  key: ['Pedras angulares', 'Keystones', 'Piedras angulares', 'Keystones', 'Schlüsselsteine'],
  notable: ['Notáveis', 'Notables', 'Notables', 'Remarquables', 'Bedeutende'],
  small: ['Pequenos', 'Small nodes', 'Pequeños', 'Mineurs', 'Kleine'],
  attr: ['Atributos', 'Attributes', 'Atributos', 'Attributs', 'Attribute'],
  jewel: ['Encaixes', 'Sockets', 'Engarces', 'Châsses', 'Fassungen'],
  chosen: ['Alocadas', 'Allocated', 'Asignadas', 'Alloués', 'Zugewiesen'],
  normal: ['Passivas', 'Passives', 'Pasivas', 'Passifs', 'Passive'],
  filter: ['Filtrar', 'Filter', 'Filtrar', 'Filtrer', 'Filtern'],
  hint: [
    'Arraste o mapa e use a roda para ampliar. Clique em um nó para traçar o caminho mais curto.',
    'Drag to pan, scroll to zoom. Click a node for the shortest path.',
    'Arrastra y amplía. Haz clic para trazar la ruta.',
    'Glissez et zoomez. Cliquez pour tracer le chemin.',
    'Ziehen und zoomen. Klicke für den kürzesten Pfad.',
  ],
  pick: ['Alocar caminho', 'Allocate path', 'Asignar ruta', 'Allouer ce chemin', 'Pfad zuweisen'],
  remove: ['Retirar ponto', 'Refund point', 'Retirar punto', 'Retirer le point', 'Punkt entfernen'],
  blocked: [
    'Remova primeiro os nós dependentes.',
    'Remove dependent nodes first.',
    'Quita primero los dependientes.',
    'Retirez d’abord les dépendances.',
    'Zuerst abhängige Punkte entfernen.',
  ],
  locked: [
    'Condição especial ou caminho indisponível.',
    'Special condition or unreachable path.',
    'Ruta no disponible.',
    'Chemin indisponible.',
    'Pfad nicht verfügbar.',
  ],
  change: [
    'Alterar a classe reinicia o caminho. Use Desfazer para recuperá-lo.',
    'Changing class resets the path. Undo restores it.',
    'Cambiar clase reinicia la ruta. Puedes deshacer.',
    'Le changement de classe réinitialise le chemin. Annulation possible.',
    'Klassenwechsel setzt den Pfad zurück. Rückgängig möglich.',
  ],
  matches: ['Resultados', 'Results', 'Resultados', 'Résultats', 'Ergebnisse'],
  more: ['Ver mais', 'Show more', 'Ver más', 'Voir plus', 'Mehr'],
  info: [
    'Passe sobre um nó para inspecionar.',
    'Hover over a node to inspect.',
    'Pasa el cursor por un nodo.',
    'Survolez un passif.',
    'Knoten ansehen.',
  ],
  load: ['Carregando árvore…', 'Loading tree…', 'Cargando árbol…', 'Chargement…', 'Baum wird geladen…'],
  error: [
    'Não foi possível carregar a árvore. Tente novamente.',
    'Failed to load the tree. Try again.',
    'No se pudo cargar el árbol.',
    'Échec du chargement.',
    'Baum nicht verfügbar.',
  ],
  review: [
    'Revise o caminho. Alguns nós da versão anterior não estão disponíveis.',
    'Check this path for nodes missing from the previous release.',
    'Revisa los nodos de la versión anterior.',
    'Vérifiez les anciens passifs.',
    'Alte Knoten prüfen.',
  ],
};
const tt = (k) => treePhrases[k]?.[supportedLanguages.indexOf(uiLanguage)] || k;
function treeButton(plan, compact = false) {
  return `<button data-tree class="${compact ? 'link treeQuick' : 'secondary'}" title="${tt('title')}"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true"><path d="M10 17V8m0 7L4 9m6 3 6-5"/><circle cx="4" cy="7" r="2"/><circle cx="16" cy="5" r="2"/><circle cx="10" cy="5" r="2"/></svg>${tt(compact ? 'normal' : 'title')}${plan?.ids.length ? ' · ' + setView(plan, currentSet()).ids.length : ''}</button>`;
}
(() => {
  let state,
    history,
    paths,
    visible,
    edges,
    selection,
    filter,
    focus,
    hover,
    frame,
    scale,
    cx,
    cy,
    w,
    h,
    ctx,
    canvas,
    sheet,
    art,
    limit,
    active = false;
  let brush = 0,
    preview;
  const ink = ['#efc487', '#77c8ff', '#ff9382'];
  const groupOf = (id) => state.sets?.[id] || 0;
  const dialog = $('passives'),
    $t = (id) => document.getElementById('pt' + id);
  const options = (values, selected) =>
    values
      .map(
        ([key, label]) =>
          `<option value="${attr(key)}" ${key === selected ? 'selected' : ''}>${esc(label)}</option>`,
      )
      .join('');
  const ascLabel = (k) => passiveData.local.asc?.[passiveData.classes[state.cls][k]] || k;
  const attrLabel = (k) => localeText({ str: 'Força', dex: 'Destreza', int: 'Inteligência' }[k]);
  const pick = (id) => passiveData.nodes.get(id);
  function trace(node) {
    const out = [];
    for (
      let id = node?.id;
      id && paths.has(id) && !selection.has(id) && paths.get(id) != null;
      id = paths.get(id)
    )
      out.push(id);
    return out;
  }
  function look(node, zoom = scale) {
    if (!node) return;
    cx = node.x;
    cy = node.y;
    scale = zoom;
    focus = node;
    hover = null;
    describe(node);
    paint();
  }
  function home() {
    const node = passiveRoot(state);
    look(node, Math.min(0.265, w / 2000));
    cx += node.x * 0.45;
    cy += node.y * 0.45;
  }
  function fit() {
    const xs = visible.map((n) => n.x),
      ys = visible.map((n) => n.y);
    cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    scale = Math.min(
      w / (Math.max(...xs) - Math.min(...xs) + 550),
      h / (Math.max(...ys) - Math.min(...ys) + 550),
    );
    paint();
  }
  function draw() {
    frame = 0;
    if (!active || !ctx) return;
    const node = hover || focus,
      trail = new Set(trace(node));
    const px = (n) => (n.x - cx) * scale + w / 2,
      py = (n) => (n.y - cy) * scale + h / 2;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#1b2829');
    bg.addColorStop(1, '#090d11');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const mint = '#76e6c5';
    const connected = (n) => selection.has(n.id) || n.kind === 'start' || n.kind === 'asc';
    const hot = (n) => connected(n) || trail.has(n.id);
    for (const [a, b] of edges) {
      const x = px(a),
        y = py(a),
        u = px(b),
        v = py(b);
      if (Math.min(x, u) > w || Math.max(x, u) < 0 || Math.min(y, v) > h || Math.max(y, v) < 0) continue;
      const both =
          connected(a) &&
          connected(b) &&
          !(groupOf(a.id) && groupOf(b.id) && groupOf(a.id) !== groupOf(b.id)),
        guide = hot(a) && hot(b);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.lineWidth = both ? 3 : guide ? 2 : Math.max(0.7, scale * 6);
      ctx.strokeStyle = both ? ink[groupOf(a.id) || groupOf(b.id)] : guide ? mint : '#485457';
      ctx.stroke();
    }
    const marks = [];
    for (const n of visible) {
      const x = px(n),
        y = py(n);
      if (x < -65 || y < -65 || x > w + 65 || y > h + 65) continue;
      const root = n.kind === 'start' || n.kind === 'asc',
        big = n.kind === 'notable' || n.kind === 'key',
        on = connected(n),
        match = filter?.has(n.id),
        highlight = match || n === node || trail.has(n.id);
      const r = Math.max(
        match ? 4 : 1.2,
        Math.min(46, scale * (root ? 92 : n.kind === 'key' ? 71 : big ? 56 : n.kind === 'jewel' ? 42 : 35)),
      );
      const label = passiveText(n, state);
      ctx.globalAlpha = filter && !highlight && !on ? 0.36 : 1;
      const circle = (rad, color, width = 0) => {
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        if (width) {
          ctx.lineWidth = width;
          ctx.strokeStyle = color;
          ctx.stroke();
        } else {
          ctx.fillStyle = color;
          ctx.fill();
        }
      };
      if (highlight || on) circle(r + Math.max(3, r * 0.27), on ? ink[groupOf(n.id)] + '44' : '#43f7c331');
      if (r > 4) circle(r + 2, '#0b1012');
      circle(r, on ? '#764722' : big ? '#493b2a' : '#263b40');
      if (r >= 6 && !root && label.art && art?.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(art, ...label.art, x - r, y - r, 2 * r, 2 * r);
        ctx.restore();
      } else if (r >= 5) {
        ctx.fillStyle = on ? '#ffe0a0' : '#b1d6d9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 ' + Math.max(8, r * 1.07) + 'px Inter,sans-serif';
        ctx.fillText(root ? '✦' : n.kind === 'attr' ? '+' : n.kind === 'jewel' ? '◇' : big ? '✧' : '•', x, y);
      }
      circle(
        r,
        on ? ink[groupOf(n.id)] : highlight ? mint : big ? '#be9963' : '#78969b',
        highlight || on ? 2.5 : big ? 1.7 : 1,
      );
      if (n === node || (match && r > 5)) circle(r + 4, mint, 1.3);
      if ((root && r > 10) || (big && scale > 0.47 && (!filter || match)))
        marks.push([
          x,
          y + r + 14,
          root ? (n.classesStart ? classLabel(state.cls) : ascLabel(state.asc)) : label.name,
        ]);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px Inter,sans-serif';
    for (const [x, y, text] of marks) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0b1012';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = ink[0];
      ctx.fillText(text, x, y);
    }
  }
  function paint() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    if (!active) return;
    const box = canvas.getBoundingClientRect();
    w = box.width;
    h = box.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }
  const sizeObserver = new ResizeObserver(resize);
  function zoom(factor, x = w / 2, y = h / 2) {
    const next = bound(scale * factor, 0.009, 1.1);
    cx += (x - w / 2) * (1 / scale - 1 / next);
    cy += (y - h / 2) * (1 / scale - 1 / next);
    scale = next;
    paint();
  }
  function nearest(x, y) {
    let distance = Infinity,
      found = null;
    const wx = (x - w / 2) / scale + cx,
      wy = (y - h / 2) / scale + cy;
    for (const n of visible) {
      const dx = wx - n.x,
        dy = wy - n.y;
      if (Math.abs(dx) > Math.max(110, 16 / scale)) continue;
      const d = (dx * dx + dy * dy) * scale * scale;
      const r = Math.max(11, scale * ({ notable: 62, key: 79, start: 100, asc: 100 }[n.kind] || 45));
      if (d < distance && d < r * r) {
        distance = d;
        found = n;
      }
    }
    return found;
  }
  function describe(n) {
    if (!n) return;
    const label = passiveText(n, state),
      isStart = n.kind === 'start' || n.kind === 'asc',
      selected = selection.has(n.id),
      path = trace(n);
    const title = isStart ? (n.classesStart ? classLabel(state.cls) : ascLabel(state.asc)) : label.name;
    const other = groupOf(n.id) && groupOf(n.id) !== currentSet();
    const effects = isStart
      ? ''
      : other
        ? '<small>' + wsText('sets') + ' ' + wsLabel(groupOf(n.id)) + '</small>'
        : passivePreview(preview, n);
    const move =
      selected && !n.ascendancyName && groupOf(n.id) !== brush
        ? `<button class="ptSelect" data-move-node="${n.id}">${wsText('move')} ${wsLabel(brush)}</button>`
        : '';
    $t('Info').scrollTop = 0;
    $t('Info').innerHTML =
      `<div class="ptNodeHead"><strong>${esc(title)}</strong>${!isStart ? `<span>${selected ? '✓ ' + wsLabel(groupOf(n.id)) : path.length ? '+' + path.length : '—'}</span>` : ''}</div>
   ${n.recipe?.length ? '<small class="ptOil">' + tt('oils') + ' · ' + esc(n.recipe.join(' · ')) + '</small>' : ''}
   ${label.desc.map((s) => '<div class="ptLine">' + esc(s) + '</div>').join('')}
   ${isStart ? '<p>' + tt('hint') + '</p>' : `<button class="ptSelect" data-set-node="${n.id}" ${!selected && !path.length ? 'disabled' : ''}>${selected ? tt('remove') : path.length ? tt('pick') + ' · ' + path.length : tt('locked')}</button>`}${move}${effects}`;
  }
  let job, timer;
  function stopSearch() {
    clearTimeout(timer);
    job?.terminate();
    job = null;
  }
  function examples() {
    const [fire, cold, dmg, spell] = [
      ['fogo', 'frio', 'dano', 'magia'],
      ['fire', 'cold', 'damage', 'spell'],
      ['fuego', 'hielo', 'daño', 'hechizo'],
      ['feu', 'froid', 'dégâts', 'sort'],
      ['feuer', 'kälte', 'schaden', 'zauber'],
    ][supportedLanguages.indexOf(uiLanguage)];
    return [
      ['phrase', '"increased attack speed"'],
      ['any', fire + ' | ' + cold],
      ['and', '(' + fire + '|' + cold + ') + ' + dmg],
      ['omit', dmg + ' !' + spell],
      ['PoB', '(%d+%%.increased.fire.damage|cast.speed)'],
      ['Regex', '/\\b(1[5-9]|[2-9]\\d)%/'],
      ['oils', 'oil: greed envy'],
    ]
      .map(
        ([k, q]) =>
          '<button data-example="' +
          attr(q) +
          '"><small>' +
          esc(tt(k)) +
          '</small><code>' +
          esc(q) +
          '</code></button>',
      )
      .join('');
  }
  function search(reset = true) {
    stopSearch();
    $t('Examples').hidden = true;
    $t('Help').setAttribute('aria-expanded', 'false');
    const query = $t('Query').value.trim();
    if (!query) return showResults(null, reset);
    const worker = (job = new Worker('./src/tree-search.js' + assetVersion));
    const done = (ids, err) => {
      if (job !== worker) return;
      stopSearch();
      showResults(new Set(ids || []), reset);
      if (err) $t('List').innerHTML = '<p class="ptMissing" role="status">' + tt(err) + '</p>';
    };
    worker.onmessage = (e) => done(e.data, e.data ? '' : 'bad');
    worker.onerror = () => done(null, 'error');
    timer = setTimeout(() => done(null, 'slow'), 1800);
    worker.postMessage({
      query,
      rows: visible.map((n) => [n.id, n.words, n.recipe?.join(' ').toLowerCase()]),
    });
  }
  function showResults(ids, reset) {
    if (reset) limit = 75;
    const selected = $t('Filter').value;
    const skill = byId.get(selected);
    const kind = skill ? 'all' : selected;
    const results = visible
      .filter((n) => {
        if (n.kind === 'start' || n.kind === 'asc') return false;
        if (
          kind === 'chosen'
            ? !selection.has(n.id)
            : kind === 'asc'
              ? !n.ascendancyName
              : kind !== 'all' && kind !== n.kind
        )
          return false;
        return (
          (!ids || ids.has(n.id)) &&
          (!skill ||
            ((!groupOf(n.id) || groupOf(n.id) === currentSet()) &&
              !!passiveComparison(preview, n).delta(skill)))
        );
      })
      .sort((a, b) => cmp(a.title, b.title) || a.id - b.id);
    filter = ids || skill || kind !== 'all' ? new Set(results.map((n) => n.id)) : null;
    $t('Count').textContent = tt('matches') + ' · ' + results.length;
    $t('List').innerHTML =
      results
        .slice(0, limit)
        .map((n) => {
          const d = passiveText(n, state);
          return `<button data-jump="${n.id}" class="${selection.has(n.id) ? 'ptOn' : ''}"><span>${selection.has(n.id) ? (groupOf(n.id) ? wsLabel(groupOf(n.id)) : '✓') : n.kind === 'key' ? '◆' : n.kind === 'notable' ? '✦' : '◦'}</span><div><b>${esc(d.name)}</b><small>${esc(d.desc.join(' · ') || tt(n.kind))}</small></div></button>`;
        })
        .join('') + (results.length > limit ? `<button data-more-tree>${tt('more')}</button>` : '');
    if (reset) $t('List').scrollTop = 0;
    paint();
  }
  function refresh() {
    selection = new Set(state.ids);
    preview = setView(state, currentSet());
    paths = passivePaths(setView(state, brush), false, brush);
    visible = [...passiveData.nodes.values()].filter((n) => nodeAvailable(n, state));
    edges = [];
    const shown = new Set(visible.map((n) => n.id));
    for (const n of visible) {
      const d = passiveText(n, state);
      n.title = d.name;
      n.words = [d.name, ...d.desc, d.english, ...d.stats, n.ascendancyName, n.id]
        .filter(Boolean)
        .map(flat)
        .join('\n');
      for (const id of n.links) if (n.id < id && shown.has(id)) edges.push([n, pick(id)]);
    }
    const [shared, one, two, asc] = setPoints(state);
    $t('Points').textContent =
      wsText('common') +
      ' ' +
      shared +
      '   ·   I ' +
      one +
      '   ·   II ' +
      two +
      '   ·   ' +
      tt('asc') +
      ' ' +
      asc +
      (Math.max(one, two) > 24 ? ' ⚠ ' + wsText('limit') : '');
    $t('Groups').innerHTML =
      '<span>' +
      wsText('edit') +
      '</span>' +
      [0, 1, 2]
        .map(
          (n) =>
            `<button style="--set-ink:${ink[n]}" aria-pressed="${brush === n}" data-brush="${n}">${wsLabel(n)}</button>`,
        )
        .join('') +
      '<small>' +
      wsText('active') +
      ' · ' +
      wsLabel(currentSet()) +
      '</small>';
    $t('Undo').disabled = !history.length;
    $t('Clear').disabled = !state.ids.length;
    $t('Class').value = state.cls;
    $t('Asc').innerHTML = options(
      [['', tt('asc')], ...Object.keys(passiveData.classes[state.cls]).map((k) => [k, ascLabel(k)])],
      state.asc,
    );
    $t('Attribute').hidden = !state.ids.some((id) => pick(id)?.kind === 'attr');
    $t('Attribute').innerHTML = state.ids
      .filter((id) => pick(id)?.kind === 'attr')
      .map(
        (id) =>
          `<label>#${id} <select data-attribute="${id}">${options(
            ['str', 'dex', 'int'].map((k) => [k, attrLabel(k)]),
            state.attributes[id],
          )}</select></label>`,
      )
      .join('');
    if (!focus || !shown.has(focus.id)) focus = passiveRoot(state);
    describe(focus);
    search(false);
  }
  function change(next) {
    history.push(state);
    if (history.length > 100) history.shift();
    state = checkedPassives(next);
    $t('Notice').textContent = '';
    hover = null;
    refresh();
  }
  function allocate(n) {
    if (!n || n.kind === 'start' || n.kind === 'asc') return;
    focus = n;
    hover = null;
    if (selection.has(n.id)) {
      const ids = state.ids.filter((id) => id !== n.id);
      if (checkedPassives({ ...state, ids }).ids.length !== ids.length) {
        $t('Notice').textContent = tt('blocked');
        describe(n);
        return;
      }
      change({ ...state, ids });
    } else {
      const path = trace(n);
      if (!path.length) {
        describe(n);
        return;
      }
      const sets = { ...state.sets };
      if (brush && n.ascendancyName) {
        $t('Notice').textContent = wsText('restricted');
        return;
      }
      if (brush) for (const id of path) sets[id] = brush;
      const next = { ...state, sets, ids: [...state.ids, ...path.reverse()] };
      if (checkedPassives(next).ids.length !== next.ids.length) {
        $t('Notice').textContent = tt('blocked');
        return;
      }
      change(next);
    }
  }
  function wire() {
    $t('Groups').onclick = (e) => {
      const b = e.target.closest('[data-brush]');
      if (!b) return;
      brush = +b.dataset.brush;
      $t('Notice').textContent = '';
      hover = null;
      refresh();
    };
    $t('Class').onchange = (e) => {
      const warn = state.ids.length;
      change({ cls: e.target.value, asc: '', ids: [] });
      home();
      if (warn) $t('Notice').textContent = tt('change');
    };
    $t('Asc').onchange = (e) => {
      change({ ...state, asc: e.target.value, ids: state.ids.filter((id) => !pick(id)?.ascendancyName) });
      const root = visible.find((n) => n.kind === 'asc');
      if (root) look(root, 0.24);
      else home();
    };
    $t('Help').onclick = () => {
      $t('Examples').hidden = !$t('Examples').hidden;
      $t('Help').setAttribute('aria-expanded', String(!$t('Examples').hidden));
    };
    $t('Examples').onclick = (e) => {
      const b = e.target.closest('[data-example]');
      if (!b) return;
      $t('Query').value = b.dataset.example;
      $t('Query').focus();
      search();
    };
    $t('Query').oninput = () => search();
    $t('Filter').onchange = () => search();
    $t('Attribute').onchange = (e) =>
      change({ ...state, attributes: { ...state.attributes, [e.target.dataset.attribute]: e.target.value } });
    $t('Undo').onclick = () => {
      if (history.length) {
        state = history.pop();
        $t('Notice').textContent = '';
        refresh();
        look(state.ids.length ? pick(state.ids.at(-1)) : passiveRoot(state), 0.32);
      }
    };
    $t('Clear').onclick = () => change({ ...state, ids: [], attributes: {} });
    $t('Home').onclick = home;
    $t('Fit').onclick = fit;
    $t('In').onclick = () => zoom(1.4);
    $t('Out').onclick = () => zoom(1 / 1.4);
    $t('Save').onclick = () => {
      build.passives = state;
      dialog.close();
      savePlan();
    };
    $t('Exit').onclick = () => dialog.close();
    $t('List').onfocusin = (e) => {
      const n = pick(+e.target.closest('[data-jump]')?.dataset.jump);
      if (n) describe(n);
    };
    $t('List').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-more-tree')) {
        limit += 75;
        search(false);
      } else look(pick(+b.dataset.jump), 0.4);
    };
    $t('Info').onclick = (e) => {
      const btn = e.target.closest('[data-set-node]');
      if (btn) return allocate(pick(+btn.dataset.setNode));
      const id = +e.target.closest('[data-move-node]')?.dataset.moveNode;
      if (!id) return;
      const sets = { ...state.sets };
      if (brush) sets[id] = brush;
      else delete sets[id];
      const next = { ...state, sets };
      if (checkedPassives(next).ids.length !== state.ids.length) {
        $t('Notice').textContent = tt('blocked');
        return;
      }
      focus = pick(id);
      change(next);
    };
    const pointers = new Map();
    let moved = false,
      startX = 0,
      startY = 0;
    const gap = () => {
      const [a, b] = pointers.values();
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY);
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      startX = e.offsetX;
      startY = e.offsetY;
      moved = pointers.size > 1;
    };
    canvas.onpointermove = (e) => {
      const x = e.offsetX,
        y = e.offsetY,
        pt = pointers.get(e.pointerId);
      if (pt) {
        const before = pointers.size === 2 ? gap() : 0;
        if (Math.hypot(x - startX, y - startY) > 4) moved = true;
        if (pointers.size === 1) {
          cx -= (x - pt.x) / scale;
          cy -= (y - pt.y) / scale;
        }
        pointers.set(e.pointerId, { x, y });
        if (before) zoom(gap() / before, x, y);
        paint();
        return;
      }
      const n = nearest(x, y);
      if (n !== hover) {
        hover = n;
        canvas.style.cursor = n ? 'pointer' : 'grab';
        if (n) {
          focus = n;
          describe(n);
        }
        paint();
      }
    };
    canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
    canvas.onpointerup = (e) => {
      pointers.delete(e.pointerId);
      if (moved) return;
      const n = nearest(e.offsetX, e.offsetY);
      if (n) {
        if (scale < 0.11) look(n, 0.34);
        else if (e.pointerType === 'touch' && focus !== n) look(n);
        else allocate(n);
      }
    };
    canvas.onkeydown = (e) => {
      if (e.key === '+' || e.key === '=') zoom(1.4);
      else if (e.key === '-') zoom(1 / 1.4);
      else if (e.key === 'Enter') allocate(focus);
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        cx += ({ ArrowLeft: -80, ArrowRight: 80 }[e.key] || 0) / scale;
        cy += ({ ArrowUp: -80, ArrowDown: 80 }[e.key] || 0) / scale;
        paint();
      }
    };
  }
  async function open() {
    dialog.innerHTML = '<div class="ptLoading">' + tt('load') + '</div>';
    dialog.showModal();
    try {
      await loadPassives();
    } catch {
      dialog.innerHTML = '<button data-close class="ptLoading">' + tt('error') + '</button>';
      return;
    }
    if (!dialog.open) return;
    active = true;
    focus = hover = null;
    history = [];
    brush = 0;
    limit = 75;
    state = checkedPassives(build.passives) || checkedPassives({ cls: 'Duelist', ids: [] });
    dialog.innerHTML = `<div class="ptTop">
    <div><h2 id="ptTitle">${tt('title')}</h2><small>PoE 2 · ${esc(passiveData.version)} &nbsp; / &nbsp; PoB ${esc(passiveData.release)}</small></div>
    <select id="ptClass" aria-label="${localeText('Classe')}">${options(
      Object.keys(passiveData.classes)
        .map((k) => [k, classLabel(k)])
        .sort((a, b) => cmp(a[1], b[1])),
      state.cls,
    )}</select>
    <select id="ptAsc" aria-label="${tt('asc')}"></select><b id="ptPoints"></b>
    <button class="secondary" id="ptExit">${tt('cancel')}</button><button class="primary" id="ptSave">${tt('save')}</button></div>
   <div id="ptGroups" role="group" aria-label="${wsText('edit')}"></div><div class="ptBody"><div class="ptViewport"><canvas id="ptMap" tabindex="0" aria-label="${tt('hint')}"></canvas>
   <div class="ptTools"><button id="ptIn" aria-label="Zoom +">+</button><button id="ptOut" aria-label="Zoom −">−</button>
    <button id="ptHome" title="${tt('root')}">◎</button><button id="ptFit" title="${tt('map')}">⛶</button></div>
    <div class="ptEdit">${combatButton()}<button id="ptUndo">${icon('arrow-back')}${tt('undo')}</button><button id="ptClear">${tt('reset')}</button></div>
    <div id="ptNotice" role="status"></div></div>
   <div class="ptSide"><div id="ptInfo"></div>
    <div id="ptAttribute"></div>
    <div class="ptSearch"><label class="search">${icon('search')}<input type="search" id="ptQuery" maxlength="320" placeholder="${tt('search')}" aria-label="${tt('search')}"></label><button id="ptHelp" aria-expanded="false" aria-controls="ptExamples" title="${tt('syntax')}" aria-label="${tt('syntax')}">?</button><div id="ptExamples" hidden>${examples()}</div></div>
    <div class="ptFilter"><select aria-label="${tt('filter')}" id="ptFilter">${options(
      ['all', 'chosen', 'notable', 'key', 'small', 'attr', 'asc', 'jewel'].map((k) => [k, tt(k)]),
      'all',
    )}${
      skillListBuild().length
        ? `<optgroup label="${attr(ptxt('changed'))}">${options(
            skillListBuild()
              .filter((g) => inSet(g.id))
              .map((g) => [g.id, g.n]),
            '',
          )}</optgroup>`
        : ''
    }</select><span id="ptCount"></span></div>
    <div id="ptList"></div></div></div>`;
    canvas = $t('Map');
    resize();
    sizeObserver.observe(canvas);
    art = new Image();
    art.onload = paint;
    art.src = passiveData.root + 'skills.webp';
    refresh();
    wire();
    if (state.ids.length) look(pick(preview.ids.at(-1) || state.ids.at(-1)), 0.32);
    else home();
    if (build.passives && state.ids.length !== build.passives.ids.length)
      $t('Notice').textContent = tt('review');
  }
  dialog.addEventListener('scenario', () => {
    clearPassiveMemo();
    refresh();
  });
  dialog.addEventListener('close', () => {
    stopSearch();
    clearPassiveMemo();
    active = false;
    sizeObserver.disconnect();
    dialog.innerHTML = '';
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tree]')) open();
  });
})();
