import {
  BUILDINGS,
  barracksOf,
  clockOf,
  growing,
  readyCount,
  refundOf,
  skipTime,
  train,
  trainObstacle,
  unitStage,
  untrain,
  type BarracksId,
} from '../game/buildings';
import { maxCopies } from '../game/deck';
import { LEVELS } from '../game/levels';
import { clock } from '../game/rewards';
import { storeSave } from '../game/save';
import { copiesFor, isTrainable, MAX_STAGE, PATHS, powerOf, type PathId } from '../game/upgrades';
import { UNITS, type UnitId } from '../game/units';
import type { Game } from '../main';
import { face, openDialog } from './dialogs';
import { pips, statIcons } from './icons';

/** Restzeit als "9:59", aufgerundet, damit nie 0:00 dasteht. */
export const countdown = (until: number, now: number): string => clock(Math.ceil(Math.max(0, until - now) / 1000));

export const meter = (value: number, max: number, text: string) =>
  `<div class="meter"><i style="width:${Math.min(100, (value / max) * 100)}%"></i><b>${text}</b></div>`;

interface LiveBody {
  /** Inhalt des Fensters. `sure`: Bei diesem Zombie setzt der nächste Klick den Weg wirklich zurück. */
  view(now: number, sure: string | null): string;
  /** Eigene Knöpfe des Fensters. true, wenn sich der Spielstand geändert hat. */
  act?(data: DOMStringMap, now: number): boolean;
  /** Muss auch ohne Klick neu gebaut werden? */
  stale?(body: Element, now: number): boolean;
  changed(): void;
}

/** Hält ein Fenster mit `trainee`-Karten aktuell: Klicks, Speichern und ablaufende Restzeiten. */
export function liveBody(game: Game, dialog: HTMLDialogElement, { view, act, stale, changed }: LiveBody): void {
  const { save } = game;
  const body = dialog.querySelector('.panel-body')!;
  let sure: string | null = null;
  const render = () => {
    body.innerHTML = view(clockOf(save), sure);
  };

  body.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;
    const { dataset: data } = button;
    if (data.reset && sure !== data.reset) {
      sure = data.reset;
      return render();
    }
    if (data.train) {
      const [unit, path] = data.train.split(':') as [UnitId, PathId];
      train(save, unit, path);
    } else if (data.reset) untrain(save, data.reset as UnitId);
    else if (data.hurry) hurry(game, data.hurry as BarracksId);
    else if (!act?.(data, clockOf(save))) return;
    sure = null;
    storeSave(game.storage, save);
    changed();
    render();
  });

  // Restzeiten laufen mit. Neu gebaut wird nur, wenn jemand fertig ist, sonst ginge der Klick verloren.
  const timer = setInterval(() => {
    const now = clockOf(save);
    for (const time of body.querySelectorAll<HTMLElement>('[data-until]')) {
      const until = Number(time.dataset.until);
      if (until <= now) {
        changed();
        return render();
      }
      time.textContent = countdown(until, now);
    }
    if (stale?.(body, now)) render();
  }, 500);
  dialog.addEventListener('close', () => clearInterval(timer));
  render();
}

/** Alles über einen Zombie, samt Aufwerten. */
export function openUnit(game: Game, id: UnitId, changed: () => void): void {
  const { name, role, text, special, hp, damage } = UNITS[id];
  const dialog = openDialog(name, '');
  liveBody(game, dialog, {
    view: (now, sure) => `
      <p><b>${role}.</b> ${text}</p>
      ${special ? `<p><b>${special.name}:</b> ${special.text}</p>` : ''}
      ${isTrainable(id) ? trainees(game, [id], now, sure) : `<p class="stats">${statIcons.hp}${hp} ${statIcons.damage}${damage.toLocaleString('de')}</p>`}`,
    changed,
  });
}

const placeOf = (unit: UnitId): string => UNITS[unit].sidequest ?? LEVELS.find((level) => level.reward === unit)?.name ?? 'Kommt später';

/** Umrisse der Zombies, die noch fehlen. Der Fundort steht als Hinweis dran. */
export const missingFaces = (game: Game, units: UnitId[]): string => {
  const missing = units.filter((unit) => !game.save.collection.includes(unit));
  if (!missing.length) return '';
  return `<ul class="missing" aria-label="Noch nicht gefunden">${missing.map((unit) => `<li title="Fundort: ${placeOf(unit)}">${face(game, unit, false)}</li>`).join('')}</ul>`;
};

/** Alle Zombies einer Kaserne: erst die Karten der gefundenen, darunter die Umrisse der fehlenden. */
export const trainees = (game: Game, units: UnitId[], now: number, sure: string | null): string =>
  `<ul class="trainees">${units
    .filter((unit) => game.save.collection.includes(unit))
    .map((unit) => trainee(game, unit, now, sure === unit))
    .join('')}</ul>${missingFaces(game, units)}`;

/** Karte eines Zombies mit Nachzucht, Exemplaren und Wegen. Die Klicks darauf versteht `liveBody`. */
function trainee(game: Game, unit: UnitId, now: number, sure: boolean): string {
  const { save } = game;
  if (!isTrainable(unit)) return '';
  const { data } = powerOf(unit, save.upgrades[unit]);
  const stage = unitStage(save, unit);
  const times = growing(save, unit, now);
  const own = save.copies[unit] ?? 0;
  const chosen = save.upgrades[unit]?.path;
  const obstacle = trainObstacle(save, unit);
  const next = stage < MAX_STAGE ? ((stage + 1) as 2 | 3) : null;
  const paths = PATHS[unit];
  return `<li class="trainee">
    <div class="who">${face(game, unit)}
      <div><h3>${UNITS[unit].name} ${pips(stage)}</h3>
        <p class="stats">${statIcons.hp}${data.hp} ${statIcons.damage}${data.damage.toLocaleString('de')}</p>
        <p class="crew">${Array.from({ length: maxCopies(unit) }, (_, i) => `<i class="${i < readyCount(save, unit, now) ? 'ready' : ''}"></i>`).join('')}
          ${times.length ? `<span>${statIcons.time}<b data-until="${times[0]}">${countdown(times[0], now)}</b></span> <button class="link" type="button" data-hurry="${barracksOf(unit)}">Sofort (Test)</button>` : ''}</p>
      </div>
    </div>
    ${
      next
        ? `<div class="cost">${meter(own, copiesFor(unit, next), `${own} / ${copiesFor(unit, next)}`)}
            <small>${
              obstacle?.need === 'barracks'
                ? `Erst ${BUILDINGS[barracksOf(unit)!].name} auf Stufe ${next}`
                : obstacle?.need === 'copies'
                  ? `Noch ${obstacle.missing} aus ${UNITS[unit].sidequest ? `der Nebenquest „${UNITS[unit].sidequest}“` : 'Särgen'}`
                  : chosen
                    ? 'Bereit!'
                    : 'Wähl einen Weg!'
            }</small></div>`
        : ''
    }
    <div class="paths">${(['a', 'b'] as const)
      .filter((path) => !chosen || path === chosen)
      .map((path) => {
        const { name, stages } = paths[path];
        const current = chosen && stage > 1 ? `<span>${stages[stage as 2 | 3].text}</span>` : '';
        if (!next) return `<div class="path taken"><b>${name}</b>${current}</div>`;
        return `${chosen ? `<div class="path taken"><b>${name}</b>${current}</div>` : ''}
          <button class="path" type="button" data-train="${unit}:${path}" ${obstacle ? 'disabled' : ''}><b>${chosen ? `Stufe ${next}` : name}</b><span>${stages[next].text}</span></button>`;
      })
      .join('')}</div>
    ${stage > 1 ? `<button class="link" type="button" data-reset="${unit}">${sure ? `Zurück auf Stufe 1, nur ${refundOf(save, unit)} Exemplare zurück. Sicher?` : 'Weg zurücksetzen'}</button>` : ''}
  </li>`;
}

/** Spult so weit vor, bis in dieser Kaserne alle fertig sind. */
function hurry({ save }: Game, id: BarracksId): void {
  const now = clockOf(save);
  const last = Math.max(now, ...BUILDINGS[id].units!.flatMap((unit) => growing(save, unit, now)));
  skipTime(save, last - now);
}
