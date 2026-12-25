import { Vector3 } from 'three';
import { LEVELS, REGIONS, STAGES, stageSpots, type Level, type Spot } from '../game/levels';
import { clock, coffinFor } from '../game/rewards';
import { isCleared, isOpen } from '../game/save';
import type { Game, ScreenName } from '../main';
import { openTroops } from './decks';
import { html } from './html';
import { coffinIcon, meatIcon, menuIcons, spotIcons } from './icons';
import { openLevel, openNote } from './level-sheet';
import { overviewScreen } from './overview';
import { panoramaScreen, PANORAMAS } from './panorama';

/** Die Story-Karte: entweder die gemalte Übersicht oder eine Etappe eines Gebiets. */
export function mapScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { view } = game;
  if (!view) return overviewScreen(game, go);
  const painted = PANORAMAS[view.region];
  return painted ? panoramaScreen(game, view, painted, go) : regionScreen(game, view, go);
}

/** Eine Etappe in 3D, solange ihr Gebiet noch nicht gemalt ist: Kreise sind Level, Punkte der Weg dazwischen. */
function regionScreen(game: Game, where: NonNullable<Game['view']>, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage } = world;
  const region = REGIONS.find(({ id }) => id === where.region)!;
  const map = world.regionMap(where.region, where.part);
  const places = stageSpots(where.region, where.part);
  const root = html(`
    <section class="map">
      <div class="spots"></div>
      <header>
        <button class="icon-button" type="button" data-overview aria-label="Übersicht" title="Übersicht">${menuIcons.gate}</button>
        <h2>${region.name}</h2>
        <p class="meat" title="Gammelfleisch">${meatIcon()}<b>${save.meat}</b></p>
        <button class="icon-button" type="button" data-deck aria-label="Kaserne" title="Kaserne">${menuIcons.deck}</button>
      </header>
      <button class="button pan" type="button" data-pan="-1" aria-label="Karte nach links">‹</button>
      <button class="button pan" type="button" data-pan="1" aria-label="Karte nach rechts">›</button>
      <nav class="parts" aria-label="Etappen">${Array.from(
        { length: STAGES },
        (_, i) => `<button type="button" data-part="${i + 1}" ${i + 1 === where.part ? 'aria-current="true"' : ''}>Etappe ${i + 1}</button>`,
      ).join('')}</nav>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const show = (next: Game['view']) => {
    game.view = next;
    go('map');
  };

  const spots = places.map((place) => {
    const view = html(`<button class="spot" type="button" data-spot="${place.id}">${spotFace(place)}</button>`);
    view.addEventListener('click', () => choose(place));
    view.addEventListener('focus', () => {
      // Mit der Tabulatortaste wandert die Karte mit.
      if (view.matches(':focus-visible')) glide(map.spots[place.id][0]);
    });
    find('.spots').append(view);
    const [x, z] = map.spots[place.id];
    return { view, at: new Vector3(x, 0, z) };
  });

  function spotFace(place: Spot): string {
    const { level } = place;
    const circle = (look: string, icon: string, state: string) =>
      `<i class="circle ${look}">${icon}${level?.region && !level.side ? `<em>${level.number}</em>` : ''}</i><b>${place.name}</b><small>${state}</small>`;
    const open = isOpen(save, place);
    if (place.kind === 'soon') return circle('closed', `<strong>${place.name.replace(/\D/g, '')}</strong>`, 'Kommt bald');
    if (place.kind === 'next') return circle('next', spotIcons.next, open ? 'Weg frei' : 'Gesperrt');
    if (!level) return circle(place.kind, spotIcons.crown, 'Kommt bald');
    if (!open) return circle('closed', spotIcons.lock, 'Gesperrt');
    if (!isCleared(save, level.id)) return level.side ? circle('open side', spotIcons.side, 'Nebenquest') : circle('open', spotIcons.skull, 'Neu');
    const best = save.records[level.id];
    if (!best) return circle('done', spotIcons.done, 'Geschafft');
    const coffin = coffinFor(level, best);
    return circle(coffin, coffinIcon(coffin), `Bestzeit ${clock(best)}`);
  }

  function choose(place: Spot): void {
    if (place.level) openLevel(game, place.level, enter);
    else if (place.kind === 'next') show({ region: where.region, part: where.part + 1 });
    else openNote(place.name, place.story ?? 'Hier wartet später ein weiterer Kampf auf dich.', 'Dieser Ort wird gerade noch gebaut.');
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
    if ((event.target as Element).closest('header, .pan, .parts')) return;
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

  find('[data-overview]').addEventListener('click', () => show(null));
  for (const button of root.querySelectorAll<HTMLElement>('[data-part]')) {
    button.addEventListener('click', () => show({ region: where.region, part: Number(button.dataset.part) }));
  }
  find('[data-deck]').addEventListener('click', () => openTroops(game, () => {}));

  // --- Wege einfärben, frisch geöffnete wachsen Punkt für Punkt ---

  const current = LEVELS[game.level];
  // In fremden Etappen steht deine Figur am Anfang.
  const here = current.id in map.spots ? current.id : places[0].id;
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
  for (const place of places) {
    const passed = isCleared(save, place.id);
    for (const from of place.after) {
      map.look(from, place.id, !isCleared(save, from) ? 'closed' : passed ? 'walked' : 'open');
      if (from === fresh) map.reveal(from, place.id);
    }
  }
  map.placeHero(here);
  map.center(map.spots[here][0] + 3);
  return root;
}
