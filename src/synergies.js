'use strict';

// Match English source data, then describe the OTHER skill in the interface language.
// Each rule needs two different roles. A shared tag alone never creates an edge.
function inferSynergies(pool, pair) {
  // Text tuples follow the app's language order: pt, en, es, fr, de.
  // Priority: 4 = precise sequential role, 3 = specific resource, 2 = regular
  // interaction, 1 = conditional, 0 = broad enabler, -1 = positioning or tactics.
  const lang = ['pt', 'en', 'es', 'fr', 'de'].indexOf(uiLanguage);
  const text = (s) => s.split('|')[lang] || s.split('|')[1];
  const tag =
    (...types) =>
    (g) =>
      types.some((type) => g.traits.has(type));
  const all =
    (...tests) =>
    (g) =>
      tests.every((test) => test(g));
  const any =
    (...tests) =>
    (g) =>
      tests.some((test) => test(g));
  const not = (test) => (g) => !test(g);
  const says = (re) => (g) => re.test(g.mechanicText);
  const stat = (re) => (g) => re.test(g.mechanicStats);
  const active = (g) => g.kind === 'G';
  const link = (source, target, from, to, priority = 2, qualifies) =>
    pair(source, target, text(from), text(to), qualifies, priority);
  // For buffs the second predicate supplies the effect to the first.
  const enabledBy = (recipient, provider, received, granted, priority = 2, qualifies) =>
    link(provider, recipient, granted, received, priority, qualifies && ((a, b) => qualifies(b, a)));
  const apply = text('Aplica|Applies|Aplica|Applique|Verursacht');
  const use = text('Aproveita|Uses|Aprovecha|Exploite|Nutzt');
  const remove = text('Consome|Consumes|Consume|Consomme|Verbraucht');
  const generate = text('Gera|Generates|Genera|Génère|Erzeugt');
  const socket = 'Gema para encaixar|Socketable gem|Gema para engarzar|Gemme à enchâsser|Einsetzbare Gemme';
  const effect = (label, source, target, action = use, priority = 2, verb = apply) => {
    const name = text(label);
    pair(source, target, verb + ' · ' + name, action + ' · ' + name, undefined, priority);
  };

  // Trap is also a tag on utility skills. Only actual payloads are eligible.
  const trap = all(any(tag('ThrowsTrap'), says(/throws? (?:a |an )?trap\b/i)), not(says(/socketed traps/i)));
  const trapLabel = 'Armadilha|Trap|Trampa|Piège|Falle';
  link(
    trap,
    says(/trigger(?:s)? all (?:of )?(?:your )?placed traps/i),
    trapLabel,
    'Ativa as armadilhas|Triggers placed traps|Activa las trampas|Déclenche les pièges|Löst Fallen aus',
  );
  enabledBy(
    trap,
    says(/throw more traps/i),
    trapLabel,
    'Mais arremessos|Extra throws|Más lanzamientos|Lancers en plus|Mehr Würfe',
  );
  link(
    all(active, trap),
    says(/throws? all socketed traps/i),
    socket,
    'Arremessa as encaixadas|Throws socketed traps|Lanza las engarzadas|Lance les pièges sertis|Wirft eingesetzte Fallen',
  );
  const grenade = all(active, tag('Grenade'), not(tag('Totem')));
  link(
    any(trap, grenade),
    says(/Traps and Grenades leave behind Scrap/i),
    'Deixa sucata|Leaves scrap|Deja chatarra|Laisse des débris|Hinterlässt Schrott',
    'Aproveita a sucata|Uses scrap|Usa chatarra|Exploite les débris|Nutzt Schrott',
    1,
  );
  link(
    grenade,
    says(/uses socketed Grenade Skills/i),
    socket,
    'Dispara granadas|Fires grenades|Dispara granadas|Tire des grenades|Feuert Granaten',
  );
  const cloud = any(
    tag('CreatesGasCloud'),
    stat(/within the cloud/i),
    says(/spews poisonous gas|create[s]? a gas cloud/i),
  );
  link(
    cloud,
    says(/gas clouds?.{0,24}expand/i),
    'Cria nuvem de gás|Creates gas cloud|Crea nube de gas|Crée un nuage de gaz|Erzeugt Gaswolke',
    'Expande a nuvem|Expands gas cloud|Expande la nube|Étend le nuage|Vergrößert Gaswolke',
  );
  const detonates = all(tag('Detonator'), not(says(/trigger all of your placed traps/i)));
  enabledBy(
    detonates,
    any(cloud, says(/Detonator Skills?|if Detonated|Detonated by another Skill|or when Detonated/i)),
    'Detonador|Detonator|Detonador|Détonateur|Zünder',
    'Pode ser detonado|Can be detonated|Se puede detonar|Peut exploser|Kann gezündet werden',
    1,
  );

  const impale = any(
    says(/\bimpal(?:es?|ing) (?:enemies|targets|them)\b/i),
    stat(/inflict (?:X )?impales? (?:X times )?on hit/i),
  );
  const extract = any(
    says(/extract(?:s|ing)? (?:an? )?impales? (?:from|on)/i),
    stat(/extract up to .*impale stacks on hit/i),
  );
  const electrify = says(/impales?.{0,50}(?:is|are) electrified/i);
  const impales = 'Aplica empalamento|Inflicts Impale|Aplica empalamiento|Inflige Empalement|Spießt auf';
  const extracts =
    'Extrai empalamento|Extracts Impale|Extrae empalamiento|Extrait Empalement|Entfernt Aufspießen';
  const electrifies =
    'Eletrifica empalamento|Electrifies Impale|Electrifica empalamiento|Électrise Empalement|Elektrisiert Aufspießen';
  link(impale, extract, impales, extracts, 4);
  link(impale, electrify, impales, electrifies, 4);
  link(electrify, extract, electrifies, extracts, 4);
  link(
    extract,
    says(/extracting impales coats/i),
    extracts,
    'Reveste a arma|Coats your weapon|Recubre el arma|Enduit votre arme|Beschichtet Waffe',
  );
  const bleed = any(
    says(/inflict\w* Bleeding|causing Bleeding|dealing immense Bleeding/i),
    stat(/chance to bleed on hit|inflicts? Bleeding/i),
  );
  effect(
    'Sangramento|Bleeding|Sangrado|Saignement|Blutung',
    bleed,
    any(
      tag('SkillConsumesBleeding'),
      says(/Bleeding targets?|suffered Blood Loss|from Blood Loss|Bleeding on the target/i),
    ),
  );
  const armour = any(
    says(/break(?:s|ing)? (?:enemy |their )?armour|weakening their Armour|lose Armour for/i),
    stat(/breaks? Armour equal/i),
  );
  effect(
    'Quebra de armadura|Armour break|Rotura de armadura|Brisure d’armure|Rüstungsbruch',
    armour,
    any(tag('ConsumesFullyBrokenArmour'), says(/Fully Break(?:ing)? (?:an )?enemy/i)),
    text('Exige quebra total|Needs full break|Exige rotura total|Brisure totale|Vollständig nötig'),
  );
  const poison = any(
    says(
      /\bpoisons enemies|burst of Poison on hit|inflict(?:s|ing) (?:Necrotic )?Poison\b|poisoning them|apply Necrotic Poison|leaves Poisoned Ground/i,
    ),
    stat(/chance to Poison on Hit|inflicts? (?:Necrotic )?Poison/i),
  );
  const necrotic = any(
    says(/inflict\w* Necrotic Poison|apply Necrotic Poison/i),
    stat(/inflicts? Necrotic Poison/i),
  );
  effect(
    'Veneno|Poison|Veneno|Poison|Gift',
    poison,
    says(
      /killing a Poisoned|damage your Poisons|can (?:also )?be Poisoned|lodged in a Poisoned|each Poison Spread/i,
    ),
  );
  effect(
    'Veneno normal|Regular poison|Veneno normal|Poison normal|Normales Gift',
    all(poison, not(necrotic)),
    says(/regular Poison/i),
  );
  effect(
    'Degeneração|Decay|Descomposición|Décomposition|Verfall',
    tag('AppliesDecay'),
    says(/removes? Decay/i),
    remove,
  );
  effect(
    'Caos contínuo|Chaos DoT|Caos continuo|Chaos sur la durée|Chaosschaden über Zeit',
    any(tag('AppliesDecay'), says(/deals? Chaos damage over time/i)),
    says(/Chaos damage over time Debuffs/i),
  );
  effect(
    'Maldição|Curse|Maldición|Malédiction|Fluch',
    tag('AppliesCurse'),
    says(/Detonate a Curse|spreads itself, Curses|socketed Curse skills/i),
  );

  // Require application evidence. Cold damage, for instance, is not a freeze guarantee.
  const freeze = any(
    says(/freez(?:e|es|ing) (?:primed |nearby )?(?:enemies|targets)|freezing (?:wave|cold)|freeze buildup/i),
    all(
      not(tag('Mark')),
      stat(/more freeze buildup|freeze (?:buildup|build up) \+|chance to freeze on hit/i),
    ),
  );
  const shock = any(
    stat(/more chance to Shock|skill shock chance \+% final: [1-9]/i),
    says(
      /Shocking (?:hits?|bolt)|chance to Shock\b|applies Shock|(?:create\w*|leave\w*|leaving(?: behind)?) Shocked Ground/i,
    ),
    stat(/chance to shock on hit/i),
  );
  const ignite = any(
    says(
      /(?<!by )(?<!or )Ignit(?:e|es|ing) (?:nearby )?(?:enemies|targets|everything)|are Ignited\b|applies Ignite/i,
    ),
    stat(/more Flammability Magnitude|ignite chance \+|chance to ignite on hit/i),
  );
  const electrocute = any(
    says(/Electrocuting (?:targets|Lightning|Rod)|build up Electrocution/i),
    stat(/Contributes to Electrocution Buildup/i),
  );
  const pin = says(/\bPinning\b/i);
  const heavy = says(
    /(?:cause a |will |significant )Heavy Stun\b|Heavy Stunning enemies that|slam the ground to stun|stun primed|Stunning explosion/i,
  );
  const freezeLabel = 'Congelamento|Freeze|Congelación|Gel|Einfrieren';
  const igniteLabel = 'Incêndio|Ignite|Ignición|Embrasement|Entzünden';
  const shockLabel = 'Choque|Shock|Conmoción|Électrocution|Schock';
  effect(
    freezeLabel,
    freeze,
    any(
      tag('SkillConsumesFreeze'),
      says(
        /Frozen (?:enemy|targets?)|consumes? (?:the )?Freeze|marked target is Frozen|by Freezing or Chilling/i,
      ),
    ),
  );
  effect(
    igniteLabel,
    ignite,
    any(
      tag('SkillConsumesIgnite'),
      says(/Ignited (?:targets|enemies)|enemies you Ignite|Glory gained by Igniting/i),
    ),
  );
  effect(
    shockLabel,
    shock,
    any(
      tag('SkillConsumesShock'),
      says(/Shocked enemies|Glory by applying Shock|affected by a Lightning Ailment/i),
    ),
  );
  effect(
    'Eletrocussão|Electrocution|Electrocución|Électrocution|Stromschlag',
    electrocute,
    says(/target is Electrocuted|affected by a Lightning Ailment|afflicted by Lightning Ailments/i),
  );
  effect('Imobilização|Pin|Inmovilización|Clouage|Festsetzen', pin, says(/targets you Pin/i));
  effect(
    'Atordoamento pesado|Heavy stun|Aturdimiento fuerte|Étourdissement lourd|Schwere Betäubung',
    heavy,
    says(
      /Glory by Heavy Stunning|with Heavy Stunned targets|after Heavy Stunning|when they are Heavy Stunned/i,
    ),
  );
  effect(
    'Daze|Daze|Atontamiento|Hébétement|Benommenheit',
    any(says(/will be Dazed/i), stat(/Dazes if/i)),
    says(/to Dazed enemies/i),
  );
  link(
    any(freeze, electrocute, pin),
    says(/when you Freeze, Electrocute or Pin/i),
    'Congela, eletrocuta ou imobiliza|Freezes, electrocutes or pins|Congela, electrocuta o inmoviliza|Gèle, électrocute ou cloue|Friert ein, lähmt oder fixiert',
    'Gera carga de frenesi|Generates Frenzy Charge|Genera carga de frenesí|Génère une charge de frénésie|Erzeugt Raserei-Ladung',
    1,
  );
  effect(
    'Afecção elemental|Elemental ailment|Estado elemental|Altération élémentaire|Elementarer Zustand',
    any(freeze, shock, ignite),
    says(
      /when you Freeze, Shock|by inflicting Freeze, Shock|(?:kill|enemies) affected by Elemental Ailments/i,
    ),
    use,
    1,
  );
  link(
    says(/are Drenched/i),
    any(freeze, shock),
    'Encharca|Drenches|Empapa|Trempe|Durchnässt',
    'Congela ou choca|Freezes or shocks|Congela o conmociona|Gèle ou choque|Friert ein oder schockt',
    1,
  );
  link(
    any(
      tag('SkillConsumesFreeze', 'SkillConsumesShock', 'SkillConsumesIgnite', 'ConsumesFullyBrokenArmour'),
      says(/consume the Freeze/i),
    ),
    says(/Consuming Freeze, Shock, Ignite/i),
    'Consome efeito|Consumes effect|Consume efecto|Consomme un effet|Verbraucht Effekt',
    'Recarrega a besta|Reloads crossbow|Recarga ballesta|Recharge l’arbalète|Lädt Armbrust nach',
    1,
  );

  // Resources, forms, stances and conditional states.
  const rage = says(/(?:gain\w*|generat\w*|regenerat\w*|grants you) Rage|Rage regeneration/i);
  effect(
    'Fúria|Rage|Rabia|Rage|Wut',
    rage,
    any(
      tag('ConsumesRage'),
      says(/strengthens your Rage|spend\w* (?:all )?Rage|gaining Rage while|consume all your current Rage/i),
    ),
    use,
    2,
    generate,
  );
  const parry = any(tag('AppliesParried'), says(/applying the Parried|inflict enemies with the Parried/i));
  effect('Aparado|Parried|Desviado|Paré|Pariert', parry, tag('SkillConsumesParried'), remove);
  enabledBy(
    tag('AppliesParried'),
    says(/imbues your Parry/i),
    'Apara|Parries|Desvía|Pare|Pariert',
    'Melhora a aparada|Enhances parry|Mejora el desvío|Améliore la parade|Verbessert Parade',
  );
  effect(
    'Postura|Stance|Postura|Posture|Haltung',
    tag('EntersReadiedStance'),
    any(tag('ReadiedSkill'), says(/from (?:Blood or Sand Stances|Ready Stance)/i)),
    use,
    2,
    text('Entra em|Enters|Entra en|Adopte|Beginnt'),
  );
  const blades = tag('CreatesBuriedBlades');
  effect(
    'Lâminas enterradas|Buried blades|Hojas enterradas|Lames enfouies|Vergrabene Klingen',
    blades,
    says(/charges Buried Blades|Buried Blades in your Presence|Buried Blades explode/i),
    use,
    2,
    generate,
  );
  const stealth = tag('GrantsStealth');
  effect(
    'Furtividade|Stealth|Sigilo|Furtivité|Tarnung',
    stealth,
    says(/(?:used|skill|chains) from Stealth|when Ambushing/i),
    use,
    2,
    generate,
  );
  effect(
    'Sombras|Shades|Sombras|Ombres|Schatten',
    any(tag('CreatesShades'), says(/creates a short-lived Shade/i)),
    says(/your Shades|other Shades|Glory by creating Shades/i),
    use,
    2,
    generate,
  );
  effect(
    'Trevas|Darkness|Oscuridad|Ténèbres|Dunkelheit',
    says(/gain Darkness regeneration/i),
    says(/Glory by gaining Darkness|gain damage from your Darkness/i),
    use,
    2,
    generate,
  );
  effect(
    'Trevas|Darkness|Oscuridad|Ténèbres|Dunkelheit',
    any(says(/Engulf them .*in Darkness/i), stat(/Engulfed in Darkness duration/i)),
    says(/Engulfed in Darkness Consumes/i),
    remove,
  );
  effect('Marca|Mark|Marca|Marque|Mal', tag('Mark'), says(/Activate the Mark|when your Marks activate/i));
  effect(
    'Fragmentos|Fragments|Fragmentos|Fragments|Fragmente',
    says(/triggers? Ice Fragments/i),
    says(/Fragments will be pulled/i),
    use,
    2,
    generate,
  );
  link(
    tag('Travel'),
    says(/when you dodge or use a Travel Skill/i),
    'Deslocamento|Travel|Desplazamiento|Déplacement|Fortbewegung',
    'Ativa estrepes|Triggers caltrops|Activa abrojos|Déclenche des chausse-trapes|Löst Krähenfüße aus',
    1,
  );
  link(
    tag('ActiveBlock'),
    says(/when you Block and triggers/i),
    'Bloqueia|Blocks|Bloquea|Bloque|Blockt',
    'Ativa ao bloquear|Triggers on block|Activa al bloquear|Déclenche au blocage|Bei Block',
    1,
  );

  // Match elements on both sides. Unknown or variable remnants remain conditional.
  const infusion = (g) => g.evidence.match(/\b(Cold|Fire|Lightning) Infusion\b/i)?.[1].toLowerCase();
  const suppliers = any(
    tag('GeneratesInfusion'),
    says(/(?:creates?|leav\w* behind) (?:a |an )?(?:Fire |Cold |Lightning )?Infusion/i),
  );
  const spenders = any(
    tag('ConsumesInfusion'),
    says(/Consumes? (?:a |an )?(?:Cold|Fire|Lightning) Infusion/i),
  );
  for (const [key, label] of [
    ['cold', 'Infusão de frio|Cold infusion|Infusión de frío|Infusion de froid|Kälteinfusion'],
    ['fire', 'Infusão de fogo|Fire infusion|Infusión de fuego|Infusion de feu|Feuerinfusion'],
    ['lightning', 'Infusão de raio|Lightning infusion|Infusión de rayo|Infusion de foudre|Blitzinfusion'],
  ]) {
    effect(
      label,
      all(suppliers, (g) => infusion(g) === key),
      all(spenders, (g) => !infusion(g) || infusion(g) === key),
      remove,
      2,
      generate,
    );
  }
  effect(
    'Infusão variável|Variable infusion|Infusión variable|Infusion variable|Variable Infusion',
    all(suppliers, (g) => !infusion(g)),
    spenders,
    remove,
    1,
    generate,
  );
  const elementGround = all(
    tag('CreatesGroundEffect'),
    says(
      /(?:create\w*|creat(?:ing|ed)|leav\w*) (?:behind |a (?:patch|trail) of )?(?:Chilled|Shocked|Ignited) Ground/i,
    ),
  );
  effect(
    'Solo elemental|Elemental ground|Suelo elemental|Sol élémentaire|Elementarer Boden',
    elementGround,
    tag('InteractsWithElementalGround'),
    use,
    1,
    generate,
  );
  effect(
    'Solo irregular|Jagged ground|Suelo irregular|Sol déchiqueté|Zerklüfteter Boden',
    says(/leav\w* (?:behind )?(?:a patch of )?Jagged Ground/i),
    says(/Jagged Ground erupts when|patches of Jagged Ground to explode/i),
    use,
    2,
    generate,
  );
  const slam = tag('Slam');
  link(
    slam,
    says(/Slamming it will|different Slam on a Molten Fissure/i),
    'Impacto no local|Slam on the area|Golpe en la zona|Fracas sur place|Schlag im Gebiet',
    'Reage ao impacto|Reacts to slam|Reacciona al golpe|Réagit au fracas|Reagiert auf Schlag',
    1,
  );
  link(
    says(/(?:creating|raising|leaving) (?:a branching )?Molten Fissure|Uplift a volcano/i),
    says(/impacts on Molten Fissures/i),
    'Cria fissura ou vulcão|Makes fissure or volcano|Crea fisura o volcán|Crée fissure ou volcan|Erzeugt Riss oder Vulkan',
    'Ativa por impacto|Activates on impact|Activa al impactar|Active à l’impact|Aktiviert bei Treffer',
  );
  link(
    tag('Warcry'),
    says(/Warcries performed near|Warcries, and Shield/i),
    'Grito de guerra|Warcry|Grito de guerra|Cri de guerre|Kriegsschrei',
    'Estilhaça com grito|Shatters on warcry|Se rompe con grito|Brisé par un cri|Zerspringt bei Schrei',
  );
  link(
    tag('Plant'),
    says(/plants .*become Overgrown/i),
    'Planta|Plant|Planta|Plante|Pflanze',
    'Acelera o crescimento|Causes overgrowth|Acelera crecimiento|Accélère la croissance|Fördert Wachstum',
  );
  link(
    tag('Orb'),
    says(/Ground Surface or Orb/i),
    'Orbe|Orb|Orbe|Orbe|Sphäre',
    'Passa pelo orbe|Passes over orb|Atraviesa el orbe|Traverse l’orbe|Überquert Sphäre',
  );
  link(
    says(/Chaining Lightning (?:beams|bolts)/i),
    says(/beams can Chain to it|beam has chained to it/i),
    'Raio em cadeia|Chaining lightning|Rayo en cadena|Foudre en chaîne|Kettenblitz',
    'Recebe o raio|Receives chain|Recibe el rayo|Reçoit la chaîne|Kettenziel',
  );
  link(
    all(
      tag('Lightning'),
      tag('Attack'),
      says(/arrow (?:remains|lodges)|bolts that land|attach an Electrocuting Rod/i),
    ),
    says(/lingering bolts or arrows/i),
    'Projétil persistente|Lingering projectile|Proyectil persistente|Projectile persistant|Verweilendes Projektil',
    'Destrói o projétil|Destroys projectile|Destruye el proyectil|Détruit le projectile|Zerstört Projektil',
  );
  const ammo = tag('CrossbowAmmoSkill');
  enabledBy(
    ammo,
    says(/Reload all your Crossbow|Reloads your Crossbow/i),
    'Munição|Ammunition|Munición|Munitions|Munition',
    'Recarrega|Reloads|Recarga|Recharge|Lädt nach',
    1,
  );
  enabledBy(
    all(active, tag('Barrageable'), tag('Repeatable'), tag('Bow', 'Spear')),
    says(/Empowering your next Repeatable Bow/i),
    'Ataque repetível|Repeatable attack|Ataque repetible|Attaque répétable|Wiederholbarer Angriff',
    'Potencializa o disparo|Empowers shot|Potencia disparo|Renforce le tir|Verstärkt Schuss',
    1,
    (a, b) => !b.evidence.includes('Cannot Empower Sustained') || !a.traits.has('Sustained'),
  );

  // Minion commands, sacrifice, banners, meta gems and triggers.
  const skeleton = tag('CreatesSkeletonMinion');
  const reviving = any(skeleton, says(/summon .*Reviving|as a Reviving Minion/i));
  link(
    skeleton,
    tag('Offering'),
    'Invoca esqueleto|Summons skeleton|Invoca esqueleto|Invoque un squelette|Beschwört Skelett',
    'Sacrifica esqueleto|Sacrifices skeleton|Sacrifica esqueleto|Sacrifie un squelette|Opfert Skelett',
    3,
  );
  link(
    skeleton,
    says(/fallen Skeletons|dead Skeletons/i),
    'Esqueleto|Skeleton|Esqueleto|Squelette|Skelett',
    'Usa esqueleto morto|Uses dead skeleton|Usa esqueleto muerto|Utilise un squelette mort|Nutzt totes Skelett',
  );
  link(
    reviving,
    says(/Reviving Minions store|Persistent Minions is Killed|dead Reviving Minions/i),
    'Lacaio que revive|Reviving minion|Esbirro revivible|Créature ressuscitée|Wiederbelebbarer Diener',
    'Reage à morte|Uses death|Aprovecha la muerte|Réagit à la mort|Reagiert auf Tod',
    1,
  );
  link(
    tag('MinionsCanExplode'),
    says(/detonate other Minions|damageable Minion.s life/i),
    'Lacaio sacrificável|Sacrificable minion|Esbirro sacrificable|Créature sacrifiable|Opferbarer Diener',
    'Usa vida do lacaio|Uses minion life|Usa vida de esbirro|Utilise la vie|Nutzt Dienerleben',
  );
  link(
    says(/in place of Corpses/i),
    tag('TargetsDestructibleCorpses'),
    'Lacaios como cadáveres|Minions as corpses|Esbirros como cadáveres|Créatures comme cadavres|Diener als Leichen',
    'Usa cadáver|Uses corpse|Usa cadáver|Utilise un cadavre|Nutzt Leiche',
    1,
  );
  link(
    tag('Banner'),
    says(/socketed Banner Skills/i),
    socket,
    'Aplica aura do estandarte|Applies banner aura|Aplica aura del estandarte|Applique l’aura de bannière|Wirkt Banneraura',
  );
  const spell = all(active, tag('Spell'), not(tag('Meta', 'Persistent')));
  link(
    all(spell, tag('Fire')),
    says(/Fire Spells you or your Meta Minions/i),
    'Magia de fogo|Fire spell|Hechizo de fuego|Sort de feu|Feuerzauber',
    'Invoca espíritos|Summons spirits|Invoca espíritus|Invoque des esprits|Beschwört Geister',
    1,
  );
  link(
    all(active, tag('Shapeshift'), tag('Attack')),
    says(/socketed Shapeshifting Attack/i),
    socket,
    'Ativa transformação|Triggers shapeshift|Activa transformación|Active la transformation|Löst Verwandlung aus',
    1,
  );
  link(
    all(active, tag('Attack'), not(tag('Channelling', 'Cooldown', 'Channel')), (g) =>
      g.arms.some((w) => w.endsWith('Mace')),
    ),
    says(/socketed Mace Skill/i),
    socket,
    'Totem de maça|Mace totem|Tótem de maza|Totem de masse|Streitkolbentotem',
    1,
  );
  link(
    all(spell, tag('Totemable'), not(tag('Cooldown', 'Channelling'))),
    says(/totem that uses socketed Spells/i),
    socket,
    'Totem de magia|Spell totem|Tótem de hechizo|Totem de sort|Zaubertotem',
    1,
  );
  link(
    all(spell, tag('Triggerable')),
    says(/(?:trigger\w*|cast\w*) (?:all )?socketed spells/i),
    socket,
    'Ativa magia encaixada|Triggers socketed spell|Activa hechizo engarzado|Déclenche le sort serti|Löst eingesetzten Zauber aus',
    0,
    (a, b) =>
      !a.traits.has('CreatesMinion') || !/Cannot socket Spells which create Minions/i.test(b.evidence),
  );
  // Situational interactions are ranked below direct setup/payoff links.
  link(
    tag('CreatesSandDisk'),
    says(/additional Sand Disks .*extends/i),
    'Cria disco de areia|Creates sand disk|Crea disco de arena|Crée un disque de sable|Erzeugt Sandscheibe',
    'Prolonga o disco|Extends disk duration|Prolonga el disco|Prolonge le disque|Verlängert Dauer',
  );
  link(
    all(active, tag('Slam')),
    says(/Slams, Warcries/i),
    'Impacto|Slam|Impacto|Fracas|Schlag',
    'Estilhaça a parede|Shatters wall|Rompe el muro|Brise le mur|Zerschmettert Wand',
    1,
  );
  link(
    all(tag('Strike'), tag('Melee')),
    says(/Striking the Anvil/i),
    'Golpe na bigorna|Strike on anvil|Golpe al yunque|Frappe sur l’enclume|Ambosstreffer',
    'Ativa onda de choque|Triggers shockwave|Activa onda de choque|Déclenche une onde|Löst Welle aus',
    1,
  );
  link(
    tag('ShieldSkill'),
    says(/when subsequent Shield Attacks/i),
    'Ataque de escudo|Shield attack|Ataque de escudo|Attaque de bouclier|Schildangriff',
    'Ativa onda de escudo|Triggers shield wave|Activa onda de escudo|Active la vague|Löst Schildwelle aus',
    1,
    (a) => a.traits.has('Attack'),
  );
  enabledBy(
    all(tag('Attack'), (g) => g.arms.includes('Staff')),
    says(/to your Quarterstaff Attacks/i),
    'Ataque de bastão|Quarterstaff attack|Ataque de bastón|Attaque au bâton|Kampfstabangriff',
    'Adiciona raio|Adds lightning|Añade rayo|Ajoute de la foudre|Fügt Blitz hinzu',
    1,
  );
  enabledBy(
    all(active, tag('Attack'), tag('Melee'), tag('Strike', 'Slam')),
    says(/Melee Strikes and Slams you use/i),
    'Golpe ou impacto|Strike or slam|Golpe o impacto|Frappe ou fracas|Hieb oder Schlag',
    'Bônus ancestral|Ancestral boost|Bono ancestral|Bonus ancestral|Ahnenbonus',
    0,
  );
  enabledBy(
    all(tag('Hit'), tag('Chaos'), not(tag('Minion'))),
    says(/Withers enemies|lowering their Chaos Resistance|Chaos damage dealt to one linked/i),
    'Dano de caos|Chaos damage|Daño de caos|Dégâts de chaos|Chaosschaden',
    'Potencializa caos|Boosts chaos|Potencia caos|Renforce le chaos|Verstärkt Chaos',
    0,
  );
  enabledBy(
    any(freeze, shock, ignite, heavy),
    says(/easier to Stun and inflict/i),
    'Afecção ou atordoamento|Ailment or stun|Estado o aturdimiento|Altération ou étourdissement|Zustand oder Betäubung',
    'Facilita a aplicação|Easier application|Facilita la aplicación|Facilite l’application|Erleichtert Anwendung',
    0,
  );
  link(
    freeze,
    says(/Shattering an enemy with a non-Herald Attack/i),
    'Congela o alvo|Freezes target|Congela al objetivo|Gèle la cible|Friert Ziel ein',
    'Estilhace com ataque|Shatter with attack|Haz añicos al atacar|Briser avec une attaque|Mit Angriff zerschmettern',
    1,
  );
  link(
    says(/Darkness expended|consumes? (?:your )?Darkness/i),
    says(/Darkness that you consume/i),
    'Consome trevas|Spends darkness|Consume oscuridad|Dépense les ténèbres|Verbraucht Dunkelheit',
    'Converte em guarda|Converts to guard|Convierte en protección|Convertit en garde|Wandelt in Schutz um',
  );
  link(
    says(/every Attack .*from Stealth/i),
    all(tag('Attack'), says(/from Stealth|when Ambushing/i)),
    'Ataque furtivo|Stealth attack|Ataque sigiloso|Attaque furtive|Tarnangriff',
    'Aproveita furtividade|Uses stealth|Usa sigilo|Exploite la furtivité|Nutzt Tarnung',
  );
  link(
    reviving,
    says(/closest reviving Minion/i),
    'Lacaio que revive|Reviving minion|Esbirro revivible|Créature ressuscitée|Wiederbelebbarer Diener',
    'Detona o lacaio|Detonates minion|Detona esbirro|Fait exploser la créature|Sprengt Diener',
  );
  enabledBy(
    all(tag('CreatesMinion'), not(tag('Offering', 'MinionsAreUndamagable'))),
    says(/heal other minions|envelop your Minions in an icy shield/i),
    'Invoca lacaio|Summons minion|Invoca esbirro|Invoque une créature|Beschwört Diener',
    'Protege o lacaio|Protects minion|Protege esbirro|Protège la créature|Schützt Diener',
    0,
  );
  const projectile = all(active, tag('ProjectilesFromUser'), not(tag('Trap', 'Minion', 'Totem')));
  const projectileAttack = all(projectile, tag('Attack'));
  const bowOrSpear = all(projectileAttack, (g) => g.arms.includes('Bow') || g.arms.includes('Spear'));
  enabledBy(
    any(bowOrSpear, tag('Mark')),
    says(/While mounted you can use/i),
    'Uso em montaria|Mounted use|Uso en montura|Utilisable en selle|Auf Reittier',
    'Permite uso montado|Allows mounted use|Permite uso montado|Permet l’usage en selle|Erlaubt berittene Nutzung',
    0,
  );
  link(
    any(bowOrSpear, all(ammo, projectile)),
    says(/ring of copied Projectiles/i),
    'Dispare no vórtice|Fire at vortex|Dispara al vórtice|Tirer sur le vortex|In Wirbel schießen',
    'Copia projéteis|Copies projectiles|Copia proyectiles|Copie les projectiles|Kopiert Projektile',
    1,
  );
  enabledBy(
    projectile,
    says(/Projectiles fired through the wall/i),
    'Dispare pela parede|Fire through wall|Dispara por el muro|Tirer à travers le mur|Durch Wand feuern',
    'Adiciona fogo ao atravessar|Adds fire on crossing|Añade fuego al cruzar|Ajoute du feu au passage|Feuer beim Durchqueren',
    0,
  );
  link(
    all(active, tag('MirageArcherCanUse'), tag('Projectile'), tag('Attack')),
    says(/uses Socketed Projectile Attacks/i),
    socket,
    'Miragem usa o ataque|Mirage uses attack|Espejismo usa ataque|Le mirage attaque|Trugbild greift an',
    1,
  );
  enabledBy(
    all(projectileAttack, not(tag('Melee'))),
    says(/Non-Melee Projectile Attacks with that weapon/i),
    'Projétil da mesma arma|Same weapon projectile|Proyectil de la misma arma|Projectile de la même arme|Projektil derselben Waffe',
    'Concede surtos|Grants surges|Otorga oleadas|Confère des vagues|Gewährt Schübe',
    0,
  );
  enabledBy(
    all(spell, tag('Hit'), not(tag('Channelling', 'Channel'))),
    says(/Non-Channelling Spells to cost/i),
    'Magia sem canalizar|Non-channelled spell|Hechizo sin canalizar|Sort non canalisé|Nicht kanalisierter Zauber',
    'Mana em dano de raio|Mana to lightning|Maná a daño de rayo|Mana en foudre|Mana zu Blitzschaden',
    0,
  );
  enabledBy(
    all(spell, tag('Hit'), stat(/Mana cost: [1-9]/i)),
    says(/Empowers your Mana-costing Spells|Spell Damage Buff .*while standing/i),
    'Magia com custo de mana|Mana-costing spell|Hechizo con coste de maná|Sort coûtant du mana|Zauber mit Manakosten',
    'Conjure na área|Cast inside area|Lanza en el área|Lancer dans la zone|In Zone wirken',
    0,
  );
  enabledBy(
    all(spell, tag('Repeatable'), not(tag('Cooldown'))),
    says(/Empowering the next Repeatable Spell/i),
    'Magia repetível|Repeatable spell|Hechizo repetible|Sort répétable|Wiederholbarer Zauber',
    'Repete magia|Repeats spell|Repite hechizo|Répète le sort|Wiederholt Zauber',
    1,
  );
  // Item skills may grant a mechanic or modify an existing skill.
  link(
    all(active, tag('Bear', 'Wolf', 'Werewolf', 'Wyvern'), not(tag('Persistent', 'Meta'))),
    says(/copies of socketed Bear/i),
    socket,
    'Companheiro usa a gema|Companion uses gem|Compañero usa gema|Le compagnon utilise la gemme|Begleiter nutzt Gemme',
    1,
  );
  link(
    all(spell, tag('Lightning'), tag('Triggerable')),
    says(/triggers socketed Lightning spells/i),
    socket,
    'Ativa magia de raio|Triggers lightning spell|Activa hechizo de rayo|Déclenche un sort de foudre|Löst Blitzzauber aus',
  );
  link(
    all(tag('Spell'), tag('Cold'), tag('Hit'), not(tag('Minion'))),
    says(/Cold Spells call down Moonbeams/i),
    'Magia de frio|Cold spell|Hechizo de frío|Sort de froid|Kältezauber',
    'Invoca raios lunares|Calls moonbeams|Invoca rayos lunares|Invoque des rayons de lune|Ruft Mondstrahlen',
    1,
  );
  link(
    all(spell, tag('Hit'), tag('Fire')),
    says(/Ancestrally Boosted Fire Spells/i),
    'Exige bônus ancestral|Needs ancestral boost|Requiere bono ancestral|Bonus ancestral requis|Ahnenbonus nötig',
    'Exige bônus ancestral|Needs ancestral boost|Requiere bono ancestral|Bonus ancestral requis|Ahnenbonus nötig',
    0,
  );
  link(
    all(active, tag('Attack'), tag('Melee'), (g) => g.arms.includes('None')),
    says(/Hit with Unarmed Melee/i),
    'Golpe desarmado|Unarmed hit|Golpe sin armas|Coup à mains nues|Waffenloser Treffer',
    'Ativa raios|Triggers lightning|Activa rayos|Déclenche la foudre|Löst Blitze aus',
  );
  link(
    says(/chills all enemies|effective at Chilling|can Chill or Freeze|creates? Chilled Ground/i),
    says(/Chilled or Frozen target|by Freezing or Chilling|Chill and Freeze on enemies/i),
    'Resfria|Chills|Enfría|Frigorifie|Unterkühlt',
    'Aproveita resfriamento|Uses chill|Aprovecha frío|Exploite la frigorification|Nutzt Unterkühlung',
  );
  link(
    says(/critical weakness/i),
    says(/when you Critically Hit|on Critical Hit/i),
    'Facilita crítico|Enables critical hits|Facilita críticos|Facilite les critiques|Fördert kritische Treffer',
    'Ativa com crítico|Triggers on crit|Activa al acertar crítico|Activé sur critique|Bei kritischem Treffer',
    1,
  );
  link(
    says(
      /additional Total Energy Shield|Recharging Energy Shield|recover Energy Shield|recovering .*as Energy Shield/i,
    ),
    says(/Energy Shield (?:is damaged|causes you to gain)|Offer your Energy Shield/i),
    'Reforça escudo de energia|Sustains energy shield|Refuerza escudo de energía|Renforce le bouclier|Stärkt Energieschild',
    'Usa escudo de energia|Uses energy shield|Usa escudo de energía|Utilise le bouclier|Nutzt Energieschild',
    1,
  );
  link(
    says(
      /gain Armour for|amplifies Armour|damage .*will be prevented|reducing the amount of Physical and Cold/i,
    ),
    says(/stores .*Physical [dD]amage (?:that is prevented|you prevent)/i),
    'Mitiga dano físico|Mitigates physical damage|Mitiga daño físico|Réduit les dégâts physiques|Mindert physischen Schaden',
    'Armazena dano evitado|Stores prevented damage|Almacena daño evitado|Stocke les dégâts évités|Speichert verhinderten Schaden',
    1,
  );
  link(
    says(/amplifies Armour, Evasion|grants more Evasion/i),
    says(/based on your Evasion/i),
    'Aumenta evasão|Boosts evasion|Aumenta evasión|Augmente l’évasion|Erhöht Ausweichen',
    'Recupera com evasão|Recovers from evasion|Recupera con evasión|Récupère via évasion|Regeneration durch Ausweichen',
    1,
  );
  link(
    says(
      /(?:grants|provides) Life Regeneration|heal you and remove|Life and Mana recovery from your Flasks|grants you Life wh/i,
    ),
    says(/constantly losing life|lose Life while not losing Rage/i),
    'Recupera vida|Recovers life|Recupera vida|Récupère de la vie|Stellt Leben wieder her',
    'Perda de vida|Life loss|Pérdida de vida|Perte de vie|Lebensverlust',
    0,
  );
  link(
    all(
      tag('Hit'),
      tag('Cold', 'Fire', 'Lightning'),
      not(tag('Minion', 'Totem', 'Meta')),
      (g) => ['Cold', 'Fire', 'Lightning'].filter((t) => g.traits.has(t)).length > 1,
    ),
    says(/highest Elemental Damage type|randomly chosen Element/i),
    'Vários elementos|Multiple elements|Varios elementos|Plusieurs éléments|Mehrere Elemente',
    'Depende do elemento|Depends on element|Depende del elemento|Selon l’élément|Elementabhängig',
    0,
  );
  effect(
    'Calor|Heat|Calor|Chaleur|Hitze',
    any(says(/Heat builds up/i), stat(/Maximum [^\n]+ Heat/i)),
    stat(/Consumes? \d+ Heat/i),
    remove,
    3,
    generate,
  );
  effect(
    'Lâminas de vento|Wind blades|Hojas de viento|Lames de vent|Windklingen',
    tag('AppliesWindBlades'),
    stat(/activate Wind Blades/i),
    use,
    3,
  );
  link(
    all(tag('Spell'), tag('Projectile'), tag('Hit'), not(tag('Minion'))),
    says(/mirror with a Spell Projectile/i),
    'Projétil de magia|Spell projectile|Proyectil de hechizo|Projectile de sort|Zauberprojektil',
    'Copia projéteis|Copies projectiles|Copia proyectiles|Copie les projectiles|Kopiert Projektile',
    1,
  );
  link(
    all(spell, tag('Hit'), not(tag('Channelling', 'Channel', 'Buff', 'Cooldown'))),
    says(/Puppets can only cast damaging/i),
    'Magia sem recarga|Spell without cooldown|Hechizo sin recarga|Sort sans recharge|Zauber ohne Abklingzeit',
    'Marionete conjura|Puppet casts|Marioneta lanza|La marionnette lance|Puppe wirkt',
    0,
  );
  enabledBy(
    all(tag('MinionsCanExplode'), not(tag('MinionsAreUndamagable'))),
    says(/Linked Minions take/i),
    'Lacaio para vínculo|Minion to link|Esbirro para vincular|Créature à lier|Verbindbarer Diener',
    'Protege o lacaio vinculado|Protects linked minion|Protege al esbirro vinculado|Protège la créature liée|Schützt verbundenen Diener',
    1,
  );
  link(
    tag('AppliesCurse'),
    says(/for every Curse inflicted/i),
    'Aplica maldição|Applies curse|Aplica maldición|Applique une malédiction|Verflucht',
    'Dano por maldição|Damage per curse|Daño por maldición|Dégâts par malédiction|Schaden je Fluch',
  );
  link(
    says(/grants you Flask charges|Maximum Elemental Resistances and Flask charges/i),
    says(/recovery from your Flasks .*Allies/i),
    'Gera cargas de frasco|Grants flask charges|Da cargas de frasco|Octroie des charges de flacon|Erzeugt Fläschchenfüllungen',
    'Compartilha recuperação|Shares recovery|Comparte recuperación|Partage la récupération|Teilt Erholung',
  );
  link(
    says(/aura that grants you and nearby Allies Armour|gives you more Armour per stage/i),
    says(/Physical damage (?:that is prevented|you prevent)/i),
    'Aumenta armadura|Raises armour|Aumenta armadura|Augmente l’armure|Erhöht Rüstung',
    'Armazena dano evitado|Stores prevented damage|Almacena daño evitado|Stocke les dégâts évités|Speichert verhinderten Schaden',
  );

  // Tactical suggestions: state the condition instead of asserting a damage bonus.
  link(
    pin,
    says(/explode a short time after landing|bolts lodge in the ground and explode/i),
    'Imobiliza até a explosão|Pins before explosion|Inmoviliza antes de explotar|Cloue avant explosion|Fixiert vor Explosion',
    'Explosão com atraso|Delayed explosion|Explosión retardada|Explosion différée|Verzögerte Explosion',
    -1,
  );
  link(
    says(/sucks in enemies|enemies will be .*Knocked Back|knocking enemies back/i),
    says(/explode when enemies touch them|when enemies step on them/i),
    'Move inimigos até a área|Moves enemies into area|Mueve enemigos a la zona|Déplace les ennemis|Bewegt Gegner ins Gebiet',
    'Ativa por contato|Triggers on contact|Activa al contacto|Déclenché au contact|Löst bei Kontakt aus',
    -1,
  );
  link(
    says(/more Hit damage to Rare and Unique enemies/i),
    says(/Dealing enough damage to the enemy/i),
    'Mais dano contra raros e únicos|More damage vs rare and unique|Más daño contra raros y únicos|Bonus contre rares et uniques|Bonus gegen seltene und einzigartige Gegner',
    'Explode após dano suficiente|Explodes after enough damage|Explota tras suficiente daño|Explose après assez de dégâts|Explodiert nach genug Schaden',
    -1,
  );
  link(
    says(/Leech Mana from|restore your Mana/i),
    says(/drains your Mana/i),
    'Recupera mana|Restores mana|Recupera maná|Restaure du mana|Stellt Mana wieder her',
    'Drena mana|Drains mana|Drena maná|Draine du mana|Entzieht Mana',
    0,
  );
  link(
    says(/Cooldown Recovery Rate of you and Allies/i),
    all(tag('Cooldown'), any(trap, grenade)),
    'Acelera recarga|Faster cooldown|Acelera la recarga|Accélère la recharge|Schnellere Abklingzeit',
    'Usa recargas|Uses cooldowns|Usa recargas|Utilise des recharges|Nutzt Abklingzeiten',
    0,
  );
  link(
    says(/powerful Fire damage boost/i),
    all(tag('Hit'), tag('Fire'), not(tag('Minion'))),
    'Fogo sobre as raízes|Fire boost on roots|Fuego sobre raíces|Feu sur les racines|Feuerbonus auf Wurzeln',
    'Acerto de fogo|Fire hit|Golpe de fuego|Touche de feu|Feuertreffer',
    0,
  );
}
