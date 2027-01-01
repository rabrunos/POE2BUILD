'use strict';
// Only identifiers are stored in a build. Descriptions, links and effects always come from the snapshot.
// Each game version keeps its own snapshot. passiveData is the one the open build uses.
let passiveData, passiveIndex;
const passivePack = 'data/passives/';
const passiveTrees = new Map(),
  passiveLoads = new Map();
// Builds saved before trees had versions all used this one.
const firstTree = '1.0';
const treeOf = (plan) => plan?.tree || firstTree;
// Spanish text is stored under an older PoE2DB code.
const passiveLanguage = () => (uiLanguage === 'es' ? 'sp' : uiLanguage);
async function passiveFile(version, name) {
  const response = await fetch(passivePack + version + '/' + name + '.bin', {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error(name);
  const gzip = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(gzip).json();
}
async function loadPassiveIndex() {
  if (passiveIndex) return passiveIndex;
  const response = await fetch(passivePack + 'index.json', {
    cache: 'no-cache',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error('Missing tree list');
  return (passiveIndex = await response.json());
}
const newestTree = () => passiveIndex?.[0]?.version || passiveData?.version;
async function readTree(version) {
  const [data, local] = await Promise.all([
    passiveFile(version, 'tree'),
    uiLanguage === 'en' ? {} : passiveFile(version, passiveLanguage()).catch(() => ({})),
  ]);
  if (!data.classes || data.nodes?.length < 2500 || !data.labels) throw Error('Missing passive data');
  const nodes = new Map();
  for (const [id, x, y, label, kind, out, variants, flags] of data.nodes)
    nodes.set(id, { id, x, y, label, kind, out, variants, ...flags, links: new Set() });
  for (const node of nodes.values()) {
    for (const id of node.out) {
      const other = nodes.get(id);
      if (other && node.ascendancyName === other.ascendancyName) {
        node.links.add(id);
        other.links.add(node.id);
      }
    }
  }
  return { ...data, local, nodes, sprites: passivePack + (data.sprite || version) + '/skills.webp' };
}
// Read one tree without changing the one in use. Omit the version for the newest.
async function fetchTree(version) {
  const index = await loadPassiveIndex();
  version ||= index[0].version;
  if (!index.some((t) => t.version === version)) throw Error('Unknown tree ' + version);
  if (!passiveTrees.has(version)) {
    if (!passiveLoads.has(version))
      passiveLoads.set(
        version,
        readTree(version).finally(() => passiveLoads.delete(version)),
      );
    passiveTrees.set(version, await passiveLoads.get(version));
  }
  return passiveTrees.get(version);
}
async function loadPassives(version) {
  return (passiveData = await fetchTree(version));
}
function passiveText(node, plan) {
  const label = node.variants[plan.asc] ?? node.variants[plan.cls] ?? node.label;
  const [english, stats, art] = passiveData.labels[label];
  const [name, desc] = passiveData.local[label] || [english, stats];
  return { english, stats, name, desc, art: passiveData.art[art] };
}
function passiveRoot(plan) {
  return [...passiveData.nodes.values()].find((n) => n.classesStart?.includes(plan.cls));
}
function nodeAvailable(n, plan) {
  if (!n) return false;
  if (n.classesStart) return n.classesStart.includes(plan.cls);
  if (n.ascendancyName && n.ascendancyName !== (plan.asc === 'Abyssal Lich' ? 'Lich' : plan.asc))
    return false;
  const lock = n.unlockConstraint;
  return (
    !lock ||
    ((!lock.ascendancy || lock.ascendancy === plan.asc) &&
      (!lock.nodes || lock.nodes.some((id) => plan.ids.includes(id))))
  );
}
// Retain a single tree. A common path cannot require either set, and
// exclusive paths can only start at common or same-set allocations.
function setView(plan, group) {
  if (!plan?.sets) return plan;
  const ids = plan.ids.filter((id) => !plan.sets[id] || plan.sets[id] === group);
  return { ...plan, ids };
}
function setPoints(plan) {
  const counts = [0, 0, 0, 0];
  for (const id of plan.ids) counts[passiveData?.nodes.get(id)?.ascendancyName ? 3 : plan.sets?.[id] || 0]++;
  return counts;
}
function passivePaths(plan, onlyAllocated = false, group = 0) {
  const ids = new Set(plan.ids),
    parents = new Map(),
    queue = [];
  for (const node of passiveData.nodes.values()) {
    if ((node.classesStart || node.kind === 'asc') && nodeAvailable(node, plan)) {
      parents.set(node.id, null);
      queue.push(node);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    for (const id of node.links) {
      if (parents.has(id) || (onlyAllocated && !ids.has(id))) continue;
      const other = passiveData.nodes.get(id);
      if (!nodeAvailable(other, plan) || other.variantRequirement || other.isOnlyWeaponSet) continue;
      if (plan.sets?.[id] && plan.sets[id] !== group) continue;
      parents.set(id, node.id);
      queue.push(other);
    }
  }
  if (onlyAllocated) return parents;
  // Shortest additional path can start from any connected allocation.
  const starts = passivePaths(plan, true, group);
  const todo = [...starts.keys()];
  for (let i = 0; i < todo.length; i++) {
    const from = todo[i];
    for (const id of passiveData.nodes.get(from).links) {
      if (!parents.has(id) || starts.has(id)) continue;
      starts.set(id, from);
      todo.push(id);
    }
  }
  return starts;
}
function checkedPassives(value) {
  if (!value || !passiveData || treeOf(value) !== passiveData.version || !Object.hasOwn(passiveData.classes, value.cls)) return null;
  const asc = Object.hasOwn(passiveData.classes[value.cls], value.asc) ? value.asc : '';
  const plan = { cls: value.cls, asc, ids: [], attributes: {}, tree: passiveData.version };
  plan.ids = [...new Set(Array.isArray(value.ids) ? value.ids : [])].filter((id) => {
    const n = passiveData.nodes.get(id);
    return n && !['start', 'asc'].includes(n.kind);
  });
  const sets = {};
  for (const id of plan.ids) {
    const group = value.sets?.[id];
    if ([1, 2].includes(group) && !passiveData.nodes.get(id).ascendancyName) sets[id] = group;
  }
  if (Object.keys(sets).length) plan.sets = sets;
  // A removed prerequisite can also lock another connected branch.
  while (plan.ids.length) {
    const previous = plan.ids.length;
    const routes = [0, 1, 2].map((group) =>
      group && !plan.sets ? null : passivePaths(setView(plan, group), true, group),
    );
    plan.ids = plan.ids.filter((id) => routes[sets[id] || 0].has(id));
    if (previous === plan.ids.length) break;
  }
  const kept = new Set(plan.ids);
  for (const id of Object.keys(sets)) if (!kept.has(+id)) delete sets[id];
  if (!Object.keys(sets).length) delete plan.sets;
  for (const id of plan.ids)
    if (passiveData.nodes.get(id).kind === 'attr')
      plan.attributes[id] = ['str', 'dex', 'int'].includes(value.attributes?.[id])
        ? value.attributes[id]
        : 'str';
  return plan;
}

// Move points to another version of the tree. Nodes keep their number between versions. A renumbered
// node is found by its text. Broken routes are joined again only with points that were lost.
function movePassives(plan, from, to) {
  const inUse = passiveData;
  const same = (a, b) =>
    JSON.stringify([from.labels[a.label].slice(0, 2), a.kind]) ===
    JSON.stringify([to.labels[b.label].slice(0, 2), b.kind]);
  try {
    passiveData = to;
    const cls = Object.hasOwn(to.classes, plan.cls) ? plan.cls : Object.keys(to.classes)[0];
    const base = { cls, asc: plan.asc, tree: to.version, ids: [], attributes: {}, sets: {} };
    const report = { lost: [], changed: [], joined: [], classChanged: cls !== plan.cls };
    const origin = new Map(),
      free = new Set(plan.ids);
    for (const id of plan.ids) {
      const old = from.nodes.get(id);
      let node = to.nodes.get(id);
      if (!node && old) {
        let best = 1500;
        for (const other of to.nodes.values()) {
          const gap = Math.hypot(other.x - old.x, other.y - old.y);
          if (gap >= best || free.has(other.id) || origin.has(other.id)) continue;
          if (other.ascendancyName !== old.ascendancyName || !same(old, other)) continue;
          best = gap;
          node = other;
        }
      }
      if (!node) continue;
      origin.set(node.id, id);
      base.ids.push(node.id);
      if (plan.attributes?.[id]) base.attributes[node.id] = plan.attributes[id];
      if (plan.sets?.[id]) base.sets[node.id] = plan.sets[id];
    }
    const wanted = new Set(base.ids);
    let result = checkedPassives(base);
    for (;;) {
      const spare = plan.ids.length - result.ids.length;
      const has = new Set(result.ids);
      const routes = passivePaths(setView(result, 0), false, 0);
      let best = null;
      for (const id of wanted) {
        if (has.has(id) || base.sets[id] || to.nodes.get(id)?.ascendancyName) continue;
        const route = [];
        for (let at = id; at != null && !has.has(at); at = routes.get(at)) {
          if (!routes.has(at)) break;
          if (routes.get(at) != null) route.push(at);
        }
        const extra = route.filter((at) => !wanted.has(at)).length;
        if (route.length && (!best || extra < best.extra)) best = { route, extra };
      }
      // Joining a branch may never cost more points than the build had.
      if (!best || best.route.length > spare) break;
      const ids = [...result.ids, ...best.route.reverse()];
      const next = checkedPassives({ ...base, ids: [...ids, ...[...wanted].filter((id) => !ids.includes(id))] });
      if (next.ids.length <= result.ids.length || next.ids.length > plan.ids.length) {
        const only = checkedPassives({ ...base, ids });
        if (only.ids.length <= result.ids.length) break;
        result = only;
      } else result = next;
    }
    const kept = new Set(result.ids.map((id) => origin.get(id)).filter((id) => id != null));
    report.lost = plan.ids.filter((id) => !kept.has(id));
    report.joined = result.ids.filter((id) => !origin.has(id));
    report.changed = result.ids.filter((id) => {
      const old = from.nodes.get(origin.get(id));
      return old && !same(old, to.nodes.get(id));
    });
    report.kept = kept.size;
    return { plan: result, report };
  } finally {
    passiveData = inUse;
  }
}
// Each build keeps its own version of the tree. Load it before its points are read.
function syncTree() {
  const plan = build.passives;
  if (!plan?.ids?.length || passiveData?.version === treeOf(plan)) return;
  clearPassiveMemo();
  passiveData = passiveTrees.get(treeOf(plan));
  if (passiveData) return;
  loadPassives(treeOf(plan)).then(
    () => {
      if (build.passives !== plan) return syncTree();
      if (view === 'plan') drawBuild();
      else if (view === 'app') renderRack();
    },
    () => {},
  );
}
