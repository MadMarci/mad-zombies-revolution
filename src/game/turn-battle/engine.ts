import type { Deck } from '../decks';
import { UNITS, type Move, type Row, type UnitId } from '../units';

/** Spielmodus 1: rundenbasiert, abwechselnd ein Zombie pro Seite. Ohne Zufall und ohne Seitenzugriff. */

export type Side = 'a' | 'b';

export const RULES = {
  maxCharge: 4,
  poisonDamage: 2,
  maxPoison: 6,
  markFactor: 1.5,
  guardFactor: 0.5,
  /** Ab dieser Runde verbrennt die Sonne alle, jede Runde stärker. So endet jeder Kampf. */
  sunriseRound: 9,
  sunDamage: 4,
};

export interface Fighter {
  key: string;
  side: Side;
  unit: UnitId;
  /** Fester Platz von oben (0) nach unten (2). Hat keine Wirkung auf die Regeln. */
  lane: number;
  row: Row;
  hp: number;
  charge: number;
  poison: number;
  marked: boolean;
  guarding: boolean;
  acted: boolean;
}

export interface BattleState {
  round: number;
  starter: Side;
  turn: Side;
  winner: Side | 'draw' | null;
  fighters: Fighter[];
}

export type Action =
  | { kind: 'basic' | 'special'; actor: string; target: string }
  | { kind: 'swap'; actor: string };

export type BattleEvent =
  | { type: 'move'; actor: string; kind: 'basic' | 'special'; targets: string[] }
  | { type: 'swap'; actor: string; row: Row }
  | { type: 'intercept'; fighter: string; protects: string }
  | { type: 'damage'; fighter: string; amount: number; cause: 'attack' | 'poison' | 'sun' }
  | { type: 'death'; fighter: string }
  | { type: 'round'; round: number }
  | { type: 'end'; winner: Side | 'draw' };

/** Ein Ereignis samt Zustand direkt danach. Die Anzeige spielt diese Schritte nacheinander ab. */
export interface Step {
  event: BattleEvent;
  state: BattleState;
}

export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a');

const alive = (state: BattleState, side: Side) =>
  state.fighters.filter((f) => f.side === side && f.hp > 0);

export const readyFighters = (state: BattleState, side: Side) =>
  alive(state, side).filter((f) => !f.acted);

export function getFighter(state: BattleState, key: string): Fighter {
  const fighter = state.fighters.find((f) => f.key === key);
  if (!fighter) throw new Error(`Unbekannter Zombie: ${key}`);
  return fighter;
}

export function createBattle(a: Deck, b: Deck, starter: Side = 'a'): BattleState {
  const line = (deck: Deck, side: Side): Fighter[] =>
    deck.units.map((unit, lane) => ({
      key: `${side}${lane}`,
      side,
      unit,
      lane,
      row: UNITS[unit].homeRow,
      hp: UNITS[unit].hp,
      charge: 0,
      poison: 0,
      marked: false,
      guarding: false,
      acted: false,
    }));
  return {
    round: 1,
    starter,
    turn: starter,
    winner: null,
    fighters: [...line(a, 'a'), ...line(b, 'b')],
  };
}

function validTargets(state: BattleState, actor: Fighter, move: Move): Fighter[] {
  if (move.target === 'self') return [actor];
  const enemies = alive(state, otherSide(actor.side));
  if (move.target !== 'melee') return enemies;
  if (actor.row !== 'front') return [];
  const front = enemies.filter((f) => f.row === 'front');
  return front.length ? front : enemies;
}

/** Alle erlaubten Züge der Seite, die gerade dran ist. */
export function legalActions(state: BattleState): Action[] {
  if (state.winner) return [];
  return readyFighters(state, state.turn).flatMap((actor) => {
    const actions: Action[] = [];
    for (const kind of ['basic', 'special'] as const) {
      const move = UNITS[actor.unit][kind];
      if (actor.charge < move.cost) continue;
      for (const target of validTargets(state, actor, move)) {
        actions.push({ kind, actor: actor.key, target: target.key });
      }
    }
    actions.push({ kind: 'swap', actor: actor.key });
    return actions;
  });
}

const sameAction = (x: Action, y: Action) =>
  x.kind === y.kind &&
  x.actor === y.actor &&
  (x.kind === 'swap' || y.kind === 'swap' || x.target === y.target);

/** Führt einen Zug aus. Der übergebene Zustand bleibt unverändert. */
export function applyAction(before: BattleState, action: Action): { state: BattleState; steps: Step[] } {
  if (!legalActions(before).some((legal) => sameAction(legal, action))) {
    throw new Error(`Zug nicht erlaubt: ${JSON.stringify(action)}`);
  }
  const state = structuredClone(before);
  const steps: Step[] = [];
  const emit = (event: BattleEvent) => void steps.push({ event, state: structuredClone(state) });

  const hurt = (fighter: Fighter, amount: number, cause: 'attack' | 'poison' | 'sun') => {
    fighter.hp = Math.max(0, fighter.hp - amount);
    emit({ type: 'damage', fighter: fighter.key, amount, cause });
    if (fighter.hp === 0) kill(fighter);
  };
  const kill = (fighter: Fighter) => {
    Object.assign(fighter, { hp: 0, charge: 0, poison: 0, marked: false, guarding: false });
    emit({ type: 'death', fighter: fighter.key });
  };

  const actor = getFighter(state, action.actor);
  actor.acted = true;
  actor.guarding = false;

  if (action.kind === 'swap') {
    actor.row = actor.row === 'front' ? 'back' : 'front';
    emit({ type: 'swap', actor: actor.key, row: actor.row });
  } else {
    const move = UNITS[actor.unit][action.kind];
    actor.charge = Math.min(RULES.maxCharge, actor.charge - move.cost + (move.cost === 0 ? 1 : 0));

    const chosen = getFighter(state, action.target);
    const targets =
      move.target === 'row'
        ? alive(state, chosen.side).filter((f) => f.row === chosen.row)
        : [chosen];
    if (move.guards) actor.guarding = true;
    emit({ type: 'move', actor: actor.key, kind: action.kind, targets: targets.map((f) => f.key) });

    if (move.target !== 'self') {
      for (const aimed of targets) {
        let target = aimed;
        const guard = alive(state, aimed.side).find((f) => f.guarding);
        if (guard && guard !== aimed && move.target !== 'row') {
          target = guard;
          emit({ type: 'intercept', fighter: guard.key, protects: aimed.key });
        }
        const base = (move.damage ?? 0) + (move.damagePerPoison ?? 0) * target.poison;
        const factor =
          (target.marked ? RULES.markFactor : 1) * (target.guarding ? RULES.guardFactor : 1);
        // Zustände zuerst setzen: So zeigt schon der Treffer den richtigen Stand.
        target.marked = !!move.marks;
        target.poison = Math.min(RULES.maxPoison, target.poison + (move.poison ?? 0));
        hurt(target, Math.round(base * factor), 'attack');
      }
      if (move.sacrifice) kill(actor);
    }
  }

  if (!finished()) nextTurn();
  return { state, steps };

  function finished(): boolean {
    const a = alive(state, 'a').length;
    const b = alive(state, 'b').length;
    if (a && b) return false;
    state.winner = a ? 'a' : b ? 'b' : 'draw';
    emit({ type: 'end', winner: state.winner });
    return true;
  }

  function nextTurn(): void {
    const other = otherSide(state.turn);
    if (readyFighters(state, other).length) state.turn = other;
    else if (!readyFighters(state, state.turn).length) endRound();
  }

  function endRound(): void {
    for (const fighter of state.fighters) {
      if (fighter.hp > 0 && fighter.poison > 0) {
        const amount = fighter.poison * RULES.poisonDamage;
        fighter.poison -= 1;
        hurt(fighter, amount, 'poison');
      }
    }
    const sun = sunDamage(state.round);
    if (sun) {
      for (const fighter of state.fighters) if (fighter.hp > 0) hurt(fighter, sun, 'sun');
    }
    if (finished()) return;
    for (const fighter of state.fighters) fighter.acted = false;
    state.round += 1;
    state.starter = otherSide(state.starter);
    state.turn = state.starter;
    emit({ type: 'round', round: state.round });
  }
}

/** Sonnenschaden am Ende einer Runde. */
export const sunDamage = (round: number) =>
  Math.max(0, round - RULES.sunriseRound + 1) * RULES.sunDamage;
