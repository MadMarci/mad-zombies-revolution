import { barracksOf, BUILDINGS, clockOf, readyCount, trainObstacle, unitStage } from '../game/buildings';
import { countSpecialists, DECK_SIZE, maxCopies, setCopies, type DeckCounts } from '../game/deck';
import { activeDeck, DECK_SLOTS, deckName, NAME_LENGTH, storeSave, type Save } from '../game/save';
import { COMBOS, UNITS, type UnitId } from '../game/units';
import { copiesFor, isTrainable, MAX_STAGE, PATHS, type TrainableId } from '../game/upgrades';
import type { Game } from '../main';
import { ask, face, openDialog } from './dialogs';
import { escapeText } from './html';
import { pips, statIcons } from './icons';
import { meter, missingFaces, openUnit } from './unit';

type Tab = 'decks' | 'upgrades';
const IDS = Object.keys(UNITS) as UnitId[];
const SLOTS = Array.from({ length: DECK_SLOTS }, (_, slot) => slot);

/** Köpfe eines Decks mit Anzahl, Schlurfer füllen den Rest. `editable`: Antippen nimmt einen heraus. */
export function deckFaces(game: Game, cards: DeckCounts, editable = false): string {
  const shown = { ...cards, schlurfer: DECK_SIZE - countSpecialists(cards) };
  return `<ul class="lineup">${IDS.filter((id) => shown[id])
    .map((id) => {
      const head = `${face(game, id)}<b>${shown[id]}</b>`;
      return editable && id !== 'schlurfer'
        ? `<li><button type="button" data-change="${id}:-1" aria-label="${UNITS[id].name} rausnehmen">${head}<i>−</i></button></li>`
        : `<li title="${UNITS[id].name}">${head}</li>`;
    })
    .join('')}</ul>`;
}

/** Auswahlliste der Decks. Leere bleiben weg, außer es ist das gewählte. */
export const deckOptions = (save: Save): string =>
  SLOTS.filter((slot) => slot === save.active || countSpecialists(save.decks[slot].cards))
    .map((slot) => `<option value="${slot}" ${slot === save.active ? 'selected' : ''}>${escapeText(deckName(save, slot))}</option>`)
    .join('');

/** Register "Decks": Decks zusammenstellen und alle Zombies aufwerten, unabhängig von der Basis. */
export function openDecks(game: Game, changed: () => void): void {
  const { save } = game;
  const dialog = openDialog('Decks', '');
  dialog.classList.add('decks');
  const body = dialog.querySelector('.panel-body')!;
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  dialog.querySelector('header h2')!.after(tabs);
  let tab: Tab = 'decks';

  const render = () => {
    const offers = IDS.filter((id) => !trainObstacle(save, id)).length;
    tabs.innerHTML = `
      <button class="button" type="button" data-tab="decks" aria-pressed="${tab === 'decks'}">Decks</button>
      <button class="button" type="button" data-tab="upgrades" aria-pressed="${tab === 'upgrades'}">Upgrades${offers ? ` <span class="badge">${offers}</span>` : ''}</button>`;
    body.innerHTML = tab === 'decks' ? deckTab(game) : upgradeTab(game);
  };
  const commit = () => {
    storeSave(game.storage, save);
    changed();
    render();
  };

  tabs.addEventListener('click', (event) => {
    const next = (event.target as Element).closest<HTMLElement>('[data-tab]')?.dataset.tab as Tab | undefined;
    if (!next) return;
    tab = next;
    render();
    dialog.scrollTop = 0;
    tabs.querySelector<HTMLElement>(`[data-tab="${tab}"]`)!.focus();
  });
  // Nur die Beschriftung nachziehen: Ein Neubau würde beim Tippen das Feld wegnehmen.
  body.addEventListener('input', (event) => {
    activeDeck(save).name = (event.target as HTMLInputElement).value.slice(0, NAME_LENGTH);
    body.querySelector(`[data-slot="${save.active}"] b`)!.textContent = deckName(save, save.active);
    storeSave(game.storage, save);
    changed();
  });
  body.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;
    const { slot, change, unit, clear } = button.dataset;
    if (slot) {
      save.active = Number(slot);
      commit();
      body.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!.focus();
    } else if (change) {
      const [id, step] = change.split(':') as [UnitId, string];
      const deck = activeDeck(save);
      deck.cards = setCopies(deck.cards, id, (deck.cards[id] ?? 0) + Number(step));
      commit();
      body.querySelector<HTMLElement>(`[data-change="${change}"]`)?.focus();
    } else if (unit) {
      openUnit(game, unit as UnitId, () => {
        changed();
        render();
      });
    } else if (clear !== undefined && ask(button, 'Wirklich leeren?')) {
      activeDeck(save).cards = {};
      commit();
    }
  });
  render();
}

function deckTab(game: Game): string {
  const { save } = game;
  const { name, cards } = activeDeck(save);
  const used = countSpecialists(cards);
  const now = clockOf(save);
  const combos = COMBOS.filter(({ units }) => units.every((id) => save.collection.includes(id)))
    .map((combo) => `<li><b>${combo.name}</b> (${combo.units.map((id) => UNITS[id].name).join(' + ')}): ${combo.text}</li>`)
    .join('');
  return `
    <div class="slots" role="group" aria-label="Deck wählen">${SLOTS.map((slot) => {
      const size = countSpecialists(save.decks[slot].cards);
      return `<button type="button" data-slot="${slot}" aria-pressed="${slot === save.active}"><b>${escapeText(deckName(save, slot))}</b><small>${size ? `${size} / ${DECK_SIZE}` : 'leer'}</small></button>`;
    }).join('')}</div>
    <div class="deck-head">
      <input type="text" aria-label="Name des Decks" maxlength="${NAME_LENGTH}" placeholder="Deck ${save.active + 1}" value="${escapeText(name)}" autocomplete="off" />
      ${deckFaces(game, cards, true)}
      <button class="link" type="button" data-clear ${used ? '' : 'disabled'}>Leeren</button>
    </div>
    <ul class="tiles-list">${IDS.filter((id) => id !== 'schlurfer' && save.collection.includes(id))
      .map((id) => {
        const { name, role } = UNITS[id];
        const copies = cards[id] ?? 0;
        const [ready, max] = [readyCount(save, id, now), maxCopies(id)];
        return `<li><button class="unit-tile about${copies ? ' used' : ''}" type="button" data-change="${id}:1" aria-label="${name} ins Deck" ${copies >= max || used >= DECK_SIZE ? 'disabled' : ''}>
          ${face(game, id)}<span><b>${name}</b><small>${role}</small>${pips(unitStage(save, id))}${ready < max ? `<small class="away">${statIcons.time}${ready} / ${max}</small>` : ''}</span>
          <strong>${copies}<small>/${max}</small></strong></button></li>`;
      })
      .join('')}</ul>
    ${missingFaces(game, IDS)}
    ${combos ? `<details><summary>Kombos</summary><ul class="combos">${combos}</ul></details>` : ''}`;
}

function upgradeTab(game: Game): string {
  const { save } = game;
  const ids = IDS.filter(isTrainable);
  const known = ids.filter((id) => save.collection.includes(id));
  // Wer gerade aufwerten kann, steht vorn. Schlurfer haben keine Stufen, aber auch ihre Werte soll man nachlesen können.
  const order = [...known.filter((id) => !trainObstacle(save, id)), ...known.filter((id) => trainObstacle(save, id))];
  return `
    <ul class="tiles-list">${order.map((id) => upgradeTile(game, id)).join('')}
      <li><button class="unit-tile about" type="button" data-unit="schlurfer">${face(game, 'schlurfer')}<span><b>${UNITS.schlurfer.name}</b></span></button></li></ul>
    ${missingFaces(game, ids)}`;
}

function upgradeTile(game: Game, id: TrainableId): string {
  const { save } = game;
  const stage = unitStage(save, id);
  const own = save.copies[id] ?? 0;
  const path = save.upgrades[id]?.path;
  const obstacle = trainObstacle(save, id);
  const need = stage < MAX_STAGE ? copiesFor(id, (stage + 1) as 2 | 3) : 0;
  const state = !obstacle
    ? 'Bereit!'
    : obstacle.need === 'barracks'
      ? `Erst ${BUILDINGS[barracksOf(id)!].short} auf Stufe ${obstacle.stage}`
      : obstacle.need === 'copies'
        ? ''
        : 'Höchste Stufe';
  return `<li><button class="unit-tile about${obstacle ? '' : ' offer'}" type="button" data-unit="${id}">${face(game, id)}
    <span><b>${UNITS[id].name}</b>${pips(stage)}${path ? `<small>${PATHS[id][path].name}</small>` : ''}${need ? meter(own, need, `${own} / ${need}`) : ''}${state ? `<small class="state">${state}</small>` : ''}</span></button></li>`;
}
