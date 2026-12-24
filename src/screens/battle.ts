import { figureOf } from '../art/figures';
import { cemeteryScene } from '../art/scene';
import { chooseAction } from '../game/turn-battle/ai';
import {
  applyAction,
  createBattle,
  getFighter,
  legalActions,
  readyFighters,
  RULES,
  type Action,
  type Fighter,
  type Side,
  type Step,
} from '../game/turn-battle/engine';
import { describeMove, UNITS, type Move } from '../game/units';
import type { ScreenName } from '../main';
import { session } from '../session';
import { html } from './html';
import { rulesDialog } from './rules-dialog';
import type { Screen } from './screen-manager';

type Kind = Action['kind'];
const KINDS: Kind[] = ['basic', 'special', 'swap'];
const PLAYER: Side = 'a';

const nameOf = (fighter: Fighter) => UNITS[fighter.unit].name;
const chargePips = (filled: number, total: number) =>
  Array.from({ length: total }, (_, i) => `<i class="${i < filled ? 'on' : ''}"></i>`).join('');

let fast = false; // bleibt über mehrere Kämpfe hinweg eingestellt

export const battleScreen: Screen<ScreenName> = (go) => {
  const { playerDeck, enemyDeck } = session;
  let state = createBattle(playerDeck, enemyDeck, Math.random() < 0.5 ? 'a' : 'b');
  let selected: string | null = null;
  let kind: Kind | null = null;
  let busy = true;
  let closed = false;

  const root = html(`
    <section class="battle" data-phase="busy">
      <header class="battle-top">
        <button class="small" type="button" data-leave>Aufgeben</button>
        <p class="round"></p>
        <p class="message" role="status"></p>
        <button class="small" type="button" data-speed aria-pressed="${fast}">Tempo x2</button>
        <button class="small" type="button" data-rules>Regeln</button>
      </header>
      <div class="stage">${cemeteryScene}<div class="fighters"></div></div>
      <footer class="actions">
        <div class="active"></div>
        ${KINDS.map((k) => `<button class="action" type="button" data-kind="${k}"></button>`).join('')}
      </footer>
      <div class="result" hidden></div>
      <div class="rotate"><p>Dreh dein Handy quer, dann geht der Kampf los.</p></div>
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const rules = rulesDialog(playerDeck, enemyDeck);
  root.append(rules);

  const views = new Map<string, HTMLElement>();
  for (const fighter of state.fighters) {
    const view = html(`
      <button class="fighter side-${fighter.side}" type="button" data-fighter="${fighter.key}">
        <span class="body"><span class="idle">${figureOf(fighter.unit)}</span></span>
        <span class="plate">
          <span class="states"></span>
          <span class="name">${nameOf(fighter)}</span>
          <span class="hp"><span></span><b></b></span>
          <span class="pips"></span>
        </span>
        <span class="preview"></span>
      </button>`);
    view.style.setProperty('--lane', String(fighter.lane));
    view.addEventListener('click', () => clickFighter(fighter.key));
    views.set(fighter.key, view);
    find('.fighters').append(view);
  }

  find('[data-leave]').addEventListener('click', () => leave('teamSelect'));
  find('[data-rules]').addEventListener('click', () => rules.showModal());
  find('[data-speed]').addEventListener('click', (event) => {
    fast = !fast;
    (event.currentTarget as HTMLElement).setAttribute('aria-pressed', String(fast));
  });
  for (const k of KINDS) {
    find(`[data-kind="${k}"]`).addEventListener('click', () => chooseKind(k));
  }

  render();
  void begin();
  return root;

  // --- Ablauf ---

  async function begin(): Promise<void> {
    say(state.turn === PLAYER ? 'Du fängst an.' : 'Der Gegner fängt an.');
    await wait(900);
    await nextTurn();
  }

  async function nextTurn(): Promise<void> {
    if (closed) return;
    if (state.winner) return showResult();
    if (state.turn !== PLAYER) {
      say('Der Gegner überlegt …');
      await wait(650);
      if (!closed) await perform(chooseAction(state));
      return;
    }
    busy = false;
    select(readyFighters(state, PLAYER)[0].key);
  }

  async function perform(action: Action): Promise<void> {
    busy = true;
    const result = applyAction(state, action);
    for (const step of result.steps) {
      state = step.state;
      render();
      await play(step);
      if (closed) return;
    }
    state = result.state;
    render();
    await nextTurn();
  }

  function leave(name: ScreenName): void {
    closed = true;
    go(name);
  }

  // --- Eingabe ---

  function actionsFor(key: string, k: Kind): Action[] {
    return legalActions(state).filter((a) => a.actor === key && a.kind === k);
  }

  function select(key: string): void {
    selected = key;
    kind = KINDS.find((k) => k !== 'swap' && actionsFor(key, k).length > 0) ?? null;
    prompt();
  }

  function chooseKind(k: Kind): void {
    if (busy || !selected) return;
    const actions = actionsFor(selected, k);
    if (!actions.length) return;
    const needsTarget = k !== 'swap' && moveOf(selected, k).target !== 'self';
    if (!needsTarget) return void perform(actions[0]);
    kind = k;
    prompt();
  }

  function clickFighter(key: string): void {
    if (busy) return;
    const fighter = getFighter(state, key);
    if (fighter.side === PLAYER) {
      if (fighter.hp > 0 && !fighter.acted) select(key);
      return;
    }
    const action = selected && kind && actionsFor(selected, kind).find((a) => a.kind !== 'swap' && a.target === key);
    if (action) void perform(action);
  }

  function prompt(): void {
    render();
    const name = nameOf(getFighter(state, selected!));
    say(
      kind
        ? `${name} ist bereit: Wähle ein Ziel oder einen anderen Zombie.`
        : `${name} steht hinten und muss erst nach vorne.`,
    );
  }

  // --- Anzeige ---

  function moveOf(key: string, k: 'basic' | 'special'): Move {
    return UNITS[getFighter(state, key).unit][k];
  }

  function say(text: string): void {
    find('.message').textContent = text;
  }

  function render(): void {
    root.dataset.phase = state.winner ? 'over' : busy ? 'busy' : 'player';
    const left = RULES.sunriseRound - state.round;
    find('.round').textContent =
      `Runde ${state.round}` + (left <= 0 ? ' · Die Sonne brennt!' : left <= 2 ? ' · Bald geht die Sonne auf' : '');
    find('.stage').classList.toggle('sunrise', left <= 0);

    const targets = new Map<string, string>();
    if (!busy && selected && kind) {
      for (const action of actionsFor(selected, kind)) {
        if (action.kind !== 'swap') targets.set(action.target, previewText(action));
      }
    }

    for (const fighter of state.fighters) {
      const view = views.get(fighter.key)!;
      const { hp: maxHp } = UNITS[fighter.unit];
      const dead = fighter.hp <= 0;
      const target = targets.get(fighter.key);
      view.dataset.row = fighter.row;
      view.classList.toggle('dead', dead);
      view.classList.toggle('acted', fighter.acted && !dead);
      view.classList.toggle('ready', !busy && fighter.side === PLAYER && !fighter.acted && !dead);
      view.classList.toggle('selected', !busy && fighter.key === selected);
      view.classList.toggle('target', target !== undefined);
      view.classList.toggle('guarding', fighter.guarding);
      const states = [
        fighter.poison ? `<i class="poison">Gift ${fighter.poison}</i>` : '',
        fighter.marked ? '<i class="marked">Markiert</i>' : '',
        fighter.guarding ? '<i class="guard">Schützt</i>' : '',
      ].join('');
      view.querySelector('.states')!.innerHTML = states;
      view.querySelector('.pips')!.innerHTML = chargePips(fighter.charge, RULES.maxCharge);
      view.querySelector<HTMLElement>('.hp span')!.style.width = `${(fighter.hp / maxHp) * 100}%`;
      view.querySelector('.hp b')!.textContent = String(fighter.hp);
      view.querySelector('.preview')!.textContent = target ?? '';
      view.setAttribute(
        'aria-label',
        `${nameOf(fighter)}, ${fighter.side === PLAYER ? 'dein Zombie' : 'Gegner'}, ` +
          `${dead ? 'besiegt' : `${fighter.hp} von ${maxHp} Leben, ${fighter.charge} Ladungen`}`,
      );
      view.setAttribute('aria-disabled', String(dead || busy));
    }
    renderActions();
  }

  function renderActions(): void {
    const fighter = !busy && selected ? getFighter(state, selected) : null;
    find('.actions').classList.toggle('waiting', !fighter);
    find('.active').innerHTML = fighter
      ? `<b>${nameOf(fighter)}</b><span>${UNITS[fighter.unit].role}</span>
         <span class="pips" aria-label="${fighter.charge} Ladungen">${chargePips(fighter.charge, RULES.maxCharge)}</span>`
      : '<span>Gleich bist du dran</span>';
    for (const k of KINDS) {
      const button = find<HTMLButtonElement>(`[data-kind="${k}"]`);
      button.disabled = !fighter || !actionsFor(fighter.key, k).length;
      button.classList.toggle('chosen', !!fighter && kind === k);
      if (!fighter) {
        button.innerHTML = '';
      } else if (k === 'swap') {
        const front = fighter.row === 'front';
        button.innerHTML = `<b>${front ? 'Nach hinten' : 'Nach vorne'}</b><span>${
          front ? 'In Deckung gehen, bringt keine Ladung' : 'In die erste Reihe, bringt keine Ladung'
        }</span>`;
      } else {
        const move = UNITS[fighter.unit][k];
        const missing = move.cost - fighter.charge;
        const note =
          missing > 0
            ? `Noch ${missing} ${missing === 1 ? 'Ladung' : 'Ladungen'}: `
            : move.target === 'melee' && fighter.row === 'back'
              ? 'Geht nur von vorne: '
              : '';
        button.innerHTML = `<b>${move.name}${
          move.cost ? `<span class="pips">${chargePips(fighter.charge, move.cost)}</span>` : ''
        }</b><span>${note}${describeMove(move)}${move.cost ? '' : ', +1 Ladung'}</span>`;
      }
    }
  }

  /** Rechnet den Zug probeweise durch, damit die Vorschau immer stimmt. */
  function previewText(action: Action & { target: string }): string {
    const events = applyAction(state, action).steps.map((step) => step.event);
    const intercept = events.find((e) => e.type === 'intercept');
    const hitKey = intercept?.type === 'intercept' ? intercept.fighter : action.target;
    const hit = events.find((e) => e.type === 'damage' && e.cause === 'attack' && e.fighter === hitKey);
    const amount = hit?.type === 'damage' ? hit.amount : 0;
    if (intercept) return `${nameOf(getFighter(state, hitKey))} fängt ab: −${amount}`;
    return amount >= getFighter(state, hitKey).hp ? `−${amount} besiegt` : `−${amount}`;
  }

  function showResult(): void {
    render();
    const won = state.winner === PLAYER;
    const title = state.winner === 'draw' ? 'Unentschieden' : won ? 'Sieg!' : 'Niederlage';
    say(title);
    const result = find('.result');
    result.innerHTML = `
      <div>
        <h2>${title}</h2>
        <p>${
          state.winner === 'draw'
            ? 'Am Ende stand niemand mehr.'
            : won
              ? `${playerDeck.name} überlebt nach ${state.round} Runden.`
              : `Tipp für die Kombo „${playerDeck.combo.name}“: ${playerDeck.combo.steps[0]} ${playerDeck.combo.steps[1]}`
        }</p>
        <button class="play" type="button" data-again>Nochmal</button>
        <button class="small" type="button" data-change>Andere Bande</button>
      </div>`;
    result.hidden = false;
    find('[data-again]').addEventListener('click', () => leave('battle'));
    find('[data-change]').addEventListener('click', () => leave('teamSelect'));
    find('[data-again]').focus();
  }

  // --- Animation ---

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, fast ? ms / 2 : ms));
  }

  function animate(element: Element, frames: Keyframe[], duration: number): Promise<unknown> {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) return wait(duration / 2);
    // Läuft der Tab im Hintergrund, darf der Kampf nicht an einer Animation hängen bleiben.
    const animation = element.animate(frames, {
      duration: fast ? duration / 2 : duration,
      easing: 'ease-in-out',
    });
    return Promise.race([animation.finished.catch(() => {}), wait(duration + 200)]);
  }

  function bodyOf(key: string): Element {
    return views.get(key)!.querySelector('.body')!;
  }

  function middleOf(key: string) {
    const box = bodyOf(key).getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width };
  }

  async function play({ event, state: now }: Step): Promise<void> {
    switch (event.type) {
      case 'move': {
        const actor = getFighter(now, event.actor);
        const move = UNITS[actor.unit][event.kind];
        const target = getFighter(now, event.targets[0]);
        say(`${nameOf(actor)}: ${move.name}` + (target === actor ? '' : ` auf ${nameOf(target)}`));
        const lead = actor.side === 'a' ? 1 : -1;
        if (move.target === 'self') {
          await animate(bodyOf(actor.key), [{}, { transform: 'scale(1.2, 1.1)' }, {}], 500);
        } else if (move.target === 'any') {
          await animate(bodyOf(actor.key), [{}, { transform: `translateX(${-lead * 12}%) rotate(${-lead * 6}deg)` }, {}], 350);
          await shoot(actor.key, target.key);
        } else {
          const from = middleOf(actor.key);
          const to = middleOf(target.key);
          const stop = to.x - from.x - lead * from.width * 0.6;
          const there = `translate(${stop}px, ${to.y - from.y}px)`;
          await animate(
            bodyOf(actor.key),
            [{}, { transform: `translateX(${-lead * 10}%)`, offset: 0.25 }, { transform: there, offset: 0.6 }, { transform: there, offset: 0.7 }, {}],
            750,
          );
          if (move.target === 'row') find('.stage').animate([{ filter: 'brightness(2.2)' }, {}], 400);
        }
        break;
      }
      case 'swap':
        say(`${nameOf(getFighter(now, event.actor))} geht nach ${event.row === 'front' ? 'vorne' : 'hinten'}.`);
        await wait(500);
        break;
      case 'intercept':
        say(`${nameOf(getFighter(now, event.fighter))} fängt den Angriff ab!`);
        await animate(bodyOf(event.fighter), [{}, { transform: 'scale(1.15)' }, {}], 350);
        break;
      case 'damage': {
        if (event.cause === 'poison') say('Das Gift wirkt.');
        if (event.cause === 'sun') say('Die Sonne verbrennt alle!');
        const number = html(`<span class="number ${event.cause}">−${event.amount}</span>`);
        views.get(event.fighter)!.append(number);
        setTimeout(() => number.remove(), 1000);
        await animate(
          bodyOf(event.fighter),
          [{}, { transform: 'translateX(-6%)', filter: 'brightness(2.5)' }, { transform: 'translateX(5%)' }, {}],
          350,
        );
        break;
      }
      case 'death':
        say(`${nameOf(getFighter(now, event.fighter))} ist besiegt.`);
        await wait(550);
        break;
      case 'round':
        say(`Runde ${event.round}`);
        await wait(600);
        break;
      case 'end':
        await wait(500);
    }
  }

  async function shoot(fromKey: string, toKey: string): Promise<void> {
    const stage = find('.stage').getBoundingClientRect();
    const from = middleOf(fromKey);
    const to = middleOf(toKey);
    const shot = html(`<span class="shot" data-unit="${getFighter(state, fromKey).unit}"></span>`);
    shot.style.left = `${from.x - stage.left}px`;
    shot.style.top = `${from.y - stage.top}px`;
    find('.stage').append(shot);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    await animate(
      shot,
      [{}, { transform: `translate(${dx / 2}px, ${dy / 2 - 40}px)` }, { transform: `translate(${dx}px, ${dy}px)` }],
      320,
    );
    shot.remove();
  }
};
