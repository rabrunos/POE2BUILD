import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atlas } from '../scripts/build_pages.mjs';

const root = new URL('../', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const crafting = json('data/crafting.json');
function planner(language) {
  const app = atlas(language, {
    modules: ['codec', 'build-code', 'skill-stats', 'damage-ui', 'planner', 'passives', 'passive-effects', 'named-build', 'item-text', 'inventory', 'crafting-ui', 'unique-extras', 'forge', 'rune-sockets'],
    globals: {
      ...{ setTimeout, clearTimeout, TextEncoder, TextDecoder, Blob, CompressionStream, DecompressionStream, atob, btoa },
      ...{ Response, URLSearchParams, AbortSignal },
      fetch: async (path) => new Response(readFileSync(new URL(path, root))),
    },
    names: `setCrafting, readMade, writeMade, modOptions, rolls, craftRoom, craftTypes, craftModels, modelsFor, changeBase, fillModel,
      readItemText, itemAsText, gearTotals, nativeSkills, liveSkills, buildCode, readBuildCode, readPlan, emptyPlan, readNamedBuild, namedBuild, pobXML, craftLine,
      plan: () => craft.plan, start: () => (craft = { plan: null }), use: (b) => (build = b)`,
  });
  app.setCrafting(crafting, language === 'en' ? {} : json(`locales/${language}/crafting.json`));
  return app;
}
const app = planner('en');
const mace = 'M:r|Spiked Club|+LocalIncreasedPhysicalDamagePercent8=170|+LocalAddedPhysicalDamage8|+LocalIncreasedAttackSpeed5|sIron Rune';
const wear = (gear) => {
  app.use({ ...app.emptyPlan('Test'), gear });
  return app.gearTotals();
};

test('The id of an item holds the whole item and leaves out the best values', () => {
  const x = app.byId.get(mace);
  assert.equal(x.e, 'Spiked Club');
  assert.ok(x.en.includes('170% increased Physical Damage'));
  assert.ok(x.en.includes('Adds 31 to 53 Physical Damage'));
  assert.equal(app.writeMade(app.readMade(mace)), mace);
  assert.equal(app.writeMade(app.readMade(mace.replace('=170', '=179'))), mace.replace('=170', ''));
  // Values outside of the range and unknown names do not make an item.
  assert.ok(app.byId.get(mace.replace('=170', '=9999')).en.includes('179% increased Physical Damage'));
  assert.equal(app.byId.get('M:r|No Such Base'), undefined);
  assert.equal(app.byId.get('M:r|Spiked Club|+NoSuchModifier'), undefined);
});

test('Local modifiers, runes and quality change the numbers of the weapon', () => {
  const [row] = wear({ main: mace + '|q0' }).items;
  // 15-25 base, 31-53 added, 170% and a rune with 16%.
  const more = 1 + (170 + 16) / 100;
  assert.equal(row.local.PhysicalMin, Math.round((15 + 31) * more));
  assert.equal(row.local.PhysicalMax, Math.round((25 + 53) * more));
  assert.ok(row.local.rate > 1.4);
});

test('Armour, resistances, skills and catalysts of made items reach the character', () => {
  const plain = wear({});
  const t = wear({
    body: 'M:r|Conqueror Plate|+IncreasedLife7|+FireResist8',
    ring1: 'M:r|Ruby Ring|+FireResist8|yfire|q20',
    off: 'M:n|Omen Sceptre',
  });
  assert.ok(t.life >= plain.life + 100);
  assert.ok(t.Armour > 0);
  // The ring has 30 from its base and 45 raised by the catalyst.
  assert.equal(t.fire, 45 + 30 + Math.floor(45 * 1.2));
  assert.ok([...app.nativeSkills().keys()].includes('H:Malice'));
});

test('Every type of item has modifiers, ready-made sets that fill it and a slot', () => {
  for (const type of Object.keys(app.craftTypes)) {
    const bases = crafting.bases.filter((b) => b.t === type);
    assert.ok(bases.length, type);
    const b = bases.sort((x, y) => y.q[0] - x.q[0])[0];
    const key = b.n + (b.k ? '#' + b.k : '');
    assert.ok(app.modOptions(b).length, type);
    app.modelsFor(type).forEach((model, i) => {
      app.start();
      app.changeBase(key);
      app.fillModel(i);
      const plan = app.plan();
      const room = app.craftRoom(plan, b);
      assert.ok(plan.mods.length >= Math.min(4, room[0] + room[1]), type + ' ' + model[0]);
      assert.ok(app.byId.get(app.writeMade(plan)), type);
    });
  }
  // A line of a set that no base can have is a typing mistake.
  const known = new Set(crafting.mods.map((family) => family.l.join('|')));
  for (const models of Object.values(app.craftModels))
    for (const [name, lines] of models) for (const line of lines) assert.ok(known.has(line) || /^#% increased .*\|\+# to maximum Life$/.test(line), name + ': ' + line);
});

test('Every modifier makes a line without leftovers in every language', () => {
  for (const language of ['en', 'pt', 'de', 'ru', 'ja', 'ko', 'cn']) {
    const local = language === 'en' ? app : planner(language);
    let all = 0,
      same = 0;
    for (const { l, r } of crafting.mods) {
      let next = 2;
      for (const text of l) {
        const line = text.replace(/#/g, () => [].concat(r[0][next++]).at(-1));
        const shown = local.craftLine(line);
        assert.doesNotMatch(shown, /undefined|NaN|[{}#]/, language + ': ' + line);
        all++;
        if (shown === line) same++;
      }
    }
    if (language !== 'en') assert.ok(same / all < 0.03, language + ' ' + same + ' of ' + all);
  }
});

test('Codes, names and item text bring the same item back', async () => {
  const plan = { ...app.emptyPlan('Rare'), gear: { main: mace, ring1: 'M:r|Ruby Ring|+FireResist8=41|yfire' } };
  const again = await app.readPlan(await app.readBuildCode(await app.buildCode(plan)));
  assert.deepEqual({ ...again.gear }, plan.gear);
  const named = await app.readNamedBuild('#plan&class=Warrior&weapon1=Rare:Spiked_Club:increased_Physical_Damage,increased_Attack_Speed.T2,Iron_Rune');
  assert.equal(Object.values(named.issues).flat().length, 0, JSON.stringify(named.issues));
  const x = app.byId.get(named.file.plan.gear.main);
  assert.deepEqual([...x.plan.runes], ['Iron Rune']);
  assert.match(app.namedBuild(named.file.plan), /weapon1=Rare:Spiked_Club:increased_Physical_Damage,increased_Attack_Speed\.T2,Iron_Rune/);
  const text = app.itemAsText(app.byId.get(mace));
  assert.equal(app.writeMade(app.readItemText(text)).replace(/\|n[^|]*/, ''), mace);
  app.use(plan);
  assert.match(app.pobXML(90).s, /Rarity: RARE\n[^\n]+\nSpiked Club\nQuality: 20/);
});

test('Text copied in the game is read in English and in the language of the page', () => {
  const english = app.readItemText(
    'Item Class: Rings\nRarity: Rare\nDoom Loop\nRuby Ring\n--------\nItem Level: 80\n--------\n+28% to Fire Resistance (implicit)\n--------\n{ Prefix Modifier "Athlete\'s" (Tier: 2) — Life }\n+112(100-119) to maximum Life\n+40% to Cold Resistance\n--------\nCorrupted',
  );
  assert.deepEqual([...english.mods.map((mod) => mod.id)], ['IncreasedLife7', 'ColdResist7']);
  assert.ok(english.corrupted);
  const x = app.byId.get(app.writeMade(english));
  assert.deepEqual([...x.en], ['+28% to Fire Resistance', '+112 to maximum Life', '+40% to Cold Resistance']);
  const pt = planner('pt');
  const line = (text) => pt.craftLine(text);
  const local = pt.readItemText(
    ['Raridade: Raro', 'Laço do Fim', 'Anel de Rubi', '--------', line('+28% to Fire Resistance'), '--------', line('+112 to maximum Life')].join('\n'),
  );
  assert.deepEqual([...pt.byId.get(pt.writeMade(local)).en], ['+28% to Fire Resistance', '+112 to maximum Life']);
});
