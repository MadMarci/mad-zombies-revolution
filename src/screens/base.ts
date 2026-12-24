import { LEVELS } from '../game/levels';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { openDeck } from './dialogs';
import { html } from './html';
import { meatIcon, menuIcons } from './icons';

/** Startbildschirm: erst der Titel über der Basis, dann die Basis selbst. */
export function baseScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage, base } = world;
  const root = html(`
    <section class="base${game.entered ? '' : ' titled'}">
      <div class="title">
        <h1><span>Mad Zombies</span> <span>Revolution</span></h1>
        <p>Halb Mensch, halb Zombie. Und die Toten hören auf dich.</p>
        <button class="button big" type="button" data-enter>Spielen</button>
        <p class="build">Version ${__BUILD__}</p>
      </div>
      <div class="home">
        <div class="status"><img class="face" src="${world.portrait('held')}" alt="" /><p></p><p class="meat" title="Gammelfleisch"></p></div>
        <button class="sign" type="button" data-sign="crypt">${menuIcons.crypt}<span><b>Gruft</b><small>Deck und Sammlung</small></span></button>
        <button class="sign" type="button" data-sign="gate">${menuIcons.gate}<span><b>Stadttor</b><small>Zur Story-Karte</small></span></button>
        <footer>
          <button class="button big" type="button" data-deck>${menuIcons.deck}Deck</button>
          <ul class="herd" aria-label="Deine Sammlung"></ul>
          <button class="button big fight" type="button" data-fight>${menuIcons.fight}Kämpfen</button>
        </footer>
      </div>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const signs = (['crypt', 'gate'] as const).map((name) => ({ at: base.signs[name], view: find(`[data-sign="${name}"]`) }));

  const refresh = () => {
    base.setHerd(save.collection);
    find('.status p').innerHTML = `<b>Du</b><span>${Object.keys(save.records).length} von ${LEVELS.length} Leveln, ${save.collection.length} von ${Object.keys(UNITS).length} Zombies</span>`;
    find('.meat').innerHTML = `${meatIcon()}<b>${save.meat}</b>`;
    find('.herd').innerHTML = (Object.keys(UNITS) as UnitId[])
      .map((id) => {
        const known = save.collection.includes(id);
        return `<li title="${known ? UNITS[id].name : 'Unbekannt'}"><img class="face${known ? '' : ' unknown'}" src="${world.portrait(id)}" alt="${known ? UNITS[id].name : 'Unbekannt'}" /></li>`;
      })
      .join('');
  };
  const deck = () => openDeck(game, refresh);
  const fight = () => go('map');

  find('[data-enter]').addEventListener('click', () => {
    game.entered = true;
    root.classList.remove('titled');
    void stage.zoom(1.35, 1, 1100);
  });
  find('[data-deck]').addEventListener('click', deck);
  find('[data-sign="crypt"]').addEventListener('click', deck);
  find('[data-fight]').addEventListener('click', fight);
  find('[data-sign="gate"]').addEventListener('click', fight);

  refresh();
  stage.speed = 1;
  stage.show(base, () => {
    for (const { at, view } of signs) {
      const { x, y } = stage.project(at);
      view.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
    }
  });
  if (!game.entered) void stage.zoom(1.5, 1.35, 1800);
  return root;
}
