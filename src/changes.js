'use strict';
const releaseURL = 'https://api.github.com/repos/PathOfBuildingCommunity/PathOfBuilding-PoE2',
  repoURL = 'https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2';
function later(a, b) {
  let aa = a.split('.').map(Number),
    bb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (aa[i] !== bb[i]) return aa[i] > bb[i];
  }
  return false;
}
function itemType(rec) {
  const t = {
    Bow: 'Arcos',
    Crossbow: 'Bestas',
    'One Handed Sword': 'Espadas de Uma Mão',
    'Two Handed Sword': 'Espadas de Duas Mãos',
    'One Handed Mace': 'Maças de Uma Mão',
    'Two Handed Mace': 'Maças de Duas Mãos',
    Staff: 'Cajados',
    Warstaff: 'Bastões',
    Wand: 'Varinhas',
    Spear: 'Lanças',
    Sceptre: 'Cetros',
    Dagger: 'Adagas',
    Talisman: 'Talismãs',
    'One Handed Axe': 'Machados de Uma Mão',
    'Two Handed Axe': 'Machados de Duas Mãos',
  }[rec.et];
  return (
    t ||
    {
      body: 'Peitorais',
      helmet: 'Elmos',
      ring: 'Anéis',
      amulet: 'Amuletos',
      belt: 'Cintos',
      gloves: 'Luvas',
      boots: 'Botas',
      shield: 'Escudos',
      flask: rec.et === 'Life' ? 'Frascos de Vida' : 'Frascos de Mana',
      jewel: 'Joias',
      quiver: 'Aljavas',
      focus: 'Focos',
      sceptre: 'Cetros',
      wand: 'Varinhas',
      spear: 'Lanças',
      staff: 'Cajados',
      dagger: 'Adagas',
      bow: 'Arcos',
      crossbow: 'Bestas',
      talisman: 'Talismãs',
    }[rec.src.split('.')[0]] ||
    rec.et ||
    'Outros'
  );
}
function newCard(rec, key, ver) {
  const id =
    rec.kind +
    ':ext-' +
    key.slice(2).replace(/[^\w.-]/g, '_') +
    '-' +
    Array.from(key).reduce((a, c) => (Math.imul(a, 31) + c.codePointAt(0)) >>> 0, 0);
  const x = {
    id,
    kind: rec.kind,
    source: key,
    n: rec.e,
    e: rec.e,
    u: rec.e.replace(/['’]/g, '').replace(/ /g, '_'),
    first: ver,
    extra: true,
  };
  if (rec.kind === 'I') {
    let t = itemType(rec),
      like = data.items.find((i) => i.t === t);
    return {
      ...x,
      t,
      b: rec.b,
      c: like?.c || 'Outros',
      l: 0,
      r: '',
      et: rec.et,
      m: [...rec.lines],
      en: [...rec.lines],
      v: [],
      s: {},
      g: [],
    };
  }
  return {
    ...x,
    weapons: rec.weapons || [],
    skillTypes: rec.skillTypes || [],
    d: rec.desc || '',
    de: rec.desc || '',
    tags: rec.tags || '',
    te: rec.tags || '',
    tier: rec.tier ? 'Tier ' + rec.tier : '',
    lines: rec.lines.map((l) => ['m', l, '']),
    table: [],
    allow: [],
    alt: [],
    b: '',
  };
}
function patchItem(x, changes) {
  x.updatedMods = true;
  for (const [old, next] of changes) {
    const i = old ? x.en.findIndex((s) => flat(s) === flat(old)) : -1;
    if (i >= 0) {
      if (next) {
        x.m[i] = updatedPT(x.m[i], old, next);
        x.en[i] = next;
      } else {
        x.en.splice(i, 1);
        x.m.splice(i, 1);
      }
    } else if (next && !x.en.some((s) => flat(s) === flat(next))) {
      if (old) {
        (x.review ??= []).push(next);
        continue;
      }
      x.en.push(next);
      x.m.push(next);
    }
  }
}
function skillLine(row) {
  const t = flat(row);
  return t
    .replace(/_+/g, ' ')
    .replace(/[^a-záéóê% ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function skillMatch(x, l) {
  if (!l) return -1;
  const direct = x.lines.findIndex((t) => flat(t[1]) === flat(l));
  if (direct >= 0) return direct;
  const words = [
    [/attack speed/, /velocidade de ataque/],
    [/cast time/, /tempo de conjuracao/],
    [/cooldown \(s\)/, /tempo de recarga/],
    [/spirit reservation|reservation per socketed/, /reserva.*espirito/],
    [/mana cost/, /custo.*mana/],
    [/attack damage \(%\)/, /dano de ataque/],
    [/life regeneration/, /regeneracao.*vida/],
    [/mana regeneration/, /regeneracao.*mana/],
    [/aftershock/, /tremor/],
    [/critical hit chance/, /chance de golpe critico/],
    [/quality/, /qualidade/],
    [/movement speed/, /velocidade de movimento/],
    [/max stages/, /maximo.*estagio/],
    [/damage.*fire|fire damage/, /dano.*fogo/],
    [/chance.*bleed/, /chance.*sangramento/],
    [/maximum life/, /vida maxima/],
    [/base.*spirit/, /espirito/],
    [/area of effect/, /area de efeito/],
    [/aura effect/, /intensidade de aura/],
    [/glory/, /gloria/],
    [/duration/, /dura/],
    [/multiplier/, /multiplicador/],
    [/chance.*poison/, /chance.*envenenar/],
  ];
  const rule = words.find(([e, p]) => e.test(flat(l)));
  if (!rule) return -1;
  const ids = x.lines
    .map((r, i) => (simpleLang(r[1], l) && rule[1].test(flat(r[1])) ? i : -1))
    .filter((i) => i >= 0);
  return ids.length === 1 ? ids[0] : -1;
}
function patchSkill(x, old, cur, changes) {
  if (old.desc !== cur.desc && cur.desc) {
    x.ptDesc = updatedPT(x.ptDesc ?? x.d, old.desc, cur.desc);
    x.d = x.ptDesc;
    x.updatedDesc = true;
    x.de = cur.desc;
  }
  if (old.tier !== cur.tier && cur.tier) x.tier = 'Tier ' + cur.tier;
  for (const [l, r] of changes) {
    const i = skillMatch(x, l);
    if (i >= 0) {
      if (r) x.lines[i][1] = updatedPT(x.lines[i][1], l, r);
      else x.lines.splice(i, 1);
    } else if (!l && r) x.lines.push(['m', r, 'Dados em inglês']);
    else if (l) (x.review ??= []).push(r || 'Removed · ' + l);
  }
  if (changes.length || Object.keys(cur.meta || {}).some((k) => old.meta?.[k] !== cur.meta[k]))
    x.stale = true;
}
// PoB leaves the main kind of a skill, such as "Attack", out of its list of tags.
// Only what it added or removed since its last version changes the tags of the base.
function changedTags(current, old = '', now = '') {
  const list = (text) => text.split(',').map((tag) => tag.trim()).filter(Boolean);
  const tags = list(current || ''),
    before = list(old);
  const gone = before.length ? before.filter((tag) => !list(now).includes(tag)) : [];
  return [...tags.filter((tag) => !gone.includes(tag)), ...list(now).filter((tag) => !tags.includes(tag))].join(', ');
}
function evolve(records, ver, date) {
  let edited = 0,
    added = 0;
  let index = new Map([...data.items, ...data.gems].map((x) => [x.source, x]));
  for (const [key, s] of Object.entries(records)) {
    if (!s.e || s.e.length > 130 || s.e.startsWith('[') || /^(?:unreleased|replica )/i.test(s.e)) continue;
    let x = index.get(key),
      orig = data.ref[key];
    if (!orig && !x) {
      if (
        s.kind === 'H' &&
        !Object.values(records).some((v) => v.kind === 'I' && v.lines.some((l) => l.includes(s.e)))
      )
        continue;
      if (s.kind !== 'I' && s.kind !== 'H' && !s.tier && s.kind !== 'S') continue;
      if (!s.lines.length && !s.desc) continue;
      x = newCard(s, key, ver);
      (s.kind === 'I' ? data.items : data.gems).push(x);
      added++;
      index.set(key, x);
    } else if (x && orig) {
      let ch = diffRows(orig.lines, s.lines),
        details = ch.slice();
      if (x.kind !== 'I') {
        if (s.weapons) x.weapons = s.weapons;
        if (s.skillTypes) x.skillTypes = s.skillTypes;
        if (s.tags) x.te = changedTags(x.te, orig.tags, s.tags);
        if (orig.desc !== s.desc) details.push([orig.desc || '', s.desc || '']);
        for (const field of new Set([...Object.keys(orig.meta || {}), ...Object.keys(s.meta || {})])) {
          let a = orig.meta?.[field],
            b = s.meta?.[field];
          if (a === b) continue;
          const label = field.replaceAll('_', ' ') + ' ';
          let prev = a ? label + a : '',
            next = b ? label + b : '';
          ch.push([prev, next]);
          details.push([prev, next]);
        }
        if (s.tier !== orig.tier) details.push(['Tier ' + orig.tier, 'Tier ' + s.tier]);
      }
      if (details.length) {
        if (x.kind === 'I') patchItem(x, ch);
        else patchSkill(x, orig, s, ch);
        (x.changes ??= []).push([ver, details]);
        x.last = ver;
        edited++;
      }
    }
    delete s.past;
    delete s.league;
    data.ref[key] = s;
  }
  for (const x of data.items) {
    if (x.last !== ver && x.first !== ver) continue;
    const before = x.changes?.at(-1)?.[1] || [];
    for (const [old] of before)
      if (old.startsWith('Grants Skill:'))
        for (const k of Object.keys(x.s)) {
          if (old.endsWith(data.gems.find((g) => g.id === 'H:' + k)?.e || '~')) delete x.s[k];
        }
    for (const s of x.en) {
      const m = s.match(/^Grants Skill: (?:Level (\S+) )?(.+)$/);
      if (!m) continue;
      let g = data.gems.find((g) => g.kind === 'H' && flat(g.e) === flat(m[2]));
      if (!g) {
        let rec = records[sourceKey('H', m[2])] || records[sourceKey('G', m[2])];
        if (!rec) continue;
        g = newCard({ ...rec, kind: 'H' }, sourceKey('H', m[2]), ver);
        data.gems.push(g);
      }
      let k = g.id.slice(2);
      x.s[k] = Number(m[1]) || x.s[k] || 0;
    }
  }
  data.version = ver;
  data.dates[ver] = date;
  return { added, edited };
}
