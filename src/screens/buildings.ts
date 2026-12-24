import {
  BREED_TIME,
  build,
  BUILDINGS,
  buildObstacle,
  clockOf,
  collect,
  giveSupplies,
  growing,
  isBuilt,
  PIT_HOURS,
  PIT_RATE,
  pitContent,
  pitSize,
  readyCount,
  refundOf,
  skipTime,
  stageOf,
  train,
  trainObstacle,
  unitStage,
  untrain,
  type BarracksId,
  type BuildingId,
} from '../game/buildings';
import { maxCopies } from '../game/deck';
import { LEVELS } from '../game/levels';
import { clock } from '../game/rewards';
import { storeSave } from '../game/save';
import { copiesFor, GROWTH_PER_STAGE, isTrainable, MAX_STAGE, PATHS, powerOf, type PathId } from '../game/upgrades';
import { UNITS, type UnitId } from '../game/units';
import type { Game } from '../main';
import { face, openDeck, openDialog } from './dialogs';
import { meatIcon, pips } from './icons';

const minutes = (ms: number) => Math.round(ms / 60_000);
/** Restzeit als "9:59", aufgerundet, damit nie 0:00 dasteht. */
export const countdown = (until: number, now: number): string => clock(Math.ceil(Math.max(0, until - now) / 1000));

/** Fenster eines Gebäudes. `changed` läuft nach jeder Änderung, damit die Basis dahinter mitzieht. */
export function openBuilding(game: Game, id: BuildingId, changed: () => void): void {
  const { save } = game;
  const dialog = openDialog(BUILDINGS[id].name, '');
  dialog.classList.add('building');
  const body = dialog.querySelector('.panel-body')!;
  /** Welcher Zombie beim nächsten Klick wirklich zurückgesetzt wird. */
  let sure: string | null = null;

  const render = () => {
    const now = clockOf(save);
    const { text, units } = BUILDINGS[id];
    body.innerHTML = `
      <div class="works">
        <div><p>${text}</p><p class="stats">${effect(game, id)}</p></div>
        ${isBuilt(save, id) ? upgradeBox(game, id) : `<p class="hint">Noch verschüttet. Finde zuerst einen passenden Zombie, dann graben wir sie frei.</p>`}
      </div>
      ${id === 'grube' ? pitBox(game, now) : ''}
      ${id === 'gruft' ? '<button class="button wide" type="button" data-open-deck>Deck und Sammlung</button>' : ''}
      ${units ? `<ul class="trainees">${units.map((unit) => trainee(game, unit, now, sure === unit)).join('')}</ul>` : ''}`;
  };
  const commit = () => {
    storeSave(game.storage, save);
    changed();
    render();
  };

  body.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;
    const { dataset: data } = button;
    const now = clockOf(save);
    if (data.openDeck !== undefined) {
      dialog.close();
      return openDeck(game, changed);
    }
    if (data.reset && sure !== data.reset) {
      sure = data.reset;
      return render();
    }
    if (data.build !== undefined) build(save, id, now);
    else if (data.collect !== undefined) collect(save, now);
    else if (data.train) {
      const [unit, path] = data.train.split(':') as [UnitId, PathId];
      train(save, unit, path);
    } else if (data.reset) untrain(save, data.reset as UnitId);
    else if (data.hurry !== undefined) hurry(game, id as BarracksId);
    else return;
    sure = null;
    commit();
  });

  // Restzeiten laufen mit. Neu gebaut wird nur, wenn jemand fertig ist, sonst ginge der Klick verloren.
  const timer = setInterval(() => {
    const now = clockOf(save);
    for (const view of body.querySelectorAll<HTMLElement>('[data-until]')) {
      const until = Number(view.dataset.until);
      if (until <= now) {
        changed();
        return render();
      }
      view.textContent = countdown(until, now);
    }
    const pit = body.querySelector('[data-pit]');
    if (pit && Number((pit as HTMLElement).dataset.pit) !== pitContent(save, now)) render();
  }, 500);
  dialog.addEventListener('close', () => clearInterval(timer));
  render();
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

const meter = (value: number, max: number, text: string) =>
  `<div class="meter"><i style="width:${Math.min(100, (value / max) * 100)}%"></i><b>${text}</b></div>`;

function trainee(game: Game, unit: UnitId, now: number, sure: boolean): string {
  const { save } = game;
  if (!isTrainable(unit)) return '';
  if (!save.collection.includes(unit)) {
    const level = LEVELS.find((l) => l.reward === unit);
    return `<li class="trainee locked">${face(game, unit, false)}<div><b>Unbekannt</b><p>Wartet hier: ${UNITS[unit].sidequest ?? level?.name}.</p></div></li>`;
  }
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
        <p class="stats">${data.hp} Leben, ${data.damage.toLocaleString('de')} Schaden${chosen ? `, Weg: ${paths[chosen].name}` : ''}</p>
        <p class="crew">${Array.from({ length: maxCopies(unit) }, (_, i) => `<i class="${i < readyCount(save, unit, now) ? 'ready' : ''}"></i>`).join('')}
          ${times.length ? `<span>${times.length} ${times.length === 1 ? 'wächst' : 'wachsen'} nach, der nächste in <b data-until="${times[0]}">${countdown(times[0], now)}</b></span> <button class="link" type="button" data-hurry>Sofort fertig (Testhilfe)</button>` : '<span>Alle bereit</span>'}</p>
      </div>
    </div>
    ${
      next
        ? `<div class="cost">${meter(own, copiesFor(unit, next), `${own} von ${copiesFor(unit, next)} Exemplaren`)}
            <small>${
              obstacle?.need === 'barracks'
                ? `Für Stufe ${next} muss erst diese Kaserne auf Stufe ${next}.`
                : obstacle?.need === 'copies'
                  ? `Für Stufe ${next} fehlen noch ${obstacle.missing}. ${UNITS[unit].sidequest ? `Sie liegen in den Särgen der Nebenquest „${UNITS[unit].sidequest}“.` : 'Sie liegen in den Särgen.'}`
                  : stage === 1
                    ? `Bereit für Stufe ${next}! Wähl einen Weg, dazu gibt es ${GROWTH_PER_STAGE * 100} % mehr Leben und Schaden.`
                    : `Bereit für Stufe ${next}! Dazu gibt es nochmal mehr Leben und Schaden.`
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
    ${stage > 1 ? `<button class="link" type="button" data-reset="${unit}">${sure ? 'Wirklich zurücksetzen? Nochmal klicken' : `Weg zurücksetzen: zurück auf Stufe 1, du bekommst nur ${refundOf(save, unit)} Exemplare wieder`}</button>` : ''}
  </li>`;
}

/** Spult so weit vor, bis in dieser Kaserne alle fertig sind. */
function hurry({ save }: Game, id: BarracksId): void {
  const now = clockOf(save);
  const last = Math.max(now, ...BUILDINGS[id].units!.flatMap((unit) => growing(save, unit, now)));
  skipTime(save, last - now);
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
