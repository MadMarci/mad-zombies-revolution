import type { Vector3 } from 'three';
import { Opponent, suggestCell } from '../game/battle/opponent';
import { Battle, COLS, HAND_SIZE, ROWS, RULES, STEP, type Cell, type Fighter, type Side, type SimEvent } from '../game/battle/sim';
import { buildArmy } from '../game/deck';
import { LEVELS } from '../game/levels';
import { clock, coffinFor, recordWin } from '../game/rewards';
import { storeSave } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { tileKey, toWorld, type TileLook } from '../world/battlefield';
import { Figure } from '../world/figures';
import { turnTo } from '../world/scenery';
import { openRules } from './dialogs';
import { html } from './html';
import { coffinIcon } from './icons';
import { spoilsView } from './spoils';

const FIGURE_SCALE = 0.86;
const SHOTS: Partial<Record<UnitId, number>> = { siffer: 0xb8e63a, knochenschuetze: 0xffe0a0 };

interface View {
  figure: Figure;
  bar: HTMLElement;
  /** Zuletzt gezeigte Werte, damit nur Änderungen die Seite anfassen. */
  shown: string;
}

let fast = false; // gilt über mehrere Kämpfe hinweg

export function battleScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage, battlefield: field } = world;
  const level = LEVELS[game.level];
  const battle = new Battle(
    { units: buildArmy(save.deck) },
    { units: buildArmy(level.enemies), health: level.enemyHealth },
    Math.floor(Math.random() * 2 ** 31),
  );
  const opponent = new Opponent(battle, 'b', level.enemyDelay);
  const views = new Map<number, View>();
  let selected: number | null = 0;
  let hovered: { side: Side; cell: Cell } | null = null;
  let ghost: { figure: Figure; unit: UnitId } | null = null;
  let drag: { index: number; startX: number; startY: number; moved: boolean } | null = null;
  let leftover = 0;
  let boardSize = '';
  let handShown = '';

  const root = html(`
    <section class="battle" data-phase="setup">
      <div class="tiles"></div>
      <div class="bars" aria-hidden="true"></div>
      <header>
        <button class="button" type="button" data-leave>Rückzug</button>
        <p class="count own" aria-label="Deine übrigen Zombies"></p>
        <p class="clock" title="Kampfzeit und Grenze für diesen Sarg" hidden><i></i><b></b></p>
        <p class="message" role="status"></p>
        <p class="count enemy" aria-label="Übrige Zombies des Gegners"></p>
        <button class="button" type="button" data-speed aria-pressed="${fast}">Tempo x2</button>
        <button class="button" type="button" data-rules>Regeln</button>
      </header>
      <p class="alarm" role="alert" hidden></p>
      <footer>
        <button class="button" type="button" data-auto>Automatisch</button>
        <div class="hand"></div>
        <div class="supply"><span></span><b></b></div>
        <button class="button big" type="button" data-start>Kampf starten</button>
      </footer>
      <img class="dragged" alt="" hidden />
      <div class="result" hidden></div>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;

  // --- Felder: unsichtbare Schaltflächen genau über den 3D-Feldern ---

  const tiles: { side: Side; cell: Cell; view: HTMLElement }[] = [];
  for (const side of ['b', 'a'] as const) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = { row, col };
        const own = side === 'a';
        const view = html(
          own
            ? `<button class="tile" type="button" data-tile="${row}-${col}" aria-label="Reihe ${row + 1}, Feld ${col + 1}"></button>`
            : '<div class="tile"></div>',
        );
        view.addEventListener('pointerenter', () => hover({ side, cell }));
        view.addEventListener('pointerleave', () => hover(null));
        view.addEventListener('focus', () => hover({ side, cell }));
        view.addEventListener('blur', () => hover(null));
        if (own) view.addEventListener('click', () => clickTile(cell));
        tiles.push({ side, cell, view });
        find('.tiles').append(view);
      }
    }
  }

  function layoutTiles(): void {
    const size = `${window.innerWidth}x${window.innerHeight}`;
    if (size === boardSize) return;
    boardSize = size;
    stage.setInsets(find('header').offsetHeight, find('footer').offsetHeight);
    for (const { side, cell, view } of tiles) {
      const corners = field.cellCorners(side, cell);
      const left = Math.min(...corners.map((c) => c.x));
      const top = corners[0].y;
      view.style.left = `${left}px`;
      view.style.top = `${top}px`;
      view.style.width = `${Math.max(...corners.map((c) => c.x)) - left}px`;
      view.style.height = `${corners[2].y - top}px`;
      view.style.clipPath = `polygon(${corners.map((c) => `${c.x - left}px ${c.y - top}px`).join(',')})`;
    }
  }

  // --- Eingabe ---

  function hover(spot: { side: Side; cell: Cell } | null): void {
    hovered = spot;
    paintTiles();
  }

  function select(index: number | null): void {
    selected = index !== null && battle.sides.a.hand[index] ? index : null;
    paintTiles();
    renderHand();
  }

  function clickTile(cell: Cell): void {
    if (battle.isFree('a', cell)) {
      if (selected !== null) placeCard(selected, cell);
    } else if (battle.takeBack('a', cell)) {
      select(battle.sides.a.hand.length - 1);
    }
  }

  function placeCard(index: number, cell: Cell): void {
    if (!battle.place('a', index, cell)) return;
    select(Math.min(index, battle.sides.a.hand.length - 1));
  }

  function tileAt(x: number, y: number) {
    const view = document.elementsFromPoint(x, y).find((e) => e.classList.contains('tile'));
    return tiles.find((tile) => tile.view === view) ?? null;
  }

  const hand = find('.hand');
  hand.addEventListener('pointerdown', (event) => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (!card) return;
    const index = Number(card.dataset.card);
    drag = { index, startX: event.clientX, startY: event.clientY, moved: false };
    hand.setPointerCapture(event.pointerId);
    select(index);
  });
  hand.addEventListener('pointermove', (event) => {
    if (!drag) return;
    drag.moved ||= Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 8;
    if (!drag.moved) return;
    const tile = tileAt(event.clientX, event.clientY);
    hover(tile);
    const image = find<HTMLImageElement>('.dragged');
    // Über einem freien Feld zeigt schon die 3D-Vorschau, was passiert.
    image.hidden = !!ghost;
    image.src = world.portrait(battle.sides.a.hand[drag.index] ?? 'schlurfer');
    image.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -70%)`;
  });
  const endDrag = (event: PointerEvent) => {
    if (drag?.moved && event.type === 'pointerup') {
      const tile = tileAt(event.clientX, event.clientY);
      if (tile?.side === 'a') placeCard(drag.index, tile.cell);
    }
    if (drag?.moved) hover(null);
    drag = null;
    find('.dragged').hidden = true;
  };
  hand.addEventListener('pointerup', endDrag);
  hand.addEventListener('pointercancel', endDrag);
  // Tastatur: Leertaste oder Eingabe auf einer Karte löst nur click aus.
  hand.addEventListener('click', (event) => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (card) select(Number(card.dataset.card));
  });

  find('[data-leave]').addEventListener('click', () => leave('map'));
  find('[data-rules]').addEventListener('click', openRules);
  find('[data-start]').addEventListener('click', () => battle.start());
  find('[data-auto]').addEventListener('click', () => {
    // Tanks zuerst, dann finden Schützen den Platz dahinter.
    const { hand: cards } = battle.sides.a;
    for (const wantsTank of [true, false]) {
      for (let i = cards.length - 1; i >= 0; i--) {
        if (!!UNITS[cards[i]].shieldsBehind !== wantsTank) continue;
        const cell = suggestCell(battle, 'a', cards[i]);
        if (cell) battle.place('a', i, cell);
      }
    }
    select(0);
  });
  find('[data-speed]').addEventListener('click', (event) => {
    fast = !fast;
    stage.speed = fast ? 2 : 1;
    (event.currentTarget as HTMLElement).setAttribute('aria-pressed', String(fast));
  });

  function leave(to: ScreenName): void {
    for (const view of views.values()) view.figure.dispose();
    ghost?.figure.dispose();
    go(to);
  }

  // --- Bild für Bild ---

  field.reset();
  stage.speed = fast ? 2 : 1;
  stage.show(field, frame);
  // Felder nach der Kamerafahrt neu ausmessen.
  void stage.zoom(1.25, 1, 900).then(() => (boardSize = ''));
  say(`${level.name}: Zieh deine Zombies aufs Feld.`);
  select(0);
  return root;

  function frame(dt: number, time: number): void {
    leftover += dt;
    while (leftover >= STEP) {
      leftover -= STEP;
      opponent.step();
      battle.step();
    }
    for (const event of battle.takeEvents()) react(event);
    layoutTiles();
    renderFighters(dt, time);
    renderHud();
  }

  function renderFighters(dt: number, time: number): void {
    const alive = new Set<number>();
    for (const fighter of battle.fighters) {
      alive.add(fighter.id);
      const view = views.get(fighter.id) ?? addView(fighter);
      const { root: body } = view.figure;
      const goal = toWorld(fighter.x, fighter.y);
      body.position.lerp(goal, 1 - Math.exp(-16 * dt));
      const target = battle.get(fighter.target);
      if (target) {
        const to = toWorld(target.x, target.y);
        turnTo(body, Math.atan2(to.x - body.position.x, to.z - body.position.z), dt);
      }
      const { figure } = view;
      figure.walking += ((fighter.moving ? 1 : 0) - figure.walking) * Math.min(1, dt * 10);
      if (fighter.taunting > 0) figure.puff = 1;
      figure.update(dt, time);
      renderBar(fighter, view);
    }
    for (const [id, view] of views) {
      // Zurückgenommen beim Aufstellen. Gefallene räumt schon ihr Ereignis ab.
      if (!alive.has(id)) removeView(id, view);
    }
    if (ghost) ghost.figure.update(dt, time);
  }

  function addView(fighter: Fighter): View {
    const figure = new Figure(fighter.type);
    figure.root.scale.setScalar(FIGURE_SCALE);
    figure.root.position.copy(toWorld(fighter.x, fighter.y));
    figure.root.rotation.y = fighter.side === 'a' ? Math.PI : 0;
    const bar = html(`<div class="bar side-${fighter.side}"><i class="hp"></i><i class="charge"></i></div>`);
    field.actors.add(figure.root);
    find('.bars').append(bar);
    const view = { figure, bar, shown: '' };
    views.set(fighter.id, view);
    return view;
  }

  function removeView(id: number, view: View): void {
    view.figure.dispose();
    view.bar.remove();
    views.delete(id);
  }

  function renderBar(fighter: Fighter, view: View): void {
    const head = view.figure.root.position.clone();
    head.y = 1.55;
    const { x, y } = stage.project(head);
    view.bar.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    const special = UNITS[fighter.type].special;
    const hp = Math.round((fighter.hp / fighter.maxHp) * 100);
    const charge = special ? Math.min(100, Math.round((fighter.charge / special.charge) * 100)) : 0;
    const states = `${fighter.poison ? ' poisoned' : ''}${fighter.marked ? ' marked' : ''}${fighter.stun > 0 ? ' stunned' : ''}`;
    const shown = `${hp}|${charge}|${states}`;
    if (shown === view.shown) return;
    view.shown = shown;
    view.bar.className = `bar side-${fighter.side}${states}`;
    (view.bar.children[0] as HTMLElement).style.transform = `scaleX(${hp / 100})`;
    (view.bar.children[1] as HTMLElement).style.transform = `scaleX(${charge / 100})`;
  }

  function renderHud(): void {
    if (root.dataset.phase !== battle.phase) root.dataset.phase = battle.phase;
    const { a, b } = battle.sides;
    const standing = (side: Side) => battle.fighters.filter((f) => f.side === side).length;
    setText('.own', `Du: ${standing('a') + battle.remaining('a')}`);
    setText('.enemy', `Gegner: ${standing('b') + battle.remaining('b')}`);
    if (battle.phase === 'setup') {
      setText('[data-start]', `Kampf starten (${Math.ceil(RULES.setupSeconds - battle.time)})`);
    }
    renderClock();
    const alarm = find('.alarm');
    alarm.hidden = battle.phase !== 'fight' || a.empty === 0;
    if (!alarm.hidden) {
      setText('.alarm', `Dein Feld ist leer! ${a.hand.length ? 'Setz nach' : 'Gleich vorbei'}: ${Math.ceil(RULES.emptySeconds - a.empty)}`);
    }
    // Nachschub als Balken neben der Hand.
    const full = a.hand.length >= HAND_SIZE;
    const progress = a.refillTotal && !full ? 1 - a.refill / a.refillTotal : 0;
    find('.supply span').style.transform = `scaleY(${a.pile.length ? progress.toFixed(3) : 0})`;
    setText('.supply b', a.pile.length ? `${full ? 'Hand voll' : 'Nachschub'}\n${a.pile.length} warten` : 'Kein\nNachschub');
    const cards = a.hand.join();
    if (cards !== handShown) {
      if (selected === null && a.hand.length) selected = 0;
      renderHand();
      paintTiles();
    }
    if (b.empty > 0 && battle.phase === 'fight') say('Das Feld des Gegners ist leer!');
  }

  /** Kampfzeit und der Sarg, den ein Sieg gerade noch bringt. */
  function renderClock(): void {
    const view = find('.clock');
    view.hidden = battle.phase === 'setup';
    if (view.hidden) return;
    const coffin = coffinFor(level, battle.time);
    if (view.dataset.coffin !== coffin) {
      view.dataset.coffin = coffin;
      find('.clock i').innerHTML = coffinIcon(coffin);
    }
    setText('.clock b', clock(battle.time) + (coffin === 'wood' ? '' : ` / ${clock(level[coffin])}`));
  }

  function setText(selector: string, text: string): void {
    const view = find(selector);
    if (view.textContent !== text) view.textContent = text;
  }

  function renderHand(): void {
    const cards = battle.sides.a.hand;
    handShown = cards.join();
    hand.innerHTML = Array.from({ length: HAND_SIZE }, (_, i) => {
      const unit = cards[i];
      if (!unit) return '<div class="slot"></div>';
      return `<button class="slot unit${i === selected ? ' selected' : ''}" type="button" data-card="${i}" aria-pressed="${i === selected}">
        <img src="${world.portrait(unit)}" alt="" draggable="false" /><b>${UNITS[unit].name}</b><span>${UNITS[unit].role}</span></button>`;
    }).join('');
  }

  /** Felder leuchten nur, wenn man sie braucht: unter der Maus oder mit gewählter Karte. */
  function paintTiles(): void {
    const unit = selected === null ? null : battle.sides.a.hand[selected];
    let wanted: { unit: UnitId; cell: Cell } | null = null;
    for (const { side, cell } of tiles) {
      const here = hovered?.side === side && hovered.cell.row === cell.row && hovered.cell.col === cell.col;
      let look: TileLook = 'none';
      if (side === 'b') look = here ? 'enemy' : 'none';
      else if (here) {
        look = battle.isFree('a', cell) || battle.phase === 'setup' ? 'hover' : 'blocked';
        if (unit && battle.isFree('a', cell)) wanted = { unit, cell };
      } else if (unit && (battle.phase === 'setup' || drag)) look = 'hint';
      field.lookAt(tileKey(side, cell), look);
    }
    if (ghost && ghost.unit !== wanted?.unit) {
      ghost.figure.dispose();
      ghost = null;
    }
    if (!wanted) return;
    if (!ghost) {
      ghost = { figure: new Figure(wanted.unit), unit: wanted.unit };
      ghost.figure.makeGhost();
      ghost.figure.root.scale.setScalar(FIGURE_SCALE);
      ghost.figure.root.rotation.y = Math.PI;
      field.actors.add(ghost.figure.root);
    }
    ghost.figure.root.position.copy(field.cellPosition('a', wanted.cell));
  }

  function say(text: string): void {
    setText('.message', text);
  }

  // --- Ereignisse aus dem Kampf sichtbar machen ---

  function react(event: SimEvent): void {
    switch (event.type) {
      case 'spawn': {
        const fighter = battle.get(event.fighter);
        if (!fighter) return;
        const { figure } = views.get(fighter.id) ?? addView(fighter);
        field.burst(figure.root.position.clone().setY(0.1), 0xa08a66, 7, 0.7);
        void stage.tween(260, (t) => {
          const bounce = 1 + Math.sin(t * Math.PI) * 0.25;
          figure.root.scale.setScalar(FIGURE_SCALE * (0.3 + 0.7 * t) * bounce);
        });
        break;
      }
      case 'attack': {
        const view = views.get(event.fighter);
        const target = views.get(event.target);
        if (!view) return;
        view.figure.strike();
        if (event.ranged && target) shoot(view, target, event.fighter);
        break;
      }
      case 'special':
        special(event.fighter, event.target);
        break;
      case 'burrow': {
        const view = views.get(event.fighter);
        const fighter = battle.get(event.fighter);
        if (!view || !fighter) return;
        field.burst(toWorld(event.fromX, event.fromY), 0x6fa8b8, 12, 1);
        view.figure.root.position.copy(toWorld(fighter.x, fighter.y));
        field.burst(view.figure.root.position, 0x6fa8b8, 12, 1);
        break;
      }
      case 'hurt': {
        const view = views.get(event.fighter);
        if (!view) return;
        if (event.cause === 'poison') {
          field.burst(chest(view), 0x9be84a, 1, 0.4);
          return;
        }
        view.figure.flash = 1;
        number(view, Math.round(event.amount), event.cause === 'blast' || event.amount >= 25);
        break;
      }
      case 'death': {
        const view = views.get(event.fighter);
        if (!view) return;
        views.delete(event.fighter);
        view.bar.remove();
        void fall(view.figure);
        break;
      }
      case 'start':
        say('Los! Setz nach, sobald Karten nachrücken.');
        paintTiles();
        break;
      case 'end':
        void finish(event.winner);
    }
  }

  function chest(view: View): Vector3 {
    return view.figure.root.position.clone().setY(0.75);
  }

  function shoot(from: View, to: View, id: number): void {
    const type = battle.get(id)?.type;
    const color = (type && SHOTS[type]) ?? 0xffffff;
    void field.shoot(chest(from), chest(to), color, type === 'siffer' ? 0.9 : 0.1, type === 'siffer' ? 300 : 160);
  }

  function special(id: number, targetId: number | null): void {
    const view = views.get(id);
    if (!view) return;
    const fighter = battle.get(id);
    const target = targetId === null ? undefined : views.get(targetId);
    const type = fighter?.type ?? 'blindgaenger'; // nur er ist nach seinem Special schon weg
    label(view, UNITS[type].special!.name);
    switch (UNITS[type].special!.id) {
      case 'ignite':
        void field.explode(chest(view));
        break;
      case 'taunt':
        field.burst(chest(view), 0xffb347, 16, 1.2);
        break;
      case 'rage':
        view.figure.strike();
        if (target) field.burst(chest(target), 0xff7a42, 14, 1.3);
        stage.rumble(0.08);
        break;
      default:
        view.figure.strike();
        if (target) shoot(view, target, id);
    }
  }

  function number(view: View, amount: number, big: boolean): void {
    float(view, String(amount), big ? 'number big' : 'number');
  }

  function label(view: View, text: string): void {
    float(view, text, 'number label');
  }

  function float(view: View, text: string, className: string): void {
    const { x, y } = stage.project(chest(view));
    const node = html(`<span class="${className}"></span>`);
    node.textContent = text;
    node.style.left = `${x + (Math.random() - 0.5) * 18}px`;
    node.style.top = `${y}px`;
    node.addEventListener('animationend', () => node.remove());
    find('.bars').append(node);
  }

  async function fall(figure: Figure): Promise<void> {
    field.burst(figure.root.position.clone().setY(0.3), 0x8a7a5a, 8, 0.8);
    await stage.tween(420, (t) => {
      figure.fallen = t * t;
      figure.update(0, 0);
    });
    await stage.tween(500, (t) => figure.root.position.setY(-t * 0.8));
    figure.dispose();
  }

  async function finish(winner: Side | 'draw'): Promise<void> {
    const won = winner === 'a';
    const first = !(level.id in save.records);
    const spoils = won ? recordWin(save, game.level, battle.time) : null;
    if (won) {
      storeSave(game.storage, save);
      if (first) game.justCleared = level.id;
    }
    say('');
    await stage.wait(1100);
    const result = find('.result');
    result.innerHTML = `
      <div class="panel">
        <h2>${won ? 'Sieg!' : winner === 'draw' ? 'Unentschieden' : 'Überrannt!'}</h2>
        ${won ? '' : '<p>Tipp: Starke Zombies nach vorne, Schützen dahinter. Halt immer eine Karte zurück, falls dein Feld leer wird.</p>'}
        <div class="choices">
          <button class="button big" type="button" data-map>Zur Karte</button>
          <button class="button" type="button" data-again>Nochmal</button>
        </div>
      </div>`;
    result.hidden = false;
    find('[data-map]').addEventListener('click', () => leave('map'));
    find('[data-again]').addEventListener('click', () => leave('battle'));
    if (!spoils) return find('[data-again]').focus();
    const view = spoilsView(game, spoils);
    const choices = find('.choices');
    choices.hidden = true; // erst der Sarg
    choices.before(view);
    view.addEventListener('opened', () => {
      choices.hidden = false;
      find('[data-map]').focus({ preventScroll: true });
    });
    view.querySelector<HTMLElement>('[data-open]')!.focus();
  }
}
