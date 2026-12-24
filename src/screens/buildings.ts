import {
  BREED_TIME,
  build,
  BUILDINGS,
  buildObstacle,
  clockOf,
  collect,
  giveSupplies,
  isBuilt,
  PIT_HOURS,
  PIT_RATE,
  pitContent,
  pitSize,
  skipTime,
  stageOf,
  type BuildingId,
} from '../game/buildings';
import { storeSave } from '../game/save';
import { isTrainable, MAX_STAGE } from '../game/upgrades';
import { UNITS, type UnitId } from '../game/units';
import type { Game } from '../main';
import { openDecks } from './decks';
import { openDialog } from './dialogs';
import { meatIcon, pips } from './icons';
import { liveBody, meter, trainee } from './unit';

const minutes = (ms: number) => Math.round(ms / 60_000);
/** Fenster eines Gebäudes. `changed` läuft nach jeder Änderung, damit die Basis dahinter mitzieht. */
export function openBuilding(game: Game, id: BuildingId, changed: () => void): void {
  const { save } = game;
  const { name, text, units } = BUILDINGS[id];
  const dialog = openDialog(name, '');
  dialog.classList.add('building');
  liveBody(game, dialog, {
    view: (now, sure) => `
      <div class="works">
        <div><p>${text}</p><p class="stats">${effect(game, id)}</p></div>
        ${isBuilt(save, id) ? upgradeBox(game, id) : `<p class="hint">Noch verschüttet. Finde zuerst einen passenden Zombie, dann graben wir sie frei.</p>`}
      </div>
      ${id === 'grube' ? pitBox(game, now) : ''}
      ${id === 'gruft' ? '<button class="button wide" type="button" data-open-deck>Decks und Sammlung</button>' : ''}
      ${units ? `<ul class="trainees">${units.map((unit) => trainee(game, unit, now, sure === unit)).join('')}</ul>` : ''}`,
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

function effect({ save }: Game, id: BuildingId): string {
  const stage = stageOf(save, id);
  const next = stage < MAX_STAGE ? ((stage + 1) as 2 | 3) : null;
  if (id === 'gruft') return next ? `Stufe ${next} erlaubt Stufe ${next} für alle anderen Gebäude.` : 'Alle Gebäude dürfen bis zur höchsten Stufe.';
  if (id === 'grube') return `${PIT_RATE[stage]} pro Stunde, voll nach ${PIT_HOURS} Stunden.${next ? ` Auf Stufe ${next}: ${PIT_RATE[next]} pro Stunde.` : ''}`;
  return `Gefallene wachsen hier in ${minutes(BREED_TIME[stage])} Minuten nach.${next ? ` Auf Stufe ${next}: ${minutes(BREED_TIME[next])} Minuten, und ihre Zombies dürfen auf Stufe ${next}.` : ''}`;
}

function upgradeBox({ save }: Game, id: BuildingId): string {
  const stage = stageOf(save, id);
  const obstacle = buildObstacle(save, id);
  if (stage === MAX_STAGE) return `<div class="upgrade">${pips(stage)}<b>Höchste Stufe</b></div>`;
  const next = (stage + 1) as 2 | 3;
  const why = obstacle?.need === 'gruft' ? `Bau zuerst die Hauptgruft auf Stufe ${obstacle.stage}` : obstacle?.need === 'meat' ? `Dir fehlen noch ${obstacle.missing}` : '';
  return `<div class="upgrade">${pips(stage)}
    <button class="button big" type="button" data-build ${obstacle ? 'disabled' : ''}>Stufe ${next} <span class="price">${meatIcon()}${BUILDINGS[id].cost[next]}</span></button>
    ${why ? `<small>${why}</small>` : ''}</div>`;
}

function pitBox({ save }: Game, now: number): string {
  const [content, size] = [pitContent(save, now), pitSize(save)];
  return `<div class="pit-box" data-pit="${content}">
    ${meter(content, size, `${content} von ${size}`)}
    <button class="button big" type="button" data-collect ${content ? '' : 'disabled'}>Einsammeln</button></div>`;
}

/** Zum Testen: Zeit vorspulen und Vorräte schenken. */
export function openTestHelp(game: Game, changed: () => void): void {
  const dialog = openDialog(
    'Testhilfe',
    `<p>Nur zum Ausprobieren, solange wir bauen. Damit musst du beim Testen nicht warten.</p>
    <div class="helpers">
      <button class="button" type="button" data-skip="10">10 Minuten vorspulen</button>
      <button class="button" type="button" data-skip="480">8 Stunden vorspulen</button>
      <button class="button" type="button" data-give>1000 Gammelfleisch und je 10 Exemplare</button>
    </div>
    <p class="hint" role="status"></p>`,
  );
  const note = dialog.querySelector('[role="status"]')!;
  dialog.querySelector('.helpers')!.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    const { skip } = button.dataset;
    if (skip) skipTime(game.save, Number(skip) * 60_000);
    else giveSupplies(game.save);
    storeSave(game.storage, game.save);
    changed();
    note.textContent = skip
      ? `Vorgespult. In der Fleischgrube liegen jetzt ${pitContent(game.save, clockOf(game.save))}.`
      : `Du hast jetzt ${game.save.meat} Gammelfleisch.`;
  });
}

/** Nach dem Kampf: wer gefallen ist und nachwachsen muss. */
export function fallenNote(fallen: UnitId[]): string {
  const counts = new Map<UnitId, number>();
  for (const unit of fallen) if (isTrainable(unit)) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  if (!counts.size) return '';
  return `<p class="fallen">Gefallen, wächst in der Basis nach: ${[...counts].map(([unit, n]) => `<b>${n}× ${UNITS[unit].name}</b>`).join(', ')}</p>`;
}
