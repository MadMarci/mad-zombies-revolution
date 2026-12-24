import { expect, test } from 'vitest';
import { buildArmy, setCopies } from '../deck';
import { UNITS, type UnitId } from '../units';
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
    sim.sides[side].hand.push(...sim.sides[side].pile.splice(0)); // auch mehr als die Starthand
    for (const [id, col, row] of list) {
      expect(sim.place(side, sim.sides[side].hand.indexOf(id), { col, row })).toBe(true);
    }
  }
  sim.start();
  return sim;
}
const of = (sim: Battle, side: 'a' | 'b', type: UnitId) =>
  sim.fighters.find((f) => f.side === side && f.type === type) as Fighter;

test('3 Karten sind sofort da, die übrigen 17 warten', () => {
  const sim = battle();
  expect(sim.sides.a.hand).toHaveLength(3);
  expect(sim.sides.a.pile).toHaveLength(17);
});

test('gesetzt wird nur auf freie Felder der eigenen 5 × 4 Hälfte', () => {
  const sim = battle();
  expect(sim.place('a', 0, { col: 4, row: 3 })).toBe(true);
  for (const cell of [{ col: 4, row: 3 }, { col: 5, row: 0 }, { col: 0, row: 4 }, { col: -1, row: 0 }]) {
    expect(sim.place('a', 0, cell)).toBe(false);
  }
  expect(sim.sides.a.hand).toHaveLength(2);
});

test('Nachschub kommt erst im Kampf, der erste nach halber Abklingzeit, und höchstens bis 5', () => {
  const sim = battle();
  const { cooldown } = UNITS.schlurfer;
  sim.place('a', 0, { col: 0, row: 3 });
  sim.place('b', 0, { col: 4, row: 3 });
  run(sim, 5);
  expect(sim.sides.a.hand).toHaveLength(2);
  sim.start();
  run(sim, cooldown / 2 - 0.2);
  expect(sim.sides.a.hand).toHaveLength(2);
  run(sim, 0.4);
  expect(sim.sides.a.hand).toHaveLength(3);
  run(sim, cooldown - 0.4);
  expect(sim.sides.a.hand).toHaveLength(3);
  run(sim, 0.4);
  expect(sim.sides.a.hand).toHaveLength(4);
  for (const fighter of sim.fighters) fighter.hp = fighter.maxHp = 9999;
  run(sim, cooldown * 3);
  expect([sim.sides.a.hand.length, sim.sides.a.pile.length]).toEqual([HAND_SIZE, 14]);
});

test('beim Aufstellen lässt sich ein Zombie zurücknehmen, im Kampf nicht mehr', () => {
  const sim = battle();
  const cell = { col: 1, row: 1 };
  sim.place('a', 0, cell);
  expect(sim.takeBack('a', cell)).toBe(true);
  expect([sim.sides.a.hand.length, sim.fighters.length]).toEqual([3, 0]);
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
  expect(blast(5)).toBeCloseTo(RULES.blastDamage + 5 * RULES.poisonPerSecond * RULES.poisonSeconds);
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

test('Eisenkarl wirft einen Kleinen hinter die Front, ein Blindgänger zündet dort sofort', () => {
  const sim = duel([['eisenkarl', 2, 3], ['blindgaenger', 1, 3]], [['schlammwanst', 2, 0], ['knochenschuetze', 2, 3]]);
  const bomb = of(sim, 'a', 'blindgaenger');
  of(sim, 'a', 'eisenkarl').charge = 3;
  const shooter = of(sim, 'b', 'knochenschuetze');
  sim.takeEvents();
  run(sim, 0.7);
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'throw', fighter: bomb.id }));
  expect(Math.hypot(bomb.x - shooter.x, bomb.y - shooter.y)).toBeLessThan(1.2);
  run(sim, 1);
  expect(bomb.hp).toBe(0);
  expect(shooter.hp).toBeLessThanOrEqual(shooter.maxHp - RULES.blastDamage);
});

test('ohne kleine Kameraden wirft Eisenkarl niemanden, mit Kraftakt den Gegner', () => {
  const setup = (path?: 'b') => {
    const sim = new Battle({ units: ['eisenkarl'], ...(path && { upgrades: { eisenkarl: { stage: 2, path } } }) }, { units: ['schlammwanst'] });
    sim.place('a', 0, { col: 2, row: 0 });
    sim.place('b', 0, { col: 2, row: 0 });
    sim.start();
    of(sim, 'a', 'eisenkarl').charge = 3;
    run(sim, 0.7);
    return sim;
  };
  expect(setup().takeEvents().some((e) => e.type === 'throw')).toBe(false);
  const sim = setup('b');
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'throw', fighter: of(sim, 'b', 'schlammwanst').id }));
  expect(of(sim, 'b', 'schlammwanst').y).toBeLessThan(-3);
});

test('Klingenfächer trifft drei Gegner, und jeder eigene Angriff kostet sie Blut', () => {
  const sim = duel([['messerjule', 2, 0]], [['schlurfer', 1, 0], ['schlurfer', 2, 0], ['schlurfer', 3, 0], ['schlurfer', 2, 3]]);
  of(sim, 'a', 'messerjule').charge = 3;
  run(sim, 0.7);
  const hurt = sim.fighters.filter((f) => f.side === 'b' && f.bleeding);
  expect(hurt).toHaveLength(3);
  sim.takeEvents();
  run(sim, 4);
  const bled = sim.takeEvents().filter((e) => e.type === 'hurt' && e.cause === 'bleed');
  expect(bled.length).toBeGreaterThan(0);
  expect(bled.length).toBeLessThanOrEqual(3 * RULES.bleedStrikes);
});

test('beim Letzten Lacher steht ein Gefallener als Schlurfer auf, aber nur einmal', () => {
  const sim = duel([['traenenclown', 2, 1], ['grabenbrecher', 2, 0]], [['schlammwanst', 2, 0]]);
  const clown = of(sim, 'a', 'traenenclown');
  clown.encore = 60;
  of(sim, 'a', 'grabenbrecher').hp = 1;
  run(sim, 3);
  const raised = of(sim, 'a', 'schlurfer');
  expect(raised.raised).toBe(true);
  expect(raised.maxHp).toBe(Math.round(UNITS.schlurfer.hp * RULES.encoreHealth));
  raised.hp = 1;
  raised.poison = 1;
  raised.poisonTime = 1;
  run(sim, 1);
  expect(sim.fighters.filter((f) => f.side === 'a').map((f) => f.type)).toEqual(['traenenclown']);
});

test('Flickenmann übersteht den ersten tödlichen Treffer und flickt sich aus Gefallenen', () => {
  const sim = duel([['flickenmann', 2, 0], ['schlurfer', 1, 0]], [['schlammwanst', 2, 0]]);
  const patchwork = of(sim, 'a', 'flickenmann');
  patchwork.hp = 1;
  of(sim, 'a', 'schlurfer').poison = 1;
  of(sim, 'a', 'schlurfer').poisonTime = 3;
  of(sim, 'a', 'schlurfer').hp = 0.5;
  while (!patchwork.stitched) sim.step();
  patchwork.hp = 50; // hält das Gift aus, das vom Schlurfer überspringt
  expect(patchwork.hp).toBeGreaterThan(0);
  of(sim, 'b', 'schlammwanst').stun = 9;
  run(sim, 1);
  expect(patchwork.scraps).toBe(1);
  patchwork.charge = 3;
  const before = patchwork.hp;
  sim.takeEvents();
  run(sim, 1.5);
  expect(sim.takeEvents()).toContainEqual({ type: 'heal', fighter: patchwork.id, amount: RULES.scrapHeal });
  expect(patchwork.hp).toBeGreaterThan(before);
});

test('Schocker lädt den stärksten Verbündeten auf, der dann sofort zuschlägt', () => {
  const sim = duel([['schocker', 2, 1], ['saegeschwester', 2, 0], ['schlammwanst', 1, 0]], [['grufthueter', 2, 0]]);
  of(sim, 'a', 'schocker').charge = 3;
  const nurse = of(sim, 'a', 'saegeschwester');
  run(sim, 1.6);
  const specials = sim.takeEvents().filter((e) => e.type === 'special');
  expect(specials[0]).toMatchObject({ fighter: of(sim, 'a', 'schocker').id, target: nurse.id });
  expect(specials.some((e) => e.fighter === nurse.id)).toBe(true);
  expect(of(sim, 'b', 'grufthueter').bleeding).toBeGreaterThan(0);
});

test('Sargdeckel fängt Schläge ab, Gift geht hindurch', () => {
  const sim = duel([['grufthueter', 2, 0]], [['schlurfer', 2, 0]]);
  const guard = of(sim, 'a', 'grufthueter');
  guard.shield = RULES.ward;
  run(sim, 2);
  expect(guard.hp).toBe(guard.maxHp);
  expect(guard.shield).toBeLessThan(RULES.ward);
  guard.poison = 2;
  guard.poisonTime = 2;
  run(sim, 1);
  expect(guard.hp).toBeLessThan(guard.maxHp);
});

test('Tiefer Biss heilt, Totenklage leert die Ladung der Gegner', () => {
  const sim = duel([['aderlasser', 2, 0], ['klagefrau', 3, 1]], [['schlammwanst', 2, 0]]);
  const drinker = of(sim, 'a', 'aderlasser');
  drinker.charge = 3;
  drinker.hp = 50;
  run(sim, 0.8);
  expect(sim.takeEvents()).toContainEqual({ type: 'heal', fighter: drinker.id, amount: UNITS.aderlasser.damage });
  const big = of(sim, 'b', 'schlammwanst');
  big.charge = 2;
  big.wait = 5;
  of(sim, 'a', 'klagefrau').charge = 3;
  of(sim, 'a', 'klagefrau').wait = 0;
  run(sim, 0.1);
  expect(big.charge).toBe(0);
});
