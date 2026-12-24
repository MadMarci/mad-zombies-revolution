import { expect, test } from 'vitest';
import { DECKS } from '../decks';
import { UNITS } from '../units';
import { chooseAction } from './ai';
import { applyAction, createBattle, getFighter, legalActions, RULES, type BattleState } from './engine';

// a0 Siffer (hinten), a1 Schlammwanst, a2 Rohrkriecher | b0 Grabenbrecher, b1 Knochenschütze (hinten), b2 Blindgänger
const battle = () => createBattle(DECKS[0], DECKS[1]);
const HP = {
  siffer: UNITS.siffer.hp,
  tank: UNITS.schlammwanst.hp,
  kriecher: UNITS.rohrkriecher.hp,
  brecher: UNITS.grabenbrecher.hp,
  schuetze: UNITS.knochenschuetze.hp,
};
const targetsOf = (state: BattleState, actor: string, kind: 'basic' | 'special') =>
  legalActions(state).flatMap((a) => (a.kind === kind && a.actor === actor ? [a.target] : []));

test('die Seiten wechseln sich ab, jeder Zombie ist einmal pro Runde dran', () => {
  let state = battle();
  const order: string[] = [];
  while (state.round === 1) {
    const action = legalActions(state).find((a) => a.kind === 'swap')!;
    order.push(action.actor);
    state = applyAction(state, action).state;
  }
  expect(order).toEqual(['a0', 'b0', 'a1', 'b1', 'a2', 'b2']);
  expect(state.turn).toBe('b'); // wer Zweiter war, beginnt die nächste Runde
});

test('hat eine Seite niemanden mehr übrig, macht die andere ihre Züge fertig', () => {
  const state = battle();
  getFighter(state, 'b1').hp = 0;
  getFighter(state, 'b2').hp = 0;
  const one = applyAction(state, { kind: 'swap', actor: 'a0' }).state;
  const two = applyAction(one, { kind: 'swap', actor: 'b0' }).state;
  const three = applyAction(two, { kind: 'swap', actor: 'a1' }).state;
  expect([two.turn, three.turn, three.round]).toEqual(['a', 'a', 1]);
});

test('Nahkampf trifft nur vorne, bis dort niemand mehr steht, und geht nur von vorne', () => {
  const state = battle();
  expect(targetsOf(state, 'a2', 'basic')).toEqual(['b0', 'b2']);
  expect(targetsOf(state, 'a0', 'basic')).toEqual(['b0', 'b1', 'b2']);
  getFighter(state, 'b0').row = 'back';
  getFighter(state, 'b2').hp = 0;
  expect(targetsOf(state, 'a2', 'basic')).toEqual(['b0', 'b1']);
  getFighter(state, 'a2').row = 'back';
  expect(targetsOf(state, 'a2', 'basic')).toEqual([]);
});

test('Basisangriff lädt auf, Special kostet Ladungen', () => {
  const state = battle();
  expect(targetsOf(state, 'a0', 'special')).toEqual([]);
  expect(() => applyAction(state, { kind: 'special', actor: 'a0', target: 'b0' })).toThrow();
  const after = applyAction(state, { kind: 'basic', actor: 'a0', target: 'b0' }).state;
  expect(getFighter(after, 'a0').charge).toBe(1);
  expect(getFighter(state, 'a0').charge).toBe(0); // alter Zustand bleibt unberührt

  getFighter(state, 'a0').charge = 3;
  const special = applyAction(state, { kind: 'special', actor: 'a0', target: 'b1' }).state;
  expect(getFighter(special, 'a0').charge).toBe(1);
  expect(getFighter(special, 'b1').poison).toBe(3);
});

test('Gift schadet am Rundenende und wird weniger', () => {
  const state = battle();
  getFighter(state, 'b0').poison = 3;
  for (const f of state.fighters) f.acted = f.key !== 'a0';
  const after = applyAction(state, { kind: 'swap', actor: 'a0' }).state;
  expect(getFighter(after, 'b0')).toMatchObject({ hp: HP.brecher - 3 * RULES.poisonDamage, poison: 2 });
  expect(after.round).toBe(2);
});

test('Giftfalle: Rohrkriecher trifft vergiftete Ziele härter', () => {
  const state = battle();
  getFighter(state, 'a2').charge = 2;
  getFighter(state, 'b0').poison = 3;
  const after = applyAction(state, { kind: 'special', actor: 'a2', target: 'b0' }).state;
  expect(getFighter(after, 'b0').hp).toBe(HP.brecher - 24);
});

test('Feuerbefehl: Markierung verstärkt genau einen Treffer', () => {
  const state = battle();
  state.turn = 'b';
  getFighter(state, 'b0').charge = 2;
  getFighter(state, 'a1').marked = true;
  const after = applyAction(state, { kind: 'special', actor: 'b0', target: 'a1' }).state;
  expect(getFighter(after, 'a1')).toMatchObject({ hp: HP.tank - 27, marked: false });
});

test('Breitmachen fängt Einzelangriffe ab und endet mit dem nächsten eigenen Zug', () => {
  const state = battle();
  getFighter(state, 'a1').charge = 2;
  const guarded = applyAction(state, { kind: 'special', actor: 'a1', target: 'a1' }).state;
  const hit = applyAction(guarded, { kind: 'basic', actor: 'b1', target: 'a0' });
  expect(hit.steps.some((s) => s.event.type === 'intercept')).toBe(true);
  expect(getFighter(hit.state, 'a0').hp).toBe(HP.siffer);
  expect(getFighter(hit.state, 'a1').hp).toBe(HP.tank - 4);

  getFighter(hit.state, 'a1').acted = false;
  const over = applyAction(hit.state, { kind: 'swap', actor: 'a1' }).state;
  expect(getFighter(over, 'a1').guarding).toBe(false);
});

test('Zündung trifft die ganze Reihe trotz Breitmachen und opfert den Blindgänger', () => {
  const state = battle();
  state.turn = 'b';
  getFighter(state, 'b2').charge = 3;
  getFighter(state, 'a1').guarding = true;
  const after = applyAction(state, { kind: 'special', actor: 'b2', target: 'a2' }).state;
  expect(after.fighters.map((f) => f.hp)).toEqual([
    HP.siffer,
    HP.tank - 9,
    HP.kriecher - 18,
    HP.brecher,
    HP.schuetze,
    0,
  ]);
});

test('der letzte Treffer beendet den Kampf, beidseitiges Ende ist unentschieden', () => {
  const state = battle();
  for (const key of ['a0', 'a1', 'b0', 'b1']) getFighter(state, key).hp = 0;
  getFighter(state, 'a2').hp = getFighter(state, 'b2').hp = 5;
  const win = applyAction(state, { kind: 'basic', actor: 'a2', target: 'b2' });
  expect(win.state.winner).toBe('a');
  expect(win.steps.at(-1)!.event).toEqual({ type: 'end', winner: 'a' });
  expect(legalActions(win.state)).toEqual([]);

  state.turn = 'b';
  getFighter(state, 'b2').charge = 3;
  expect(applyAction(state, { kind: 'special', actor: 'b2', target: 'a2' }).state.winner).toBe('draw');
});

test('auch wer nur ausweicht, erlebt durch den Sonnenaufgang ein Ende', () => {
  let state = battle();
  while (!state.winner) {
    expect(state.round).toBeLessThan(20);
    state = applyAction(state, legalActions(state).find((a) => a.kind === 'swap')!).state;
  }
  expect(state.round).toBeGreaterThanOrEqual(RULES.sunriseRound);
});

test('der Computer nimmt einen sicheren Sieg mit', () => {
  const state = battle();
  state.turn = 'b';
  for (const key of ['a0', 'a2']) getFighter(state, key).hp = 0;
  getFighter(state, 'a1').hp = 7;
  expect(applyAction(state, chooseAction(state, () => 0)).state.winner).toBe('b');
});
