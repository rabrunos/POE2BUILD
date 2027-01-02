// Write the guide that lets an AI assistant plan a build: llms.txt and the plain text lists in ai/.
// Everything is in English, the language of the names in the links. Runs as part of build_pages.mjs.
import { readFileSync } from 'node:fs';
import { atlas, site } from './build_pages.mjs';

const root = new URL('../', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const weapons = {
  ...{ 'One Hand Mace': 'maces', 'Two Hand Mace': 'maces', 'One Hand Sword': 'swords', 'Two Hand Sword': 'swords' },
  ...{ 'One Hand Axe': 'axes', 'Two Hand Axe': 'axes', Flail: 'flails', Claw: 'claws', Dagger: 'daggers' },
  ...{ Spear: 'spears', Staff: 'quarterstaves', Bow: 'bows', Crossbow: 'crossbows', Talisman: 'talismans' },
};
const gear = {
  ...{ Helmets: 'helmets', 'Body Armours': 'body-armours', Gloves: 'gloves', Boots: 'boots', Belts: 'belts' },
  ...{ Amulets: 'amulets', Rings: 'rings', Jewels: 'jewels', 'Life Flasks': 'flasks-charms', Quivers: 'quivers' },
  ...{ 'Mana Flasks': 'flasks-charms', Charms: 'flasks-charms', Foci: 'shields-foci', Bucklers: 'shields-foci' },
  ...{ Targes: 'shields-foci', 'Crest Shields': 'shields-foci', 'Tower Shields': 'shields-foci' },
};
const clean = (s) => String(s).replace(/\s+/g, ' ').replace(/[—–]/g, '-').trim();
// A name as the link wants it.
const key = (s) =>
  clean(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^\w]+/g, '_')
    .replace(/^_|_$/g, '');

const slug = (s) => key(s).toLowerCase().replace(/_/g, '-');
const unique = (list) => [...new Set(list)];
const near = 18,
  far = 28;
// Checked by tests/named-build.test.mjs, which opens it like the site does.
export const example =
  'plan&name=Titan_with_two_maces&class=Warrior&ascendancy=Titan&weapon1=Brynhands_Mark&offhand1=Sculpted_Suffering&weapon2=Sadists_Mercy&offhand2=Serles_Grit&body=The_Brass_Dome&gloves=Caged_Mammoth&belt=Goregirdle&amulet=Defiance_of_Destiny&skill1=Rolling_Slam:Stun,Enduring_Impact,Aftershock,Close_Combat,Armour_Demolisher&skill1=Armour_Breaker:Stun,Close_Combat,Armour_Demolisher&skill2=Boneshatter:Brutality,Close_Combat,Exploit_Weakness,Concentrated_Area,Heft&skill2=Sunder:Brutality,Fist_of_War,Magnified_Area,Heft&skill2=Hammer_of_the_Gods:Brutality,Concentrated_Area,Heft&skill=Seismic_Cry&skill=Leap_Slam&skill=Overwhelming_Presence&skill=Scavenged_Plating&tree=Crushing_Impacts,Ancestral_Empowerment,Brutal,Smash,Reverberating_Impact,Sturdy_Metal,Relentless,Titans_Determination,Resolute_Technique,Impact_Force,Impact_Area,Behemoth,Unbending,Beef,Hefty_Unit,Impair,Reaving,Relentless_Vindicator,Grounded_in_the_Earth,Devoted_Protector,Unwavering_Stance,Perfect_Opportunity,Prism_Guard,Battle_Fever,Chillproof&tree1=Breaking_Blows,Cranial_Impact&tree2=Pile_On,Nimble_Strength&attributes=str&level=90&helmet=Rare:Imperial_Greathelm:to_maximum_Life,increased_Armour,to_Armour,to_Fire_Resistance,to_Cold_Resistance,to_Lightning_Resistance&boots=Rare:Tasalian_Greaves:increased_Movement_Speed,to_maximum_Life,increased_Armour,to_Fire_Resistance,to_Cold_Resistance,to_Lightning_Resistance&ring1=Rare:Prismatic_Ring:to_maximum_Life,Adds_to_Physical_Damage_to_Attacks,to_Fire_Resistance,to_Lightning_Resistance&notes=The_modifiers_of_the_rare_items_are_at_their_best_value._Look_for_life_and_resistances_first.';

export async function buildGuide() {
  const files = new Map();
  const app = atlas('en', {
    modules: ['skill-stats', 'passives', 'named-build'],
    globals: {
      ...{ AbortSignal, Response, DecompressionStream },
      fetch: async (path) => new Response(readFileSync(new URL(path, root))),
    },
    names: `data, compatible, accepted, families, baseName, loadPassives, loadPassiveIndex, passiveText, passivePaths,
      nodeAvailable, treeLimits, campaignSpirit, passivePoints, startLevel, setCrafting, modOptions, modWord, runeLines,
      craftLines, craftTypes`,
  });
  const crafting = json('data/crafting.json');
  app.setCrafting(crafting);
  const { catalog, byId } = app;
  const of = (kind) => catalog.filter((x) => x.kind === kind).sort((a, b) => a.e.localeCompare(b.e, 'en'));
  const lines = (x, type) =>
    unique(
      (x.readLines || [])
        .filter(([t, text]) => t === type && text && !/^(Tier|Level):/.test(text))
        .map(([, text, part]) => (part && part !== x.e && !/<<|^Support$/.test(part) ? part + ': ' : '') + clean(text)),
    );
  const index = [];
  const add = (path, title, rows, intro, note = rows.length + ' entries') => {
    files.set('ai/' + path, `# ${title}\n\n${intro}\n\n${rows.join('\n')}\n`);
    index.push({ path, title, note });
  };

  // Supports: one line per family, with the highest grade.
  const supports = of('S').filter((s) => {
    const family = app.familyOf(s);
    return family.every((other) => app.gradeOf(other) <= app.gradeOf(s));
  });
  const supportLine = (s) => {
    const facts = lines(s, 'p');
    const pick = (label) => facts.find((t) => t.startsWith(label))?.slice(label.length + 1).trim();
    const lower = app.familyOf(s).filter((x) => x !== s).map((x) => x.e.split(' ').at(-1));
    const category = pick('Category:');
    const effects = lines(s, 'm').join('; ') || clean(s.de);
    return `- ${key(s.e)}${lower.length ? ` (weaker: ${lower.join(', ')})` : ''}${/Lineage/.test(s.te) ? ' [lineage, rare drop]' : ''}: ${effects}${pick('Cost Multiplier:') ? ` [cost ${pick('Cost Multiplier:')}]` : ''}${category && slug(category) !== slug(s.e.replace(/ [IVX]+$/, '')) ? ` {${category}}` : ''}`;
  };

  // Skills: a list per weapon and a page per skill with the supports that fit.
  const skills = of('G');
  const page = (g) => `ai/skill/${slug(g.e)}.txt`;
  const skillFacts = (g) => {
    const facts = lines(g, 'p').filter((t) => !/^Requires: Level/.test(t));
    return [
      `Link name: ${key(g.e)}`,
      `Tags: ${g.te}`,
      `Weapons: ${g.arms?.length ? g.arms.join(', ') : 'any'}`,
      ...(g.tracks?.length ? [`Usual classes: ${g.tracks.join(', ')}`] : []),
      `Does: ${clean(g.de)}`,
      ...(facts.length ? [`Numbers from level 1 to 20: ${facts.join('; ')}`] : []),
    ];
  };
  for (const g of skills) {
    const fit = supports.filter((s) => app.compatible(g, s) && app.accepted(g).has(s.u));
    files.set(
      page(g),
      `# ${g.e}\n\n${skillFacts(g).join('\n')}\n\n## Effects\n\n${lines(g, 'm').map((t) => '- ' + t).join('\n')}\n\n## Supports that fit (${fit.length})\n\nUse up to 5, and only one from each {category}. Without a number in the name, the link uses the highest grade.\n\n${fit.map(supportLine).join('\n')}\n`,
    );
  }
  const skillRows = (list) =>
    list.map((g) => `## ${g.e}\n${skillFacts(g).join('\n')}\nSupports that fit: ${site}${page(g)}\n`);
  const skillIntro = `Skill gems. Open the address of a skill to see every support that fits it.`;
  const groups = new Map();
  const put = (name, g) => groups.set(name, [...(groups.get(name) || []), g]);
  for (const g of skills) {
    const types = g.te.split(', ');
    const arms = unique((g.arms || []).map((k) => weapons[k]).filter(Boolean));
    if (types.includes('Persistent')) put('persistent', g);
    else if (arms.length) for (const name of arms) put(name, g);
    else if (types.includes('Minion')) put('minions', g);
    else put(types.includes('Spell') ? 'spells' : 'other', g);
  }
  const titles = {
    persistent: 'Persistent skills: auras, heralds, banners, triggers and other buffs that reserve Spirit',
    minions: 'Minion skills',
    spells: 'Spells and curses for any weapon',
    other: 'Warcries, marks, traps and other skills for any weapon',
  };
  for (const [name, list] of [...groups].sort(([a], [b]) => Number(a in titles) - Number(b in titles) || a.localeCompare(b)))
    add(`skills-${name}.txt`, titles[name] || `Skills for ${name}`, skillRows(list), skillIntro);

  // Unique items by place.
  const places = new Map();
  for (const x of of('I')) {
    if (/Relic|Tablet/.test(x.et)) continue;
    const type = x.et.replace(/^Ezomyte /, '');
    const weapon = type.match(/Mace|Sword|Axe|Flail|Claw|Dagger|Spear|Quarterstave|Crossbow|Bow|Talisman/)?.[0];
    const place =
      gear[type] ||
      (weapon ? { Quarterstave: 'quarterstaves' }[weapon] || weapon.toLowerCase() + 's' : 'caster-weapons');
    if (!places.has(place)) places.set(place, []);
    const grants = x.keys.map((k) => byId.get(app.idOf(k))?.e).filter(Boolean);
    places
      .get(place)
      .push(
        `- ${key(x.e)} (${x.et.replace(/s$/, '')}, ${clean(app.baseName(x))}${x.l ? ', level ' + x.l : ''}): ${x.en.map(clean).join('; ')}${grants.length ? ` [grants the skill ${grants.join(', ')}]` : ''}`,
      );
  }
  for (const [place, rows] of [...places].sort(([a], [b]) => a.localeCompare(b)))
    add(`items-${place}.txt`, `Unique ${place.replace(/-/g, ' ')}`, rows, 'Unique items. The name before the brackets is the one for the link.');

  // Normal, magic and rare items: the better bases of each type and every modifier, at the best tier.
  const rarePlaces = new Map();
  for (const [type, [, title]] of Object.entries(app.craftTypes)) {
    const place =
      gear[title] || (weapons[type === 'Quarterstaff' ? 'Staff' : type] && type !== 'Staff' ? weapons[type === 'Quarterstaff' ? 'Staff' : type] : type === 'Trap' ? 'traps' : 'caster-weapons');
    if (!rarePlaces.has(place)) rarePlaces.set(place, []);
    rarePlaces.get(place).push([type, title]);
  }
  const plainRange = (values) => values.map((v) => (Array.isArray(v) ? `${v[0]} to ${v[1]}` : v));
  for (const [place, types] of [...rarePlaces].sort(([a], [b]) => a.localeCompare(b))) {
    const rows = [];
    for (const [type, title] of types) {
      const all = crafting.bases.filter((b) => b.t === type);
      const top = Math.max(...all.map((b) => b.q[0]));
      const bases = all
        .filter((b) => !b.k && (top < 45 || b.q[0] >= 45 || !b.a) && !/^Runeforged/.test(b.n))
        .sort((a, b) => b.q[0] - a.q[0]);
      const numbers = (b) =>
        Object.entries(b.a || {})
          .filter(([name]) => !/Range|Penalty|Reload/.test(name))
          .map(([name, value]) => name.replace(/Base$/, '').replace(/([a-z])([A-Z])/g, '$1 $2') + ' ' + value);
      rows.push(`\n## ${title}: bases\n`);
      for (const b of bases)
        rows.push(`- ${key(b.n)}${b.q[0] ? ` (level ${b.q[0]})` : ''}: ${[...numbers(b), ...(b.m || []), ...(b.v ? ['one of: ' + b.v.join(' / ')] : [])].map(clean).join('; ') || 'no numbers of its own'}`);
      const found = new Map();
      for (const b of all)
        for (const option of app.modOptions(b)) if (option.s !== 'old' && !found.has(option.key)) found.set(option.key, option);
      const line = (option) => {
        const { family, row } = option.tiers[0];
        const values = plainRange(row.slice(2));
        let next = 0;
        const text = family.l.map((part) => part.replace(/#/g, () => `(${values[next++]})`)).join(' and ');
        return `- ${key(app.modWord(option))}: ${clean(text)}${option.s && !['jewel', 'charm', 'flask'].includes(option.s) ? ` [${option.s}]` : ''}`;
      };
      const options = [...found.values()];
      rows.push(`\n## ${title}: prefixes\n`, ...options.filter((o) => o.s !== 'corrupted' && !o.p).map(line));
      rows.push(`\n## ${title}: suffixes\n`, ...options.filter((o) => o.s !== 'corrupted' && o.p).map(line));
      rows.push(`\n## ${title}: corruption, written Corrupted_Name\n`, ...options.filter((o) => o.s === 'corrupted').map(line));
      const sockets = Math.max(...all.map((b) => b.s || 0));
      if (sockets) {
        rows.push(`\n## ${title}: runes and other socketed items, up to ${sockets}\n`);
        for (const rune of crafting.runes) {
          const effect = app.runeLines(rune[0], all[0]);
          if (effect.length) rows.push(`- ${key(rune[0])}: ${effect.map(clean).join('; ')}`);
        }
      }
    }
    add(
      `rare-${place}.txt`,
      `Normal, magic and rare ${place.replace(/-/g, ' ')}`,
      rows,
      'Put an item together as Rare:Base:Modifier,Modifier. Each modifier shows its best tier with its lowest and highest value, and the site uses the highest. A mark such as [essence] or [desecrated] says where a modifier comes from. Without a mark it is a regular one.',
      types.map(([, title]) => title.toLowerCase()).join(', '),
    );
  }

  // Passive tree: distance from the start of each class, and the closest notables of each one.
  const [{ version }] = await app.loadPassiveIndex();
  const tree = await app.loadPassives(version);
  for (const cls of Object.keys(tree.classes)) {
    const plan = { cls, asc: '', ids: [], attributes: {} };
    const routes = app.passivePaths(plan, false, 0);
    const cost = new Map();
    const distance = (id) => {
      if (!cost.has(id)) cost.set(id, routes.get(id) == null ? 0 : distance(routes.get(id)) + 1);
      return cost.get(id);
    };
    const big = (n) => ['notable', 'key'].includes(n.kind);
    const nodes = [...tree.nodes.values()].filter((n) => routes.has(n.id));
    const neighbours = (start) => {
      const seen = new Map([[start.id, 0]]),
        queue = [start.id],
        found = [];
      for (const id of queue) {
        const step = seen.get(id) + 1;
        if (step > 7 || found.length > 2) break;
        for (const next of tree.nodes.get(id).links) {
          const n = tree.nodes.get(next);
          if (seen.has(next) || !routes.has(next) || n.classesStart) continue;
          seen.set(next, step);
          queue.push(next);
          if (big(n) && found.length < 3) found.push(`${key(app.passiveText(n, plan).english)} +${step}`);
        }
      }
      return found;
    };
    const row = (n) => {
      const { english, stats } = app.passiveText(n, plan);
      const close = neighbours(n);
      return `- ${key(english)} (${distance(n.id)}): ${stats.map(clean).join('; ')}${close.length ? ` | near: ${close.join(', ')}` : ''}`;
    };
    const order = (a, b) => distance(a.id) - distance(b.id) || a.id - b.id;
    const notables = nodes.filter((n) => n.kind === 'notable').sort(order);
    const ascendancies = Object.keys(tree.classes[cls]).map((asc) => {
      const own = { cls, asc, ids: [], attributes: {} };
      const paths = app.passivePaths(own, false, 0);
      const steps = (id) => (paths.get(id) == null ? 0 : steps(paths.get(id)) + 1);
      const rows = [...tree.nodes.values()]
        .filter((n) => n.ascendancyName === asc && n.kind === 'notable' && paths.has(n.id))
        .sort((a, b) => steps(a.id) - steps(b.id))
        .map((n) => `- ${key(app.passiveText(n, own).english)} (${steps(n.id)}): ${app.passiveText(n, own).stats.map(clean).join('; ')}`);
      return `## Ascendancy ${key(asc)}\n\n${rows.join('\n')}\n`;
    });
    const name = cls.toLowerCase();
    const intro = `Points for the link parameter tree. The number in brackets is how many points the node costs alone, from the start of the ${cls}. "near" lists the closest notables and the extra points to go from one to the other, so chosen nodes that are near each other share the way.`;
    add(
      `tree-${name}.txt`,
      `Passive tree for the ${cls}`,
      [
        ...ascendancies,
        `## Notables up to ${near} points away\n`,
        ...notables.filter((n) => distance(n.id) <= near).map(row),
        '\n## Keystones\n',
        ...nodes.filter((n) => n.kind === 'key').sort(order).map(row),
      ],
      intro,
      `${ascendancies.length} ascendancies, notables up to ${near} points away, keystones`,
    );
    add(
      `tree-${name}-far.txt`,
      `Passive tree for the ${cls}, ${near + 1} to ${far} points away`,
      notables.filter((n) => distance(n.id) > near && distance(n.id) <= far).map(row),
      intro,
      `notables ${near + 1} to ${far} points away`,
    );
  }
  const url = (path) => site + 'ai/' + path;
  const list = (start) =>
    index
      .filter((f) => f.path.startsWith(start))
      .map((f) => `- [${f.title}](${url(f.path)}): ${f.note}`)
      .join('\n');
  files.set(
    'llms.txt',
    `# Path of Exile 2 build planner: guide for AI assistants

> ${site} is a static site that plans Path of Exile 2 builds: unique, rare, magic and normal items, skill gems, supports, two weapon sets and the passive tree. You make a build by writing a link. The site opens it, finds the names and works out the path in the passive tree. Nothing needs an account, a server or an API.

Game data: Path of Building ${app.data.version}, passive tree ${version}. Names, numbers and effects in the files below come from that data. Prefer them over what you remember, because the game changes a lot between patches.

## How to make a build

1. Read the request. Fix the class, the ascendancy, the weapons of each set and the main skill. Ask only if something essential is missing. Otherwise choose and say what you chose.
2. Open the skill list of the weapon, then the page of each main skill. That page lists the supports that fit it.
3. Open the unique items of the weapon and of the other places you want to fill. For the places where a rare item is better, open the file of rare items of that place.
4. Open the tree file of the class. Pick an ascendancy, then notables that help the main skill and keep the character alive.
5. Write the link and give it to the person with a short explanation: how it plays, what each weapon set does and the order of the main upgrades.

If you cannot open a file, say so. Do not invent names.

## The link

\`\`\`
${site}en/build/#plan&name=...&class=...&ascendancy=...&weapon1=...&skill=...&tree=...
\`\`\`

Use the folder of the person's language instead of \`en\`: \`pt-br\`, \`es\`, \`fr\`, \`de\`, \`ru\`, \`ja\`, \`ko\`, \`th\`, \`zh-tw\` or \`zh-cn\`. The names in the link stay in English and the site shows them in the person's language.

Write names as in the files: letters and numbers, with \`_\` for spaces and without apostrophes, such as \`Brynhands_Mark\`. Never put a space, a quote or a bracket in the link. Separate the names of a list with commas.

| Parameter | Meaning |
|---|---|
| \`name\` | Name of the build |
| \`class\`, \`ascendancy\` | For example \`Warrior\` and \`Titan\` |
| \`weapon1\`, \`offhand1\` | Main and off hand of weapon set I |
| \`weapon2\`, \`offhand2\` | Main and off hand of weapon set II |
| \`helmet\`, \`body\`, \`gloves\`, \`boots\`, \`belt\`, \`amulet\`, \`ring1\`, \`ring2\` | One item each |
| \`lifeflask\`, \`manaflask\`, \`charm1\` to \`charm3\`, \`jewel1\` to \`jewel12\` | One item each |
| \`skill\` | A skill used with both weapon sets, \`Skill:Support,Support\`. Repeat the parameter for each skill |
| \`skill1\`, \`skill2\` | The same, for a skill used only with set I or only with set II |
| \`tree\` | Notables and keystones for both sets, including the ones of the ascendancy, most important first |
| \`tree1\`, \`tree2\` | Notables that only count with set I or with set II |
| \`attributes\` | \`str\`, \`dex\` or \`int\` for the attribute points on the way. Without it, the class decides |
| \`level\` | Level of the character, 1 to 100. It decides life, mana, Spirit from the campaign and how many passive points there are. Without it the site uses ${app.startLevel}, or more when the tree needs it |
| \`notes\` | Text for the person, such as what to look for first. \`%0A\` starts a new line |

An item is the name of a unique item, or an item put together like this:

\`\`\`
boots=Rare:Tasalian_Greaves:increased_Movement_Speed,to_maximum_Life,to_Fire_Resistance,Iron_Rune
\`\`\`

First \`Rare\`, \`Magic\` or \`Normal\`, then the base, then its modifiers and runes, in the words of the rare item files. Each modifier enters at its best tier and highest value. Add \`.T2\` or \`.T3\` to use a lower tier, such as \`to_maximum_Life.T3\`, when the person wants something easier to find.

Only \`class\` is required for the tree. Leave out what you do not want to fill.

## Rules

- **Gear**: mix unique and rare items. Most characters need about 75% fire, cold and lightning resistance, and rare items are the usual way to get there.
- **Rare items**: up to 3 prefixes and 3 suffixes, or 2 and 2 on jewels. Magic items have 1 and 1, and flasks and charms are never rare. An item never has two modifiers of the same kind. Desecrated, essence and other special modifiers use the same places. Modifiers of armour, evasion and energy shield depend on what the base has.
- **Hands**: two one-handed weapons go in \`weapon1\` and \`offhand1\`, which is dual wielding. A two-handed weapon leaves the off hand empty. A quiver needs a bow. Shields, bucklers and foci only go in the off hand.
- **Skills**: a skill needs one of its listed weapons in the set that uses it. Up to 9 skill gems, without counting the ones granted by items. To support a skill granted by an item, use its name in \`skill\`.
- **Supports**: up to 5 per skill, chosen from the page of that skill, and only one from each \`{category}\`.
- **Spirit**: persistent skills reserve Spirit. Add up their reservations. The campaign gives ${app.campaignSpirit(100)} in total (30 in act 1, 30 in act 3 and 40 in act 5), and some items and passives add more. The skills used with one weapon set only count while that set is active.
- **Passive points**: ${app.treeLimits.points} in total at level 100, ${app.passivePoints(app.startLevel)} at level ${app.startLevel}, plus ${app.treeLimits.asc} for the ascendancy. Up to ${app.treeLimits.set} points can differ between weapon sets. A point of set I and a point of set II count once together. Keystones and jewel sockets never belong to a single set.
- **Cost of the tree**: list only the notables you want. The site allocates the cheapest way to all of them. Add the first number in brackets to the "+" distances between neighbours to estimate the total. As a guide, 25 to 35 notables that are close to each other use ${app.treeLimits.points} points. When the points run out, the site drops the last names of the list and tells the person.

## Example

The person asked for a Warrior with a one-handed mace in each hand in both weapon sets and no shield. This link uses 84 points, so it leaves some to spend at level 90:

\`\`\`
${site}en/build/#${example}
\`\`\`

## Before you answer

- Every name in the link appears in a file you opened.
- Each skill has its weapon in the set that uses it.
- No support repeats a category in the same skill.
- The answer has the whole link, in one piece and clickable.

If the site shows a list of warnings when it opens the link, ask the person to paste it, fix those names and send the link again. A link that starts with \`#plan\` is a build in this same format, so you can also read and improve one that the person sends.

## Files

### Skills

${list('skills-')}

### Unique items

${list('items-')}

### Normal, magic and rare items

${list('rare-')}

### Passive tree

${list('tree-')}
`,
  );
  return { files, index, version, game: app.data.version };
}
