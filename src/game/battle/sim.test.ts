import { expect, test } from 'vitest';
import { buildArmy, setCopies } from '../deck';
import type { UnitId } from '../units';
import { Opponent, suggestCell } from './opponent';
import { Battle, HAND_SIZE, RULES, STEP, type Fighter } from './sim';

const battle = (a: UnitId[] = buildArmy({}), b: UnitId[] = buildArmy({})) =>
  new Battle({ units: a }, { units: b });
const run = (sim: Battle, seconds: number) => {
  for (let t = 0; t < seconds; t += STEP) sim.step();
};
/** Stellt genau diese Zombies auf und beginnt. */
function duel(a: [UnitId, number, number][], b: [UnitId, number, number][]): Battle {
  const sim = battle(a.map(([id]) => id), b.map(([id]) => id));
  for (const [side, list] of [['a', a], ['b', b]] as const) {
    for (const [id, col, row] of list) {
      expect(sim.place(side, sim.sides[side].hand.indexOf(id), { col, row })).toBe(true);
    }
  }
  sim.start();
  return sim;
}
const of = (sim: Battle, side: 'a' | 'b', type: UnitId) =>
  sim.fighters.find((f) => f.side === side && f.type === type) as Fighter;

test('5 Karten sind sofort da, die übrigen 15 warten', () => {
  const sim = battle();
  expect(sim.sides.a.hand).toHaveLength(HAND_SIZE);
  expect(sim.sides.a.pile).toHaveLength(15);
});

test('gesetzt wird nur auf freie Felder der eigenen 5 × 4 Hälfte', () => {
  const sim = battle();
  expect(sim.place('a', 0, { col: 4, row: 3 })).toBe(true);
  for (const cell of [{ col: 4, row: 3 }, { col: 5, row: 0 }, { col: 0, row: 4 }, { col: -1, row: 0 }]) {
    expect(sim.place('a', 0, cell)).toBe(false);
  }
  expect(sim.sides.a.hand).toHaveLength(4);
});

test('Nachschub kommt erst im Kampf, auf Abklingzeit und höchstens bis 5', () => {
  const sim = battle();
  sim.place('a', 0, { col: 0, row: 3 });
  sim.place('b', 0, { col: 4, row: 3 });
  run(sim, 5);
  expect(sim.sides.a.hand).toHaveLength(4);
  sim.start();
  run(sim, 2.8);
  expect(sim.sides.a.hand).toHaveLength(4);
  run(sim, 0.4);
  expect(sim.sides.a.hand).toHaveLength(5);
  run(sim, 4);
  expect([sim.sides.a.hand.length, sim.sides.a.pile.length]).toEqual([5, 14]);
});

test('beim Aufstellen lässt sich ein Zombie zurücknehmen, im Kampf nicht mehr', () => {
  const sim = battle();
  const cell = { col: 1, row: 1 };
  sim.place('a', 0, cell);
  expect(sim.takeBack('a', cell)).toBe(true);
  expect([sim.sides.a.hand.length, sim.fighters.length]).toEqual([5, 0]);
  sim.place('a', 0, cell);
  sim.start();
  expect(sim.takeBack('a', cell)).toBe(false);
});

test('nach der Aufstellzeit beginnt der Kampf von selbst', () => {
  const sim = battle();
  run(sim, RULES.setupSeconds + 0.1);
  expect(sim.phase).toBe('fight');
});

test('wer niemanden mehr auf dem Feld hat, verliert sofort, auch mit Karten auf der Hand', () => {
  const sim = battle();
  sim.place('a', 0, { col: 4, row: 3 });
  sim.place('b', 0, { col: 0, row: 3 });
  sim.start();
  run(sim, 1);
  expect(sim.phase).toBe('fight');
  of(sim, 'a', 'schlurfer').hp = 0;
  sim.step();
  expect(sim.sides.a.hand.length).toBeGreaterThan(0);
  expect([sim.phase, sim.winner]).toEqual(['over', 'b']);
});

test('wer beim Aufstellen niemanden setzt, schickt seine erste Karte', () => {
  const sim = battle();
  run(sim, RULES.setupSeconds + 1);
  expect(sim.phase).toBe('fight');
  expect([sim.standing('a'), sim.standing('b')]).toEqual([1, 1]);
});

test('sind beide Felder leer, gewinnt, wer mehr Zombies übrig hat', () => {
  const winner = (a: number, b: number) => {
    const sim = battle(Array(a).fill('schlurfer'), Array(b).fill('schlurfer'));
    sim.start(); // schickt auf beiden Seiten je einen los
    for (const fighter of sim.fighters) fighter.hp = 0;
    sim.step();
    return sim.winner;
  };
  expect([winner(7, 6), winner(2, 9), winner(4, 4)]).toEqual(['a', 'b', 'draw']);
});

test('gleicher Startwert ergibt denselben Kampf', () => {
  const play = () => {
    const sim = battle(buildArmy({ siffer: 5, schlammwanst: 5 }), buildArmy({ rohrkriecher: 5, blindgaenger: 5 }));
    const players = [new Opponent(sim, 'a', 1), new Opponent(sim, 'b', 1)];
    while (sim.phase !== 'over') {
      for (const player of players) player.step();
      sim.step();
    }
    return [sim.winner, sim.time, sim.fighters];
  };
  expect(play()).toEqual(play());
});

test('der Seuchennebel beendet auch Kämpfe, in denen niemand stirbt', () => {
  const sim = duel([['schlammwanst', 0, 3]], [['schlammwanst', 4, 3]]);
  for (let t = 0; t < RULES.fogSeconds + 60; t += STEP) {
    for (const f of sim.fighters) f.wait = 9;
    sim.step();
  }
  expect(sim.phase).toBe('over');
});

test('Tank: Wer direkt hinter ihm steht, wird nicht angegriffen', () => {
  const sim = duel([['schlammwanst', 2, 0], ['siffer', 2, 1]], [['knochenschuetze', 2, 2]]);
  expect(sim.isShielded(of(sim, 'a', 'siffer'))).toBe(true);
  expect(sim.isShielded(of(sim, 'a', 'schlammwanst'))).toBe(false);
  run(sim, 2);
  expect(of(sim, 'b', 'knochenschuetze').target).toBe(of(sim, 'a', 'schlammwanst').id);
});

test('Rohrkriecher taucht hinter dem hintersten Gegner auf', () => {
  const sim = duel([['rohrkriecher', 4, 0]], [['schlurfer', 1, 0], ['siffer', 3, 2]]);
  run(sim, 0.8);
  const crawler = of(sim, 'a', 'rohrkriecher');
  expect(crawler.target).toBe(of(sim, 'b', 'siffer').id);
  expect(crawler.y).toBeLessThan(-2.4);
});

test('Giftbombe: Zündung lässt Gift auf den Zielen sofort hochgehen', () => {
  const blast = (poison: number) => {
    const sim = duel([['blindgaenger', 2, 0]], [['schlammwanst', 2, 0]]);
    of(sim, 'a', 'blindgaenger').y = 0;
    const tank = of(sim, 'b', 'schlammwanst');
    tank.poison = poison;
    tank.poisonTime = 4;
    sim['ignite'](of(sim, 'a', 'blindgaenger'));
    return tank.maxHp - tank.hp;
  };
  expect(blast(0)).toBe(RULES.blastDamage);
  expect(blast(5)).toBeGreaterThan(RULES.blastDamage + 25);
});

test('Markierte Ziele nehmen genau einmal 50 % mehr Schaden', () => {
  const sim = duel([['grabenbrecher', 2, 0]], [['schlammwanst', 2, 0]]);
  const tank = of(sim, 'b', 'schlammwanst');
  tank.marked = true;
  sim['strike'](of(sim, 'a', 'grabenbrecher'), tank, 10);
  sim['strike'](of(sim, 'a', 'grabenbrecher'), tank, 10);
  expect(tank.maxHp - tank.hp).toBe(25);
});

test('Deck: höchstens 5 gleiche, Rest Schlurfer, immer 20', () => {
  let deck = setCopies({}, 'siffer', 9);
  expect(deck.siffer).toBe(5);
  expect(buildArmy(deck)).toHaveLength(20);
  for (const id of ['grabenbrecher', 'schlammwanst', 'knochenschuetze'] as const) deck = setCopies(deck, id, 5);
  expect(deck.knochenschuetze).toBe(5);
  expect(buildArmy(deck)).not.toContain('schlurfer');
});

test('Vorschlag stellt Schützen hinter den Tank', () => {
  const sim = battle(['schlammwanst', 'siffer'], []);
  sim.place('a', sim.sides.a.hand.indexOf('schlammwanst'), { col: 1, row: 0 });
  expect(suggestCell(sim, 'a', 'siffer')).toEqual({ col: 1, row: 1 });
});

test('der Computer beeilt sich, wenn nur noch einer steht', () => {
  const sim = battle();
  const slow = new Opponent(sim, 'b', 60);
  sim.place('a', 0, { col: 0, row: 3 });
  sim.place('b', 0, { col: 4, row: 3 });
  sim.start();
  for (let t = 0; t < 1.5; t += STEP) {
    slow.step();
    sim.step();
  }
  expect(sim.standing('b')).toBeGreaterThan(1);
});

test('Schlot: Nahkämpfer verbrennen sich, Schützen nicht', () => {
  const sim = duel([['schlot', 2, 0]], [['schlurfer', 2, 0], ['knochenschuetze', 2, 3]]);
  of(sim, 'a', 'schlot').stun = 9;
  run(sim, 2.5);
  const [brawler, shooter] = [of(sim, 'b', 'schlurfer'), of(sim, 'b', 'knochenschuetze')];
  expect(brawler.hp).toBeLessThan(brawler.maxHp);
  expect(shooter.hp).toBe(shooter.maxHp);
});

test('Schlots Ausbruch trifft alle in der Nähe, danach verbrennen nur Gegner auf der Glut', () => {
  const sim = duel([['schlot', 2, 0], ['schlurfer', 3, 0]], [['schlammwanst', 2, 0], ['siffer', 0, 3]]);
  const schlot = of(sim, 'a', 'schlot');
  schlot.y = 0;
  schlot.charge = 3;
  schlot.wait = 0;
  for (const f of sim.fighters) if (f !== schlot) f.stun = 99;
  sim.step();
  const [tank, far, mate] = [of(sim, 'b', 'schlammwanst'), of(sim, 'b', 'siffer'), of(sim, 'a', 'schlurfer')];
  expect(tank.maxHp - tank.hp).toBe(RULES.eruptionDamage);
  schlot.stun = 99;
  run(sim, RULES.emberSeconds + 2);
  expect(tank.maxHp - tank.hp).toBeCloseTo(RULES.eruptionDamage + RULES.emberSeconds * RULES.emberPerSecond);
  expect([far.hp, mate.hp]).toEqual([far.maxHp, mate.maxHp]);
});

test('Special-Zombie: einmal im Deck und immer auf der Starthand', () => {
  const deck = setCopies({ siffer: 5 }, 'schlot', 5);
  expect(deck.schlot).toBe(1);
  for (let seed = 1; seed < 20; seed++) {
    expect(new Battle({ units: buildArmy(deck) }, { units: [] }, seed).sides.a.hand).toContain('schlot');
  }
});
