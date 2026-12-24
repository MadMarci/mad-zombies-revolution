import { BARRACKS_IDS, BUILDING_IDS, BUILDINGS, clockOf, collect, growing, hasOffer, isBuilt, pitContent, pitSize, stageOf, type BarracksId, type BuildingId } from '../game/buildings';
import { activeDeck, storeSave } from '../game/save';
import type { UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import type { PlaceId } from '../world/base';
import { openBuilding, openProfile } from './buildings';
import { openDecks } from './decks';
import { html } from './html';
import { meatIcon, menuIcons } from './icons';
import { countdown } from './unit';

const PLACES: readonly PlaceId[] = [...BUILDING_IDS, 'gate'];
/** Mehr Zombies laufen auf der Basis nicht herum, sonst verdecken sie die Häuser. */
const HERD_SIZE = 6;

type Point = { x: number; y: number };

/** Straffes Gummiband um eine Punktwolke. */
function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: Point[]) => {
    const line: Point[] = [];
    for (const p of list) {
      for (let a, b; (a = line.at(-2)) && (b = line.at(-1)) && (b.x - a.x) * (p.y - a.y) <= (b.y - a.y) * (p.x - a.x); ) line.pop();
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Startbildschirm: erst der Titel über der Basis, dann die Basis selbst. */
export function baseScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage, base } = world;
  const root = html(`
    <section class="base${game.entered ? '' : ' titled'}">
      <div class="title">
        <h1><span>Mad Zombies</span> <span>Revolution</span></h1>
        <button class="button big" type="button" data-enter>Spielen</button>
        <p class="build">Version ${__BUILD__}</p>
      </div>
      <div class="home">
        ${PLACES.map((id) => {
          const name = id === 'gate' ? 'Kämpfen' : BUILDINGS[id].short;
          return `<button class="place" type="button" data-place="${id}" aria-label="${name}"></button><p class="tag"><b>${name}</b><small></small></p>`;
        }).join('')}
        <button class="harvest" type="button" data-harvest aria-label="Gammelfleisch einsammeln" hidden>${meatIcon()}<b></b></button>
        <button class="status" type="button" data-profile aria-label="Dein Profil"><img class="face" src="${world.portrait('held')}" alt="" /><span class="meat"></span></button>
        <button class="icon-button deck-button" type="button" data-deck aria-label="Decks" title="Decks">${menuIcons.deck}</button>
      </div>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const places = PLACES.map((id) => ({ id, view: find(`[data-place="${id}"]`), tag: find(`[data-place="${id}"] + .tag`) }));

  /** Häuser auf den Stand der Uhr bringen. Fasst die Seite nur bei Änderungen an. */
  let shown = '';
  const tick = () => {
    const now = clockOf(save);
    const content = pitContent(save, now);
    const waiting = (id: BarracksId) => BUILDINGS[id].units!.flatMap((unit) => growing(save, unit, now)).sort((a, b) => a - b);
    const states = BUILDING_IDS.map((id) => {
      if (!isBuilt(save, id)) return { id, text: '', state: 'closed' };
      const times = BUILDINGS[id].units ? waiting(id as BarracksId) : [];
      return { id, text: times.length ? countdown(times[0], now) : '', state: hasOffer(save, id) ? 'offer' : '' };
    });
    const next = JSON.stringify([states, content]);
    if (next === shown) return;
    shown = next;
    for (const { id, text, state } of states) {
      const view = find(`[data-place="${id}"]`);
      view.className = `place ${state}`;
      view.nextElementSibling!.querySelector('small')!.textContent = text;
    }
    // Erst ab einem kleinen Haufen, sonst ploppt die Blase ständig wieder auf.
    find('.harvest').hidden = content < 5;
    find('.harvest b').textContent = `+${content}`;
    base.setLook({
      stages: Object.fromEntries(BUILDING_IDS.map((id) => [id, isBuilt(save, id) ? stageOf(save, id) : 0])) as Record<BuildingId, 0 | 1 | 2 | 3>,
      meat: content / pitSize(save),
      busy: Object.fromEntries(BARRACKS_IDS.map((id) => [id, waiting(id).length > 0])) as Record<BarracksId, boolean>,
    });
  };

  let herd = '';
  const refresh = () => {
    tick();
    find('.meat').innerHTML = `${meatIcon()}<b>${save.meat}</b>`;
    const { cards } = activeDeck(save);
    const next = [...(Object.keys(cards) as UnitId[]).filter((id) => cards[id]), 'schlurfer' as const].slice(0, HERD_SIZE);
    // Nur bei einem anderen Deck neu aufstellen, sonst springen alle zurück.
    if (herd === next.join()) return;
    herd = next.join();
    base.setHerd(next);
  };

  find('[data-enter]').addEventListener('click', () => {
    game.entered = true;
    root.classList.remove('titled');
    void stage.zoom(1.35, 1, 1100);
  });
  for (const { id, view } of places) {
    view.addEventListener('click', () => (id === 'gate' ? go('map') : openBuilding(game, id, refresh)));
    // Auf dem Handy gibt es kein Drüberfahren, dort leuchtet das Haus beim Antippen auf.
    for (const event of ['pointerenter', 'focus']) view.addEventListener(event, () => base.highlight(id));
    for (const event of ['pointerleave', 'pointercancel', 'blur']) view.addEventListener(event, () => base.highlight(null));
  }
  find('[data-deck]').addEventListener('click', () => openDecks(game, refresh));
  find('[data-profile]').addEventListener('click', () => openProfile(game, refresh));
  find('[data-harvest]').addEventListener('click', () => {
    collect(save, clockOf(save));
    storeSave(game.storage, save);
    refresh();
  });

  base.highlight(null);
  refresh();
  stage.speed = 1;
  const harvest = find('.harvest');
  let pause = 0;
  let seen = '';
  stage.show(base, (dt) => {
    pause -= dt;
    if (pause <= 0) {
      pause = 0.5;
      tick();
    }
    // Klickflächen nur nachziehen, wenn sich Kamera oder Gebäude geändert haben.
    const view = `${shown}${stage.camera.matrixWorld.elements}${stage.camera.projectionMatrix.elements}`;
    if (view === seen) return;
    seen = view;
    for (const place of places) {
      const points = base.pointsOf(place.id).map((point) => stage.project(point));
      const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
      const [left, top] = [Math.min(...xs), Math.min(...ys)].map(Math.round);
      const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top].map(Math.round);
      const frame = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
      place.tag.style.cssText = frame;
      // Zugeschnitten auf den Umriss, damit sich Nachbarn nicht die Klicks wegnehmen.
      const outline = convexHull(points).map(({ x, y }) => `${Math.round(x - left)}px ${Math.round(y - top)}px`);
      place.view.style.cssText = `${frame};clip-path:polygon(${outline.join()})`;
      if (place.id === 'grube') harvest.style.cssText = `left:${left + width / 2}px;top:${top}px`;
    }
  });
  stage.setInsets(8, 8);
  if (!game.entered) void stage.zoom(1.5, 1.35, 1800);
  return root;
}
