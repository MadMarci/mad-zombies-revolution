import { BARRACKS_IDS, BUILDING_IDS, BUILDINGS, clockOf, collect, growing, hasOffer, isBuilt, pitContent, pitSize, stageOf, type BarracksId, type BuildingId } from '../game/buildings';
import { LEVELS } from '../game/levels';
import { storeSave } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { openBuilding, openTestHelp } from './buildings';
import { openDecks } from './decks';
import { html } from './html';
import { buildingIcons, meatIcon, menuIcons } from './icons';
import { countdown } from './unit';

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
        <button class="button help" type="button" data-help>Testhilfe</button>
        ${BUILDING_IDS.map((id) => `<button class="sign" type="button" data-sign="${id}">${id === 'gruft' ? menuIcons.crypt : buildingIcons[id]}<span><b>${BUILDINGS[id].short}</b><small></small></span></button>`).join('')}
        <button class="harvest" type="button" data-harvest hidden>${meatIcon()}<b></b></button>
        <button class="sign" type="button" data-sign="gate">${menuIcons.gate}<span><b>Stadttor</b><small>Zur Story-Karte</small></span></button>
        <footer>
          <button class="button big" type="button" data-deck>${menuIcons.deck}Decks</button>
          <ul class="herd" aria-label="Deine Sammlung"></ul>
          <button class="button big fight" type="button" data-fight>${menuIcons.fight}Kämpfen</button>
        </footer>
      </div>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const signs = ([...BUILDING_IDS, 'gate'] as const).map((name) => ({ at: base.signs[name], view: find(`[data-sign="${name}"]`) }));

  /** Schilder und Gebäude auf den Stand der Uhr bringen. Fasst die Seite nur bei Änderungen an. */
  let shown = '';
  const tick = () => {
    const now = clockOf(save);
    const content = pitContent(save, now);
    const waiting = (id: BarracksId) => BUILDINGS[id].units!.flatMap((unit) => growing(save, unit, now)).sort((a, b) => a - b);
    const states = BUILDING_IDS.map((id) => {
      if (!isBuilt(save, id)) return { id, text: 'Verschüttet', state: 'closed' };
      const times = BUILDINGS[id].units ? waiting(id as BarracksId) : [];
      const state = hasOffer(save, id) ? 'offer' : '';
      if (times.length) return { id, text: `${times.length} ${times.length === 1 ? 'wächst' : 'wachsen'}: ${countdown(times[0], now)}`, state: `${state} busy` };
      return { id, text: id === 'grube' && content >= pitSize(save) ? 'Voll!' : `Stufe ${stageOf(save, id)}`, state };
    });
    const next = JSON.stringify([states, content]);
    if (next === shown) return;
    shown = next;
    for (const { id, text, state } of states) {
      const view = find(`[data-sign="${id}"]`);
      view.className = `sign ${state}`;
      view.querySelector('small')!.textContent = text;
    }
    // Erst ab einem kleinen Haufen, sonst ploppt der Knopf ständig wieder auf.
    find('.harvest').hidden = content < 5;
    find('.harvest b').textContent = `+${content}`;
    base.setLook({
      stages: Object.fromEntries(BUILDING_IDS.map((id) => [id, isBuilt(save, id) ? stageOf(save, id) : 0])) as Record<BuildingId, 0 | 1 | 2 | 3>,
      meat: content / pitSize(save),
      busy: Object.fromEntries(BARRACKS_IDS.map((id) => [id, waiting(id).length > 0])) as Record<BarracksId, boolean>,
    });
  };

  const refresh = () => {
    tick();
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
  const deck = () => openDecks(game, refresh);
  const fight = () => go('map');

  find('[data-enter]').addEventListener('click', () => {
    game.entered = true;
    root.classList.remove('titled');
    void stage.zoom(1.35, 1, 1100);
  });
  find('[data-deck]').addEventListener('click', deck);
  for (const id of BUILDING_IDS) find(`[data-sign="${id}"]`).addEventListener('click', () => openBuilding(game, id, refresh));
  find('[data-help]').addEventListener('click', () => openTestHelp(game, refresh));
  find('[data-harvest]').addEventListener('click', () => {
    collect(save, clockOf(save));
    storeSave(game.storage, save);
    refresh();
  });
  find('[data-fight]').addEventListener('click', fight);
  find('[data-sign="gate"]').addEventListener('click', fight);

  refresh();
  stage.speed = 1;
  const heap = base.signs.grube.clone().setY(2.3);
  let pause = 0;
  stage.show(base, (dt) => {
    pause -= dt;
    if (pause <= 0) {
      pause = 0.5;
      tick();
    }
    for (const { at, view } of signs) {
      const { x, y } = stage.project(at);
      view.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
    }
    const { x, y } = stage.project(heap);
    find('.harvest').style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  });
  // Die Leiste unten soll die vorderen Kasernen nicht verdecken.
  stage.setInsets(16, Math.min(72, window.innerHeight * 0.12));
  if (!game.entered) void stage.zoom(1.5, 1.35, 1800);
  return root;
}
