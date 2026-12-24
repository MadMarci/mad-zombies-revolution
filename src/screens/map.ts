import { Vector3 } from 'three';
import { clockOf, missingCount } from '../game/buildings';
import { LEVELS, TEASERS, type Level, type PlaceId, type Teaser } from '../game/levels';
import { clock, COFFIN_NAMES, coffinFor, COFFINS, contentsOf, KNOWN_BONUS, meatOf, PITY } from '../game/rewards';
import { isCleared, isOpen } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { SPOTS } from '../world/story-map';
import { face, openDeck, openDialog } from './dialogs';
import { html } from './html';
import { coffinIcon, meatIcon, spotIcons } from './icons';

const PLACES: (Level | Teaser)[] = [...LEVELS, ...TEASERS];
const isTeaser = (place: Level | Teaser): place is Teaser => 'kind' in place;
const placeName = (id: string) => PLACES.find((place) => place.id === id)!.name;

/** Die Story-Karte: Kreise sind Level, Punkte der Weg dazwischen. */
export function mapScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage, storyMap: map } = world;
  const root = html(`
    <section class="map">
      <div class="spots"></div>
      <header>
        <button class="button" type="button" data-home>Zur Basis</button>
        <h2>Aschfurt</h2>
        <p class="meat" title="Gammelfleisch">${meatIcon()}<b>${save.meat}</b></p>
        <button class="button" type="button" data-deck>Deck</button>
      </header>
      <button class="button pan" type="button" data-pan="-1" aria-label="Karte nach links">‹</button>
      <button class="button pan" type="button" data-pan="1" aria-label="Karte nach rechts">›</button>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;

  const spots = PLACES.map((place) => {
    const view = html(`<button class="spot" type="button" data-spot="${place.id}">${spotFace(place)}</button>`);
    view.addEventListener('click', () => (isTeaser(place) ? openTeaser(game, place) : openLevel(game, place, enter)));
    view.addEventListener('focus', () => {
      // Mit der Tabulatortaste wandert die Karte mit.
      if (view.matches(':focus-visible')) glide(SPOTS[place.id][0]);
    });
    find('.spots').append(view);
    const [x, z] = SPOTS[place.id];
    return { view, at: new Vector3(x, 0, z) };
  });

  function spotFace(place: Level | Teaser): string {
    const label = (state: string) => `<b>${place.name}</b><small>${state}</small>`;
    if (isTeaser(place)) {
      return `<i class="circle ${place.kind}">${spotIcons[place.kind === 'boss' ? 'crown' : 'side']}</i>${label('Kommt bald')}`;
    }
    if (!isOpen(save, place)) return `<i class="circle closed">${spotIcons.lock}</i>${label('Gesperrt')}`;
    if (!isCleared(save, place.id)) return `<i class="circle open">${spotIcons.skull}</i>${label('Neu')}`;
    const best = save.records[place.id];
    if (!best) return `<i class="circle done">${spotIcons.done}</i>${label('Geschafft')}`;
    const coffin = coffinFor(place, best);
    return `<i class="circle ${coffin}">${coffinIcon(coffin)}</i>${label(`Bestzeit ${clock(best)}`)}`;
  }

  function enter(level: Level): void {
    game.level = LEVELS.indexOf(level);
    go('battle');
  }

  // --- Karte verschieben: ziehen, Mausrad oder Pfeile ---

  let glideTo: number | null = null;
  const glide = (x: number) => (glideTo = x);
  let drag: { x: number; from: number; moved: boolean } | null = null;
  root.addEventListener('pointerdown', (event) => {
    if ((event.target as Element).closest('header, .pan')) return;
    drag = { x: event.clientX, from: map.target.x, moved: false };
    glideTo = null;
  });
  root.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) > 8) {
      drag.moved = true;
      root.setPointerCapture(event.pointerId);
    }
    if (drag.moved) map.center(drag.from - (event.clientX - drag.x) * map.unitsPerPixel);
  });
  const drop = () => (drag = null);
  root.addEventListener('pointerup', drop);
  root.addEventListener('pointercancel', drop);
  root.addEventListener(
    'wheel',
    (event) => {
      glideTo = null;
      map.center(map.target.x + (event.deltaY + event.deltaX) * 0.012);
    },
    { passive: true },
  );
  for (const button of root.querySelectorAll<HTMLElement>('[data-pan]')) {
    button.addEventListener('click', () => glide((glideTo ?? map.target.x) + Number(button.dataset.pan) * 8));
  }

  find('[data-home]').addEventListener('click', () => go('base'));
  find('[data-deck]').addEventListener('click', () => openDeck(game, () => go('map')));

  // --- Wege einfärben, frisch geöffnete wachsen Punkt für Punkt ---

  const here = LEVELS[game.level].id;
  const fresh = game.justCleared;
  game.justCleared = null;
  stage.speed = 1;
  stage.show(map, () => {
    if (glideTo !== null) {
      const before = map.target.x;
      map.center(before + (glideTo - before) * 0.14);
      if (Math.abs(map.target.x - before) < 0.004) glideTo = null;
    }
    for (const { at, view } of spots) {
      const { x, y } = stage.project(at);
      view.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  });
  for (const place of PLACES) {
    for (const before of place.after) {
      const from: PlaceId = before;
      const passable = isCleared(save, from);
      map.look(from, place.id, !passable ? 'closed' : isCleared(save, place.id) ? 'walked' : 'open');
      if (from === fresh) map.reveal(from, place.id);
    }
  }
  map.placeHero(here, false);
  map.center(SPOTS[here][0] + 3);
  return root;
}

const faces = (game: Game, ids: UnitId[], rare: boolean) =>
  ids
    .map((id) => {
      const known = game.save.collection.includes(id);
      return `<span class="find${rare ? ' rare' : ''}">${face(game, id, known)}<small>${known ? UNITS[id].name : 'Unbekannt'}</small></span>`;
    })
    .join('');

/** Zeigt vor dem Kampf, welche Zeit welchen Sarg bringt. */
function openLevel(game: Game, level: Level, start: (level: Level) => void): void {
  const { save } = game;
  const open = isOpen(save, level);
  const cleared = isCleared(save, level.id);
  const best = save.records[level.id];
  const bestCoffin = best ? coffinFor(level, best) : null;
  const missing = missingCount(save, clockOf(save));
  const joins = !cleared && level.reward;
  const known = level.reward && save.collection.includes(level.reward);
  const times = { blood: `unter ${clock(level.blood)}`, iron: `unter ${clock(level.iron)}`, wood: 'jeder Sieg' };
  const dialog = openDialog(
    level.name,
    `<p>${level.story}</p>
    <div class="level-sheet">
      <ul class="coffins">${COFFINS.map((coffin) => {
        const { copies, rare } = contentsOf(level, coffin);
        return `<li class="${coffin}${coffin === bestCoffin ? ' reached' : ''}">
          ${coffinIcon(coffin)}
          <div><b>${COFFIN_NAMES[coffin]}</b><strong>${times[coffin]}</strong></div>
          <div class="inside"><span>${copies} Exemplare</span><span>je ${Math.round(rare * 100)} % selten</span></div>
        </li>`;
      }).join('')}</ul>
      <div class="loot">
        ${best ? `<p>Deine Bestzeit: <b>${clock(best)}</b></p>` : cleared ? '<p>Geschafft, aber noch ohne Zeit.</p>' : ''}
        ${joins ? `<p class="joins">${known ? `Erster Sieg: ${KNOWN_BONUS} Exemplare extra` : 'Erster Sieg: ein neuer Zombie für dich'}</p>` : ''}
        <p>Kann im Sarg liegen:</p>
        <div class="finds">${faces(game, level.loot.common, false)}${faces(game, level.loot.rare, true)}</div>
        <p class="hint">Lila umrandet = selten. ${save.dry >= PITY ? 'Im nächsten Sarg liegt sicher einer!' : `Nach ${PITY} Särgen ohne Seltenen liegt im nächsten sicher einer.`}</p>
        <p class="meat">${meatIcon()}<b>+${meatOf(level)}</b> Gammelfleisch je Sieg</p>
      </div>
    </div>
    ${missing && open ? `<p class="hint absent">${missing === 1 ? 'Ein Zombie aus deinem Deck wächst' : `${missing} Zombies aus deinem Deck wachsen`} noch nach. Solange ${missing === 1 ? 'springt ein Schlurfer' : 'springen Schlurfer'} ein.</p>` : ''}
    <button class="button big wide" type="button" data-start-level ${open ? '' : 'disabled'}>${open ? 'In den Kampf' : `Schaff zuerst: ${level.after.map(placeName).join(' oder ')}`}</button>`,
  );
  const button = dialog.querySelector<HTMLButtonElement>('[data-start-level]')!;
  button.addEventListener('click', () => {
    dialog.close();
    start(level);
  });
  if (open) button.focus({ preventScroll: true });
}

function openTeaser(game: Game, place: Teaser): void {
  const reached = isOpen(game.save, place);
  openDialog(
    place.name,
    `<p>${place.story}</p><p class="hint">${reached ? 'Du stehst schon vor der Tür. Dieser Ort wird gerade noch gebaut.' : `Der Weg führt über: ${place.after.map(placeName).join(' oder ')}. Dieser Ort wird gerade noch gebaut.`}</p>`,
  );
}
