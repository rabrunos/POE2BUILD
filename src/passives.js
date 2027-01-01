'use strict';
// Only identifiers are stored in a build. Descriptions, links and effects always come from the snapshot.
let passiveData, passiveLoad;
const passivePack = 'data/passives/';
// Spanish text is stored under an older PoE2DB code.
const passiveLanguage = () => (uiLanguage === 'es' ? 'sp' : uiLanguage);
async function passiveFile(root, name) {
  const response = await fetch(root + name + '.bin', {
    cache: 'no-cache',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error(name);
  const gzip = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(gzip).json();
}
async function loadPassives() {
  if (passiveData) return passiveData;
  if (passiveLoad) return passiveLoad;
  passiveLoad = (async () => {
    const read = async (root) => {
      const [data, local] = await Promise.all([
        passiveFile(root, 'tree'),
        uiLanguage === 'en' ? {} : passiveFile(root, passiveLanguage()).catch(() => ({})),
      ]);
      if (!data.classes || data.nodes?.length < 4700 || !data.labels) throw Error('Missing passive data');
      return { ...data, local, root };
    };
    let snap = await read(passivePack);
    if (automatic && navigator.onLine) {
      try {
        const remote = 'https://raw.githubusercontent.com/rabrunos/POE2BUILD/main/' + passivePack;
        const res = await fetch(remote + 'version.json', {
          cache: 'no-cache',
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          const info = await res.json();
          if (/^v\d+\.\d+\.\d+$/.test(info.release) && later(info.release.slice(1), snap.release.slice(1))) {
            const newer = await read(remote);
            if (newer.release === info.release) snap = newer;
          }
        }
      } catch {} // Keep the bundled snapshot available offline.
    }
    const nodes = new Map();
    for (const [id, x, y, label, kind, out, variants, flags] of snap.nodes)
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
    passiveData = { ...snap, nodes };
    return passiveData;
  })().finally(() => {
    passiveLoad = null;
  });
  return passiveLoad;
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
  if (!value || !passiveData || !Object.hasOwn(passiveData.classes, value.cls)) return null;
  const asc = Object.hasOwn(passiveData.classes[value.cls], value.asc) ? value.asc : '';
  const plan = { cls: value.cls, asc, ids: [], attributes: {}, release: passiveData.release };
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
