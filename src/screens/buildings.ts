import {
  BREED_TIME,
  build,
  BUILDINGS,
  buildObstacle,
  collect,
  giveSupplies,
  isBuilt,
  PIT_RATE,
  pitContent,
  pitSize,
  skipTime,
  stageOf,
  type BuildingId,
} from '../game/buildings';
import { LEVELS } from '../game/levels';
import { newSave, storeSave } from '../game/save';
import { isTrainable, MAX_STAGE } from '../game/upgrades';
import { UNITS, type UnitId } from '../game/units';
import type { Game } from '../main';
import { openDecks } from './decks';
import { ask, openDialog } from './dialogs';
import { meatIcon, pips, statIcons } from './icons';
import { liveBody, meter, trainees } from './unit';

const minutes = (ms: number) => Math.round(ms / 60_000);
/** Fenster eines Gebäudes. `changed` läuft nach jeder Änderung, damit die Basis dahinter mitzieht. */
export function openBuilding(game: Game, id: BuildingId, changed: () => void): void {
  const { save } = game;
  const { name, units } = BUILDINGS[id];
  const dialog = openDialog(name, '');
  dialog.classList.add('building');
  liveBody(game, dialog, {
    view: (now, sure) => `
      <div class="works">
        <p class="effect">${isBuilt(save, id) ? effect(game, id) : 'Verschüttet, bis der erste passende Zombie da ist.'}</p>
        ${isBuilt(save, id) ? upgradeBox(game, id) : ''}
      </div>
      ${id === 'grube' ? pitBox(game, now) : ''}
      ${id === 'gruft' ? '<button class="button wide" type="button" data-open-deck>Decks und Sammlung</button>' : ''}
      ${units ? trainees(game, units, now, sure) : ''}`,
    act(data, now) {
      if (data.openDeck !== undefined) {
        dialog.close();
        openDecks(game, changed);
        return false;
      }
      if (data.build !== undefined) return build(save, id, now);
      return data.collect !== undefined && collect(save, now) > 0;
    },
    stale(body, now) {
      const pit = body.querySelector<HTMLElement>('[data-pit]');
      return !!pit && Number(pit.dataset.pit) !== pitContent(save, now);
    },
    changed,
  });
}

/** Was das Gebäude jetzt bringt und was nach dem Ausbau. */
function effect({ save }: Game, id: BuildingId): string {
  const stage = stageOf(save, id);
  const next = stage < MAX_STAGE ? ((stage + 1) as 2 | 3) : null;
  const gain = (icon: string, value: (stage: 1 | 2 | 3) => string) => `${icon}<b>${value(stage)}</b>${next ? ` ➜ <b class="better">${value(next)}</b>` : ''}`;
  if (id === 'gruft') return next ? `Erlaubt allen Gebäuden Stufe ${next}` : 'Alle Gebäude dürfen auf Stufe 3';
  if (id === 'grube') return gain(meatIcon(), (s) => `${PIT_RATE[s]} pro Stunde`);
  return gain(statIcons.time, (s) => `${minutes(BREED_TIME[s])} Min.`);
}

function upgradeBox({ save }: Game, id: BuildingId): string {
  const stage = stageOf(save, id);
  const obstacle = buildObstacle(save, id);
  if (stage === MAX_STAGE) return `<div class="upgrade">${pips(stage)}</div>`;
  const next = (stage + 1) as 2 | 3;
  const why = obstacle?.need === 'gruft' ? `Erst Hauptgruft auf Stufe ${obstacle.stage}` : obstacle?.need === 'meat' ? `Es fehlen ${obstacle.missing}` : '';
  return `<div class="upgrade">${pips(stage)}
    <button class="button big" type="button" data-build ${obstacle ? 'disabled' : ''}>Stufe ${next} <span class="price">${meatIcon()}${BUILDINGS[id].cost[next]}</span></button>
    ${why ? `<small>${why}</small>` : ''}</div>`;
}

function pitBox({ save }: Game, now: number): string {
  const [content, size] = [pitContent(save, now), pitSize(save)];
  return `<div class="pit-box" data-pit="${content}">
    ${meter(content, size, `${content} / ${size}`)}
    <button class="button big" type="button" data-collect ${content ? '' : 'disabled'}>Einsammeln</button></div>`;
}

/** Eigenes Profil mit Fortschritt. Bis zur echten Veröffentlichung liegt hier auch die Testhilfe. */
export function openProfile(game: Game, changed: () => void): void {
  const { save } = game;
  const dialog = openDialog(
    'Du',
    `<p class="effect"><b>${Object.keys(save.records).length} / ${LEVELS.length}</b> Level <b>${save.collection.length} / ${Object.keys(UNITS).length}</b> Zombies</p>
    <h3>Testhilfe</h3>
    <div class="helpers">
      <button class="button" type="button" data-skip="10">+10 Minuten</button>
      <button class="button" type="button" data-skip="480">+8 Stunden</button>
      <button class="button" type="button" data-give>+1000 ${meatIcon()} und Exemplare</button>
    </div>
    <p class="hint" role="status"></p>
    <button class="link" type="button" data-restart>Neu anfangen</button>`,
  );
  const note = dialog.querySelector('[role="status"]')!;
  dialog.querySelector('.panel-body')!.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    const { skip, restart } = button.dataset;
    if (restart !== undefined) {
      if (!ask(button, 'Wirklich alles löschen? Nochmal klicken')) return;
      storeSave(game.storage, newSave());
      return location.reload();
    }
    if (skip) skipTime(save, Number(skip) * 60_000);
    else giveSupplies(save);
    storeSave(game.storage, save);
    changed();
    note.textContent = skip ? 'Vorgespult.' : `Du hast jetzt ${save.meat} Gammelfleisch.`;
  });
}

/** Nach dem Kampf: wer gefallen ist und nachwachsen muss. */
export function fallenNote(fallen: UnitId[]): string {
  const counts = new Map<UnitId, number>();
  for (const unit of fallen) if (isTrainable(unit)) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  if (!counts.size) return '';
  return `<p class="fallen">Wächst nach: ${[...counts].map(([unit, n]) => `<b>${n}× ${UNITS[unit].name}</b>`).join(', ')}</p>`;
}
