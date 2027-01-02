# Exile's Almanac

An almanac and build planner for Path of Exile 2, in eleven languages.

[Open the almanac](https://rabrunos.github.io/poe2-almanac/en/) · [Plan a build](https://rabrunos.github.io/poe2-almanac/en/build/)

Search unique equipment, skill gems, item skills and supports. Plan builds in your browser and compare the effects of different items and gem links. No account or build step is needed.

## Find an interaction

- Start in **Planner**. Choose **Quarterstaff** to see skills that list it as an accepted weapon. Use **Weapon-exclusive** for skills with just one weapon type. Select the item or support tab to search those records instead. Skills without a documented weapon requirement are omitted from weapon-specific results.
- **Class** is two rows of emblems in the order of the game, where the two classes of a column share their attributes. The two that cannot be played yet stay in grey. Each click adds or removes one class, so two of them show the gems of both. With none or all of them picked, **All** is lit and nothing is hidden. Picking all one by one keeps each of them picked, and only **All** clears the choice. The emblems in `assets/classes.webp` come from the official [Path of Exile 2 site](https://pathofexile2.com/about). Class follows recommended gemcutting groups. Class associations derived from weapon types are suggestions. Other classes may use the same gems.
- The bar above the results lists the active filters. It always has the same height, so the list stays in place. What does not fit opens over the list with the **+** button.
- Open **Stats** and pick **Power charges**, **Life regeneration** or a specific modifier. Combine multiple selections with **All terms** or **Any term**. Counts on individual filters refer to the entire catalog. The apply button counts matches with the current filters. A number sign represents a variable roll.
- Open **Twister** and follow **Whirling Slash** or **Whirlwind Lance** under **Possible synergies**. The former consumes a whirlwind, the latter two create one. Other examples include **Ice Nova** and **Frostbolt**, or **Tempest Bell** and **Gathering Storm**.
- Skill links distinguish names explicitly mentioned in descriptions from suggested interactions detected through mechanics, such as charges, combo, infusions and detonators. Check conditions, timing, elements and weapon requirements in game. A suggestion does not guarantee a working combo.

### How the detector works

When a catalog loads or a Path of Building update is applied, the app rebuilds relationships between active gems and item-granted skills. It uses English descriptions, skill types and modifier lines independently of the display language. A named reference ranks first. The remaining suggestions pair complementary roles, for example applying Impale with Cluster Trap and extracting it with Freezing Trap. A shared damage type alone is insufficient. Suggestions marked **Tactic** depend on positioning or encounter conditions.

The grid starts with **← Benefits from** in mint, followed by **→ Helps** in amber. Each group expands separately. A skill that interacts in both directions appears once in each group with the relevant effects. The overall count includes each skill once. Gray **Mentions** come last when the text names another skill without establishing direction. **View all** keeps the same groups relative to the skill in the active filter and applies the selected sort within each group. A sword indicates an item-granted skill. Support compatibility is checked separately in the socket picker.

To add a mechanic, define complementary predicates in `src/synergies.js` and supply labels for both directions in Portuguese, English, Spanish, French and German. Restrict ambiguous matches with a pair predicate. Add a positive case and a counterexample in `tests/discovery.test.mjs`. Run `node --test tests/*.mjs`. Existing rules apply to future data automatically. Unknown named resources can match when descriptions use creation and consumption verbs. New mechanics or ambiguous wording may still require manual rules.

## Builds made by an AI

[llms.txt](https://rabrunos.github.io/poe2-almanac/llms.txt) tells an AI assistant how to plan a build here, and `ai/` has the plain text lists it needs: skills by weapon, the supports that fit each skill, unique items by place, and the passive tree with the cost of each notable from each class. **Build with AI** in **My build** copies a request with the address of the guide.

The assistant answers with a link that only has names, such as `#plan&class=Warrior&weapon1=Brynhands_Mark&skill=Boneshatter:Brutality&tree=Brutal,Smash`. The site finds the names, works out the cheapest path to the chosen notables and lists what it could not use. `src/named-build.js` reads and writes these links. `scripts/build_guide.mjs` writes the guide and runs with `build_pages.mjs`, so it always matches the catalog.

## The almanac pages

The [almanac](https://rabrunos.github.io/poe2-almanac/en/) lists every unique item, skill and support with its own page. It shares one header with the planner, so moving between them keeps the page in place. **Equip in build** on an item page opens the planner and adds the item.

On a computer the entry opens beside the list, and the list keeps its search and position. On a phone the entry takes the screen, with a bar to return to the same spot and arrows for the neighbours. The address always names the open entry, so copying it, reloading or using the back button works. `src/almanac.js` swaps the contents of the static pages, and every page still works without it.

The star adds an entry to the same favorites as the planner.

Numbered versions of a gem, such as Rapid Attacks I and II, share one row in the almanac and in the planner. Open it and pick a version. Each version keeps its own address, so a shared link opens the right one. Favorites list the versions you starred.

### Share an item

Press the share button on any item, gem or skill. Phones open the system share sheet. On desktop a dialog copies the link or opens WhatsApp. Chat apps show the picture, name and modifiers in the preview.

### Addresses and languages

| Address | Opens |
| --- | --- |
| `/` | The almanac in the language picked by hand, or in the browser language |
| `/pt-br/`, `/en/`, `/es/`, `/fr/`, `/de/`, `/ru/`, `/ja/`, `/ko/`, `/th/`, `/zh-tw/`, `/zh-cn/` | The almanac, always in that language |
| `/en/item/headhunter/` | One entry. The groups are `item`, `skill`, `support` and `item-skill` |
| `/en/build/` | The planner. `#favorites`, `#my-build`, `#item/headhunter` and build codes open directly |
| `/item/headhunter/` | The same entry in the visitor's language, through `404.html` |

Only a choice in the language menu is stored. Opening a link never changes it. `src/language.js` holds the language table, including the matching PoE2DB address. Browsers set to Taiwan, Hong Kong or Macau open Traditional Chinese, and other Chinese browsers open Simplified.

### How the pages are built

Chat apps read previews from HTML and never run JavaScript, so each entry needs a static page per language. `scripts/build_pages.mjs` writes the language folders, `index.html` and `404.html`. It runs the Atlas modules to reuse the same names, translations and synergies. Interface text for these pages is in `locales/site.json`, and the planner shell is `templates/app.html`. `scripts/build_previews.py` renders `assets/preview/` and `assets/thumb/` from the artwork packs and skips entries that did not change. Edit the sources, never the generated files. The project was called Build Atlas and lived at `POE2BUILD` before 2.7.0. File formats and storage keys still start with `atlas`, so older builds keep working.

```sh
python3 scripts/build_previews.py  # only after artwork or entries change, needs Pillow
node scripts/build_pages.mjs
```

The fonts are written into `css/fonts.css`, so the header has its final size on the first paint. Run `python3 scripts/build_fonts.py` after adding an icon rule. It needs fonttools and brotli, and keeps only the icons in use.

Run the page scripts after changing the catalog, translations, interaction rules or the app release. `tests/pages.test.mjs` fails when a page or picture is stale. Entries found by an online update share a planner link until the next release includes them.

## Make a normal, magic or rare item

Click a slot and press **Create item**. Pick the base, then **Ready-made sets** to fill it in one click, or add prefixes and suffixes one by one. Everything enters at its best tier and highest value. Lower it with the sliders, the number fields or the tier list. The item also takes runes, soul cores, idols, corruption enchantments, quality and a catalyst. **Change to the build** shows what the character gains or loses, including the damage of each skill, before you equip it.

Modifiers come from every source that Path of Building lists: regular, desecrated, essences, rune influence, Verisium alloys, the Genesis Tree, bloodmarked, liquid emotions and the ones that no longer drop. An item cannot have two of the same kind, and the number of prefixes and suffixes follows its rarity and base.

**Paste item from the game** reads the text that Ctrl+C copies in the game, in English or in the language of the page, and the text of an item in Path of Building. Finished items stay in **My items**, in this browser, for other builds.

There is no stored list of made items. The id of an item is the item, such as `M:r|Spiked Club|+LocalAddedPhysicalDamage9|sIron Rune`, so builds, codes, links and undo carry it without extra fields. `src/crafting.js` turns that id into the same object as a unique item, which is why every calculation works with it. `src/crafting-ui.js` is the editor and `src/item-text.js` reads and writes item text.

```sh
node scripts/refresh_crafting.mjs             # bases and modifiers of the newest Path of Building release
node scripts/refresh_locales.mjs --crafting   # their text in every language
```

Pictures of the bases load from the image server of the game. Without them, the outline of the slot appears.

## Import from Path of Building

**Import** in **My build** also takes the code of [Path of Building Community for PoE 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2), or its XML file as text. In the program, open **Import/Export Build**, click **Generate** and copy. A character of an account gets there through the same screen, so this is also the way to bring one from the game.

Level, class, ascendancy, tree version, points of both weapon sets, chosen attributes, items, jewels, skills with their levels, supports and notes come in. Rare and magic items become items of the editor, with the modifiers and values of the text. Only the tree, item set and skill set that were open are read. Names of bases that changed in the game are recognised. A window lists everything that found no place. Most sites that keep codes do not let other pages read them, so a link asks for the code instead.

**PoB · XML** goes the other way with the same content, as a code or a file. Jewels take the allocated sockets of the tree in order.

Runes, a corrupted modifier and the anointed notable of a unique item are chosen under its values, in **Character stats**. They are kept in `extras`, by place and item, like `rolls` and `quality`. `src/unique-extras.js` turns them into lines. An amulet of the editor has its own anoint field. The notable counts without a passive point.

## Share a build

Open **My build** and press **Share**. Phones open the system share sheet with a link. Anyone who opens it gets a copy of the build, and builds already in that browser are kept. Opening the same link again selects the existing copy. **Export** offers the link, the bare code and the JSON file. **Import** accepts a link, a code, a file or the contents of the JSON file pasted as text, even with words around it.

Each build has a number that follows it into files, codes and links. When an import is another version of a build in the list, by that number or by its name, the site asks whether to update the one you have or create a new one. An update replaces what the import brings and keeps what it does not, such as current items, tree and notes, and can be undone. **Import** can also update the open build with anything, such as a new code of Path of Building.

Nothing is uploaded or stored on a server. The build is compressed into the part of the address after `#`, which browsers do not send. A short build takes about 200 characters. A complete one with 18 items, 45 supports and 131 passives takes about 1,200 to 1,700. The dialog shows the length, warns above 1,900 characters and can leave notes out.

`src/codec.js` turns any JSON value into URL-safe text with `packCode` and back with `unpackCode`. Reuse it for other things that should travel in a link. `src/build-code.js` holds the short form of a build. Entries are identified by a hash of their source name, so old links survive a reordered catalog. Decoded builds pass the same checks as JSON files. Links point to `/en/build/#code`, in the language of the sender. Chat apps never see the code, so every build shares the same preview. `b/` keeps the links from release 1.9 working.

## Watch skill demonstrations

Select **Filters → With video** to find skill gems, item skills and equipment with a video. The player uses PoE2DB tutorial clips. A granted skill may behave differently from its base demonstration. Native controls provide sound, seeking and fullscreen where supported.

Clips stream from the PoE2DB CDN when the card is visible. Playback starts muted and loops. Reduced motion and data saver preferences disable autoplay. The repository stores links only. Streaming requires an internet connection and sends the selected clip request to the CDN.

The scheduled **Refresh skill videos** workflow checks one seventh of the skill pages each day. It reads the published video links, keeps existing entries on missing responses and commits only changes to `data/videos.json`. The browser checks the main branch index daily when automatic updates are enabled, and checks a matching filename on demand for skills without a published link. Use **Updates → Check now** for a manual index refresh. This works independently of new PoB releases. Coverage depends on PoE2DB, GitHub Actions and browser WebM support.

## Item card

Every item has the same card: in the equipment, in its sheet, in the editor and on its page. The name and the frame have the colour of the rarity, white for normal, blue for magic, yellow for rare and orange for unique, and the rarity is also written. Below come the numbers with quality and local modifiers, the requirements and one effect in each row. Lines from corruption, anoints, runes, Verisium alloys, essences and desecration, and the fractured ones, have their own colour and a small label. In the equipment, a range shows the value in use and then the range.

Unique items can be forged, like in the game. In the window of a place, **Runeforging** lists the bases that the item can become, with the numbers and lines that change. The calculation, the card, the codes and Path of Building follow the choice. The table comes from Path of Building, in `forge` of `data/crafting.json`. Path of Building does not say which item each special version is for when several items share a base, so they are offered to all of them.

**Build** and **My build** are the two ends of one screen. Going to **My build** pushes the list to the left and grows the equipment that was beside it, and going back does the opposite. In **My build**, the tab at the left edge opens the same list, with its search and filters, over the build. On a wide screen the build moves aside, so an item can be dragged from the list to its place. `src/one-screen.js` and `css/one-screen.css` keep this, and the browser animates it with view transitions.

Over a record of the list, the mouse shows the same card as over the equipment. Gems have one too, in `src/gem-card.js`. A click opens the full sheet.

Over a piece of the equipment the card is short, with the item at its right and its runes below it. Over a rune of the card, a bubble says what it gives in this item and in the others. Holding **Alt** keeps it there and adds ranges, origins, prefix or suffix and tier, and underlines the words of the game. The pin leaves the card on the screen, where it can be dragged by its title. An underlined word explains itself under the mouse or with a tap. The texts come from the glossary of the game in [RePoE](https://github.com/repoe-fork/poe2), read by the browser the first time a card needs it.

`src/item-card.js` and `css/item-card.css` draw it. `scripts/unique_bases.mjs` writes the implicit lines and the sockets of the bases of unique items to `data/bases.json`. Run it after `scripts/refresh_crafting.mjs`.

## Rune sockets

The sockets are drawn over the picture of the item, as in the game. In the equipment, press one to choose a rune, a soul core or an idol. On a phone, tap the item first: its window shows the sockets in a good size for a finger. An item starts with the usual sockets of its type, two for body armour and two-handed weapons and one for the others. When they are full, a dashed one adds the extra socket of an exceptional base or of corruption. It is in `src/rune-sockets.js` and `css/rune-sockets.css`, also used by the editor.

## Prices

Unique items show their general price from [poe.ninja](https://poe.ninja/poe2/economy), whatever they rolled. A browser cannot read poe.ninja from another site, so the workflow in `.github/workflows/prices.yml` runs `scripts/refresh_prices.mjs` twice a day and saves the answer in `data/prices.json`. That is seven requests each time, however many people visit the site. `src/prices.js` fills in every element with `data-price`, in the planner and in the almanac. Without the file, or for an item without a price, nothing shows. Prices are in divine from one divine on, and in exalted below that. The coin says its name, what one is worth and what the price is in the other coin.

## Planned and current equipment

A build can hold two sets of equipment: **Planned**, the goal, and **Current**, what you wear today. Items, their values, runes, quality and level are separate. Gems, supports, passive points and weapon set bindings are the same. The tabs above the equipment choose which one every number uses, and they are also in the skill window and in the character stats. A skill shows the damage of both side by side.

In the current equipment, an empty place shows the planned item in grey. A planned item has **I have it** in the list of its place, which copies it with its values. **Import** can put the equipment of a code or file, such as a character from Path of Building, into the current items of the open build. `src/loadouts.js` keeps the one in view in the usual fields of the plan and the other in `loadouts`. Codes and files carry both with the planned one in front, and the export window can leave the current one out.

## Weapon sets

Switch between **I** and **II** over either hand in My build or the sidebar. Both hands switch together. Click a skill to set its I and II checkboxes. One mark means an exclusive binding, a blank means both, and X means none of the selected sets has a compatible weapon. Item skills follow their item. Skills stay in insertion order even when inactive. Each skill previews its own compatible setup. The overall totals, reservations and experimental PoB export use the active set.

In the passive map, select **Shared**, **I** or **II** before allocating a path. Gold is shared, blue belongs to I and coral to II. Use Move to change an existing node if both paths remain connected. The allocation selector controls editing. The calculations label shows which equipment is being simulated. Ascendancy is shared. Counts above the standard 24 set points are flagged, since some classes can change this limit.

One JSON file preserves everything. The v2 format keeps shared equipment and active hands in `gear`, the inactive hands in `weaponSets.other`, gem bindings in `weaponSets.skills`, and a single connected graph in `passives.ids` with optional `passives.sets` tags. Omitted bindings are shared. Existing v1 plans import with set I equipped and continue exporting as v1 until they use sets.

## Assemble a build

1. On desktop, drag an item from the list or its picture onto a highlighted equipment slot in the right panel. In both **My build** and the sidebar, click an empty or occupied slot to open a searchable picker for that slot, including flasks, charms and jewels. Select an item or press Enter to equip the first match and return to the same view. Use Escape to cancel or Undo to reverse a swap. Item-granted skills follow their equipment.
2. Drop active gems into the skill area and drag supports onto a compatible skill. Use **Supports and stats** to inspect levels, variants and up to five links. On touch devices use the buttons.
3. Set the character **Level** in **My build**. Life, mana, accuracy, attributes and the Spirit of the campaign follow from it, from the class, the items and the tree. In **Stats**, each item value starts at its best roll with 20% quality. Lower it to match your item. Check reserved Spirit and the list of effects excluded from the estimate.
4. Builds, notes and favorites are stored in this browser. Share a link, copy a code or export a JSON backup to move a build to another device. You can also import from the original standalone HTML. Importing adds a copy or updates the build you already have. Path of Building XML export is experimental.

### Passive tree

Open **Tree** in the header, or the tree section in **My build**, which shows the allocated path and its notables. Pick a class and optionally an ascendancy. A new plan starts at the Duelist.

Click or tap a node to read it. The node stays chosen while you drag, pinch or move the mouse, and only its route is highlighted. On desktop, a second click or Enter allocates the shortest connected path, and resting the mouse on other nodes shows a small tooltip. On touch screens only the **Allocate** button spends points. Attribute nodes offer their three choices in the same card. The counters choose whether new points are shared or belong to weapon set I or II. Once allocated, they turn red, green or blue, like the nodes that only give that attribute. Every change is stored at once. **Undo** and **Redo** move step by step, also with `Ctrl+Z` and `Ctrl+Y`. Removing a node that others depend on turns them red, lists the notables among them and asks before removing all of them together.

The **⇄** button, beside the I and II tabs of the weapons and beside the set counters of the tree, exchanges the two weapon sets. A window offers the weapons, the skills bound to a set and the passive points separately, so each one can be swapped or kept, and the notice that follows has **Undo**. Item rolls and quality move with the weapon. In the skill list, the set badge of a gem is a button that goes from I to II to both.

The **?** button beside search inserts examples. Search checks each name and description line in English and the selected language, ignoring case and accents. Combine words with spaces or `+`, alternatives with `|`, group with parentheses, enclose a phrase in double quotes and exclude a term with `!` or `-`. Try `("fire damage" | "cold damage") + attack !minion`. Use `oil: greed envy` to filter anointments by English recipe names. The search supports common [PoB patterns](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Classes/PassiveTreeView.lua#L957) such as `%d+%%.increased.fire.damage` and explicit JavaScript expressions such as `/1[5-9]%/`. Lua compatibility is partial. Patterns run in a separate worker with a time limit.

#### Tree versions

Each build keeps the version of the tree it was made with, and JSON files, codes and links carry it. The version menu lists the trees from 0.1 to the newest one. When a newer tree exists, the build keeps working with its own and offers **See changes and update**. The report lists points that stay, points that leave, nodes whose effect changed and any points spent to join a broken route. An update never uses more points than the build had. Apply it to the build or to a copy.

Nodes keep their number between versions. A renumbered node is matched by its text and position. Builds saved before this feature use 1.0.

The graph and canonical stat lines come from the [latest stable Path of Building Community release](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases/latest). [PoE2DB](https://poe2db.tw/us/passive-skill-tree/) provides artwork and translations when reference lines and values agree. `data/passives/` has one folder per game version and `index.json` lists them. **Refresh passive tree** runs daily or manually via GitHub Actions and only writes the newest version, so a new game version adds a folder and older ones stay. A game patch can precede community updates. Partial downloads never replace a published tree.

```sh
python3 scripts/refresh_passives.py                    # newest tree
python3 scripts/refresh_passives.py --archive 0_4 0_5  # older trees still shipped by Path of Building
```

Older trees reuse the icons and translations of the newest one when the icon or the line matches. Run `node scripts/refresh_locales.mjs` afterwards to add the other languages and fill the gaps. Text that left the game stays in English.

Choose a node to compare each equipped skill without and with that single node. The comparison holds the rest of the build constant. Choose a skill in the filter to show nodes with a calculated change to its selected component or stats. The comparison accounts for recognized gear, weapon type, linked supports, conversion and the damage types actually dealt. A missing delta can also mean a mechanic is outside the simulation. Review unmodelled lines on the node or in the character stats panel.

Applying a path includes all recognized intermediate nodes. Supported examples include attributes, armour, energy shield, attack and cast speed, critical stats, damage types, and several skill and weapon modifiers.

Point counts are for planning. The planner does not enforce every level, quest, weapon-set, jewel or special ascendancy restriction. Unsupported routes may be unavailable. Recheck saved paths after content updates.

### Combat scenarios

Open **Combat** on the tree, in the skill editor or in character stats. The scenario is shared across the build and stored in the JSON file. All inputs start at zero. The first part of the window lists the conditions and the amounts that the items, passives, buffs, skills and supports of this build mention, such as *while you have a Power Charge* or *per stage*. None of them counts before it is ticked or filled in. Enter remaining armour, resistances after exposure, and the combined effect of Shock and Wither as percentages in their own fields. Enable only simultaneous states. Recent charge spending uses the listed time window. This is a scenario, without automatic uptime or charge generation.

The implementation references PoB [offence](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Modules/CalcOffence.lua), [defence](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Modules/CalcDefence.lua), [Rage](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Modules/CalcPerform.lua) and [constants](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Data/Misc.lua). Enemy armour reduces normal and critical physical hits separately by A / (A + 10 × hit), capped at 75%. Ordinary elemental penetration stops at zero and only changes hits. Resistances here assume the standard enemy maximum of 75%. This projection does not reconstruct all enemy stats.

Effect lines are read in English by two steps. `src/passive-effects.js` and `src/combat.js` hold the exact patterns. What they leave out goes through the grammar of `src/effect-grammar.js`, which splits a line into who it is about, how much, which stat, and what it depends on. `src/skill-effects.js` uses the same grammar for supports, for the conditional lines of a skill, and for the buffs, banners, marks, warcries and curses of the build. Persistent buffs count as soon as they are in the build and reserved. The ones that end, and curses, wait for their box. A line with a stat that the calculations do not use is added to the others that say the same and shown in the character stats, without changing the damage.

The ailment section shows a **single successful application** based on the average source hit before target mitigation. Ignite uses 20% of fire per second, poison 20% of physical plus chaos and bleeding 30% of physical, before modifiers and exceptions. These figures never get added automatically to hit DPS. Ticking a simulation box assumes successful application, without confirming eligibility. Chance bonuses alone do not establish uptime. Review the active skill and its supports.

### Summons and shields

For nine summons, the estimate covers a basic attack or cast using the PoB v0.28.0 [minion data](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Data/Minions.lua), [actions](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Data/Skills/minion.lua) and [skill calculations](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/v0.28.0/src/Modules/CalcActiveSkill.lua). These tables are pinned separately from tree updates. Five direct totem skills also support per-unit estimates. Set the number of active units to compare individual and combined damage. The combined estimate assumes every unit continuously attacks the same target. Check the actual summon limit, Spirit and uptime in game. Commands, death explosions and travel are outside this model.

Shield skills use the equipped shield’s own defences, including quality. Increasing character armour alone will not increase the shield’s base hit. Conditional hits may need a manual rate. The planner does not simulate travel distance or wall destruction. Recognised keystones granted by items and the tree count once.

### Damage estimates

Open a skill in **My build**. The estimate covers one selected component against one configurable target. It uses the local catalog’s gem level tables and variant lines, weapon bases and rolls, and recognised equipment, passive and support modifiers. The support list compares adding a gem to the current setup. For linked gems, each delta compares the current setup with the same build minus that one gem. Deltas interact and should not be added together. A pending bonus can still change the resource cost. Unmodelled effects may work in the game.

The calculator follows the community [Path of Building 2 offence implementation](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/4ca8cb203a5220c38c9be970bf7124c62391b790/src/Modules/CalcOffence.lua) and [player constants](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/4ca8cb203a5220c38c9be970bf7124c62391b790/src/Data/Misc.lua#L297). These are estimates. The [official developer reference](https://www.pathofexile.com/developer/docs/reference) does not provide the full in-game simulator.

1. Use weapon and added attack ranges times the selected coefficient for attacks, or the spell’s own level range. Apply skill conversion, then global conversion. Each extra gain reads the same converted pool before scaling. Apply increased and reduced modifiers additively and more and less modifiers multiplicatively by final damage type. Suppressed types deal zero.
2. Average the non-critical ranges and multiply by one plus effective critical chance times the critical bonus (100% base). The default hit chance is 100%. A lower attack hit chance also affects critical confirmation.
3. Multiply by hit chance and attempts per second. Speed, additional attack time and cooldown limit the automatic rate. A manual rate overrides that rate for a specific part or hand, including repeats. Change it if attack speed or conditions change. Direct damage over time is a separate, single-instance estimate.
4. No automatic projectile overlap, ailment uptime, full rotations or triggered frequency. Verify conditional mechanics, gem quality and unrecognised effects in game. The model can lag a patch when catalog tables are missing or stale.

### Build versions

**Data sources** shows the app release, the credits and the [project repository](https://github.com/rabrunos/poe2-almanac). The app was created by [rabrunos](https://github.com/rabrunos).

JSON exports record the app release in `buildVersion` and a UTC timestamp in `exportedAt`. The existing `version` field identifies the Path of Building data release. Imported copies display the original file’s version and date when available. Legacy files without a build version are still accepted. Re-exporting stamps the current app release. Both XML and the compressed PoB code include the version and export time in Notes, leaving your saved notes unchanged.

## Language and data

The site covers the languages of PoE2DB: Brazilian Portuguese, English, Spanish, French, German, Russian, Japanese, Korean, Thai, Traditional Chinese and Simplified Chinese. Every language also accepts English and Portuguese searches. Localized item and gem text is separate from calculation inputs. Lines without an official translation stay in English. Some of the trade API records are only in Portuguese and English.

| Text | Source |
| --- | --- |
| Interface in Portuguese, English, Spanish, French and German | `locales/ui.json` and the rows in `src/`, in the order of `wordOrder` |
| Interface in the other languages | `locales/<language>/ui.json`, listed by the English text |
| Almanac pages and header | `locales/site.json` |
| Items, gems and effect lines | `locales/<language>/items.json`, `gems.json` and `details.json` |
| Passive trees | `data/passives/<version>/<language>.bin` |

Game text comes from the files of the game, exported by [repoe-fork/poe2](https://github.com/repoe-fork/poe2). `scripts/refresh_locales.mjs` finds the official template behind each English line and fills the local one with the same values. It respects word order, signs and plurals, and never publishes a line that would lose a value. `scripts/terms.json` has the few labels that the export does not include.

```sh
node scripts/refresh_locales.mjs                # every language, needs internet
node scripts/refresh_locales.mjs --cache DIR ru # one language, keeping the downloads
node scripts/ui_words.mjs ru                    # interface text that Russian still misses
node scripts/build_pages.mjs
```

No public export covers the mainland China client. Simplified Chinese uses the official Traditional text with Simplified characters (`scripts/simplified.json`), so some names differ from that client. Thai keeps the names of unique items in English, as the game does.

To add a language, add a row to `src/language.js`, a block to `locales/site.json`, a `locales/<language>/ui.json` file, the game folder in `scripts/refresh_locales.mjs` and its labels in `scripts/terms.json`. `tests/languages.test.mjs` lists anything missing.

The bundled snapshot contains 524 unique item cards, 291 active and Spirit gems, 642 support gems and 135 item skills. **Data sources** includes the 846 original trade entries, including variants. History dates are the first observation or most recent difference across available Path of Building releases. Game patch notes are shown separately.

The browser can check public Path of Building Community releases on launch, at most once per day, or manually under **Updates**. It reads supported Lua data as text, stores changes in IndexedDB and rebuilds the weapon, stat and interaction indexes. New lines are searchable even without a translation or a predefined stat group. Recognized numeric changes can preserve Portuguese wording. Unmatched changes may be displayed in English. No build data is sent.

The trade endpoint alone does not describe every mechanic. Updates depend on what the upstream release includes and what the parser can read. New mechanic families can require new interaction rules. Artwork, item bases, gemcutting groups, level tables, support compatibility and translation packs use the bundled snapshot. The calculator covers a subset of stats and modifiers. It covers a subset of passive interactions, combat conditions and enemy defences.

## Development

For each app release, update `atlasVersion` in `src/build.js` and run `node scripts/build_pages.mjs`. The release goes into the script and stylesheet addresses.

Serve the repository root over HTTP, then open [localhost:8000/en/](http://localhost:8000/en/).

```sh
python -m http.server 8000
```

Run the tests with Node.js 20 or newer.

```sh
node --test tests/*.test.mjs
```

| Path | Purpose |
| --- | --- |
| `templates/app.html`, `css/` | Planner shell, responsive layout, inventory and dialogs |
| `src/language.js`, `src/header.js`, `css/header.css` | Language by address and the header shared by every page |
| `src/start.js`, `src/catalog.js` | Startup, lazy artwork, search, details and history |
| `src/inventory.js`, `src/build.js`, `src/planner.js` | Equipment slots, drag and drop, build storage, gem links and export |
| `src/interactions.js`, `src/synergies.js`, `src/effects.js` | Weapon and class filters, interaction graph, generated stat index |
| `src/i18n.js`, `locales/` | Language selection, interface dictionary and catalog translations |
| `src/passives.js`, `src/passive-effects.js`, `src/tree.js` | Tree versions, moving points between them, calculations and the map |
| `src/damage.js`, `src/damage-ui.js` | Hit modelling, DPS and per-support impact |
| `src/equipment.js`, `src/skill-stats.js` | Equipment stats, reservations, costs and recognized modifiers |
| `src/item-card.js`, `css/item-card.css` | The card of an item |
| `src/rune-sockets.js`, `css/rune-sockets.css` | Sockets over the items and the choice of runes |
| `src/gear-hint.js` | The card over the equipment and the list, Alt and pinned cards |
| `src/gem-card.js` | The card of a gem |
| `src/forge.js` | Runeforging of unique items |
| `src/one-screen.js` | The move between the catalog and the build, and the list inside the build |
| `src/hints.js` | Coins and the explained words |
| `src/prices.js`, `scripts/refresh_prices.mjs` | Prices of unique items |
| `src/loadouts.js`, `css/loadouts.css` | Planned and current equipment of a build |
| `src/pob-import.js` | Reads the code or XML of Path of Building 2 into a build |
| `src/effect-grammar.js`, `src/skill-effects.js` | Effect lines of items, passives, supports, skills and buffs, and their conditions |
| `src/pob-reader.js`, `src/changes.js`, `src/updates.js` | Release discovery, parsing, comparisons and local updates |
| `src/share.js` | Share dialog, entry links and opening a shared address |
| `src/codec.js`, `src/build-code.js`, `b/` | Compact codes, build links and their preview page |
| `pt-br/`, `en/`, `es/`, `fr/`, `de/`, `index.html`, `404.html` | Generated pages |
| `src/almanac.js`, `css/almanac.css`, `locales/site.json` | Search, styles and text of the almanac |
| `data/`, `assets/` | Catalog, source snapshots, gem affinities, fonts and artwork |

## Credits

Unofficial fan project. Path of Exile 2, its artwork and game content belong to Grinding Gear Games. Data sources include [Path of Exile trade](https://www.pathofexile.com/api/trade2/data/items), [PoE2DB](https://poe2db.tw/us/), [Path of Building Community for PoE 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) and [RePoE for PoE 2](https://github.com/repoe-fork/poe2). The addresses of the base pictures come from [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2). Prices come from [poe.ninja](https://poe.ninja). The Simplified Chinese character table comes from [OpenCC](https://github.com/BYVoid/OpenCC), under the Apache 2.0 license.

Original code is provided under the [MIT license](LICENSE). Third-party content, artwork and fonts retain their respective rights and licenses. See the notices for [Path of Building](licenses/path-of-building.md), [Tabler Icons](licenses/tabler.txt), [Inter](licenses/inter.txt) and [Cinzel](licenses/cinzel.txt).
