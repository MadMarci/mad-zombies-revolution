import { barracksOf, BUILDINGS, clockOf, readyCount, trainObstacle, unitStage } from '../game/buildings';
import { countSpecialists, DECK_SIZE, MAX_COPIES, maxCopies, setCopies, type DeckCounts } from '../game/deck';
import { LEVELS } from '../game/levels';
import { activeDeck, DECK_SLOTS, deckName, NAME_LENGTH, newSave, storeSave, type Save } from '../game/save';
import { COMBOS, UNITS, type UnitId } from '../game/units';
import { copiesFor, isTrainable, MAX_STAGE, PATHS, type TrainableId } from '../game/upgrades';
import type { Game } from '../main';
import { face, openDialog } from './dialogs';
import { escapeText } from './html';
import { pips } from './icons';
import { meter, openUnit } from './unit';

type Tab = 'decks' | 'upgrades';
const IDS = Object.keys(UNITS) as UnitId[];
const SLOTS = Array.from({ length: DECK_SLOTS }, (_, slot) => slot);

/** Köpfe eines Decks mit Anzahl, Schlurfer füllen den Rest. */
export function deckFaces(game: Game, cards: DeckCounts): string {
  const shown = { ...cards, schlurfer: DECK_SIZE - countSpecialists(cards) };
  return `<ul class="lineup">${IDS.filter((id) => shown[id])
    .map((id) => `<li title="${UNITS[id].name}">${face(game, id)}<b>${shown[id]}×</b></li>`)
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
    const { slot, change, unit, clear, restart } = button.dataset;
    if (slot) {
      save.active = Number(slot);
      commit();
      body.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!.focus();
    } else if (change) {
      const [id, step] = change.split(':') as [UnitId, string];
      const deck = activeDeck(save);
      deck.cards = setCopies(deck.cards, id, (deck.cards[id] ?? 0) + Number(step));
      commit();
      body.querySelector<HTMLElement>(`[data-change="${change}"]`)!.focus();
    } else if (unit) {
      openUnit(game, unit as UnitId, () => {
        changed();
        render();
      });
    } else if (clear !== undefined && ask(button, 'Wirklich leeren?')) {
      activeDeck(save).cards = {};
      commit();
    } else if (restart !== undefined && ask(button, 'Wirklich alles löschen? Nochmal klicken')) {
      storeSave(game.storage, newSave());
      location.reload();
    }
  });
  render();
}

/** Erster Klick fragt nach, erst der zweite gilt. */
function ask(button: HTMLElement, question: string): boolean {
  if (button.dataset.sure) return true;
  button.dataset.sure = 'ja';
  button.textContent = question;
  return false;
}

function deckTab(game: Game): string {
  const { save } = game;
  const { name, cards } = activeDeck(save);
  const used = countSpecialists(cards);
  const now = clockOf(save);
  return `
    <div class="slots" role="group" aria-label="Deck wählen">${SLOTS.map((slot) => {
      const size = countSpecialists(save.decks[slot].cards);
      return `<button type="button" data-slot="${slot}" aria-pressed="${slot === save.active}"><b>${escapeText(deckName(save, slot))}</b><small>${size ? `${size} von ${DECK_SIZE}` : 'leer'}</small></button>`;
    }).join('')}</div>
    <div class="deck-head">
      <input type="text" aria-label="Name des Decks" maxlength="${NAME_LENGTH}" placeholder="Deck ${save.active + 1}" value="${escapeText(name)}" autocomplete="off" />
      ${deckFaces(game, cards)}
      <button class="link" type="button" data-clear ${used ? '' : 'disabled'}>Leeren</button>
    </div>
    <p class="hint">Mit dem gewählten Deck kämpfst du. ${DECK_SIZE} Plätze, jede Sorte höchstens ${MAX_COPIES} Mal, Special-Zombies einmal. Freie Plätze füllen Schlurfer. Klick auf einen Kopf zeigt, was der Zombie kann.</p>
    <ul class="tiles-list">${IDS.map((id) => {
      if (!save.collection.includes(id)) return lockedTile(game, id);
      const { name, role } = UNITS[id];
      const copies = id === 'schlurfer' ? DECK_SIZE - used : (cards[id] ?? 0);
      const ready = readyCount(save, id, now);
      const change = (step: 1 | -1, label: string, sign: string, off: boolean) =>
        `<button class="button" type="button" data-change="${id}:${step}" aria-label="${name} ${label}" ${off ? 'disabled' : ''}>${sign}</button>`;
      return `<li class="unit-tile${copies ? ' used' : ''}">
        <button class="about" type="button" data-unit="${id}">${face(game, id)}<span><b>${name}</b><small>${role}</small>${
          isTrainable(id) ? `${pips(unitStage(save, id))}${ready < maxCopies(id) ? `<small class="away">${ready} von ${maxCopies(id)} bereit</small>` : ''}` : ''
        }</span></button>
        <div class="amount">${
          id === 'schlurfer'
            ? `<b>${copies}×</b><small>füllt auf</small>`
            : `${change(-1, 'weniger', '−', !copies)}<b>${copies}×</b>${change(1, 'mehr', '+', copies >= maxCopies(id) || used >= DECK_SIZE)}`
        }</div></li>`;
    }).join('')}</ul>
    <h3>Kombos</h3>
    <ul class="combos">${COMBOS.map((combo) =>
      combo.units.every((id) => save.collection.includes(id))
        ? `<li><b>${combo.name}</b> (${combo.units.map((id) => UNITS[id].name).join(' + ')}): ${combo.text}</li>`
        : `<li>Noch unentdeckt. Dafür fehlt dir ein Zombie.</li>`,
    ).join('')}</ul>
    <button class="link" type="button" data-restart>Neu anfangen</button>`;
}

function upgradeTab(game: Game): string {
  const { save } = game;
  const ids = IDS.filter(isTrainable);
  const known = ids.filter((id) => save.collection.includes(id));
  // Wer gerade aufwerten kann, steht vorn.
  const order = [...known.filter((id) => !trainObstacle(save, id)), ...known.filter((id) => trainObstacle(save, id)), ...ids.filter((id) => !known.includes(id))];
  return `
    <p class="hint">Exemplare aus den Särgen bringen deine Zombies auf Stufe 2 und 3. Klick einen an, um seinen Spielstil zu wählen.</p>
    <ul class="tiles-list">${order.map((id) => (known.includes(id) ? upgradeTile(game, id) : lockedTile(game, id))).join('')}</ul>`;
}

function upgradeTile(game: Game, id: TrainableId): string {
  const { save } = game;
  const stage = unitStage(save, id);
  const own = save.copies[id] ?? 0;
  const path = save.upgrades[id]?.path;
  const obstacle = trainObstacle(save, id);
  const need = stage < MAX_STAGE ? copiesFor(id, (stage + 1) as 2 | 3) : 0;
  const state = !obstacle
    ? `Bereit für Stufe ${stage + 1}!`
    : obstacle.need === 'barracks'
      ? `${BUILDINGS[barracksOf(id)!].name} auf Stufe ${obstacle.stage} bringen`
      : obstacle.need === 'copies'
        ? `Noch ${obstacle.missing} ${obstacle.missing === 1 ? 'Exemplar' : 'Exemplare'}`
        : 'Höchste Stufe';
  return `<li class="unit-tile${obstacle ? '' : ' offer'}">
    <button class="about" type="button" data-unit="${id}">${face(game, id)}<span><b>${UNITS[id].name}</b>${pips(stage)}<small>${path ? `Weg: ${PATHS[id][path].name}` : 'Noch kein Weg'}</small></span></button>
    ${need ? meter(own, need, `${own} von ${need}`) : ''}
    <small class="state">${state}</small></li>`;
}

function lockedTile(game: Game, id: UnitId): string {
  const place = UNITS[id].sidequest ?? LEVELS.find((level) => level.reward === id)?.name;
  return `<li class="unit-tile locked"><div class="about">${face(game, id, false)}<span><b>Unbekannt</b><small>${place ? `Wartet hier: ${place}` : 'Kommt später'}</small></span></div></li>`;
}
