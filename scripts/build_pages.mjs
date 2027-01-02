// Build every static page: the almanac, the planner shell for each language, the home page and 404.
// The Atlas modules run in a sandbox, so names, translations and synergies match the app.
// Run scripts/build_previews.py first when artwork or entries change.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

export const site = 'https://rabrunos.github.io/poe2-almanac/';
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const json = (path) => JSON.parse(read(path));
const text = json('locales/site.json');
const categories = [
  'Armas',
  'Armaduras e escudos',
  'Acessórios',
  'Joias',
  'Frascos e patuás',
  'Relíquias',
  'Mapas',
];
const optional = (path) => (existsSync(new URL(path, root)) ? json(path) : {});
const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Other scripts can add modules, globals and the names they need.
export function atlas(language, { modules: more = [], globals = {}, names = '' } = {}) {
  const { resources, gemOrder, ...data } = json('data/catalog.json');
  for (const [key, paths] of Object.entries(resources)) {
    const chunks = paths.map(json);
    data[key] = Array.isArray(chunks[0]) ? chunks.flat() : Object.assign({}, ...chunks);
  }
  const fields = new Map();
  const field = (id) => {
    if (!fields.has(id)) fields.set(id, { value: '', checked: false, addEventListener() {} });
    return fields.get(id);
  };
  const pack = (name) => ({
    items: name === 'en' ? {} : optional(`locales/${name}/items.json`),
    gems: optional(`locales/${name}/gems.json`),
    details: optional(`locales/${name}/details.json`),
  });
  const env = {
    data,
    interfaceText: json('locales/ui.json'),
    newerText: optional(`locales/${language}/ui.json`),
    englishPack: pack('en'),
    localPack: pack(language),
    document: {
      documentElement: { dataset: { language } },
      addEventListener() {},
      getElementById: field,
      querySelectorAll: () => [],
    },
    window: { addEventListener() {} },
    matchMedia: () => ({ addEventListener() {} }),
    navigator: { languages: [] },
    localStorage: { getItem: () => null },
    ...globals,
  };
  const modules = ['language', 'i18n', 'pob-reader', 'changes', 'crafting', 'catalog', 'weapon-sets', 'loadouts', 'build', 'damage'];
  modules.push('combat', 'actors', 'effect-grammar', 'skill-effects', 'equipment', 'item-card', 'hints', 'prices', 'synergies', 'interactions', 'effects', 'share', ...more);
  runInNewContext(
    modules.map((name) => read('src/' + name + '.js')).join('\n') +
      `
      english = englishPack;
      if (uiLanguage !== 'pt') {
        pack = localPack;
        fillDictionary(interfaceText, newerText);
      }
      reindex();
      `,
    env,
  );
  return runInNewContext(
    `({ catalog, byId, languages, esc, bold, ul, norm, cmp, sub, unique, idOf, localeText, historyLine, uniqueId, displayMods,
        levelStats, synergyGroups, relationLabel, flowLabel, flowArrows, entryRoute, familyOf, familyName,
        gradeOf, poe2db, cardText, cardNumbers, cardRows, priceRow, itemRow, ${names} })`,
    env,
  );
}
export const languages = runInNewContext(
  read('src/language.js') + '\nlanguages',
  { document: {}, navigator: { language: 'en' } },
);

// Every page sets its base to the site root, so this markup is identical everywhere.
function header(language, active) {
  const t = text[language];
  const { slug } = languages[language];
  const tab = (id, icon, href, label, count) =>
    `<a class="siteTab${id === active ? ' on" aria-current="page' : ''}" id="${id}" href="${slug}/${href}"${count ? ` aria-label="${escape(label)}"` : ''}><i class="ti ico-${icon}"></i><span>${escape(label)}</span>${count ? ` <small id="${count}">0</small>` : ''}</a>`;
  return `<header class="site"><div class="siteBar"><a class="siteBrand" href="${slug}/"><img src="assets/icon.svg" alt="" width="42" height="42"><span><small>Path of Exile 2</small>${escape(t.title)}</span></a><nav class="siteTabs" aria-label="${escape(t.sections)}" translate="no">${[
    tab('almanac', 'book-2', '', t.tab),
    tab('catalog', 'layout-list', 'build/', t.planner),
    tab('builder', 'sword', 'build/#my-build', t.myBuild, 'bcount'),
    tab('treeTab', 'tree', 'build/#tree', t.tree),
    tab('favorites', 'star', 'build/#favorites', t.favorites, 'favcount'),
  ].join('')}</nav><div class="siteTools"><select id="language" aria-label="${escape(t.language)}" translate="no">${Object.entries(
    languages,
  )
    .map(([key, l]) => `<option value="${key}"${key === language ? ' selected' : ''}>${l.label} · ${l.name}</option>`)
    .join(
      '',
    )}<option value="auto">Auto · ${escape(t.auto)}</option></select><a id="refresh" href="${slug}/build/#updates" title="${escape(t.updates)}"><i class="ti ico-refresh"></i><span>${escape(t.updates)}</span></a><a id="about" href="${slug}/build/#about" title="${escape(t.sources)}" aria-label="${escape(t.sources)}"><i class="ti ico-database"></i></a></div></div></header>`;
}
function head({ language, path, title, page, description, image, size }) {
  const t = text[language];
  return `<title>${escape(page || title + ' • ' + t.title)}</title>
<link rel="canonical" href="${site}${path}">
<meta name="description" property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escape(t.title)} · Path of Exile 2">
<meta property="og:locale" content="${t.locale}">
<meta property="og:url" content="${site}${path}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:image" content="${site}assets/preview/${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${size[0]}">
<meta property="og:image:height" content="${size[1]}">
<meta name="twitter:card" content="summary_large_image">`;
}

export function buildPlanner(language) {
  const t = text[language];
  const { slug, tag } = languages[language];
  const path = slug + '/build/';
  const version = 'v' + read('src/build.js').match(/atlasVersion = '([^']+)'/)[1];
  const values = { tag, language, version, loading: t.loading, retry: t.retry, noscript: t.noscript, title: t.title, aiGuide: t.aiGuide };
  const html = read('templates/app.html')
    .replace(
      '<!--head-->',
      () =>
        head({
          language,
          path,
          title: t.buildTitle,
          page: t.buildTitle + ' • ' + t.title,
          description: t.buildLead,
          image: 'atlas.jpg',
          size: [800, 420],
        }),
    )
    .replace('<!--header-->', () => header(language, 'catalog'))
    .replace(/\{\{(\w+)\}\}/g, (_, key) => escape(values[key]));
  return [path, html];
}

export function buildAlmanac(language) {
  // The numbers on the card of an item need the same calculation as the planner.
  const app = atlas(language, { modules: ['skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects'] });
  const t = text[language];
  const { slug, tag } = languages[language];
  const { esc, bold, ul, byId, localeText, entryRoute } = app;
  const art = json('assets/preview/index.json');
  const pages = new Map();
  const anchor = (label, kind) => kind.toLowerCase() + '-' + app.norm(label).replace(/[^\p{L}\p{N}]+/gu, '-');
  // Words that src/almanac.js needs on every page.
  const words = ['Adicionar aos favoritos', 'Remover dos favoritos', 'Fechar'].map(localeText);
  const main = `<main data-words="${esc([...words, t.previous, t.next].join('|'))}">`;
  const short = (s, size) => (s.length > size ? s.slice(0, size).replace(/\s+\S*$/, '') + '…' : s);
  const english = (x) => (x.n !== x.e ? x.e : '');
  const join = (...parts) => parts.filter(Boolean).join(' · ');
  const levelOf = (x) => (x.kind === 'I' && x.l ? t.level + ' ' + x.l : '');
  const first = (x) => app.familyOf(x)[0];

  const shell = (page) => `<!doctype html>
<html lang="${tag}" data-language="${language}">
<head>
<meta charset="utf-8">
<base href="${'../'.repeat(page.path.split('/').length - 1)}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#111316">
${head({ language, ...page })}
<link rel="icon" type="image/svg+xml" href="assets/icon.svg">
<link rel="apple-touch-icon" href="assets/icon.png">
<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/header.css">
<link rel="stylesheet" href="css/item-card.css">
<link rel="stylesheet" href="css/almanac.css">
<script src="src/language.js"></script>
<script defer src="src/hints.js"></script>
<script defer src="src/prices.js"></script>
<script defer src="src/almanac.js"></script>
</head>
<body class="${page.kind}">
${header(language, 'almanac')}
<script src="src/header.js"></script>
${page.body}
<footer>${esc(t.foot)} <a href="https://github.com/rabrunos/poe2-almanac#credits" rel="noopener">GitHub</a> · <a href="llms.txt">${esc(t.aiGuide)}</a></footer>
</body>
</html>
`;
  const thumb = (x) =>
    `<img src="assets/thumb/${entryRoute(x)}.webp" alt="" width="48" height="48" loading="lazy" decoding="async">`;
  const link = (x, info, { name = x.n, data = '', badge = '' } = {}) =>
    `<a class="entry k${x.kind}" href="${slug}/${entryRoute(x)}/"${data}>${thumb(x)}<span><b>${esc(name)}</b><small>${badge}${esc(info)}</small></span></a>`;
  const section = (title, html) => (html ? `<section><h2>${esc(title)}</h2>${html}</section>` : '');

  function grades(x) {
    const family = app.familyOf(x);
    if (family.length < 2) return '';
    return `<nav class="grades" aria-label="${esc(t.grades)}">${family
      .map(
        (g) =>
          `<a href="${slug}/${entryRoute(g)}/"${g === x ? ' aria-current="page"' : ''} title="${esc(g.n)}"><b>${app.gradeOf(g)}</b><small>${esc((g.uiTier || g.tier || '').replace(/ \(.*/, ''))}</small></a>`,
      )
      .join('')}</nav>`;
  }

  function itemBody(x) {
    const card = app.cardNumbers(x, app.itemRow(x)) + app.cardRows(x, { hide: (line) => line.kind === 'skill' && x.keys.length }) + app.priceRow(x);
    const granted = x.keys.map((key) => {
      const skill = byId.get(app.idOf(key));
      return link(skill, join(x.s[key] && t.level + ' ' + x.s[key], short(skill.d || '', 120)));
    });
    return (
      section(t.mods, `<div class="itemCard bare rarity-u">${card}</div>`) + section(t.granted, granted.length && `<div class="list">${granted.join('')}</div>`)
    );
  }

  function gemBody(x) {
    const params = [],
      quality = [],
      effects = [];
    let heading = '';
    for (const [kind, line, label] of x.readLines || x.lines) {
      if (kind === 'q') quality.push(line);
      else if (kind === 'p' && !label) params.push(line);
      else {
        if (!effects.length || (label && label !== heading)) effects.push({ label, lines: [] });
        heading = label || heading;
        effects.at(-1).lines.push(line);
      }
    }
    const effectList = effects.map((e) => (e.label ? `<h3>${esc(e.label)}</h3>` : '') + ul(e.lines)).join('');
    const table = x.table?.length ? app.levelStats(x, x, 20) : '';
    const level = table.match(/<option selected value="([^"]+)"/)?.[1];
    const values = table.match(/<ul[\s\S]*<\/ul>/)?.[0] || '';
    const owners = (x.owners || []).map((id) => link(byId.get(id), app.sub(byId.get(id))));
    return (
      `<p class="description">${esc(x.d || '')}</p>` +
      (params.length ? `<div class="params">${params.map((p) => `<span>${bold(p)}</span>`).join('')}</div>` : '') +
      section(t.values + ' ' + level, values.includes('<li>') && values) +
      section(t.effects, effectList) +
      section(t.quality, quality.length && ul(app.unique(quality))) +
      (x.alt?.length ? `<p class="note">${esc(t.versions)}</p>` : '') +
      section(t.owners, owners.length && `<div class="list">${owners.join('')}</div>`)
    );
  }

  function synergies(x) {
    if (x.kind === 'S' || !x.related?.size) return '';
    const groups = app.synergyGroups(x).map(({ role, entries }) => {
      const cards = entries
        .slice(0, 6)
        .map(({ skill, rel }) => link(skill, app.relationLabel(rel, true)))
        .join('');
      const more =
        entries.length > 6 ? `<a class="more" href="${slug}/build/#${entryRoute(x)}">+ ${entries.length - 6}</a>` : '';
      return `<h3 class="flow ${role}"><span aria-hidden="true">${app.flowArrows[role]}</span> ${esc(app.flowLabel(role))}</h3><div class="list">${cards}</div>${more}`;
    });
    return section(t.links, groups.join('') + `<p class="note">${esc(t.hint)}</p>`);
  }

  function patches(x) {
    if (!x.patches?.length) return '';
    const rows = [...x.patches].reverse().map(
      ([version, changes]) =>
        `<h3>${esc(version)}</h3>` +
        changes
          .map(
            ([before, after]) =>
              (before ? `<p class="before">− ${bold(app.historyLine(before))}</p>` : '') +
              (after ? `<p class="after">+ ${bold(app.historyLine(after))}</p>` : ''),
          )
          .join(''),
    );
    const note = t.patchNote ? `<p class="note">${esc(t.patchNote)}</p>` : '';
    return `<details><summary>${esc(t.patches)}</summary>${note}<div translate="no">${rows.join('')}</div></details>`;
  }

  // Groups follow the order used by the index. Previous and next stay inside a group.
  const groups = [];
  const collect = (kind, label, entries) =>
    entries.length &&
    groups.push({
      kind,
      label,
      id: anchor(label, kind),
      entries: entries.filter((x) => x === first(x)).sort((a, b) => app.cmp(a.n, b.n)),
    });
  const ofKind = (kind) => app.catalog.filter((x) => x.kind === kind);
  const uniques = ofKind('I');
  const rank = (x) => categories.indexOf(x.c) + 1 || 99;
  const types = [...new Map(uniques.map((x) => [x.t, x])).values()].sort(
    (a, b) => rank(a) - rank(b) || app.cmp(localeText(a.t), localeText(b.t)),
  );
  for (const { t: type } of types) collect('I', localeText(type), uniques.filter((x) => x.t === type));
  for (const kind of 'GSH') {
    const entries = ofKind(kind);
    for (const label of [...new Set(entries.map((x) => x.cat))].sort())
      collect(kind, localeText(label), entries.filter((x) => x.cat === label));
  }

  function entryPage(x, group, near) {
    const route = entryRoute(x);
    const path = slug + '/' + route + '/';
    if (pages.has(path)) throw new Error('Duplicate page: ' + path);
    if (!art[route]) throw new Error('Missing artwork: ' + route + '. Run scripts/build_previews.py');
    const item = x.kind === 'I';
    const facts = item
      ? [group.label, x.b !== group.label && x.b, levelOf(x)]
      : [t.one[x.kind], x.uiTags || x.tags];
    const summary = item ? app.displayMods(x).join(' • ') : x.d || '';
    const requirements = item ? (x.uiReq || x.r || '').split(', ').filter(Boolean) : [];
    const color = (r) => (/For|Str|Fue/.test(r) ? 'str' : /Des|Dex|Ges/.test(r) ? 'dex' : /Int/.test(r) ? 'int' : '');
    const use = (item || x.kind === 'G' || x.kind === 'S' ? 'use/' : '') + route;
    pages.set(
      path,
      shell({
        path,
        kind: 'page tone' + x.kind,
        title: join(x.n, english(x)),
        description: short(join(...facts) + (summary ? ' — ' + summary : ''), 240),
        image: route + '.jpg?v=' + art[route],
        size: item ? [800, 420] : [600, 315],
        body: `${main}
<p class="crumbs"><a href="${slug}/">${esc(t.title)}</a> › <a href="${slug}/#${group.id}">${esc(group.label)}</a></p>
<article>
<div class="hero"><img src="assets/preview/${route}.jpg" alt="" width="800" height="420"><h1>${esc(x.n)}</h1><p>${esc(join(item && app.cardText('u'), english(x), item ? x.b : x.uiTags || x.tags))}</p>${grades(x)}${
          requirements.length
            ? `<div class="req">${requirements.map((r) => `<span class="${color(r)}">${esc(r)}</span>`).join('')}</div>`
            : ''
        }</div>
<div class="actions"><a class="main" href="${slug}/build/#${use}">${esc(t.use[x.kind])}</a><button type="button" data-share="${esc(join(x.n, 'Path of Exile 2'))}" data-done="${esc(t.copied)}">${esc(t.share)}</button><button type="button" class="star" data-fav="${esc(app.uniqueId(x))}" aria-pressed="false" aria-label="${esc(words[0])}" title="${esc(words[0])}"><i class="ti ico-star"></i></button></div>
${item ? itemBody(x) : gemBody(x)}${synergies(x)}${patches(x)}
<p class="reference"><a href="${esc(app.poe2db(x.u))}" target="_blank" rel="noopener">${esc(t.reference)} ↗</a></p>
</article>
<nav class="near">${near
          .map((n, i) =>
            n
              ? `<a href="${slug}/${entryRoute(n)}/" rel="${i ? 'next' : 'prev'}"><small>${esc(i ? t.next : t.previous)}</small>${esc(app.familyOf(n).length > 1 ? app.familyName(n) : n.n)}</a>`
              : '<span></span>',
          )
          .join('')}</nav>
</main>`,
      }),
    );
  }
  for (const group of groups)
    group.entries.forEach((x, index) => {
      for (const member of app.familyOf(x))
        entryPage(member, group, [group.entries[index - 1], group.entries[index + 1]]);
    });

  const total = (kind) => groups.filter((g) => g.kind === kind).reduce((sum, g) => sum + g.entries.length, 0);
  const searchText = (x) =>
    app.norm(
      [...app.familyOf(x).flatMap((g) => [g.n, g.e, g.ptName]), x.b, localeText(x.t || ''), x.et]
        .filter(Boolean)
        .join(' '),
    );
  const row = (x) => {
    const family = app.familyOf(x);
    const several = family.length > 1;
    const card = link(x, x.kind === 'I' ? join(x.b, levelOf(x)) : x.uiTags || x.tags, {
      name: several ? app.familyName(x) : x.n,
      badge: several ? `<i>${family.map(app.gradeOf).join(' · ')}</i>` : '',
      // Versions of a gem are picked one by one, inside the entry.
      data: several ? '' : ` data-fav="${esc(app.uniqueId(x))}"`,
    });
    return `<div class="row" data-s="${esc(searchText(x))}">${card}</div>`;
  };
  pages.set(
    slug + '/',
    shell({
      path: slug + '/',
      kind: 'index',
      title: t.title,
      page: t.title + ' • Wiki Path of Exile 2',
      description: t.about,
      image: 'atlas.jpg',
      size: [800, 420],
      body: `${main}
<h1>${esc(t.title)}</h1>
<p class="intro">${esc(t.lead)}</p>
<div class="finder"><input id="find" type="search" autocomplete="off" aria-label="${esc(t.search)}" placeholder="${esc(t.search)}">
<div class="tabs" hidden>${Object.entries(t.kinds)
        .map(([k, label]) => `<button type="button" data-tab="${k}">${esc(label)} <small>${total(k)}</small></button>`)
        .join('')}</div></div>
<div class="jump">${groups.map((g) => `<a href="${slug}/#${g.id}" data-of="${g.kind}">${esc(g.label)}</a>`).join('')}</div>
<p id="none" hidden>${esc(t.none)} <a href="${slug}/build/">${esc(t.planner)}</a></p>
${groups
        .map(
          (g) => `<section id="${g.id}" data-of="${g.kind}"><h2>${esc(g.label)} <small>${g.entries.length}</small></h2><div class="grid">
${g.entries.map(row).join('\n')}
</div></section>`,
        )
        .join('\n')}
</main>`,
    }),
  );
  return pages;
}

// The address without a language sends people to their own. Links from older releases keep working.
function plainPage({ title, script, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
${title}
<link rel="icon" type="image/svg+xml" href="/poe2-almanac/assets/icon.svg">
${script}
<style>body{background:#0e1013;color:#f1ede6;font:16px/1.7 system-ui,sans-serif;text-align:center;padding:18vh 20px}a{color:#e8bf83;margin:0 8px;white-space:nowrap}h1{font-size:20px}</style>
</head>
<body>
${body}
</body>
</html>
`;
}
export function buildEntrances() {
  const table = read('src/language.js');
  const choices = Object.entries(languages)
    .map(([key, l]) => `<a href="/poe2-almanac/${l.slug}/" lang="${l.tag}">${escape(text[key].title)}</a>`)
    .join(' ');
  const home = plainPage({
    title: head({
      language: 'pt',
      path: '',
      title: text.pt.title,
      page: text.pt.title + ' • Path of Exile 2',
      description: text.pt.about,
      image: 'atlas.jpg',
      size: [800, 420],
    }),
    script: `<script>
${table}
// Item and build links made before languages had their own address end in a hash.
location.replace(uiSlug + (location.hash.length > 1 ? '/build/' : '/') + location.hash);
</script>`,
    body: `<p>${choices}</p>
<p>AI assistants: to make a Path of Exile 2 build on this site, read <a href="/poe2-almanac/llms.txt">${site}llms.txt</a></p>`,
  });
  const missing = plainPage({
    title: '<title>404 • Path of Exile 2</title>\n<meta name="robots" content="noindex">',
    script: `<script>
${table}
const missing = ${JSON.stringify(Object.fromEntries(Object.keys(languages).map((k) => [k, text[k].missing])))};
const base = location.pathname.match(/^\\/[^/]+\\//)?.[0] || '/';
const path = location.pathname.slice(base.length);
const old = path.replace(/^wiki\\//, '').replace(/^pt\\//, 'pt-br/');
// Addresses such as item/headhunter/ have no language. Use the visitor's.
const target = /^(item|skill|support|item-skill|build)\\//.test(old) ? uiSlug + '/' + old : old;
const once = 'moved=1';
if (target !== path && !location.search.includes(once))
  location.replace(base + target.replace(/\\/?$/, '/') + '?' + once + location.hash);
</script>`,
    body: `<h1 id="text">404</h1>
<p>${choices}</p>
<script>document.getElementById('text').textContent = missing[uiLanguage];</script>`,
  });
  return new Map([
    ['index.html', home],
    ['404.html', missing],
  ]);
}

export function buildSite(language) {
  const pages = buildAlmanac(language);
  pages.set(...buildPlanner(language));
  return pages;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = (path, html) => {
    const file = new URL(path, root);
    mkdirSync(dirname(fileURLToPath(file)), { recursive: true });
    writeFileSync(file, html);
  };
  for (const [path, html] of buildEntrances()) write(path, html);
  for (const language of Object.keys(languages)) {
    const { slug } = languages[language];
    const pages = buildSite(language);
    const folder = new URL(slug + '/', root);
    for (const kind of existsSync(folder) ? readdirSync(folder, { withFileTypes: true }) : [])
      if (kind.isDirectory() && kind.name !== 'build')
        for (const name of readdirSync(new URL(kind.name + '/', folder)))
          if (!pages.has(`${slug}/${kind.name}/${name}/`))
            rmSync(new URL(`${kind.name}/${name}/`, folder), { recursive: true });
    for (const [path, html] of pages) write(path + 'index.html', html);
    console.log(slug, pages.size, 'pages');
  }
  // The guide imports this file, so it can only start after this file ends. Do not wait for it here.
  import('./build_guide.mjs').then(async ({ buildGuide }) => {
    const { files } = await buildGuide();
    rmSync(new URL('ai/', root), { recursive: true, force: true });
    for (const [path, text] of files) write(path, text);
    console.log('guide', files.size, 'files');
  });
}
