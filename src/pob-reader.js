'use strict';
function flat(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[‐–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}
function sourceKey(kind, name, base = '') {
  return kind + '|' + flat(name) + (name === 'Grand Spectrum' ? '|' + flat(base) : '');
}
function tokens(s) {
  return String(s).match(/\d+(?:[.,]\d+)?/g) || [];
}
function form(s) {
  return flat(s)
    .replace(/\d+(?:[.,]\d+)?/g, '#')
    .replace(/[\s()]/g, '');
}
function diffRows(before, after) {
  const b = before.slice(),
    a = after.slice(),
    changes = [];
  for (let i = b.length - 1; i >= 0; i--) {
    const j = a.findIndex((v) => flat(v) === flat(b[i]));
    if (j >= 0) {
      a.splice(j, 1);
      b.splice(i, 1);
    }
  }
  for (const old of b) {
    let j = a.findIndex((v) => form(v) === form(old));
    if (j < 0 && old.startsWith('Grants Skill:'))
      j = a.findIndex(
        (v) =>
          v.startsWith('Grants Skill:') &&
          v.replace(/^Grants Skill: (?:Level \S+ )?/, '') ===
            old.replace(/^Grants Skill: (?:Level \S+ )?/, ''),
      );
    changes.push([old, j < 0 ? '' : a.splice(j, 1)[0]]);
  }
  for (const now of a) changes.push(['', now]);
  return changes;
}
function simpleLang(a, b) {
  return (
    tokens(a)
      .map((n) => Number(n.replace(',', '.')))
      .join('/') ===
    tokens(b)
      .map((n) => Number(n.replace(',', '.')))
      .join('/')
  );
}
function updatedPT(pt, old, now) {
  if (!pt || !old || !now || form(old) !== form(now) || !simpleLang(pt, old)) return now;
  const nums = tokens(now);
  let i = 0;
  return pt.replace(/\d+(?:[.,]\d+)?/g, (n) => {
    let v = nums[i++];
    return n.includes(',') ? v.replace('.', ',') : v;
  });
}
function parsePob(files, templates = {}) {
  const records = Object.create(null),
    abilities = new Map(),
    gemBlocks = [];
  const tag = (block, key) =>
    block
      .match(new RegExp('(?:^|\\n)\\s*' + key + ' = "((?:[^"\\\\]|\\\\.)*)"'))?.[1]
      .replace(/\\n/g, ' ')
      .replace(/\\"/g, '"') || '';
  const add = (rec, key = sourceKey(rec.kind, rec.e, rec.b)) => {
    if (key && rec.e && !records[key]) records[key] = rec;
  };
  for (const [path, src] of Object.entries(files)) {
    let file = path.split('/').pop();
    if (file === 'Gems.lua') {
      gemBlocks.push(...src.split(/\n\s*\["Metadata\//).slice(1));
      continue;
    }
    if (path.startsWith('Skills/') || /^(?:act_|sup_|other)/.test(file)) {
      for (const m of src.matchAll(/^skills\["([^"]+)"\] = \{([\s\S]*?)^\}/gm)) {
        const block = m[2],
          name = tag(block, 'name');
        if (!name) continue;
        abilities.set(m[1], {
          block,
          name,
          desc: tag(block, 'description'),
          fromItem: /fromItem = true/.test(block),
          source: file,
        });
      }
      continue;
    }
    for (const m of src.matchAll(/\[\[([\s\S]*?)\]\]/g)) {
      const lines = m[1]
        .trim()
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length < 3 || lines[0].includes('return {')) continue;
      let e = lines.shift(),
        b = lines.shift();
      const group = lines.some((l) => l.startsWith('Version:')) ? 'version' : 'variant';
      const versions = lines
        .filter((l) => l.toLowerCase().startsWith(group + ': '))
        .map((l) => l.split(': ')[1]);
      const idx = versions.indexOf('Current') + 1;
      function at(v) {
        const out = [];
        for (let l of lines) {
          if (
            /^--|^(?!(?:Grants Skill|Trigger Skill|Adds Skill|Grants|Trigger|Socketed Gems|Socketed Skills):)[A-Za-z ]{1,32}: /.test(
              l,
            )
          )
            continue;
          const ver = l.match(new RegExp('\\{' + group + ':([\\d, ]+)\\}'));
          if (idx && ver && !ver[1].split(',').map(Number).includes(v)) continue;
          l = l
            .replace(
              /\{(?:tags|version|variant|range|group|crafted|fractured|corrupted|enchant|implicit|custom|crucible|scourge)(?::[^}]+)?\}/gi,
              '',
            )
            .trim();
          if (!l || l.length > 800 || out.includes(l)) continue;
          if (/^to \(/.test(l) && out.length) out[out.length - 1] += ' ' + l;
          else out.push(l);
        }
        return out;
      }
      let past = [];
      if (idx)
        for (let j = 0; j < idx - 1; j++) {
          const v = versions[j].match(/Pre (\d+(?:\.\d+)+[A-Za-z]?)/i)?.[1];
          if (v) {
            let changes = diffRows(at(j + 1), at(j + 2));
            if (changes.length) past.push([v, changes]);
          }
        }
      const parent =
        src
          .slice(0, m.index)
          .match(/(?:^|\n)-- (?:Weapon|Armour|Accessory|Flask|Jewel): ([^\n]+)/g)
          ?.at(-1)
          ?.split(': ')[1]
          ?.trim() || '';
      const obj = {
        kind: 'I',
        e,
        b,
        src: file,
        et: parent,
        lines: at(idx),
        past,
        league: lines.find((s) => s.startsWith('League: '))?.slice(8) || '',
      };
      add(obj);
    }
  }
  function skill(id, kind, name, tier, tags, extra = []) {
    const sk = abilities.get(id);
    if (!sk) return;
    let list = [],
      meta = {},
      seen = new Set();
    const push = (v) => {
      if (v && !seen.has(v)) {
        seen.add(v);
        list.push(v);
      }
    };
    for (const sid of [id, ...extra]) {
      const a = abilities.get(sid);
      if (!a) continue;
      let block = a.block;
      const ct = block.match(/\n\tcastTime = ([\d.]+)/)?.[1];
      if (ct && +ct > 0) push('Cast Time: ' + Number(ct) + ' s');
      const levs = block.split('\n\tstatSets')[0].split(/\n\tlevels = \{/)[1] || '';
      const every = [...levs.matchAll(/^\s*\[(\d+)\] = \{ ([^\n]+)/gm)].filter((m) => +m[1] <= 20);
      if (every.length)
        for (const [key, label, factor] of [
          ['Mana', 'Mana cost', 1],
          ['Life', 'Life cost', 1],
          ['cooldown', 'Cooldown (s)', 1],
          ['spiritReservationFlat', 'Spirit reservation', 1],
          ['costMultiplier', 'Cost multiplier (%)', 1],
          ['baseMultiplier', 'Attack damage (%)', 100],
          ['critChance', 'Critical hit chance (%)', 1],
        ]) {
          let nums = every
            .map((x) => x[2].match(new RegExp('\\b' + key + ' = (-?[\\d.]+)'))?.[1])
            .filter(Boolean)
            .map((x) => +(+x * factor).toFixed(4));
          if (nums.length && nums.some((n) => n !== 0))
            push(label + ': ' + nums[0] + (nums.at(-1) !== nums[0] ? '–' + nums.at(-1) : ''));
        }
      for (const section of block.matchAll(/constantStats = \{([\s\S]*?)\n\s*\},/g))
        for (const stat of section[1].matchAll(/\{ "([^"]+)", (-?[\d.]+) \}/g)) {
          const key = stat[1];
          let val = +stat[2];
          if (
            !Number.isFinite(val) ||
            /^(?:display_|show_|hide_|skill_desired|animation|movement_speed_while_performing|.*art_variation)/.test(
              key,
            )
          )
            continue;
          let tmpl = templates[key];
          if (!tmpl) {
            tmpl = key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) + ': {0}';
          }
          let line = tmpl.replace(/\{0(?::[^}]*)?\}/g, String(val));
          if (!line.includes('{')) push(line);
        }
      for (const group of block.split(/\n\t\t\[\d+\] = \{\n\t\t\tlabel = /).slice(1)) {
        let statNames = [
          ...(group.match(/\n\t\t\tstats = \{([\s\S]*?)\n\t\t\t\},/)?.[1] || '').matchAll(/"([^"]+)"/g),
        ].map((q) => q[1]);
        let rows = [
          ...group.matchAll(/^\t\t\t\t\[(\d+)\] = \{ ([-.\d, ]+)(?:statInterpolation|actorLevel)/gm),
        ].filter((q) => Number(q[1]) <= 20);
        if (rows.length > 1)
          for (let z = 0; z < statNames.length; z++) {
            const ns = rows.map((q) => q[2].split(',')[z]?.trim()).filter(Boolean);
            if (ns.length > 1 && ns[0] !== ns.at(-1)) meta[statNames[z]] = ns[0] + '…' + ns.at(-1);
          }
      }
    }
    const types = (key, re) => {
      const group = sk.block.match(new RegExp('\\b' + key + ' = \\{([^}]*)\\}'));
      return Array.from((group?.[1] || '').matchAll(re), (m) => m[1]);
    };
    const weapons = types('weaponTypes', /\["([^"]+)"\]\s*=\s*true/g);
    const skillTypes = types('skillTypes', /SkillType\.(\w+)\]\s*=\s*true/g);
    return {
      kind,
      weapons,
      skillTypes,
      e: name || sk.name,
      src: sk.source,
      lines: list,
      desc: sk.desc,
      tier,
      tags,
      meta,
    };
  }
  for (const block of gemBlocks) {
    const name = tag(block, 'name'),
      grant = tag(block, 'grantedEffectId');
    if (!grant || !name || name.includes('DNT')) continue;
    const tier = Number(block.match(/\bTier = (\d+)/)?.[1] || 0);
    const kind =
      /SupportGem|support = true|isSupport = true/.test(block.split('tags =')[0]) ||
      /support = true/.test(block) ||
      /^sup_/.test(abilities.get(grant)?.source || '')
        ? 'S'
        : tier
          ? 'G'
          : 'H';
    let g = skill(grant, kind, name, tier, tag(block, 'tagString'), [
      tag(block, 'additionalGrantedEffectId1'),
      tag(block, 'additionalGrantedEffectId2'),
    ]);
    if (g) add(g);
  }
  for (const [key, sk] of abilities)
    if (sk.fromItem && !records[sourceKey('H', sk.name)]) {
      const g = skill(key, 'H', sk.name, 0, '');
      if (g) add(g);
    }
  return records;
}
