'use strict';
// Match whole canonical English lines. A conditional suffix must never become an unconditional bonus.
const treeWeapons = {
  swords: 'sword',
  maces: 'mace',
  axes: 'axe',
  staves: 'staff',
  quarterstaves: 'quarterstaff',
  flails: 'flail',
  claws: 'claw',
  daggers: 'dagger',
  bows: 'bow',
  crossbows: 'crossbow',
  spears: 'spear',
  'two handed weapons': 'two hand',
  'one handed weapons': 'one hand',
};
const parsedPassives = new Map();
function passiveRules(text, attribute = 'str') {
  const key = attribute + '|' + text;
  if (!parsedPassives.has(key)) parsedPassives.set(key, parsePassive(text, attribute));
  return parsedPassives.get(key);
}
// Exact patterns first. What they leave out goes through src/effect-grammar.js.
function parsePassive(text, attribute = 'str') {
  const exact = exactPassive(text, attribute);
  return exact.length ? exact : grammarRules(flat(text));
}
function exactPassive(text, attribute = 'str') {
  const line = flat(text);
  const effects = (keys, value, scope) => keys.split(' ').map((key) => ({ key, value, scope }));
  let m;
  const special = combatRule(line);
  if (special.length) return special;
  const damage = itemDamageRule(line);
  if (damage) return [{ damage }];
  if ((m = line.match(/^([+-]?[\d.]+) to (.+)$/))) {
    const key = {
      'any attribute': attribute,
      'all attributes': 'str dex int',
      strength: 'str',
      intelligence: 'int',
      dexterity: 'dex',
      'maximum life': 'life',
      'maximum mana': 'mana',
      spirit: 'spirit',
      'accuracy rating': 'acc',
      'stun threshold': 'stun',
      armour: 'Armour',
      'evasion rating': 'Evasion',
      'maximum energy shield': 'EnergyShield',
    }[m[2]];
    if (typeof key === 'string') return effects(key, +m[1]);
  }
  if ((m = line.match(/^([+-]?[\d.]+)% to (fire|cold|lightning|chaos|all elemental) resistance[s]?$/)))
    return effects(m[2] === 'all elemental' ? 'fire cold lightning' : m[2], +m[1]);
  if ((m = line.match(/^regenerate ([\d.]+)% of (?:maximum )?life per second$/)))
    return effects('lifePct', +m[1]);
  if ((m = line.match(/^allies in your presence regenerate ([\d.]+)% of your maximum life per second$/)))
    return effects('allyLifePct', +m[1]);
  if (line === '15% more maximum life') return effects('moreMaxLife', 15);
  if (line === '25% more damage against heavy stunned enemies')
    return [{ key: 'heavyMore', value: 25, when: 'stunned' }];
  if (line === '20% more damage against heavy stunned enemies with maces')
    return [{ key: 'heavyMaceMore', value: 20, scope: 'weapon:mace', when: 'stunned' }];
  if ((m = line.match(/^minions deal ([\d.]+)% increased damage$/))) return effects('minion', +m[1]);
  if (!(m = line.match(/^([\d.]+)% (increased|reduced) (.+)$/))) return [];
  const amount = +m[1] * (m[2] === 'reduced' ? -1 : 1);
  let stat = m[3],
    scope;
  if (stat === 'critical spell damage bonus') return effects('critDmg', amount, 'spell');
  if (stat === 'critical damage bonus for attack damage') return effects('critDmg', amount, 'attack');
  if (stat === 'elemental damage with attacks') return effects('elementalAttack', amount);
  if (stat === 'physical damage with attacks') return effects('physicalAttack', amount);
  if (
    (m = stat.match(
      /^(.+) (?:with|for) (attacks|spells|(?:elemental|fire|cold|lightning|chaos|physical|plant|projectile|melee|bow|trap|sword|slam|strike|ambushing) skills)$/,
    ))
  ) {
    scope = m[2].replace(/ skills$|s$/, '');
    stat = m[1];
  } else if (
    (m = stat.match(/^(damage|attack speed|critical hit chance|critical damage bonus) with (.+)$/)) &&
    Object.hasOwn(treeWeapons, m[2])
  ) {
    scope = 'weapon:' + treeWeapons[m[2]];
    stat = m[1];
  }
  const codes = {
    ...rates,
    'projectile damage': 'projectileDmg',
    'area damage': 'areaDmg',
    'damage over time': 'dotDmg',
    'damage with hits': 'hitsDmg',
    'attack and cast speed': 'attack cast',
    'skill speed': 'attack cast',
    armour: 'incArmour',
    'evasion rating': 'incEvasion',
    'maximum energy shield': 'incEnergyShield',
    'armour and evasion rating': 'incArmour incEvasion',
    'armour and energy shield': 'incArmour incEnergyShield',
    'evasion rating and energy shield': 'incEvasion incEnergyShield',
  };
  return Object.hasOwn(codes, stat) ? effects(codes[stat], amount, scope) : [];
}
// The tree breaks long effects into several lines. Join the ones that continue.
function joinedLines({ stats, desc }) {
  const same = desc.length === stats.length,
    out = [];
  stats.forEach((line, i) => {
    const local = same ? desc[i] : line;
    if (out.length && /^(?:[a-z]|used |\d+ Mana)/.test(line)) {
      const last = out.at(-1);
      last[0] += ' ' + line;
      last[1] += ' ' + local;
    } else out.push([line, local]);
  });
  // A translation that is already joined has one line for each effect.
  return !same && desc.length === out.length ? out.map(([english], i) => [english, desc[i]]) : out;
}
function passiveLines(plan, n) {
  const text = passiveText(n, plan);
  if (
    text.english === 'Wildsurge Incantation' &&
    flat(text.stats.join(' ')) ===
      'storm and plant spells: deal 50% more damage cost 50% less have 75% less duration'
  )
    return [{ name: text.name, line: text.desc.join(' '), rules: [{ key: 'wildsurge', value: 1 }] }];
  return joinedLines(text).map(([english, line]) => ({
    name: text.name,
    line,
    english,
    rules: passiveRules(english, plan.attributes?.[n.id] || 'str'),
  }));
}
function applyStatLines(t, inc, name, line, rules) {
  for (const r of rules) {
    noteCondition(t.conditions, r, name + ' · ' + line);
    if (r.when && !meetsCondition(r.when)) {
      if (!t.waiting.some((other) => other.name === name && other.line === line)) t.waiting.push({ name, line });
      continue;
    }
    if (r.step) t.perRage.push(r);
    else if (r.per) t.counted.push({ ...r, name, line });
    else if (r.damage) t.damageRules.push({ ...r.damage, source: name, text: line });
    else addRule(t, inc, r);
  }
}
// "Allocates X" on an amulet gives the notable without a point.
function anointed(t, inc, item, name) {
  if (typeof passiveData === 'undefined' || !passiveData) return false;
  const plan = build.passives || { cls: '', asc: '', ids: [], attributes: {} };
  const node = [...passiveData.nodes.values()].find((n) => n.kind === 'notable' && flat(passiveText(n, plan).english) === name);
  if (!node) return false;
  if (plan.ids.includes(node.id) || t.anointed?.has(node.id)) return true;
  (t.anointed ??= new Set()).add(node.id);
  for (const { name: title, line, english, rules } of passiveLines(plan, node)) {
    if (!rules.length && !tally(t, english, line)) t.unmodeled.push({ name: item.n + ' · ' + title, line });
    applyStatLines(t, inc, item.n + ' · ' + title, line, rules);
  }
  return true;
}
function equipmentEffects(t, inc, item, str) {
  const line = flat(str);
  if (line.startsWith('allocates ')) return anointed(t, inc, item, line.slice(10));
  const names = {
    'avatar of fire': ['75% of damage converted to fire damage', 'deal no non-fire damage'],
    'blood magic': ['you have no mana', 'skill mana costs converted to life costs'],
    'eldritch battery': ['convert 100% of maximum energy shield to maximum mana', 'mana costs are doubled'],
    'ancestral bond': ['totems reserve 75 spirit each', 'your totem limit is doubled'],
    'pain attunement': ['deal 20% more damage for 8 seconds when you are hit by an enemy when on low life'],
  };
  if (Object.hasOwn(names, line)) {
    if (!t.keystones.has(line)) {
      t.keystones.add(line);
      for (const effect of names[line]) applyStatLines(t, inc, item.n, str, combatRule(effect));
    }
    // Remaining effects of these two keystones still require a manual check.
    return !['ancestral bond', 'pain attunement'].includes(line);
  }
  const rules = passiveRules(line);
  if (!rules.length) return false;
  applyStatLines(t, inc, item.n, str, rules);
  return true;
}
function applyPassives(t, inc, plan) {
  for (const id of plan.ids) {
    const n = passiveData.nodes.get(id);
    if (!n) continue;
    if (n.kind === 'key') t.keystones.add(flat(passiveText(n, plan).english));
    for (const { name, line, english, rules } of passiveLines(plan, n)) {
      if (!rules.length && !tally(t, english, line)) t.unmodeled.push({ name, line });
      applyStatLines(t, inc, name, line, rules);
    }
  }
  t.passiveSpirit = t.spirit - baseStats().spirit;
}
function passiveGear(gear, g, tagged, cfg) {
  const out = { ...gear };
  const twoHanded = ['bow', 'crossbow', 'staff', 'talisman', 'trap'];
  const fits = (scope) => {
    if (!scope.startsWith('weapon:')) return scope === 'elemental' ? ['fire', 'cold', 'lightning'].some(tagged) : tagged(scope);
    if (!tagged('attack')) return false;
    const weapons = skillWeapons(gear, g, tagged);
    const w = weapons[cfg.hand] || weapons[0];
    if (!w) return false;
    const kind = flat(weaponKind(w.x)),
      required = scope.slice(7).replace('quarterstaff', 'staff');
    if (required.endsWith(' hand'))
      return kind.startsWith(required + ' ') || (!/^(one|two) hand /.test(kind) && (required === 'two hand') === twoHanded.includes(kind));
    return kind.replace(/^(one|two) hand /, '') === required;
  };
  const reaches = (r) => !r.scope || r.scope.split('+').every(fits);
  for (const r of gear.scoped) if (reaches(r)) out[r.key] = (out[r.key] || 0) + r.value;
  if (gear.mores) out.mores = gear.mores.filter((r) => !r.scope || reaches(r)).map((r) => ({ ...r, scope: undefined }));
  return out;
}

const passivePhrases = {
  node: ['Efeito isolado do nó', 'Node alone', 'Solo este nodo', 'Ce nœud seul', 'Nur dieser Knoten'],
  unchanged: [
    'Sem mudança calculada',
    'No calculated change',
    'Sin cambio calculado',
    'Aucun changement calculé',
    'Keine berechnete Änderung',
  ],
  pending: ['Fora da simulação', 'Not simulated', 'Sin simular', 'Non simulé', 'Nicht simuliert'],
  equip: [
    'Equipe uma habilidade para comparar.',
    'Equip a skill to compare.',
    'Equipa una habilidad para comparar.',
    'Équipez une compétence pour comparer.',
    'Zum Vergleich Fertigkeit ausrüsten.',
  ],
  changed: [
    'Altera os valores de',
    'Changes stats for',
    'Cambia valores de',
    'Modifie les valeurs de',
    'Werte geändert für',
  ],
  fromLevel: [
    'Vida, mana, precisão e atributos vêm do nível, da classe, dos itens e da árvore. O Espírito inclui o que a campanha dá até esse nível.',
    'Life, mana, accuracy and attributes come from the level, the class, the items and the tree. Spirit includes what the campaign gives up to that level.',
    'La vida, el maná, la precisión y los atributos salen del nivel, la clase, los objetos y el árbol. El Espíritu incluye lo que da la campaña hasta ese nivel.',
    'La vie, le mana, la précision et les attributs viennent du niveau, de la classe, des objets et de l’arbre. L’Esprit inclut ce que donne la campagne jusqu’à ce niveau.',
    'Leben, Mana, Genauigkeit und Attribute kommen von Stufe, Klasse, Gegenständen und Baum. Der Wille enthält, was die Kampagne bis zu dieser Stufe gibt.',
  ],
  missing: [
    'Árvore indisponível. Cálculo sem passivas.',
    'Tree unavailable. Passives excluded.',
    'Árbol no disponible. Sin pasivas.',
    'Arbre indisponible. Passifs exclus.',
    'Baum nicht verfügbar. Ohne Passive.',
  ],
  tallies: ['Outros bônus somados', 'Other bonuses, added up', 'Otros bonos sumados', 'Autres bonus additionnés', 'Weitere Boni, summiert'],
  tallyNote: [
    'Soma dos itens e da árvore. Estes ainda não mudam o DPS mostrado.',
    'Total from items and the tree. These do not change the DPS shown yet.',
    'Suma de los objetos y el árbol. Todavía no cambian el DPS mostrado.',
    'Total des objets et de l’arbre. Ils ne changent pas encore le DPS affiché.',
    'Summe aus Gegenständen und Baum. Sie ändern den angezeigten DPS noch nicht.',
  ],
  campaign: ['Campanha', 'Campaign', 'Campaña', 'Campagne', 'Kampagne'],
};
const ptxt = (k) => wording(passivePhrases[k]);

function passiveDelta(a, b) {
  const first = a.damage,
    second = b.damage;
  const diff = (x, y, title) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(y - x) < 0.00001) return null;
    const pct = x ? ((y - x) / x) * 100 : null;
    return {
      label: dtxt(title),
      from: damageNumber(x),
      to: damageNumber(y),
      delta: pct === null ? '' : (pct > 0 ? '+' : '') + damageNumber(pct) + '%',
      down: y < x,
    };
  };
  const delta =
    (damageMetric(first) === damageMetric(second) &&
      diff(damageValue(first), damageValue(second), damageMetric(first))) ||
    diff(first.dot?.value, second.dot?.value, 'dotDps') ||
    diff(first.hit, second.hit, 'hit');
  if (delta) return delta;
  for (const k of ['poison', 'ignite', 'bleeding']) {
    const x = first.ailments?.find((a) => a.k === k),
      y = second.ailments?.find((a) => a.k === k);
    const impact = diff(x?.value || 0, y?.value || 0, k);
    if (impact) return { ...impact, label: dtxt(k) + ' /s' };
    if (x && y && x.duration !== y.duration)
      return {
        label: dtxt(k),
        from: damageNumber(x.duration) + ' s',
        to: damageNumber(y.duration) + ' s',
        delta: '',
      };
  }
  const base = new Map(a.rows.map(([k, , v]) => [k, v]));
  for (const [key, start, value] of b.rows) {
    const old = base.get(key) ?? start;
    if (old !== value) return { label: localeText(key), from: old, to: value, delta: '' };
  }
  for (const [key, start, value] of a.rows)
    if (value !== start && !b.rows.some((row) => row[0] === key))
      return { label: localeText(key), from: value, to: start, delta: '' };
  return null;
}
// Per draft, cache repeated effects by canonical line, allocation direction and chosen attribute.
// The alternate loadout changes just this node, even when it is a path to other allocations.
let passiveMemo;
function clearPassiveMemo() {
  passiveMemo = null;
}
function alternateGear(plan, node, allocated, current, rules) {
  if (!rules.length) return null;
  // Combat bonuses are additive inputs. Reuse the equipped rolls for the many
  // nodes with only these lines. Re-evaluate derived defences and resources in full.
  if (
    rules.every(
      (r) =>
        !r.scope &&
        !r.when &&
        !r.step &&
        !r.damage &&
        !r.more &&
        !r.per &&
        /^(?:attack|cast|area|cooldown|crit|critDmg|damage|spell|physical|elemental|melee|attackDmg|coldDmg|fireDmg|lightningDmg|chaosDmg|projectileDmg|areaDmg|physicalAttack|elementalAttack|hitsDmg|dotDmg|minion|eff)$/.test(
          r.key,
        ),
    )
  ) {
    const copy = { ...current };
    for (const { key, value } of rules) copy[key] = (copy[key] || 0) + (allocated ? -value : value);
    return copy;
  }
  return gearTotals({
    ...plan,
    ids: allocated ? plan.ids.filter((id) => id !== node.id) : [...plan.ids, node.id],
  });
}
function passiveComparison(plan, node) {
  if (!passiveMemo || passiveMemo.plan !== plan)
    passiveMemo = { plan, gear: gearTotals(plan), skills: new Map(), pairs: new Map() };
  const memo = passiveMemo;
  const allocated = plan.ids.includes(node.id);
  const key = JSON.stringify([allocated, plan.attributes[node.id] || 'str', passiveText(node, plan).stats]);
  if (!memo.pairs.has(key)) {
    const lines = passiveLines(plan, node);
    const rules = lines.flatMap((l) => l.rules);
    const alternative = alternateGear(plan, node, allocated, memo.gear, rules);
    const affectsSkill = rules.some(
      (r) =>
        r.damage ||
        r.scope ||
        r.more ||
        r.per ||
        !/^(?:incArmour|incEvasion|incEnergyShield|Armour|Evasion|EnergyShield|mana|dex|int|mpMult|light|spirit|acc|accInc|move|fire|cold|lightning|chaos|stun|rarity|esRate|charges|lifePct|manaRegen)$/.test(
          r.key,
        ),
    );
    const cache = new Map();
    const delta = (g) => {
      if (!alternative || !affectsSkill) return null;
      if (!memo.skills.has(g.id)) memo.skills.set(g.id, statEngine(g, undefined, memo.gear));
      if (!cache.has(g.id)) {
        const current = memo.skills.get(g.id),
          alt = statEngine(g, undefined, alternative);
        cache.set(g.id, allocated ? passiveDelta(alt, current) : passiveDelta(current, alt));
      }
      return cache.get(g.id);
    };
    const [from, to] = allocated ? [alternative, memo.gear] : [memo.gear, alternative];
    const stats = () =>
      alternative
        ? Object.entries(metricLabels)
            .filter(([k]) => from[k] !== to[k] && Number.isFinite(from[k]) && Number.isFinite(to[k]))
            .map(
              ([k, label]) => translateLabel(label) + ' ' + damageNumber(from[k]) + ' → ' + damageNumber(to[k]),
            )
        : [];
    memo.pairs.set(key, {
      delta,
      get stats() {
        return stats();
      },
    });
  }
  return memo.pairs.get(key);
}
function passivePreview(plan, node) {
  const { delta, stats } = passiveComparison(plan, node);
  const skills = skillListBuild().filter((g) => inSet(g.id)),
    same = [],
    changed = [];
  for (const g of skills) {
    const d = delta(g);
    if (!d) {
      same.push(g.n);
      continue;
    }
    changed.push(
      `<div class="ptImpact${d.down ? ' ptLoss' : ''}"><strong>${esc(g.n)}</strong><b>${esc(d.delta)}</b><span>${esc(d.label)} · ${esc(d.from)} → ${esc(d.to)}</span></div>`,
    );
  }
  const lines = passiveLines(plan, node);
  const unmodeled = lines.filter((l) => !l.rules.length && !tally({ tallies: new Map() }, l.english || l.line, l.line));
  const added = lines.filter((l) => !l.rules.length && !unmodeled.includes(l));
  const waiting = lines.filter((l) =>
    l.rules.some((r) => (r.when && !meetsCondition(r.when)) || (r.step && !(build.combat?.rage >= r.step))),
  );
  const pen = lines.some((l) =>
    l.rules.some(
      (r) =>
        r.key?.startsWith('pen') &&
        !(r.key === 'penElemental' ? hitElements : [r.key.slice(3)]).some((el) => build.combat?.[el] > 0),
    ),
  );
  return `<div class="ptCompare"><div class="ptKicker">${ptxt('node')}</div>
     ${waiting.length ? '<small class="ptMissing">' + dtxt('waiting') + ' · ' + esc(waiting.map((l) => l.line).join(' · ')) + '</small>' : ''}
     ${pen ? '<small class="ptMissing">' + ct('resWait') + '</small>' : ''}
     ${changed.join('')}${!skills.length ? '<small>' + ptxt('equip') + '</small>' : ''}
     ${stats.length ? '<small class="ptGlobal">' + esc(stats.join(' · ')) + '</small>' : ''}
     ${same.length ? `<details><summary>${ptxt('unchanged')} · ${same.length}</summary>${esc(same.join(' · '))}</details>` : ''}
     ${added.length ? '<small class="ptGlobal">' + esc(ptxt('tallies')) + ' · ' + esc(added.map((l) => l.line).join(' · ')) + '</small>' : ''}
     ${unmodeled.length ? `<details class="ptMissing"><summary>${ptxt('pending')} · ${unmodeled.length}</summary>${unmodeled.map((l) => '<div>' + esc(l.line) + '</div>').join('')}</details>` : ''}</div>`;
}
function passiveSummary(t) {
  if (!build.passives?.ids?.length) return '';
  if (!passiveData) return '<p class="ptMissing">' + ptxt('missing') + '</p>';
  if (!t.unmodeled?.length) return '';
  const entries = [...new Set(t.unmodeled.map((l) => l.name + ' · ' + l.line))];
  return (
    '<details class="unmapped"><summary>' +
    tt('normal') +
    ' · ' +
    ptxt('pending') +
    ' · ' +
    entries.length +
    '</summary>' +
    entries.map((l) => '<p>' + esc(l) + '</p>').join('') +
    '</details>'
  );
}
