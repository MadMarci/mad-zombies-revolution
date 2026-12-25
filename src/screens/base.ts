import face from '../art/gesicht.webp';
import meat from '../art/fleisch.webp';
import { allGrowing, buildObstacle, clockOf, collect, pitContent, stageOf, trainable } from '../game/buildings';
import { storeSave } from '../game/save';
import type { Game, ScreenName } from '../main';
import { openPit, openProfile } from './buildings';
import { openLab, openTroops } from './decks';
import { html } from './html';
import { countdown } from './unit';
import { paintVillage, PLACE_IDS, villageView, type PlaceId, type VillageLook } from './village';

/** Startbildschirm: erst der Titel über dem Dorf, dann das Dorf selbst. */
export function baseScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { save } = game;
  const root = html(`
    <section class="base${game.entered ? '' : ' titled'}">
      ${villageView()}
      <div class="title">
        <h1><span>Mad Zombies</span> <span>Revolution</span></h1>
        <button class="button big" type="button" data-enter>Spielen</button>
        <p class="build">Version ${__BUILD__}</p>
      </div>
      <div class="home">
        <button class="status" type="button" data-profile aria-label="Dein Profil"><img class="portrait" src="${face}" alt="" /><img class="chunk" src="${meat}" alt="Gammelfleisch" /><b class="meat"></b></button>
      </div>
    </section>`);
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const village = find<SVGSVGElement>('.village');

  /** Häuser auf den Stand der Uhr bringen. Fasst die Seite nur bei Änderungen an. */
  let shown = '';
  const tick = () => {
    const now = clockOf(save);
    const waiting = allGrowing(save, now);
    const look: VillageLook = {
      kaserne: stageOf(save, 'kaserne'),
      grube: stageOf(save, 'grube'),
      offers: {
        kaserne: !buildObstacle(save, 'kaserne'),
        labor: trainable(save).length > 0,
        grube: !buildObstacle(save, 'grube'),
      },
      time: waiting.length ? countdown(waiting[0], now) : '',
      content: pitContent(save, now),
    };
    const next = JSON.stringify(look);
    if (next === shown) return;
    shown = next;
    paintVillage(village, look);
  };
  const refresh = () => {
    tick();
    find('.meat').textContent = save.meat.toLocaleString('de');
  };

  const open: Record<PlaceId, () => void> = {
    kaserne: () => openTroops(game, refresh),
    labor: () => openLab(game, refresh),
    grube: () => openPit(game, refresh),
    gate: () => go('map'),
  };
  /** Formen im Bild sind keine echten Knöpfe, die Tastatur braucht deshalb eine eigene Antwort. */
  const press = (selector: string, action: () => void) => {
    const view = find<SVGElement>(selector);
    view.addEventListener('click', action);
    view.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      action();
    });
  };
  for (const id of PLACE_IDS) press(`[data-house="${id}"]`, open[id]);
  press('[data-harvest]', () => {
    collect(save, clockOf(save));
    storeSave(game.storage, save);
    refresh();
  });
  find('[data-profile]').addEventListener('click', () => openProfile(game, refresh));
  find('[data-enter]').addEventListener('click', () => {
    game.entered = true;
    root.classList.remove('titled');
  });

  refresh();
  // Das Dorf ist gemalt, die 3D-Welt hat hier Pause.
  game.world.stage.rest();
  const timer = setInterval(() => (root.isConnected ? tick() : clearInterval(timer)), 500);
  return root;
}
