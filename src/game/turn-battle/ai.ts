import { applyAction, legalActions, RULES, type Action, type BattleState, type Side } from './engine';

/** Wie gut steht `side` da? Leben und lebende Zombies zählen, Gift zählt schon voraus. */
function score(state: BattleState, side: Side): number {
  if (state.winner) return state.winner === 'draw' ? 0 : state.winner === side ? 1000 : -1000;
  let total = 0;
  for (const f of state.fighters) {
    if (f.hp <= 0) continue;
    const poison = Math.min(f.hp, (RULES.poisonDamage * f.poison * (f.poison + 1)) / 2);
    const value =
      20 + f.hp - poison * 0.8 + f.charge * 2.5 - (f.marked ? 5 : 0) + (f.guarding ? 7 : 0);
    total += f.side === side ? value : -value;
  }
  return total;
}

/** Rechnet jeden Zug samt bester Antwort durch und nimmt den besten. */
export function chooseAction(state: BattleState, random: () => number = Math.random): Action {
  const side = state.turn;
  let best: Action | undefined;
  let bestValue = -Infinity;
  for (const action of legalActions(state)) {
    // Kleiner Zufall, damit der Gegner nicht jedes Mal gleich spielt.
    const value = lookAhead(applyAction(state, action).state, side, 1) + random() * 2;
    if (value > bestValue) {
      best = action;
      bestValue = value;
    }
  }
  if (!best) throw new Error('Kein Zug möglich');
  return best;
}

function lookAhead(state: BattleState, side: Side, depth: number): number {
  if (depth === 0 || state.winner) return score(state, side);
  const values = legalActions(state).map((action) =>
    lookAhead(applyAction(state, action).state, side, depth - 1),
  );
  return state.turn === side ? Math.max(...values) : Math.min(...values);
}
