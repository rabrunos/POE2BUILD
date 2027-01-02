'use strict';
const combatCopy = {
  leeching: 'Roubando vida ou mana|Leeching|Absorbiendo|Drain actif|Entzug aktiv',
  closeTarget: 'Alvo na presença|Target in presence|Objetivo en presencia|Cible à proximité|Ziel in Präsenz',
  title: 'Combate|Combat|Combate|Combat|Kampf',
  own: 'Condições dos seus itens, passivas e habilidades|Conditions of your items, passives and skills|Condiciones de tus objetos, pasivas y habilidades|Conditions de tes objets, passifs et compétences|Bedingungen deiner Gegenstände, Passive und Fertigkeiten',
  ownNote: 'Marque as que valem na luta. Cada bônus só entra na conta depois de marcado.|Tick the ones that hold in the fight. Each bonus only counts once it is ticked.|Marca las que se cumplen en la pelea. Cada bono solo cuenta cuando está marcado.|Coche celles qui sont vraies en combat. Chaque bonus ne compte qu’une fois coché.|Hake an, was im Kampf gilt. Jeder Bonus zählt erst, wenn er angehakt ist.',
  counts: 'Quantidades|Amounts|Cantidades|Quantités|Mengen',
  target: 'Alvo|Target|Objetivo|Cible|Ziel',
  before:
    'Acerto antes das defesas|Hit before defences|Golpe antes de defensas|Avant défenses|Treffer vor Abwehr',
  single:
    'Uma parte, um alvo. Defesas e estados definidos em Combate.|One part, one target. See Combat for defences and conditions.|Una parte, un objetivo. Defensas en Combate.|Une partie, une cible. Défenses dans Combat.|Ein Teil, ein Ziel. Abwehr unter Kampf.',
  resWait:
    'Requer resistência positiva no alvo|Needs positive target resistance|Requiere resistencia positiva|Résistance positive requise|Positiver Widerstand nötig',
  note: 'Vale para toda a build. Use a resistência do alvo depois da exposição e antes da penetração. As maldições da sua build estão na lista e baixam esse valor quando marcadas. Marque apenas condições simultâneas.|Build-wide. Enter the resistances of the target after exposure and before penetration. The curses of your build are on the list and lower them when ticked. Select simultaneous conditions.|Para toda la build. Usa la resistencia del objetivo tras la exposición y antes de la penetración. Las maldiciones de tu build están en la lista y la bajan al marcarlas. Marca solo condiciones simultáneas.|Pour tout le build. Indique la résistance de la cible après exposition et avant pénétration. Les malédictions de ton build sont dans la liste et la baissent une fois cochées. Coche seulement des conditions simultanées.|Für den ganzen Build. Gib den Widerstand des Ziels nach Exposition und vor Durchdringung an. Die Flüche deines Builds stehen in der Liste und senken ihn, wenn sie angehakt sind. Hake nur an, was gleichzeitig gilt.',
  armour: 'Armadura restante|Remaining armour|Armadura restante|Armure restante|Übrige Rüstung',
  shock: 'Choque · dano recebido %|Shock · damage taken %|Electrocución %|Électrocution %|Schock %',
  wither: 'Definhar · efeito total %|Wither · total effect %|Marchitar %|Flétrissure %|Verdorren %',
  rage: 'Fúria atual|Current rage|Furia actual|Rage actuelle|Aktuelle Wut',
  player: 'Personagem|Character|Personaje|Personnage|Charakter',
  reset: 'Zerar|Reset|Reiniciar|Réinitialiser|Zurücksetzen',
  status: 'Condições do alvo|Target conditions|Estados del objetivo|États de la cible|Zielzustände',
  moving: 'Em movimento|Moving|En movimiento|En mouvement|In Bewegung',
  surrounded: 'Cercado|Surrounded|Rodeado|Encerclé|Umzingelt',
  shaped: 'Transformado|Shapeshifted|Transformado|Transformé|Verwandelt',
  ally: 'Aliado na presença|Nearby ally|Aliado cercano|Allié proche|Verbündeter in der Nähe',
  companion:
    'Companheiro na presença|Nearby companion|Compañero cercano|Compagnon proche|Begleiter in der Nähe',
  totem: 'Totem ativo|Active totem|Tótem activo|Totem actif|Aktives Totem',
  fullES: 'Escudo de energia cheio|Full energy shield|Escudo lleno|Bouclier plein|Voller Energieschild',
  lowMana: 'Mana baixa|Low mana|Maná bajo|Mana bas|Wenig Mana',
  selfLow: 'Vida baixa|Low life|Vida baja|Vie basse|Wenig Leben',
  pain: 'Atingido com vida baixa há até 8 s|Hit on low life within 8s|Golpe con vida baja en 8 s|Touché à vie basse en 8 s|Bei wenig Leben getroffen (8 s)',
  recentCrit:
    'Crítico recente|Recent critical hit|Crítico reciente|Critique récent|Kürzlich kritisch getroffen',
  infusion:
    'Infusão consumida recentemente|Infusion consumed recently|Infusión reciente|Infusion récente|Infusion verbraucht',
  power:
    'Consumiu poder · 8 s|Power spent · 8s|Poder gastado · 8 s|Pouvoir dépensé · 8 s|Energie verbraucht · 8 s',
  frenzy:
    'Consumiu frenesi · 8 s|Frenzy spent · 8s|Frenesí gastado · 8 s|Frénésie dépensée · 8 s|Raserei verbraucht · 8 s',
  endurance:
    'Consumiu resistência · 8 s|Endurance spent · 8s|Aguante gastado · 8 s|Endurance dépensée · 8 s|Ausdauer verbraucht · 8 s',
  blind: 'Cego|Blinded|Cegado|Aveuglé|Geblendet',
  bleeding: 'Sangrando|Bleeding|Sangrando|Saignement|Blutend',
  poisoned: 'Envenenado|Poisoned|Envenenado|Empoisonné|Vergiftet',
  frozen: 'Congelado|Frozen|Congelado|Gelé|Eingefroren',
  chilled: 'Resfriado|Chilled|Enfriado|Frigorifié|Unterkühlt',
  ignited: 'Incendiado|Ignited|Incendiado|Embrasé|Entzündet',
  stunned: 'Atordoamento pesado|Heavy stun|Aturdimiento fuerte|Étourdissement lourd|Schwer betäubt',
  pinned: 'Aprisionado|Pinned|Inmovilizado|Immobilisé|Festgesetzt',
  ailment: 'Afecção elemental|Elemental ailment|Achaque elemental|Altération élémentaire|Elementarer Zustand',
  aggravated:
    'Sangramento agravado|Aggravated bleeding|Sangrado agravado|Saignement aggravé|Verschlimmerte Blutung',
  shield: 'Escudo equipado|Shield equipped|Escudo equipado|Bouclier équipé|Schild ausgerüstet',
  dual: 'Duas armas|Dual wielding|Dos armas|Deux armes|Zwei Waffen',
};
function ct(key) {
  if (key === 'enemyLow') key = 'selfLow';
  return combatCopy[key] ? wording(combatCopy[key]) : dtxt(key);
}
function combatButton() {
  const { on = [], count = {}, ...rest } = build.combat || {};
  const n = Object.keys(rest).length + on.length + Object.keys(count).length;
  return `<button type="button" data-combat class="combatOpen${n ? ' enabled' : ''}">${ct('title')}${n ? ' · ' + n : ''}</button>`;
}
// Conditions and amounts in the lines of the items, passives, buffs, skills and supports in use.
function buildScene() {
  const t = gearTotals();
  const conditions = new Map([...t.conditions].map(([phrase, lines]) => [phrase, new Set(lines)])),
    counts = new Map(t.counts);
  for (const g of skillListBuild()) {
    if (!inSet(g.id)) continue;
    const m = statEngine(g, undefined, t);
    for (const [phrase, lines] of m.conditions) conditions.set(phrase, new Set([...(conditions.get(phrase) || []), ...lines]));
    for (const [phrase, entry] of m.counts) if (!counts.has(phrase)) counts.set(phrase, entry);
  }
  return { conditions, counts };
}
function openCombat() {
  const dlg = document.createElement('dialog');
  dlg.id = 'combatDialog';
  const fields = Object.entries(combatInputs)
    .map(([k, [min, max]]) =>
      field(
        'data-battle="' + k + '"',
        ct(k) + (elements.includes(k) ? ' %' : ''),
        build.combat?.[k] || 0,
        min,
        max,
      ),
    )
    .join('');
  const checks = (flags) =>
    flags
      .map(
        (k) =>
          `<label><input type="checkbox" data-battle="${k}" ${build.combat?.[k] ? 'checked' : ''}>${esc(ct(k))}</label>`,
      )
      .join('');
  const pos = combatFlags.indexOf('enemyLow');
  // The conditions and counts that the items and passives of this build mention.
  const scene = buildScene();
  const own = [...scene.conditions].map(
    ([phrase, lines]) =>
      `<label><input type="checkbox" data-phrase="${attr(phrase)}" ${build.combat?.on?.includes(phrase) ? 'checked' : ''}><span translate="no">${[...lines].map(esc).join('<br>')}</span></label>`,
  );
  const counted = [...scene.counts].map(
    ([phrase, { name, line, now }]) =>
      `<label class="statinput"><span translate="no">${esc(name + ' · ' + line)}</span><input type="number" min="0" max="99999" data-count="${attr(phrase)}" value="${now || ''}" placeholder="0"></label>`,
  );
  dlg.innerHTML = `<div class="dhead"><h2>${ct('title')}</h2><button data-dismiss>×</button></div>
 <div class="fightBody"><p>${ct('note')}</p>
 ${own.length ? `<h3>${ct('own')}</h3><p class="helper">${ct('ownNote')}</p><div class="fightFlags ownFlags">${own.join('')}</div>` : ''}
 ${counted.length ? `<h3>${ct('counts')}</h3><div class="fightGrid">${counted.join('')}</div>` : ''}
 <h3>${ct('target')} · ${ct('player')}</h3><div class="fightGrid">${fields}</div>
 <h3>${ct('player')}</h3><div class="fightFlags">${checks(combatFlags.slice(0, pos))}</div>
 <h3>${ct('status')}</h3><div class="fightFlags">${checks(combatFlags.slice(pos))}</div></div>
 <div class="dfoot"><button data-zero>${ct('reset')}</button><button class="secondary" data-dismiss>${esc(localeText('Cancelar'))}</button><button class="primary" data-fight-save>${esc(localeText('Salvar'))}</button></div>`;
  const inputs = Array.from(dlg.querySelectorAll('[data-battle],[data-phrase],[data-count]'));
  dlg.querySelectorAll('[data-dismiss]').forEach((el) => (el.onclick = () => dlg.close()));
  // What belongs to the other weapon set is not on the list and keeps its place.
  let hidden = {
    on: (build.combat?.on || []).filter((phrase) => !scene.conditions.has(phrase)),
    count: Object.entries(build.combat?.count || {}).filter(([phrase]) => !scene.counts.has(phrase)),
  };
  dlg.querySelector('[data-zero]').onclick = () => {
    hidden = { on: [], count: [] };
    inputs.forEach((el) => {
      if (el.type === 'checkbox') el.checked = false;
      else el.value = 0;
    });
  };
  dlg.querySelector('[data-fight-save]').onclick = () => {
    build.combat = cleanCombat(
      Object.assign(
        Object.fromEntries(
          inputs.filter((el) => el.dataset.battle).map((el) => [el.dataset.battle, el.type === 'checkbox' ? el.checked : +el.value]),
        ),
        {
          on: [...inputs.filter((el) => el.dataset.phrase && el.checked).map((el) => el.dataset.phrase), ...hidden.on],
          count: Object.fromEntries([...inputs.filter((el) => el.dataset.count).map((el) => [el.dataset.count, +el.value]), ...hidden.count]),
        },
      ),
    );
    dlg.close();
    savePlan();
    $('passives').dispatchEvent(new Event('scenario'));
    if ($('simulation').open) {
      if ($('workbench')) refreshSim();
      else updateTotals();
    }
    for (const b of document.querySelectorAll('[data-combat]')) b.outerHTML = combatButton();
  };
  dlg.onclose = () => dlg.remove();
  document.body.appendChild(dlg);
  dlg.showModal();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-combat]')) openCombat();
});
