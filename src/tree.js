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
  reset: ['Limpar pontos', 'Clear points', 'Borrar puntos', 'Effacer les points', 'Punkte löschen'],
  undo: ['Desfazer', 'Undo', 'Deshacer', 'Annuler la modification', 'Rückgängig'],
  redo: ['Refazer', 'Redo', 'Rehacer', 'Rétablir', 'Wiederholen'],
  take: ['Retirar', 'Remove', 'Quitar', 'Retirer', 'Entfernen'],
  keep: ['Manter', 'Keep', 'Mantener', 'Garder', 'Behalten'],
  follow: [
    'As passivas em vermelho dependem desta e saem junto.',
    'The passives in red depend on this one and are removed with it.',
    'Las pasivas en rojo dependen de esta y se quitan con ella.',
    'Les passifs en rouge dépendent de celui-ci et partent avec lui.',
    'Die roten passiven Fertigkeiten hängen von dieser ab und werden mit entfernt.',
  ],
  root: ['Início da classe', 'Class start', 'Inicio de clase', 'Départ de classe', 'Klassenstart'],
  map: ['Ver árvore inteira', 'Fit tree', 'Ver todo', 'Vue générale', 'Übersicht'],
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
  pick: ['Alocar', 'Allocate', 'Asignar', 'Allouer', 'Zuweisen'],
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
  load: ['Carregando árvore…', 'Loading tree…', 'Cargando árbol…', 'Chargement…', 'Baum wird geladen…'],
  error: [
    'Não foi possível carregar a árvore. Tente novamente.',
    'Failed to load the tree. Try again.',
    'No se pudo cargar el árbol.',
    'Échec du chargement.',
    'Baum nicht verfügbar.',
  ],
  tab: ['Árvore', 'Tree', 'Árbol', 'Arbre', 'Baum'],
  touch: ['Toque em um nó para ler. Ele fica fixo enquanto você move o mapa.', 'Tap a node to read it. It stays put while you move the map.', 'Toca un nodo para leerlo. Se queda fijo mientras mueves el mapa.', 'Touchez un nœud pour le lire. Il reste affiché quand vous déplacez la carte.', 'Tippe auf einen Knoten. Er bleibt stehen, während du die Karte bewegst.'],
  click: ['Clique em um nó para fixar e ler. Clique nele de novo para alocar.', 'Click a node to pin and read it. Click it again to allocate.', 'Haz clic en un nodo para fijarlo. Haz clic otra vez para asignarlo.', 'Cliquez sur un nœud pour le fixer. Cliquez encore pour l’allouer.', 'Klicke einen Knoten an, um ihn zu fixieren. Nochmal klicken weist ihn zu.'],
  cost: ['pontos', 'points', 'puntos', 'points', 'Punkte'],
  cost1: ['ponto', 'point', 'punto', 'point', 'Punkt'],
  through: ['Passa por', 'Passes through', 'Pasa por', 'Passe par', 'Führt über'],
  center: ['Centralizar', 'Center', 'Centrar', 'Centrer', 'Zentrieren'],
  compare: ['Efeito na sua build', 'Effect on your build', 'Efecto en tu build', 'Effet sur votre build', 'Wirkung auf deinen Build'],
  choose: ['Qual atributo?', 'Which attribute?', '¿Qué atributo?', 'Quel attribut ?', 'Welches Attribut?'],
  one_key: ['Pedra angular', 'Keystone', 'Piedra angular', 'Clé de voûte', 'Schlüsselstein'],
  one_notable: ['Notável', 'Notable', 'Notable', 'Remarquable', 'Bedeutend'],
  one_small: ['Passiva', 'Passive', 'Pasiva', 'Passif', 'Passiv'],
  one_attr: ['Atributo', 'Attribute', 'Atributo', 'Attribut', 'Attribut'],
  one_jewel: ['Encaixe de joia', 'Jewel socket', 'Engarce de joya', 'Châsse de joyau', 'Juwelenfassung'],
  one_start: ['Início', 'Start', 'Inicio', 'Départ', 'Start'],
  one_asc: ['Ascensão', 'Ascendancy', 'Ascendencia', 'Ascendance', 'Aszendenz'],
  version: ['Versão da árvore', 'Tree version', 'Versión del árbol', 'Version de l’arbre', 'Baumversion'],
  current: ['atual', 'current', 'actual', 'actuelle', 'aktuell'],
  old: ['Esta build usa a árvore da versão', 'This build uses the tree from version', 'Esta build usa el árbol de la versión', 'Ce build utilise l’arbre de la version', 'Dieser Build nutzt den Baum der Version'],
  renew: ['Ver mudanças e atualizar', 'See changes and update', 'Ver cambios y actualizar', 'Voir les changements', 'Änderungen ansehen'],
  moveTitle: ['Mudar a árvore', 'Change the tree', 'Cambiar el árbol', 'Changer d’arbre', 'Baum wechseln'],
  keptOf: ['pontos mantidos', 'points kept', 'puntos conservados', 'points conservés', 'Punkte bleiben'],
  lost: ['Saem da build', 'Leave the build', 'Salen de la build', 'Quittent le build', 'Entfallen'],
  joined: ['Entram para religar o caminho', 'Added to rejoin the path', 'Entran para unir la ruta', 'Ajoutés pour relier le chemin', 'Neu, um den Pfad zu verbinden'],
  altered: ['Continuam, com efeito diferente', 'Stay, with a different effect', 'Siguen, con otro efecto', 'Restent, avec un autre effet', 'Bleiben mit anderer Wirkung'],
  spare: ['Sobram para gastar', 'Left to spend', 'Quedan por gastar', 'Restent à dépenser', 'Noch frei'],
  applyMove: ['Atualizar esta build', 'Update this build', 'Actualizar esta build', 'Mettre à jour ce build', 'Diesen Build aktualisieren'],
  copyMove: ['Atualizar numa cópia', 'Update a copy', 'Actualizar en una copia', 'Mettre à jour une copie', 'Kopie aktualisieren'],
  classGone: ['A classe não existe nessa versão. O caminho recomeça em outra.', 'The class does not exist in that version. The path starts from another one.', 'La clase no existe en esa versión. La ruta empieza en otra.', 'La classe n’existe pas dans cette version. Le chemin repart d’une autre.', 'Die Klasse gibt es in dieser Version nicht. Der Pfad startet bei einer anderen.'],
  same: ['Nada muda nos seus pontos.', 'Nothing changes in your points.', 'Nada cambia en tus puntos.', 'Vos points ne changent pas.', 'An deinen Punkten ändert sich nichts.'],
  emptyTree: ['Nenhum ponto escolhido ainda.', 'No points chosen yet.', 'Aún no hay puntos elegidos.', 'Aucun point choisi.', 'Noch keine Punkte gewählt.'],
  openTree: ['Abrir árvore', 'Open tree', 'Abrir árbol', 'Ouvrir l’arbre', 'Baum öffnen'],
  edit: ['Alocar em', 'Allocate to', 'Asignar a', 'Attribuer à', 'Zuweisen zu'],
};
// Search examples. Each word appears in the passives of its language.
const exampleWords = [
  'fogo|fire|fuego|feu|feuer',
  'frio|cold|hielo|froid|kälte',
  'dano|damage|daño|dégâts|schaden',
  'magia|spell|hechizo|sort|zauber',
];
const tt = (k) => (treePhrases[k] ? wording(treePhrases[k]) : k);
function treeButton(plan, compact = false) {
  return `<button data-tree class="${compact ? 'link treeQuick' : 'secondary'}" title="${tt('title')}"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true"><path d="M10 17V8m0 7L4 9m6 3 6-5"/><circle cx="4" cy="7" r="2"/><circle cx="16" cy="5" r="2"/><circle cx="10" cy="5" r="2"/></svg>${tt(compact ? 'normal' : 'title')}${plan?.ids.length ? ' · ' + setView(plan, currentSet()).ids.length : ''}</button>`;
}
let openTree, closeTree, treeCard, drawTreeCard, redrawTree;
(() => {
  let state, paths, visible, edges, selection, filter, picked, hover;
  let frame, scale, cx, cy, w, h, ctx, canvas, art, limit, preview;
  let active = false,
    brush = 0,
    attribute = 'str';
  // Nodes that leave with the chosen one. They are red on the map until the removal is confirmed.
  let leaving = new Set();
  const histories = new WeakMap();
  const timeline = () => {
    if (!histories.has(build)) histories.set(build, { past: [], future: [] });
    return histories.get(build);
  };
  // Call before any change. A new change ends what could be redone.
  function record() {
    const { past, future } = timeline();
    past.push(state);
    if (past.length > 100) past.shift();
    future.length = 0;
  }
  const ink = ['#efc487', '#77c8ff', '#ff9382'];
  // A chosen attribute node looks like the nodes that only ever give that attribute.
  const attrInk = { str: '#e0402c', dex: '#2fb344', int: '#4a5cff' };
  function attrArt(k) {
    const line = '+25 to ' + { str: 'Strength', dex: 'Dexterity', int: 'Intelligence' }[k];
    passiveData.attrArt ??= {};
    return (passiveData.attrArt[k] ??=
      passiveData.art[passiveData.labels.find(([, stats]) => stats.length === 1 && stats[0] === line)?.[2]]);
  }
  const attrOf = (n, plan = state) =>
    n.kind === 'attr' && plan.ids.includes(n.id) ? plan.attributes[n.id] || 'str' : '';
  const groupOf = (id) => state.sets?.[id] || 0;
  const root = $('passives'),
    $t = (id) => document.getElementById('pt' + id);
  const options = (values, selected) =>
    values
      .map(
        ([key, label]) =>
          `<option value="${attr(key)}" ${key === selected ? 'selected' : ''}>${esc(label)}</option>`,
      )
      .join('');
  const ascName = (data, plan) => data.local.asc?.[data.classes[plan.cls]?.[plan.asc]] || plan.asc;
  const ascLabel = (k) => ascName(passiveData, { cls: state.cls, asc: k });
  const attrLabel = (k) => localeText({ str: 'Força', dex: 'Destreza', int: 'Inteligência' }[k]);
  const node = (id) => passiveData.nodes.get(id);
  const isRoot = (n) => n.kind === 'start' || n.kind === 'asc';
  const points = (count) => count + ' ' + tt(count === 1 ? 'cost1' : 'cost');
  const nameOf = (n) =>
    isRoot(n)
      ? n.classesStart
        ? classLabel(state.cls)
        : ascLabel(state.asc)
      : passiveText(n, state).name + (attrOf(n) ? ' · ' + attrLabel(attrOf(n)) : '');
  function trace(n) {
    const out = [];
    for (let id = n?.id; id && paths.has(id) && !selection.has(id) && paths.get(id) != null; id = paths.get(id))
      out.push(id);
    return out;
  }

  // The chosen node stays chosen until another one is tapped. Moving the map or the mouse never changes it.
  function choose(n) {
    picked = n || null;
    leaving = new Set();
    describe();
    paint();
  }
  function center(n, zoom = scale) {
    cx = n.x;
    cy = n.y;
    scale = zoom;
    clearCard(n);
    paint();
  }
  // On phones the card covers the bottom of the map. Keep the chosen node above it.
  function clearCard(n) {
    const map = canvas.getBoundingClientRect(),
      card = $t('Info').getBoundingClientRect();
    if ($t('Info').hidden || card.top >= map.bottom || card.left >= map.right) return;
    const free = card.top - map.top,
      y = (n.y - cy) * scale + h / 2;
    if (y > free - 34) cy += (y - free * 0.55) / scale;
  }
  function frameNodes(list, margin = 550) {
    if (!list.length) return;
    const xs = list.map((n) => n.x),
      ys = list.map((n) => n.y);
    cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const wide = Math.max(...xs) - Math.min(...xs) + margin,
      tall = Math.max(...ys) - Math.min(...ys) + margin;
    scale = bound(Math.min(w / wide, h / tall), 0.009, 0.34);
    paint();
  }
  function home() {
    const start = passiveRoot(state);
    const near = visible.filter((n) => Math.hypot(n.x - start.x, n.y - start.y) < 2600);
    frameNodes(near, 200);
  }
  function showBuild() {
    const chosen = state.ids.map(node).filter((n) => n && !n.ascendancyName);
    if (chosen.length) frameNodes([...chosen, passiveRoot(state)], 900);
    else home();
  }
  function draw() {
    frame = 0;
    if (!active || !ctx) return;
    const trail = new Set(trace(picked));
    const px = (n) => (n.x - cx) * scale + w / 2,
      py = (n) => (n.y - cy) * scale + h / 2;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#1b2829');
    bg.addColorStop(1, '#090d11');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const mint = '#76e6c5',
      alarm = '#ff5148';
    const connected = (n) => selection.has(n.id) || n.kind === 'start' || n.kind === 'asc';
    const hot = (n) => connected(n) || trail.has(n.id);
    for (const [a, b] of edges) {
      const x = px(a),
        y = py(a),
        u = px(b),
        v = py(b);
      if (Math.min(x, u) > w || Math.max(x, u) < 0 || Math.min(y, v) > h || Math.max(y, v) < 0) continue;
      const gone = (leaving.has(a.id) && connected(b)) || (leaving.has(b.id) && connected(a));
      const both =
          connected(a) &&
          connected(b) &&
          !(groupOf(a.id) && groupOf(b.id) && groupOf(a.id) !== groupOf(b.id)),
        guide = hot(a) && hot(b);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.lineWidth = both ? 3 : guide ? 2 : Math.max(0.7, scale * 6);
      ctx.strokeStyle = gone ? alarm : both ? ink[groupOf(a.id) || groupOf(b.id)] : guide ? mint : '#485457';
      ctx.stroke();
    }
    const marks = [];
    for (const n of visible) {
      const x = px(n),
        y = py(n);
      if (x < -65 || y < -65 || x > w + 65 || y > h + 65) continue;
      const root = isRoot(n),
        big = n.kind === 'notable' || n.kind === 'key',
        on = connected(n),
        attribute = attrOf(n),
        match = filter?.has(n.id),
        highlight = match || n === picked || n === hover || trail.has(n.id);
      const r = Math.max(
        match ? 4 : attribute ? 3 : 1.2,
        Math.min(46, scale * (root ? 92 : n.kind === 'key' ? 71 : big ? 56 : n.kind === 'jewel' ? 42 : 35)),
      );
      const label = passiveText(n, state),
        picture = (attribute && attrArt(attribute)) || label.art;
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
      const gone = leaving.has(n.id),
        tint = gone ? alarm : ink[groupOf(n.id)];
      if (highlight || on) circle(r + Math.max(3, r * 0.27), on ? tint + (gone ? '66' : '44') : '#43f7c331');
      if (r > 4) circle(r + 2, '#0b1012');
      circle(r, attribute ? attrInk[attribute] : on ? '#764722' : big ? '#493b2a' : '#263b40');
      if (r >= 6 && !root && picture && art?.naturalWidth) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(art, ...picture, x - r, y - r, 2 * r, 2 * r);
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
        on ? tint : highlight ? mint : big ? '#be9963' : '#78969b',
        attribute && r < 6 ? 1 : highlight || on ? 2.5 : big ? 1.7 : 1,
      );
      if (n === picked || (match && r > 5)) circle(r + 4, mint, n === picked ? 2.6 : 1.3);
      if ((root && r > 10) || n === picked || (big && scale > 0.47 && (!filter || match)))
        marks.push([
          x,
          y + r + 14,
          nameOf(n),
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
  function nearest(x, y, reach = 11) {
    let distance = Infinity,
      found = null;
    const wx = (x - w / 2) / scale + cx,
      wy = (y - h / 2) / scale + cy;
    for (const n of visible) {
      const dx = wx - n.x,
        dy = wy - n.y;
      if (Math.abs(dx) > Math.max(110, (reach + 5) / scale)) continue;
      const d = (dx * dx + dy * dy) * scale * scale;
      const r = Math.max(reach, scale * ({ notable: 62, key: 79, start: 100, asc: 100 }[n.kind] || 45));
      if (d < distance && d < r * r) {
        distance = d;
        found = n;
      }
    }
    return found;
  }
  const kindLabel = (n) =>
    tt('one_' + n.kind) + (n.ascendancyName && !isRoot(n) ? ' · ' + tt('one_asc') : '');
  const lines = (n) =>
    (n.recipe?.length
      ? '<small class="ptOil">' + tt('oils') + ' · ' + esc(n.recipe.join(' · ')) + '</small>'
      : '') +
    (isRoot(n) ? [] : passiveText(n, state).desc).map((s) => '<div class="ptLine">' + esc(s) + '</div>').join('');
  function describe() {
    const box = $t('Info'),
      n = picked;
    box.hidden = !n && small.matches;
    if (!n) {
      box.innerHTML = '<p class="ptHint">' + tt(matchMedia('(pointer: coarse)').matches ? 'touch' : 'click') + '</p>';
      return;
    }
    const chosen = selection.has(n.id),
      path = trace(n);
    const through = path.map(node).filter((p) => p !== n && ['notable', 'key'].includes(p.kind));
    const other = groupOf(n.id) && groupOf(n.id) !== currentSet();
    const open = box.querySelector('.ptEffects')?.open ?? !small.matches;
    const choice = chosen ? state.attributes[n.id] : attribute;
    const main = isRoot(n)
      ? ''
      : chosen
        ? `<button class="secondary" data-set-node="${n.id}">${icon('minus')}${tt('remove')}${follows(n).length > 1 ? ' · ' + points(follows(n).length) : ''}</button>`
        : path.length
          ? `<button class="primary" data-set-node="${n.id}">${icon('plus')}${tt('pick')} · ${points(path.length)}</button>`
          : `<p class="ptMissing">${tt('locked')}</p>`;
    box.innerHTML = `<div class="ptNodeHead"><div><small>${esc(kindLabel(n))}${chosen ? ' · ✓ ' + esc(wsLabel(groupOf(n.id))) : ''}</small><strong>${esc(nameOf(n))}</strong></div><button class="quiet" data-unpick aria-label="${attr(localeText('Fechar'))}">${icon('x')}</button></div>
      ${lines(n)}
      ${
        n.kind === 'attr'
          ? `<div class="ptChoice" role="group" aria-label="${tt('choose')}"><small>${tt('choose')}</small>${['str', 'dex', 'int']
              .map(
                (k) =>
                  `<button data-attr-choice="${k}" style="--attr-ink:${attrInk[k]}" aria-pressed="${k === choice}">${esc(attrLabel(k))}</button>`,
              )
              .join('')}</div>`
          : ''
      }
      ${through.length ? `<p class="ptThrough">${tt('through')} ${through.map((p) => esc(nameOf(p))).join(', ')}</p>` : ''}
      ${leaving.size ? confirmRemoval(n) : ''}
      <div class="ptActions"${leaving.size ? ' hidden' : ''}>${main}${
        chosen && !n.ascendancyName && groupOf(n.id) !== brush
          ? `<button class="secondary" data-move-node="${n.id}">${wsText('move')} ${wsLabel(brush)}</button>`
          : ''
      }<button class="secondary" data-center>${tt('center')}</button></div>
      ${
        isRoot(n)
          ? ''
          : `<details class="ptEffects"${open ? ' open' : ''}><summary>${tt('compare')}</summary>${
              other ? '<small>' + wsText('sets') + ' ' + wsLabel(groupOf(n.id)) + '</small>' : passivePreview(preview, n)
            }</details>`
      }`;
    box.scrollTop = 0;
  }
  function confirmRemoval(n) {
    const named = [...leaving].map(node).filter((p) => p !== n && ['notable', 'key', 'jewel'].includes(p.kind));
    return `<div class="ptLeaving" role="alert"><p>${tt('follow')}</p>${
      named.length ? `<p class="ptThrough">${named.map((p) => esc(nameOf(p))).join(', ')}</p>` : ''
    }<div class="ptActions"><button class="primary" data-remove-all>${icon('minus')}${tt('take')} · ${points(leaving.size)}</button><button class="secondary" data-keep>${tt('keep')}</button></div></div>`;
  }
  function tip(n, x, y) {
    const box = $t('Tip');
    box.hidden = !n || n === picked;
    if (box.hidden) return;
    const cost = trace(n).length;
    box.innerHTML = `<b>${esc(nameOf(n))}</b>${lines(n)}${cost ? '<small>+ ' + points(cost) + '</small>' : ''}`;
    const { width, height } = box.getBoundingClientRect();
    box.style.left = Math.max(6, x + 18 + width > w ? x - width - 14 : x + 18) + 'px';
    box.style.top = bound(y + 14, 6, Math.max(6, h - height - 6)) + 'px';
  }
  let job, timer;
  function stopSearch() {
    clearTimeout(timer);
    job?.terminate();
    job = null;
  }
  function examples() {
    const [fire, cold, dmg, spell] = exampleWords.map(wording);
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
      for (const id of n.links) if (n.id < id && shown.has(id)) edges.push([n, node(id)]);
    }
    const [shared, one, two, asc] = setPoints(state);
    // Each counter also chooses where new points go.
    $t('Points').innerHTML =
      [shared, one, two]
        .map(
          (count, n) =>
            `<button style="--set-ink:${ink[n]}" aria-pressed="${brush === n}" data-brush="${n}" title="${attr(tt('edit') + ' ' + wsLabel(n) + (n && count > 24 ? ' · ' + wsText('limit') : ''))}">${wsLabel(n)} <b>${count}</b>${n && count > 24 ? ' ⚠' : ''}</button>`,
        )
        .join('') +
      exchangeButton('passives') +
      `<span><i data-short="${tt('asc').slice(0, 3)}.">${tt('asc')}</i> <b>${asc}</b></span>`;
    $t('Undo').disabled = !timeline().past.length;
    $t('Redo').disabled = !timeline().future.length;
    $t('Clear').disabled = !state.ids.length;
    $t('Class').innerHTML = options(
      Object.keys(passiveData.classes)
        .map((k) => [k, classLabel(k)])
        .sort((a, b) => cmp(a[1], b[1])),
      state.cls,
    );
    $t('Asc').innerHTML = options(
      [['', tt('asc')], ...Object.keys(passiveData.classes[state.cls]).map((k) => [k, ascLabel(k)])],
      state.asc,
    );
    $t('Version').innerHTML = options(
      passiveIndex.map(({ version }, i) => [version, tt('tab') + ' ' + version + (i ? '' : ' · ' + tt('current'))]),
      state.tree,
    );
    $t('Old').hidden = state.tree === newestTree() || !state.ids.length;
    $t('Old').innerHTML =
      `<span>${tt('old')} <b>${esc(state.tree)}</b>.</span><button class="link" data-renew>${tt('renew')}</button>`;
    if (picked && !shown.has(picked.id)) picked = null;
    else if (picked) picked = node(picked.id);
    hover = null;
    $t('Tip').hidden = true;
    describe();
    search(false);
  }
  // Every change is stored at once. Undo goes back step by step.
  function store(next) {
    state = next;
    leaving = new Set();
    build.passives = state;
    clearPassiveMemo();
    if (!saveLocal(storageKey, saved))
      say('Armazenamento indisponível. Exporte sua build para preservá-la.');
    $t('Notice').textContent = '';
    refresh();
  }
  function change(next) {
    record();
    store(checkedPassives(next));
  }
  // The node and every allocated one that only connects through it.
  function follows(n) {
    const kept = new Set(checkedPassives({ ...state, ids: state.ids.filter((id) => id !== n.id) }).ids);
    return state.ids.filter((id) => !kept.has(id));
  }
  const removeAll = () => change({ ...state, ids: state.ids.filter((id) => !leaving.has(id)) });
  function allocate(n) {
    if (!n || isRoot(n)) return;
    if (selection.has(n.id)) {
      picked = n;
      const first = !leaving.size;
      leaving = new Set(follows(n));
      if (leaving.size === 1) return removeAll();
      // Others depend on it. Show them in red and ask.
      describe();
      if (first) $t('Info').querySelector('[data-remove-all]').focus({ preventScroll: true });
      clearCard(n);
      return paint();
    }
    const path = trace(n);
    if (!path.length) return;
    if (brush && n.ascendancyName) return ($t('Notice').textContent = wsText('restricted'));
    const sets = { ...state.sets },
      attributes = { ...state.attributes };
    for (const id of path) {
      if (brush) sets[id] = brush;
      if (node(id).kind === 'attr') attributes[id] = attribute;
    }
    const next = { ...state, sets, attributes, ids: [...state.ids, ...path.reverse()] };
    if (checkedPassives(next).ids.length !== next.ids.length)
      return ($t('Notice').textContent = tt('blocked'));
    change(next);
  }
  async function travel(from, to) {
    const next = from.pop();
    if (!next) return;
    to.push(state);
    if (next.tree !== state.tree) await useTree(next.tree);
    store(checkedPassives(next));
  }
  const undo = () => travel(timeline().past, timeline().future);
  const redo = () => travel(timeline().future, timeline().past);
  async function useTree(version) {
    picked = hover = null;
    await loadPassives(version);
    art = new Image();
    art.onload = paint;
    art.src = passiveData.sprites;
  }

  // Changing the version shows what happens to the points before anything is stored.
  async function offerVersion(version) {
    const from = passiveData,
      to = await fetchTree(version);
    if (!state.ids.length) {
      const cls = Object.hasOwn(to.classes, state.cls) ? state.cls : Object.keys(to.classes)[0];
      record();
      await useTree(version);
      store(checkedPassives({ cls, asc: state.asc, ids: [], tree: version }));
      return home();
    }
    const { plan, report } = movePassives(state, from, to);
    const describeNodes = (title, ids, data, plan, more = () => '') =>
      ids.length
        ? `<details${ids.length < 9 ? ' open' : ''}><summary>${title} · ${ids.length}</summary>${ids
            .map((id) => {
              const n = data.nodes.get(id);
              const text = textFrom(data, n, plan);
              return `<div class="moveRow"><b>${esc(text.name)}</b><small>${esc(text.desc.join(' · '))}</small>${more(id)}</div>`;
            })
            .join('')}</details>`
        : '';
    const spare = state.ids.length - plan.ids.length;
    showGeneral(
      tt('moveTitle') + ' · ' + from.version + ' → ' + version,
      `<div class="moveReport"><p class="moveCount"><b>${report.kept}</b> / ${state.ids.length} ${tt('keptOf')}</p>
        ${report.classChanged ? `<p class="warn">${tt('classGone')}</p>` : ''}
        ${!report.lost.length && !report.changed.length && !report.joined.length ? `<p>${tt('same')}</p>` : ''}
        ${spare > 0 ? `<p>${tt('spare')} · ${points(spare)}</p>` : ''}
        ${describeNodes(tt('lost'), report.lost, from, state)}
        ${describeNodes(tt('joined'), report.joined, to, plan)}
        ${describeNodes(tt('altered'), report.changed, to, plan)}
        <div class="shareActions"><button class="primary" data-apply-move>${tt('applyMove')}</button><button class="secondary" data-copy-move>${tt('copyMove')}</button></div></div>`,
    );
    const apply = async (copy) => {
      if (copy) {
        build = { ...structuredClone(build), name: (build.name + ' · ' + version).slice(0, 80) };
        saved.index = saved.list.push(build) - 1;
      } else record();
      $('general').close();
      await useTree(version);
      store(plan);
      showBuild();
    };
    $('contentG').querySelector('[data-apply-move]').onclick = () => apply(false);
    $('contentG').querySelector('[data-copy-move]').onclick = () => apply(true);
  }
  function textFrom(data, n, plan) {
    const inUse = passiveData;
    try {
      passiveData = data;
      return passiveText(n, plan);
    } finally {
      passiveData = inUse;
    }
  }
  const failed = () => ($t('Notice').textContent = tt('error'));

  function wire() {
    $t('Points').onclick = (e) => {
      const b = e.target.closest('[data-brush]');
      if (!b) return;
      brush = +b.dataset.brush;
      $t('Notice').textContent = '';
      refresh();
    };
    $t('Class').onchange = (e) => {
      const warn = state.ids.length;
      picked = null;
      change({ cls: e.target.value, asc: '', ids: [], tree: state.tree });
      home();
      if (warn) $t('Notice').textContent = tt('change');
    };
    $t('Asc').onchange = (e) => {
      change({ ...state, asc: e.target.value, ids: state.ids.filter((id) => !node(id)?.ascendancyName) });
      const members = visible.filter((n) => n.ascendancyName);
      if (members.length) frameNodes(members, 300);
      else home();
    };
    $t('Version').onchange = (e) => {
      const version = e.target.value;
      e.target.value = state.tree;
      offerVersion(version).catch(failed);
    };
    $t('Old').onclick = (e) => {
      if (e.target.closest('[data-renew]')) offerVersion(newestTree()).catch(failed);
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
    $t('Undo').onclick = () => undo().catch(failed);
    $t('Redo').onclick = () => redo().catch(failed);
    $t('Clear').onclick = () => change({ ...state, ids: [], attributes: {}, sets: {} });
    $t('Home').onclick = home;
    $t('Fit').onclick = () => frameNodes(visible);
    $t('In').onclick = () => zoom(1.4);
    $t('Out').onclick = () => zoom(1 / 1.4);
    const panel = $t('Panel');
    const showSearch = (open) => {
      panel.classList.toggle('open', open);
      $t('Find').setAttribute('aria-expanded', open);
      if (open) $t('Query').focus();
    };
    $t('Find').onclick = () => showSearch(true);
    $t('Hide').onclick = () => showSearch(false);
    $t('List').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-more-tree')) {
        limit += 75;
        search(false);
        return;
      }
      showSearch(false);
      choose(node(+b.dataset.jump));
      center(picked, 0.4);
    };
    $t('Info').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const data = b.dataset;
      if ('unpick' in data) choose(null);
      else if ('center' in data) center(picked, Math.max(scale, 0.34));
      else if (data.setNode) allocate(node(+data.setNode));
      else if ('removeAll' in data) removeAll();
      else if ('keep' in data) choose(picked);
      else if (data.attrChoice) {
        attribute = data.attrChoice;
        if (selection.has(picked.id))
          change({ ...state, attributes: { ...state.attributes, [picked.id]: attribute } });
        else describe();
      } else if (data.moveNode) {
        const sets = { ...state.sets };
        if (brush) sets[data.moveNode] = brush;
        else delete sets[data.moveNode];
        const next = { ...state, sets };
        if (checkedPassives(next).ids.length !== state.ids.length) $t('Notice').textContent = tt('blocked');
        else change(next);
      }
    };
    const pointers = new Map();
    let moved = false,
      startX = 0,
      startY = 0;
    const gap = () => {
      const [a, b] = pointers.values();
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const middle = () => {
      const [a, b] = pointers.values();
      return [(a.x + b.x) / 2, (a.y + b.y) / 2];
    };
    const unhover = () => {
      if (!hover) return;
      hover = null;
      $t('Tip').hidden = true;
      paint();
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      unhover();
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
        // A finger is less steady than a mouse.
        if (Math.hypot(x - startX, y - startY) > (e.pointerType === 'mouse' ? 4 : 9)) moved = true;
        if (pointers.size === 2) {
          const before = gap(),
            [ax, ay] = middle();
          pointers.set(e.pointerId, { x, y });
          const [bx, by] = middle();
          cx -= (bx - ax) / scale;
          cy -= (by - ay) / scale;
          if (before) zoom(gap() / before, bx, by);
        } else {
          if (moved) {
            unhover();
            cx -= (x - pt.x) / scale;
            cy -= (y - pt.y) / scale;
            pointers.set(e.pointerId, { x, y });
          }
        }
        paint();
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const n = nearest(x, y);
      if (n !== hover) {
        hover = n;
        canvas.style.cursor = n ? 'pointer' : 'grab';
        paint();
      }
      tip(n, x, y);
    };
    canvas.onpointerleave = unhover;
    canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
    canvas.onpointerup = (e) => {
      pointers.delete(e.pointerId);
      if (moved) return;
      const touch = e.pointerType !== 'mouse';
      const n = nearest(e.offsetX, e.offsetY, touch ? 22 : 11);
      unhover();
      if (!n) return choose(null);
      // A second click allocates. Touch always uses the button, so reading never spends a point.
      if (n === picked && !touch) return leaving.size ? choose(n) : allocate(n);
      choose(n);
      if (scale < 0.11) center(n, 0.3);
      else clearCard(n);
    };
    canvas.onkeydown = (e) => {
      if (e.key === '+' || e.key === '=') zoom(1.4);
      else if (e.key === '-') zoom(1 / 1.4);
      else if (e.key === 'Enter') allocate(picked);
      else if (e.key === 'Escape') choose(leaving.size ? picked : null);
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        cx += ({ ArrowLeft: -80, ArrowRight: 80 }[e.key] || 0) / scale;
        cy += ({ ArrowUp: -80, ArrowDown: 80 }[e.key] || 0) / scale;
        paint();
      }
    };
  }
  openTree = async (renew = false) => {
    hideGearHint();
    closeAll();
    showView('tree');
    nav();
    root.innerHTML = '<div class="ptLoading" role="status">' + tt('load') + '</div>';
    try {
      await loadPassives(build.passives?.ids?.length ? treeOf(build.passives) : build.passives?.tree);
    } catch {
      root.innerHTML = '<button data-tree class="secondary ptLoading">' + tt('error') + '</button>';
      return;
    }
    if (view !== 'tree') return;
    picked = hover = null;
    brush = 0;
    limit = 75;
    state =
      checkedPassives(build.passives) ||
      checkedPassives({
        cls: Object.hasOwn(passiveData.classes, 'Duelist') ? 'Duelist' : Object.keys(passiveData.classes)[0],
        ids: [],
        tree: passiveData.version,
      });
    root.innerHTML = `<div class="treeBar">
      <div class="treePick"><select id="ptClass" aria-label="${attr(localeText('Classe'))}"></select><select id="ptAsc" aria-label="${tt('asc')}"></select><select id="ptVersion" aria-label="${tt('version')}" title="${tt('version')}"></select></div>
      <div id="ptPoints" role="group" aria-label="${tt('edit')}"></div>
      <div class="treeActions">${combatButton()}<button id="ptUndo" title="${tt('undo')} · Ctrl+Z" aria-label="${tt('undo')}">${icon('arrow-back')}<span>${tt('undo')}</span></button><button id="ptRedo" title="${tt('redo')} · Ctrl+Y" aria-label="${tt('redo')}">${icon('arrow-back')}<span>${tt('redo')}</span></button><button id="ptClear" title="${tt('reset')}">${icon('trash')}<span>${tt('reset')}</span></button></div>
    </div>
    <div id="ptOld" hidden></div>
    <div class="treeBody">
      <div class="treeMap"><canvas id="ptMap" tabindex="0" aria-label="${tt('title')}"></canvas>
        <div class="ptTools"><button id="ptIn" aria-label="Zoom +">+</button><button id="ptOut" aria-label="Zoom −">−</button><button id="ptHome" title="${tt('root')}" aria-label="${tt('root')}">◎</button><button id="ptFit" title="${tt('map')}" aria-label="${tt('map')}">⛶</button></div>
        <button id="ptFind" class="secondary" aria-expanded="false" aria-controls="ptPanel">${icon('search')}${esc(localeText('Buscar'))}</button>
        <div id="ptTip" role="tooltip" hidden></div><div id="ptNotice" role="status"></div></div>
      <aside class="treeSide"><section id="ptInfo" aria-live="polite"></section>
        <section id="ptPanel"><div class="ptSearch"><label class="search">${icon('search')}<input type="search" id="ptQuery" maxlength="320" placeholder="${tt('search')}" aria-label="${tt('search')}"></label><button id="ptHelp" aria-expanded="false" aria-controls="ptExamples" title="${tt('syntax')}" aria-label="${tt('syntax')}">?</button><button id="ptHide" class="quiet" aria-label="${attr(localeText('Fechar'))}">${icon('x')}</button><div id="ptExamples" hidden>${examples()}</div></div>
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
        <div id="ptList"></div></section></aside>
    </div>`;
    canvas = $t('Map');
    active = true;
    resize();
    sizeObserver.observe(canvas);
    await useTree(passiveData.version);
    refresh();
    wire();
    showBuild();
    if (renew) offerVersion(newestTree()).catch(failed);
  };
  document.addEventListener('keydown', (e) => {
    if (!active || !(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.target.closest('input, textarea, select')) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    e.preventDefault();
    (key === 'y' || e.shiftKey ? redo : undo)().catch(failed);
  });
  // The plan changed outside the map, such as by swapping the sets.
  redrawTree = () => {
    if (!active) return;
    record();
    store(checkedPassives(build.passives));
  };
  closeTree = () => {
    if (!active) return;
    active = false;
    stopSearch();
    clearPassiveMemo();
    sizeObserver.disconnect();
    root.innerHTML = '';
  };
  root.addEventListener('scenario', () => {
    if (!active) return;
    clearPassiveMemo();
    refresh();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tree]')) openTree('renew' in e.target.closest('[data-tree]').dataset);
  });

  // My build shows the tree at a glance, with the names that matter.
  treeCard = () => {
    const plan = build.passives;
    const button = (label, extra = '') => `<button class="primary" data-tree${extra}>${label}</button>`;
    const title = (note) => `<div class="flex"><h2>${tt('title')}</h2><small>${note}</small></div>`;
    if (!plan?.ids?.length)
      return `<section class="box treeCard empty">${title('')}<p class="note">${tt('emptyTree')}</p>${button(tt('openTree'))}</section>`;
    const checked = checkedPassives(plan);
    if (!checked)
      return `<section class="box treeCard">${title('')}<p class="note">${tt('load')}</p>${button(tt('openTree'))}</section>`;
    const [shared, one, two, asc] = setPoints(checked);
    const names = checked.ids
      .map((id) => passiveData.nodes.get(id))
      .filter((n) => n.kind === 'key' || n.kind === 'notable')
      .sort((a, b) => (b.kind === 'key') - (a.kind === 'key'));
    const count = [
      wsText('common') + ' ' + shared,
      one && 'I ' + one,
      two && 'II ' + two,
      asc && tt('asc') + ' ' + asc,
    ].filter(Boolean);
    return `<section class="box treeCard">${title(esc([classLabel(checked.cls), ascName(passiveData, checked)].filter(Boolean).join(' · ')))}
      <button class="treeMini" data-tree aria-label="${tt('openTree')}"><canvas></canvas></button>
      <div class="treeCardBody"><p class="note">${esc(count.join(' · '))} · PoE 2 ${esc(checked.tree)}</p>
      ${checked.tree === newestTree() ? '' : `<p class="warn">${tt('old')} ${esc(checked.tree)}. <button class="link" data-tree data-renew>${tt('renew')}</button></p>`}
      <div class="treeNames">${names.map((n) => `<span class="${n.kind}" title="${attr(passiveText(n, checked).desc.join('\n'))}">${esc(passiveText(n, checked).name)}</span>`).join('')}</div>
      ${button(tt('openTree'))}</div></section>`;
  };
  drawTreeCard = () => {
    const target = document.querySelector('.treeMini canvas'),
      plan = target && checkedPassives(build.passives);
    if (!plan) return;
    const box = target.parentElement.getBoundingClientRect(),
      ratio = Math.min(devicePixelRatio || 1, 2);
    target.width = box.width * ratio;
    target.height = box.height * ratio;
    const pen = target.getContext('2d'),
      on = new Set(plan.ids);
    const start = passiveRoot(plan);
    const all = [...passiveData.nodes.values()].filter((n) => !n.ascendancyName && nodeAvailable(n, plan));
    const mine = [...all.filter((n) => on.has(n.id)), start];
    const xs = mine.map((n) => n.x),
      ys = mine.map((n) => n.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const zoomed = Math.min(box.width / (x1 - x0 + 1800), box.height / (y1 - y0 + 1800), 0.2);
    pen.setTransform(ratio * zoomed, 0, 0, ratio * zoomed, target.width / 2, target.height / 2);
    pen.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    const lit = (n) => on.has(n.id) || n === start;
    for (const bright of [false, true]) {
      pen.beginPath();
      pen.strokeStyle = bright ? '#efc487' : '#323c40';
      pen.lineWidth = (bright ? 2.4 : 1) / zoomed;
      for (const n of all)
        for (const id of n.links) {
          const other = passiveData.nodes.get(id);
          if (n.id > id || other.ascendancyName || (lit(n) && lit(other)) !== bright) continue;
          pen.moveTo(n.x, n.y);
          pen.lineTo(other.x, other.y);
        }
      pen.stroke();
      for (const n of all) {
        if (lit(n) !== bright) continue;
        const r = ({ key: 5.5, notable: 4.2, start: 7 }[n.kind] || 2.3) * (bright ? 1 : 0.7);
        pen.beginPath();
        pen.fillStyle = !bright ? '#3f4a4f' : attrInk[attrOf(n, plan)] || ink[plan.sets?.[n.id] || 0];
        pen.arc(n.x, n.y, r / zoomed, 0, 7);
        pen.fill();
      }
    }
  };
})();
