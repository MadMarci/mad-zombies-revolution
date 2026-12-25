import type { Vector3 } from 'three';
import { Opponent, suggestCell } from '../game/battle/opponent';
import { Battle, COLS, HAND_SIZE, ROWS, RULES, STEP, type Cell, type Fighter, type Side, type SimEvent } from '../game/battle/sim';
import { clockOf, fell, readyDeck } from '../game/buildings';
import { buildArmy } from '../game/deck';
import { LEVELS } from '../game/levels';
import { clock, coffinFor, recordWin } from '../game/rewards';
import { storeSave } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { LEAN, tileKey, toWorld, type TileLook } from '../world/battlefield';
import { ATTACKS, AURAS, FIELD, SPECIALS, type Blow } from '../world/attacks';
import { Marks } from '../world/effects';
import { createFigure, sizeOf, type Figure } from '../world/figure';
import { turnTo } from '../world/scenery';
import { openRules } from './dialogs';
import { html } from './html';
import { coffinIcon, pips } from './icons';
import { fallenNote } from './buildings';
import { spoilsView } from './spoils';

/** Erst wer so viele Sekunden am Stück läuft, setzt sich in Gang. Kleine Rempler im Gedränge zucken sonst. */
const NUDGE = 0.15;
/** So lange zittert ein Blindgänger, bevor es knallt. */
const FUSE = 420;

interface View {
  side: Side;
  figure: Figure;
  bar: HTMLElement;
  marks: Marks;
  /** Sekunden, die er schon am Stück läuft. */
  afoot: number;
  /** Von hier wurde er zuletzt geworfen. */
  thrownFrom?: Vector3;
  /** Zuletzt gezeigte Werte, damit nur Änderungen die Seite anfassen. */
  shown: string;
}

let fast = false; // gilt über mehrere Kämpfe hinweg

export function battleScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save } = game;
  const { stage, battlefield: field } = world;
  const { effects: fx } = field;
  const level = LEVELS[game.level];
  const battle = new Battle(
    { units: buildArmy(readyDeck(save, clockOf(save))), upgrades: save.upgrades },
    { units: buildArmy(level.enemies), health: level.enemyHealth },
    Math.floor(Math.random() * 2 ** 31),
  );
  const opponent = new Opponent(battle, 'b', level.enemyDelay);
  const views = new Map<number, View>();
  /** Gefallene, die noch umfallen und sich auflösen. */
  const corpses = new Set<Figure>();
  /** Muster vom Vorbereiten. Sie bleiben bis zum Schluss, sonst räumt die Grafikkarte wieder auf. */
  const prepared: { dispose: () => void }[] = [];
  /** Von einer Explosion getroffen: fällt erst, wenn es knallt. */
  const blasted = new Set<number>();
  /** Eigene Zombies auf dem Feld. Wer fällt, muss in der Basis nachwachsen. */
  const own = new Map<number, UnitId>();
  const fallen: UnitId[] = [];
  let selected: number | null = null;
  let hovered: { side: Side; cell: Cell } | null = null;
  let ghost: { figure: Figure; unit: UnitId } | null = null;
  /** Gezogen wird eine Handkarte oder beim Aufstellen eine Figur vom Feld. */
  let drag: { card: number | null; from: Cell | null; wasSelected: boolean; startX: number; startY: number; moved: boolean } | null = null;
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
        if (own) {
          view.addEventListener('click', () => clickTile(cell));
          view.addEventListener('pointerdown', (event) => {
            if (battle.phase === 'setup' && !battle.isFree('a', cell)) startDrag(event, null, cell);
          });
        }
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
      select(null);
    }
  }

  function placeCard(index: number, cell: Cell): void {
    if (battle.place('a', index, cell)) select(null);
  }

  function tileAt(x: number, y: number) {
    const view = document.elementsFromPoint(x, y).find((e) => e.classList.contains('tile'));
    return tiles.find((tile) => tile.view === view) ?? null;
  }

  const hand = find('.hand');
  hand.addEventListener('pointerdown', (event) => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (card) startDrag(event, Number(card.dataset.card), null);
  });

  function startDrag(event: PointerEvent, card: number | null, from: Cell | null): void {
    if (event.button !== 0) return;
    drag = { card, from, wasSelected: card === selected, startX: event.clientX, startY: event.clientY, moved: false };
    if (card !== null) select(card);
  }

  root.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 8) return;
      drag.moved = true;
      root.setPointerCapture(event.pointerId);
      if (drag.from && battle.takeBack('a', drag.from)) {
        drag.card = battle.sides.a.hand.length - 1;
        select(drag.card);
      }
    }
    if (drag.card === null) return;
    hover(tileAt(event.clientX, event.clientY));
    const image = find<HTMLImageElement>('.dragged');
    // Über einem freien Feld zeigt schon die 3D-Vorschau, was passiert.
    image.hidden = !!ghost;
    image.src = world.portrait(battle.sides.a.hand[drag.card] ?? 'schlurfer');
    image.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -70%)`;
  });
  const endDrag = (event: PointerEvent) => {
    if (!drag) return;
    const { card, moved, wasSelected } = drag;
    drag = null;
    find('.dragged').hidden = true;
    if (moved) {
      // Neben dem Feld losgelassen: Die Figur bleibt auf der Hand.
      const tile = event.type === 'pointerup' ? tileAt(event.clientX, event.clientY) : null;
      if (card !== null && tile?.side === 'a') placeCard(card, tile.cell);
      select(null);
      hover(null);
    } else if (card !== null && wasSelected) {
      select(null);
    }
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);
  // Tastatur: Leertaste oder Eingabe auf einer Karte löst nur click aus, ohne Zeiger davor.
  hand.addEventListener('click', (event) => {
    const card = (event.target as Element).closest<HTMLElement>('[data-card]');
    if (!card || event.detail > 0) return;
    const index = Number(card.dataset.card);
    select(index === selected ? null : index);
    hand.querySelector<HTMLElement>(`[data-card="${index}"]`)?.focus();
  });
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') select(null);
  };
  document.addEventListener('keydown', onKey);
  root.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    select(null);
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
    select(null);
  });
  find('[data-speed]').addEventListener('click', (event) => {
    fast = !fast;
    stage.speed = fast ? 2 : 1;
    (event.currentTarget as HTMLElement).setAttribute('aria-pressed', String(fast));
  });

  function leave(to: ScreenName): void {
    document.removeEventListener('keydown', onKey);
    for (const view of views.values()) {
      view.figure.dispose();
      view.marks.dispose();
    }
    for (const figure of corpses) figure.dispose();
    for (const { dispose } of prepared) dispose();
    ghost?.figure.dispose();
    go(to);
  }

  /** Lädt alles, was in diesem Kampf auftauchen kann, auf die Grafikkarte, bevor es losgeht. */
  function prepare(): void {
    const { a, b } = battle.sides;
    const own = new Set([...a.hand, ...a.pile]);
    const objects = [...fx.samples];
    for (const unit of new Set([...own, ...b.hand, ...b.pile])) {
      // Die Vorschau beim Setzen ist durchsichtig und braucht ein eigenes Programm.
      for (const asGhost of own.has(unit) ? [false, true] : [false]) {
        const figure = createFigure(unit);
        if (asGhost) figure.makeGhost();
        objects.push(figure.root);
        prepared.push({ dispose: () => figure.dispose() });
      }
    }
    const marks = new Marks(1);
    marks.showAll();
    objects.push(marks.object);
    prepared.push({ dispose: () => marks.dispose() });
    stage.prepare(objects);
  }

  // --- Bild für Bild ---

  field.reset();
  stage.speed = fast ? 2 : 1;
  stage.show(field, frame);
  prepare();
  // Felder nach der Kamerafahrt neu ausmessen.
  void stage.zoom(1.25, 1, 900).then(() => (boardSize = ''));
  say(`${level.name}: Zieh deine Zombies aufs Feld. Ein Klick nimmt sie zurück.`);
  select(null);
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
      if (fighter.air > 0 && view.thrownFrom) {
        const flown = Math.min(1, 1 - fighter.air / RULES.airSeconds);
        body.position.lerpVectors(view.thrownFrom, goal, flown).setY(Math.sin(flown * Math.PI) * 2.4);
      } else body.position.lerp(goal, 1 - Math.exp(-16 * dt));
      const target = battle.get(fighter.target);
      if (target) {
        const to = toWorld(target.x, target.y);
        turnTo(body, Math.atan2(to.x - body.position.x, to.z - body.position.z), dt);
      }
      const { figure } = view;
      view.afoot = fighter.moving ? view.afoot + dt : 0;
      figure.walking += ((view.afoot > NUDGE ? 1 : 0) - figure.walking) * Math.min(1, dt * 8);
      if (fighter.taunting > 0) figure.puff = 0.8;
      figure.update(dt, time);
      const aura = fighter.taunting > 0 ? AURAS.taunt : fighter.encore > 0 ? AURAS.encore : null;
      view.marks.show({ stunned: fighter.stun > 0, marked: fighter.marked, shielded: fighter.shield > 0, aura }, time);
      renderBar(fighter, view);
    }
    for (const [id, view] of views) {
      // Zurückgenommen beim Aufstellen. Gefallene räumt schon ihr Ereignis ab.
      if (!alive.has(id)) removeView(id, view);
    }
    for (const figure of corpses) figure.update(dt, time);
    ghost?.figure.update(dt, time);
  }

  /** Aufgewertete Zombies sind etwas größer, damit man sie auf dem Feld erkennt. */
  function scaleOf({ side, type }: Pick<Fighter, 'side' | 'type'>): number {
    return sizeOf(type) * (1 + 0.07 * (battle.power(side, type).stage - 1));
  }

  function addView(fighter: Fighter): View {
    const figure = createFigure(fighter.type);
    figure.lean = LEAN;
    figure.root.scale.setScalar(scaleOf(fighter));
    figure.root.position.copy(toWorld(fighter.x, fighter.y));
    // Beim Aufstellen schauen auch deine dich an, sonst sieht man nur Rücken.
    figure.root.rotation.y = fighter.side === 'a' && battle.phase !== 'setup' ? Math.PI : 0;
    const bar = html(`<div class="bar side-${fighter.side}"><i class="hp"></i><i class="charge"></i></div>`);
    field.actors.add(figure.root);
    find('.bars').append(bar);
    const marks = new Marks(FIELD / scaleOf(fighter));
    figure.root.add(marks.object);
    const view = { side: fighter.side, figure, bar, marks, afoot: 0, shown: '' };
    views.set(fighter.id, view);
    return view;
  }

  function removeView(id: number, view: View): void {
    view.figure.dispose();
    view.marks.dispose();
    view.bar.remove();
    views.delete(id);
  }

  function renderBar(fighter: Fighter, view: View): void {
    const head = view.figure.root.position.clone();
    head.y = scaleOf(fighter) * 1.75 + 0.15;
    const { x, y } = stage.project(head);
    view.bar.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    const special = UNITS[fighter.type].special;
    const hp = Math.round((fighter.hp / fighter.maxHp) * 100);
    const charge = special ? Math.min(100, Math.round((fighter.charge / special.charge) * 100)) : 0;
    const states = `${fighter.poison ? ' poisoned' : ''}${fighter.marked ? ' marked' : ''}${fighter.stun > 0 ? ' stunned' : ''}${fighter.bleeding ? ' bleeding' : ''}`;
    const shown = `${hp}|${charge}|${states}`;
    if (shown === view.shown) return;
    view.shown = shown;
    view.bar.className = `bar side-${fighter.side}${states}`;
    (view.bar.children[0] as HTMLElement).style.transform = `scaleX(${hp / 100})`;
    (view.bar.children[1] as HTMLElement).style.transform = `scaleX(${charge / 100})`;
  }

  function renderHud(): void {
    if (root.dataset.phase !== battle.phase) root.dataset.phase = battle.phase;
    const { a } = battle.sides;
    setText('.own', `Du: ${battle.standing('a') + battle.remaining('a')}`);
    setText('.enemy', `Gegner: ${battle.standing('b') + battle.remaining('b')}`);
    if (battle.phase === 'setup') {
      find<HTMLButtonElement>('[data-start]').disabled = !battle.standing('a');
      setText('[data-start]', `Kampf starten (${Math.ceil(RULES.setupSeconds - battle.time)})`);
    }
    renderClock();
    renderAlarm();
    // Nachschub als Balken neben der Hand.
    const full = a.hand.length >= HAND_SIZE;
    const progress = a.refillTotal && !full ? 1 - a.refill / a.refillTotal : 0;
    find('.supply span').style.transform = `scaleY(${a.pile.length ? progress.toFixed(3) : 0})`;
    setText('.supply b', a.pile.length ? `${full ? 'Hand voll' : 'Nachschub'}\n${a.pile.length} warten` : 'Kein\nNachschub');
    const cards = a.hand.join();
    if (cards !== handShown) {
      if (selected !== null && !a.hand[selected]) selected = null;
      renderHand();
      paintTiles();
    }
  }

  /** Fällt der Letzte, ist der Kampf sofort vorbei. Davor warnen, solange Nachsetzen noch hilft. */
  function renderAlarm(): void {
    const last = battle.phase === 'fight' && battle.standing('a') === 1 && battle.remaining('a') > 0;
    find('.alarm').hidden = !last;
    if (last) setText('.alarm', battle.sides.a.hand.length ? 'Nur noch einer steht! Setz nach!' : 'Nur noch einer steht!');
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
        <img src="${world.portrait(unit)}" alt="" draggable="false" /><b>${UNITS[unit].name}</b><span>${UNITS[unit].role}</span>${pips(battle.power('a', unit).stage)}</button>`;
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
      ghost = { figure: createFigure(wanted.unit), unit: wanted.unit };
      ghost.figure.makeGhost();
      ghost.figure.lean = LEAN;
      ghost.figure.root.scale.setScalar(sizeOf(wanted.unit));
      ghost.figure.root.rotation.y = battle.phase === 'setup' ? 0 : Math.PI;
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
        if (event.raised) {
          fx.puddle(figure.root.position, 0xc06aff, 1.6, 900, 0.6);
          fx.burst(figure.root.position.clone().setY(0.4), 0xc06aff, 12, 1.4);
        } else if (fighter.side === 'b' && battle.phase === 'fight') {
          fx.shockwave(figure.root.position, 0xff5a3c, 1);
          say(`Der Gegner setzt nach: ${UNITS[fighter.type].name}`);
        }
        fx.burst(figure.root.position.clone().setY(0.1), 0xa08a66, 7, 0.7);
        if (fighter.side === 'a') own.set(fighter.id, fighter.type);
        const size = scaleOf(fighter);
        void stage.tween(260, (t) => {
          const bounce = 1 + Math.sin(t * Math.PI) * 0.25;
          figure.root.scale.setScalar(size * (0.3 + 0.7 * t) * bounce);
        });
        break;
      }
      case 'attack': {
        const view = views.get(event.fighter);
        const type = battle.get(event.fighter)?.type;
        if (!view || !type) return;
        view.figure.attack();
        const strike = blow(view, views.get(event.target));
        // Der Treffer sitzt erst, wenn die Bewegung dort ankommt.
        void stage.wait(170).then(() => ATTACKS[type](strike));
        break;
      }
      case 'special':
        special(event.fighter, event.target, event.again);
        break;
      case 'splash': {
        const at = toWorld(event.x, event.y);
        void stage.wait(event.kind === 'poison' ? 330 : 230).then(() => {
          fx.shockwave(at, event.kind === 'poison' ? 0x9be84a : 0xff7a42, event.radius * FIELD, 420);
          if (event.kind === 'poison') fx.puddle(at, 0x7fd63a, event.radius * 2 * FIELD, 700, 0.35);
        });
        break;
      }
      case 'burrow': {
        const view = views.get(event.fighter);
        const fighter = battle.get(event.fighter);
        if (!view || !fighter) return;
        const from = toWorld(event.fromX, event.fromY);
        const to = toWorld(fighter.x, fighter.y);
        view.figure.root.position.copy(to);
        view.figure.emerge?.();
        for (const hole of [from, to]) fx.puddle(hole, 0x0c1216, 1.5, 1500, 0.95);
        fx.burst(from, 0x6fa8b8, 12, 1);
        // Eine Erdspur zeigt, wo er unten durchläuft.
        for (const share of [0.25, 0.5, 0.75]) {
          void stage.wait(share * 260).then(() => fx.burst(from.clone().lerp(to, share), 0x8a7a5a, 5, 0.6));
        }
        void stage.wait(290).then(() => {
          fx.burst(to, 0x6fa8b8, 16, 1.4);
          fx.shockwave(to, 0x6fc6d8, 1.1);
        });
        break;
      }
      case 'throw': {
        const view = views.get(event.fighter);
        if (!view) return;
        view.thrownFrom = toWorld(event.fromX, event.fromY);
        fx.burst(view.thrownFrom.clone().setY(0.3), 0xa08a66, 8, 1);
        void stage.wait(RULES.airSeconds * 1000).then(() => {
          const at = view.figure.root.position;
          fx.shockwave(at, 0xffd9a0, 1.1, 350);
          fx.burst(at.clone().setY(0.2), 0xa08a66, 12, 1.2);
        });
        break;
      }
      case 'survive': {
        const view = views.get(event.fighter);
        if (!view) return;
        label(view, 'Hält noch!');
        fx.burst(chest(view), 0xe8dcb0, 14, 1.4);
        break;
      }
      case 'heal': {
        const view = views.get(event.fighter);
        if (!view) return;
        fx.burst(chest(view), 0x7dffb0, 6, 0.9);
        float(view, `+${Math.round(event.amount)}`, 'number heal');
        break;
      }
      case 'hurt': {
        const view = views.get(event.fighter);
        if (!view) return;
        if (event.cause === 'bleed') {
          fx.burst(chest(view), 0xb0122a, 3, 0.6);
          return;
        }
        if (event.cause === 'poison') {
          fx.burst(chest(view), 0x9be84a, 1, 0.4);
          return;
        }
        if (event.cause === 'burn') {
          fx.burst(chest(view), 0xff7a2a, 3, 0.6);
          return;
        }
        const show = () => {
          view.figure.hit();
          number(view, Math.round(event.amount), event.cause === 'blast' || event.amount >= 25);
        };
        if (event.cause === 'blast') {
          blasted.add(event.fighter);
          void stage.wait(FUSE).then(show);
        } else show();
        break;
      }
      case 'death': {
        const lost = own.get(event.fighter);
        if (lost) {
          // Sofort speichern, damit auch Rückzug oder Neuladen niemanden zurückholt.
          fallen.push(lost);
          fell(save, lost, clockOf(save));
          storeSave(game.storage, save);
        }
        const view = views.get(event.fighter);
        if (!view) return;
        views.delete(event.fighter);
        view.bar.remove();
        view.marks.dispose();
        void fall(view.figure, blasted.has(event.fighter) ? FUSE : 0);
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

  function blow(from: View, to: View = from): Blow {
    const { position, rotation } = from.figure.root;
    return { fx, stage, from: position.clone(), to: to.figure.root.position.clone(), facing: rotation.y };
  }

  function special(id: number, targetId: number | null, again = false): void {
    const view = views.get(id);
    if (!view) return;
    const type = battle.get(id)?.type ?? 'blindgaenger'; // nur er ist nach seinem Special schon weg
    const { figure } = view;
    if (!again) {
      label(view, UNITS[type].special!.name);
      figure.special();
    }
    if (type === 'blindgaenger') {
      // Aus der Liste nehmen: Er fällt nicht um, er platzt.
      views.delete(id);
      view.bar.remove();
      view.marks.dispose();
      corpses.add(figure);
      void stage.wait(FUSE).then(() => {
        const { blastRadius = RULES.blastRadius } = battle.power(view.side, type).perks;
        void fx.explode(chest(view), blastRadius * FIELD);
        corpses.delete(figure);
        figure.dispose();
      });
    } else if (type !== 'rohrkriecher' && type !== 'schlurfer') {
      const strike = { ...blow(view, targetId === null ? undefined : views.get(targetId)), radius: battle.power(view.side, type).perks.eruptionRadius };
      void stage.wait(230).then(() => SPECIALS[type](strike));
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

  async function fall(figure: Figure, delay: number): Promise<void> {
    corpses.add(figure);
    if (delay) await stage.wait(delay);
    const seconds = figure.die();
    await stage.wait(seconds * 600);
    fx.burst(figure.middle().setY(0.15), 0x8a7a5a, 9, 0.9);
    await stage.wait(seconds * 400 + 250);
    const middle = figure.middle();
    let wisps = 0;
    await stage.tween(1100, (t) => {
      figure.dissolve(t);
      for (; wisps < t * 12; wisps++) fx.wisp(middle, figure.remains.color, figure.remains.rise);
    });
    corpses.delete(figure);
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
        ${won ? '<p>Der Gegner hat niemanden mehr auf dem Feld.</p>' : ''}
        ${won ? '' : '<p>Tipp: Starke Zombies nach vorne, Schützen dahinter. Setz nach, bevor dein letzter Zombie fällt.</p>'}
        ${fallenNote(fallen)}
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
