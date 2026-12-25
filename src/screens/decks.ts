import { allGrowing, build, BUILDINGS, readyCount, trainObstacle, unitStage } from '../game/buildings';
import { countSpecialists, DECK_SIZE, maxCopies, setCopies, type DeckCounts } from '../game/deck';
import { activeDeck, DECK_SLOTS, deckName, NAME_LENGTH, storeSave, type Save } from '../game/save';
import { COMBOS, UNITS, type UnitId } from '../game/units';
import { copiesFor, isTrainable, MAX_STAGE, PATHS, type TrainableId } from '../game/upgrades';
import type { Game } from '../main';
import { buildBox } from './buildings';
import { ask, face, openDialog } from './dialogs';
import { escapeText } from './html';
import { pips, statIcons } from './icons';
import { countdown, liveBody, meter, missingFaces, openUnit, placeOf } from './unit';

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

/** Die Kaserne: alle Truppen an einem Ort, mit Decks, Nachzucht und Ausbau. */
export function openTroops(game: Game, changed: () => void): void {
  const { save } = game;
  const dialog = openDialog(BUILDINGS.kaserne.name, '');
  const body = dialog.querySelector('.panel-body')!;
  // Nur die Beschriftung nachziehen: Ein Neubau würde beim Tippen das Feld wegnehmen.
  body.addEventListener('input', (event) => {
    activeDeck(save).name = (event.target as HTMLInputElement).value.slice(0, NAME_LENGTH);
    body.querySelector(`[data-slot="${save.active}"] b`)!.textContent = deckName(save, save.active);
    storeSave(game.storage, save);
    changed();
  });
  liveBody(game, dialog, {
    view: (now) => troops(game, now),
    act({ slot, change, clear, build: upgrade }, now) {
      const deck = activeDeck(save);
      if (upgrade !== undefined) return build(save, 'kaserne', now);
      if (slot) save.active = Number(slot);
      else if (change) {
        const [id, step] = change.split(':') as [UnitId, string];
        deck.cards = setCopies(deck.cards, id, (deck.cards[id] ?? 0) + Number(step));
      } else if (clear !== undefined) {
        const button = body.querySelector<HTMLElement>('[data-clear]')!;
        if (!ask(button, 'Wirklich leeren?')) return false;
        deck.cards = {};
      } else return false;
      return true;
    },
    changed,
  });
}

/** Das Labor: alle Verbesserungen der Zombies. */
export function openLab(game: Game, changed: () => void): void {
  const render = liveBody(game, openDialog('Labor', '', 'painted'), {
    view: () => upgrades(game),
    act({ unit }) {
      if (unit) {
        openUnit(game, unit as UnitId, () => {
          changed();
          render();
        });
      }
      return false;
    },
    changed,
  });
}

function troops(game: Game, now: number): string {
  const { save } = game;
  const { name, cards } = activeDeck(save);
  const used = countSpecialists(cards);
  const combos = COMBOS.filter(({ units }) => units.every((id) => save.collection.includes(id)))
    .map((combo) => `<li><b>${combo.name}</b> (${combo.units.map((id) => UNITS[id].name).join(' + ')}): ${combo.text}</li>`)
    .join('');
  const waiting = allGrowing(save, now);
  return `
    ${waiting.length ? `<p class="effect">${statIcons.time}<b data-until="${waiting[0]}">${countdown(waiting[0], now)}</b> <span>${waiting.length} ${waiting.length === 1 ? 'wächst' : 'wachsen'} nach</span> <button class="link" type="button" data-hurry>Sofort (Test)</button></p>` : ''}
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
    ${buildBox(game, 'kaserne')}
    ${combos ? `<details><summary>Kombos</summary><ul class="combos">${combos}</ul></details>` : ''}`;
}

function upgrades(game: Game): string {
  const { save } = game;
  const ids = IDS.filter(isTrainable);
  const known = ids.filter((id) => save.collection.includes(id));
  // Wer gerade aufwerten kann, steht vorn. Schlurfer haben keine Stufen, aber auch ihre Werte soll man nachlesen können.
  const order = [...known.filter((id) => !trainObstacle(save, id)), ...known.filter((id) => trainObstacle(save, id))];
  // Einmal oben statt an jedem Zombie, denn alle hängen an derselben Kaserne.
  const blocked = known.map((id) => trainObstacle(save, id)).filter((obstacle) => obstacle?.need === 'kaserne');
  return `${blocked.length ? `<p class="hint">Für Stufe ${Math.min(...blocked.map(({ stage }) => stage))} erst die Kaserne ausbauen</p>` : ''}
    <ul class="plates">${order.map((id) => upgradeTile(game, id)).join('')}
      <li><button class="plate" type="button" data-unit="schlurfer">${face(game, 'schlurfer')}<span><b>${UNITS.schlurfer.name}</b></span></button></li>
      ${ids.filter((id) => !save.collection.includes(id)).map((id) => `<li class="plate unknown" aria-label="Noch nicht gefunden"><span><small>${placeOf(id)}</small></span></li>`).join('')}</ul>`;
}

function upgradeTile(game: Game, id: TrainableId): string {
  const { save } = game;
  const stage = unitStage(save, id);
  const own = save.copies[id] ?? 0;
  const path = save.upgrades[id]?.path;
  const obstacle = trainObstacle(save, id);
  const need = stage < MAX_STAGE ? copiesFor(id, (stage + 1) as 2 | 3) : 0;
  return `<li><button class="plate${obstacle ? '' : ' offer'}" type="button" data-unit="${id}">${face(game, id)}
    <span><b>${UNITS[id].name}</b><span class="rank">${pips(stage)}${path ? `<small>${PATHS[id][path].name}</small>` : ''}</span>${need ? meter(own, need, `${own} / ${need}`) : ''}</span></button></li>`;
}
