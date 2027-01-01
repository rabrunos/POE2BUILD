// Build the static wiki. Every entry gets a page with its own link preview.
// The Atlas modules run in a sandbox, so names, translations and synergies match the app.
// Run scripts/build_wiki_art.py first when artwork or entries change.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const site = 'https://rabrunos.github.io/POE2BUILD/';
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const json = (path) => JSON.parse(read(path));

const copy = {
  pt: {
    tag: 'pt-BR',
    locale: 'pt_BR',
    other: 'English',
    wiki: 'Wiki',
    title: 'Wiki de Path of Exile 2',
    intro: 'Itens únicos, habilidades e suportes de Path of Exile 2, cada um com sua página para consultar e compartilhar.',
    search: 'Buscar por nome, base ou tipo…',
    kinds: { I: 'Itens únicos', G: 'Habilidades', S: 'Suportes', H: 'De itens' },
    one: { I: 'Item único', G: 'Gema de habilidade', S: 'Gema de suporte', H: 'Habilidade de item' },
    share: 'Compartilhar',
    copied: 'Link copiado',
    open: 'Abrir no Atlas',
    app: 'Montar build',
    level: 'Nv.',
    values: 'Valores no nível',
    granted: 'Habilidades do item',
    mods: 'Modificadores',
    effects: 'Efeitos',
    quality: 'Qualidade',
    owners: 'Concedida por',
    links: 'Sinergias possíveis',
    hint: 'Sugestões a partir das descrições. Confira as condições no jogo.',
    versions: 'Esta habilidade tem outras versões. Compare no Atlas.',
    patches: 'Mudanças por versão do jogo',
    patchNote: 'Textos originais em inglês.',
    previous: 'Anterior',
    next: 'Próximo',
    none: 'Nada encontrado. Tente menos palavras ou busque por efeito no Atlas.',
    foot: 'Projeto de fã, não oficial. Path of Exile 2 e as ilustrações pertencem à Grinding Gear Games. Dados via PoE2DB e Path of Building Community.',
  },
  en: {
    tag: 'en',
    locale: 'en_US',
    other: 'Português',
    wiki: 'Wiki',
    title: 'Path of Exile 2 wiki',
    intro: 'Unique items, skills and supports from Path of Exile 2. Each one has a page to read and share.',
    search: 'Search by name, base or type…',
    kinds: { I: 'Unique items', G: 'Skills', S: 'Supports', H: 'From items' },
    one: { I: 'Unique item', G: 'Skill gem', S: 'Support gem', H: 'Item skill' },
    share: 'Share',
    copied: 'Link copied',
    open: 'Open in Atlas',
    app: 'Plan a build',
    level: 'Lv.',
    values: 'Values at level',
    granted: 'Item skills',
    mods: 'Modifiers',
    effects: 'Effects',
    quality: 'Quality',
    owners: 'Granted by',
    links: 'Possible synergies',
    hint: 'Suggested from descriptions. Check the conditions in game.',
    versions: 'This skill has other versions. Compare them in the Atlas.',
    patches: 'Changes by game version',
    patchNote: '',
    previous: 'Previous',
    next: 'Next',
    none: 'Nothing found. Try fewer words, or search by effect in the Atlas.',
    foot: 'Unofficial fan project. Path of Exile 2 and its artwork belong to Grinding Gear Games. Data via PoE2DB and Path of Building Community.',
  },
};
const categories = [
  'Armas',
  'Armaduras e escudos',
  'Acessórios',
  'Joias',
  'Frascos e patuás',
  'Relíquias',
  'Mapas',
];

function atlas(language) {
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
  const env = {
    data,
    translations: json('locales/ui.json'),
    englishPack: { gems: json('locales/en/gems.json'), details: json('locales/en/details.json') },
    document: { addEventListener() {}, getElementById: field, querySelectorAll: () => [] },
    window: { addEventListener() {} },
    matchMedia: () => ({ addEventListener() {} }),
    navigator: { languages: [language] },
    localStorage: { getItem: () => null },
  };
  const modules = ['i18n', 'pob-reader', 'changes', 'catalog', 'weapon-sets', 'build'];
  modules.push('damage', 'combat', 'actors', 'equipment', 'synergies', 'interactions', 'effects', 'share');
  runInNewContext(
    modules.map((name) => read('src/' + name + '.js')).join('\n') +
      `
      english = englishPack;
      pack = uiLanguage === 'pt' ? {} : english;
      if (uiLanguage !== 'pt')
        for (const [key, values] of Object.entries(translations))
          dictionary.set(key, values[supportedLanguages.indexOf(uiLanguage) - 1] || values[0]);
      reindex();
      `,
    env,
  );
  return runInNewContext(
    `({ catalog, byId, skills, esc, bold, ul, norm, cmp, sub, unique, idOf, localeText, translateLabel,
        displayMods, levelStats, synergyGroups, relationLabel, flowLabels, flowArrows, wikiRoute })`,
    env,
  );
}

export function buildWiki(language) {
  const app = atlas(language);
  const t = copy[language];
  const { esc, bold, ul, byId, localeText, wikiRoute } = app;
  const art = json('wiki/art.json');
  const brand = localeText('Atlas de Builds');
  const other = language === 'pt' ? 'en' : 'pt';
  const pages = new Map();
  const slug = (text) => app.norm(text).replace(/[^a-z0-9]+/g, '-');
  const short = (text, size) => (text.length > size ? text.slice(0, size).replace(/\s+\S*$/, '') + '…' : text);
  const english = (x) => (x.n !== x.e ? x.e : '');
  const levelOf = (x) => (x.kind === 'I' && x.l ? t.level + ' ' + x.l : '');
  const join = (...parts) => parts.filter(Boolean).join(' · ');

  function shell({ path, title, description, image, alt, size, body, kind }) {
    const up = '../'.repeat(path.split('/').length - 1);
    const url = (lang) => site + 'wiki/' + lang + '/' + path.replace(/^[^/]+\//, '');
    return `<!doctype html>
<html lang="${t.tag}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#111316">
<title>${esc(title)} • ${esc(brand)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(language)}">
<link rel="alternate" hreflang="${t.tag}" href="${url(language)}">
<link rel="alternate" hreflang="${copy[other].tag}" href="${url(other)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(brand)} · Path of Exile 2">
<meta property="og:locale" content="${t.locale}">
<meta property="og:url" content="${url(language)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${site}wiki/img/${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${size[0]}">
<meta property="og:image:height" content="${size[1]}">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${up}../assets/atlas.svg">
<link rel="stylesheet" href="${up}../css/fonts.css">
<link rel="stylesheet" href="${up}../css/wiki.css">
<script defer src="${up}../src/wiki.js"></script>
</head>
<body class="${kind}">
<header class="top"><a class="brand" href="${up}${language}/"><img src="${up}../assets/atlas.svg" alt="" width="36" height="36"><span><small>Path of Exile 2</small>${esc(brand)}</span></a>
<nav><a href="${up}${other}/${path.replace(/^[^/]+\//, '')}" hreflang="${copy[other].tag}" title="${t.other}" aria-label="${t.other}">${other.toUpperCase()}</a><a class="cta" href="${up}../">${t.app}</a></nav></header>
${body(up)}
<footer>${t.foot} <a href="https://github.com/rabrunos/POE2BUILD#credits" rel="noopener">GitHub</a></footer>
</body>
</html>
`;
  }

  const thumb = (x, up) =>
    `<img src="${up}thumb/${wikiRoute(x)}.webp" alt="" width="48" height="48" loading="lazy" decoding="async">`;
  const link = (x, up, info, mark = '') =>
    `<a class="entry k${x.kind}" href="${up}${language}/${wikiRoute(x)}/"${mark}>${thumb(x, up)}<span><b>${esc(x.n)}</b><small>${esc(info)}</small></span></a>`;
  const section = (title, html) => (html ? `<section><h2>${esc(title)}</h2>${html}</section>` : '');

  function itemBody(x, up) {
    const mods = app
      .displayMods(x)
      .filter((line) => !/^Concede Habilidade:|^Grants Skill:/.test(line) || !x.keys.length);
    const granted = x.keys.map((key) => {
      const skill = byId.get(app.idOf(key));
      return link(skill, up, join(x.s[key] && t.level + ' ' + x.s[key], short(skill.d || '', 120)));
    });
    return section(t.mods, ul(mods)) + section(t.granted, granted.length && `<div class="list">${granted.join('')}</div>`);
  }

  function gemBody(x, up) {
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
    const owners = (x.owners || []).map((id) => link(byId.get(id), up, app.sub(byId.get(id))));
    return (
      `<p class="description">${esc(x.d || '')}</p>` +
      (params.length ? `<div class="params">${params.map((p) => `<span>${bold(p)}</span>`).join('')}</div>` : '') +
      section(t.values + ' ' + level, values.includes('<li>') && values) +
      section(t.effects, effectList) +
      section(t.quality, quality.length && ul(app.unique(quality))) +
      (x.alt?.length ? `<p class="note">${t.versions}</p>` : '') +
      section(t.owners, owners.length && `<div class="list">${owners.join('')}</div>`)
    );
  }

  function synergies(x, up) {
    if (x.kind === 'S' || !x.related?.size) return '';
    const groups = app.synergyGroups(x).map(({ role, entries }) => {
      const cards = entries
        .slice(0, 6)
        .map(({ skill, rel }) => link(skill, up, app.relationLabel(rel, true)))
        .join('');
      const more = entries.length > 6 ? `<a class="more" href="${up}../#${wikiRoute(x)}">+ ${entries.length - 6}</a>` : '';
      return `<h3 class="flow ${role}"><span aria-hidden="true">${app.flowArrows[role]}</span> ${esc(app.flowLabels[role][language])}</h3><div class="list">${cards}</div>${more}`;
    });
    return section(t.links, groups.join('') + `<p class="note">${t.hint}</p>`);
  }

  function patches(x) {
    if (!x.patches?.length) return '';
    const rows = [...x.patches].reverse().map(
      ([version, changes]) =>
        `<h3>${esc(version)}</h3>` +
        changes
          .map(
            ([before, after]) =>
              (before ? `<p class="before">− ${bold(before)}</p>` : '') +
              (after ? `<p class="after">+ ${bold(after)}</p>` : ''),
          )
          .join(''),
    );
    const note = t.patchNote ? `<p class="note">${t.patchNote}</p>` : '';
    return `<details><summary>${t.patches}</summary>${note}<div translate="no">${rows.join('')}</div></details>`;
  }

  // Groups follow the order used by the index. Previous and next stay inside a group.
  const groups = [];
  const collect = (kind, label, entries) =>
    entries.length &&
    groups.push({ kind, label, id: kind.toLowerCase() + '-' + slug(label), entries: entries.sort((a, b) => app.cmp(a.n, b.n)) });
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

  for (const group of groups)
    group.entries.forEach((x, index) => {
      const route = wikiRoute(x);
      const path = language + '/' + route + '/';
      if (pages.has(path)) throw new Error('Duplicate page: ' + path);
      if (!art[route]) throw new Error('Missing artwork: ' + route + '. Run scripts/build_wiki_art.py');
      const item = x.kind === 'I';
      const facts = item
        ? [group.label, x.b !== group.label && x.b, levelOf(x)]
        : [t.one[x.kind], x.uiTags || x.tags];
      const summary = item ? app.displayMods(x).join(' • ') : x.d || '';
      const requirements = item ? (x.uiReq || x.r || '').split(', ').filter(Boolean) : [];
      const near = [group.entries[index - 1], group.entries[index + 1]];
      pages.set(
        path,
        shell({
          path,
          kind: 'page tone' + x.kind,
          title: join(x.n, english(x)),
          description: short(join(...facts) + (summary ? ' — ' + summary : ''), 240),
          image: route + '.jpg?v=' + art[route],
          alt: x.n,
          size: item ? [800, 420] : [600, 315],
          body: (up) => `<main>
<p class="crumbs"><a href="${up}${language}/">${t.wiki}</a> › <a href="${up}${language}/#${group.id}">${esc(group.label)}</a></p>
<article>
<div class="hero"><img src="${up}img/${route}.jpg" alt="" width="800" height="420"><h1>${esc(x.n)}</h1><p>${esc(join(english(x), item ? x.b : x.uiTags || x.tags))}</p>${
            requirements.length
              ? `<div class="req">${requirements.map((r) => `<span class="${/For|Str/.test(r) ? 'str' : /Des|Dex/.test(r) ? 'dex' : /Int/.test(r) ? 'int' : ''}">${esc(r)}</span>`).join('')}</div>`
              : ''
          }</div>
<div class="actions"><button type="button" data-share="${esc(join(x.n, 'Path of Exile 2'))}" data-done="${t.copied}">${t.share}</button><a href="${up}../#${route}">${t.open}</a></div>
${item ? itemBody(x, up) : gemBody(x, up)}${synergies(x, up)}${patches(x)}
</article>
<nav class="near">${near
            .map((n, i) =>
              n
                ? `<a href="${up}${language}/${wikiRoute(n)}/" rel="${i ? 'next' : 'prev'}"><small>${i ? t.next : t.previous}</small>${esc(n.n)}</a>`
                : '<span></span>',
            )
            .join('')}</nav>
</main>`,
        }),
      );
    });

  const total = (kind) => app.catalog.filter((x) => x.kind === kind).length;
  pages.set(
    language + '/',
    shell({
      path: language + '/',
      kind: 'index',
      title: t.title,
      description: t.intro,
      image: 'atlas.jpg',
      alt: brand,
      size: [800, 420],
      body: (up) => `<main>
<h1>${t.title}</h1>
<p class="intro">${t.intro}</p>
<div class="finder"><input id="find" type="search" autocomplete="off" aria-label="${t.search}" placeholder="${t.search}">
<div class="tabs" hidden>${Object.entries(t.kinds)
        .map(([k, label]) => `<button type="button" data-tab="${k}">${label} <small>${total(k)}</small></button>`)
        .join('')}</div>
<div class="jump">${groups.map((g) => `<a href="#${g.id}" data-of="${g.kind}">${esc(g.label)}</a>`).join('')}</div></div>
<p id="none" hidden>${t.none} <a href="${up}../">${t.open}</a></p>
${groups
        .map(
          (g) => `<section id="${g.id}" data-of="${g.kind}"><h2>${esc(g.label)} <small>${g.entries.length}</small></h2><div class="grid">
${g.entries
            .map((x) =>
              link(
                x,
                up,
                x.kind === 'I' ? join(x.b, levelOf(x)) : x.uiTags || x.tags,
                ` data-s="${esc(app.norm([x.n, x.e, x.ptName, x.b, localeText(x.t || ''), x.et].filter(Boolean).join(' ')))}"`,
              ),
            )
            .join('\n')}
</div></section>`,
        )
        .join('\n')}
</main>`,
    }),
  );
  return pages;
}

export const wikiLanguages = Object.keys(copy);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const language of wikiLanguages) {
    const pages = buildWiki(language);
    const folder = new URL('wiki/' + language + '/', root);
    if (existsSync(folder))
      for (const kind of readdirSync(folder, { withFileTypes: true }))
        if (kind.isDirectory())
          for (const name of readdirSync(new URL(kind.name + '/', folder)))
            if (!pages.has(language + '/' + kind.name + '/' + name + '/'))
              rmSync(new URL(kind.name + '/' + name + '/', folder), { recursive: true });
    for (const [path, html] of pages) {
      const file = new URL('wiki/' + path + 'index.html', root);
      mkdirSync(dirname(fileURLToPath(file)), { recursive: true });
      writeFileSync(file, html);
    }
    console.log(language, pages.size, 'pages');
  }
}
