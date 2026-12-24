'use strict';
const combatCopy = {
  leeching: 'Roubando vida ou mana|Leeching|Absorbiendo|Drain actif|Entzug aktiv',
  closeTarget: 'Alvo na presença|Target in presence|Objetivo en presencia|Cible à proximité|Ziel in Präsenz',
  title: 'Combate|Combat|Combate|Combat|Kampf',
  target: 'Alvo|Target|Objetivo|Cible|Ziel',
  before:
    'Acerto antes das defesas|Hit before defences|Golpe antes de defensas|Avant défenses|Treffer vor Abwehr',
  single:
    'Uma parte, um alvo. Defesas e estados definidos em Combate.|One part, one target. See Combat for defences and conditions.|Una parte, un objetivo. Defensas en Combate.|Une partie, une cible. Défenses dans Combat.|Ein Teil, ein Ziel. Abwehr unter Kampf.',
  resWait:
    'Requer resistência positiva no alvo|Needs positive target resistance|Requiere resistencia positiva|Résistance positive requise|Positiver Widerstand nötig',
  note: 'Vale para toda a build. Use resistências após maldições e exposição, antes da penetração. Marque apenas condições simultâneas. O cenário é salvo separadamente do caminho da árvore.|Build-wide. Enter resistances after curses and exposure, before penetration. Select simultaneous conditions. The scenario is saved separately from the tree path.|Para toda la build. Resistencias tras maldiciones y exposición, antes de penetración. Se guarda aparte del árbol.|Pour tout le build. Résistances après malédictions et exposition, avant pénétration. Enregistrement indépendant de l’arbre.|Für den ganzen Build. Widerstände nach Flüchen und Exposition, vor Durchdringung. Wird getrennt vom Baum gespeichert.',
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
  return combatCopy[key]?.split('|')[supportedLanguages.indexOf(uiLanguage)] || dtxt(key);
}
function combatButton() {
  const n = Object.keys(build.combat || {}).length;
  return `<button type="button" data-combat class="combatOpen${n ? ' enabled' : ''}">${ct('title')}${n ? ' · ' + n : ''}</button>`;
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
  dlg.innerHTML = `<div class="dhead"><h2>${ct('title')}</h2><button data-dismiss>×</button></div>
 <div class="fightBody"><p>${ct('note')}</p>
 <h3>${ct('target')} · ${ct('player')}</h3><div class="fightGrid">${fields}</div>
 <h3>${ct('player')}</h3><div class="fightFlags">${checks(combatFlags.slice(0, pos))}</div>
 <h3>${ct('status')}</h3><div class="fightFlags">${checks(combatFlags.slice(pos))}</div></div>
 <div class="dfoot"><button data-zero>${ct('reset')}</button><button class="secondary" data-dismiss>${tt('cancel')}</button><button class="primary" data-fight-save>${tt('save')}</button></div>`;
  const inputs = Array.from(dlg.querySelectorAll('[data-battle]'));
  dlg.querySelectorAll('[data-dismiss]').forEach((el) => (el.onclick = () => dlg.close()));
  dlg.querySelector('[data-zero]').onclick = () =>
    inputs.forEach((el) => {
      if (el.type === 'checkbox') el.checked = false;
      else el.value = 0;
    });
  dlg.querySelector('[data-fight-save]').onclick = () => {
    build.combat = cleanCombat(
      Object.fromEntries(
        inputs.map((el) => [el.dataset.battle, el.type === 'checkbox' ? el.checked : +el.value]),
      ),
    );
    dlg.close();
    savePlan();
    if ($('passives').open) $('passives').dispatchEvent(new Event('scenario'));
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
