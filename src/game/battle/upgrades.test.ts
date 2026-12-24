import { expect, test } from 'vitest';
import { PATHS, powerOf, type PathId, type TrainableId, type Upgrade } from '../upgrades';
import { UNITS, type UnitId } from '../units';
import { Opponent } from './opponent';
import { Battle, STEP, type Fighter } from './sim';
import { buildArmy } from '../deck';

type Spot = [UnitId, number, number];
function duel(a: Spot[], b: Spot[], upgrades: Partial<Record<UnitId, Upgrade>>): Battle {
  const sim = new Battle({ units: a.map(([id]) => id), upgrades }, { units: b.map(([id]) => id) });
  for (const [side, list] of [['a', a], ['b', b]] as const) {
    for (const [id, col, row] of list) sim.place(side, sim.sides[side].hand.indexOf(id), { col, row });
  }
  sim.start();
  return sim;
}
const all = (sim: Battle, side: 'a' | 'b') => sim.fighters.filter((f) => f.side === side);
function until(sim: Battle, done: () => boolean): void {
  for (let i = 0; i < 60 / STEP && !done(); i++) sim.step();
  expect(done()).toBe(true);
}
/** Macht den ersten eigenen Zombie sofort bereit für seinen Special Move. */
function charge(sim: Battle): Fighter {
  const [f] = all(sim, 'a');
  f.charge = 99;
  return f;
}

test('Stufen machen stärker, ohne den Weg der anderen Seite zu geben', () => {
  const { data } = powerOf('siffer', { stage: 3, path: 'a' });
  expect(data.hp).toBeGreaterThan(UNITS.siffer.hp);
  expect(data.poison).toBe(3);
  const sim = duel([['siffer', 2, 0]], [['siffer', 2, 0]], { siffer: { stage: 3, path: 'a' } });
  expect(all(sim, 'a')[0].maxHp).toBeGreaterThan(all(sim, 'b')[0].maxHp);
});

test('Sprühnebel vergiftet auch den Nachbarn', () => {
  const sim = duel([['siffer', 2, 0]], [['schlammwanst', 2, 0], ['schlurfer', 3, 0]], { siffer: { stage: 3, path: 'b' } });
  until(sim, () => all(sim, 'b').every((f) => f.poison > 0));
});

test('Giftpanzer vergiftet Nahkämpfer', () => {
  const sim = duel([['schlammwanst', 2, 0]], [['grabenbrecher', 2, 0]], { schlammwanst: { stage: 2, path: 'b' } });
  until(sim, () => all(sim, 'b')[0].poison > 0);
});

test('Bollwerk fängt Schaden ab', () => {
  const lost = (upgrades: Partial<Record<UnitId, Upgrade>>) => {
    const sim = duel([['schlammwanst', 2, 0]], [['knochenschuetze', 2, 0]], upgrades);
    until(sim, () => all(sim, 'a')[0].hp < all(sim, 'a')[0].maxHp);
    return all(sim, 'a')[0].maxHp - all(sim, 'a')[0].hp;
  };
  expect(lost({ schlammwanst: { stage: 3, path: 'a' } })).toBeCloseTo(lost({}) * 0.65);
});

test('Brecher betäubt auch daneben, Späher markiert drei', () => {
  const rush = duel([['grabenbrecher', 2, 0]], [['schlammwanst', 2, 0], ['schlammwanst', 3, 0]], { grabenbrecher: { stage: 3, path: 'b' } });
  charge(rush);
  until(rush, () => all(rush, 'b').every((f) => f.stun > 0));
  const aim = duel([['knochenschuetze', 2, 3]], [['schlammwanst', 1, 3], ['schlammwanst', 2, 3], ['schlammwanst', 3, 3]], { knochenschuetze: { stage: 3, path: 'b' } });
  charge(aim);
  until(aim, () => all(aim, 'b').every((f) => f.marked));
});

test('Saboteur stiehlt Ladung', () => {
  const sim = duel([['rohrkriecher', 2, 0]], [['schlammwanst', 2, 0]], { rohrkriecher: { stage: 3, path: 'b' } });
  const [target] = all(sim, 'b');
  target.charge = 2;
  target.stun = 99;
  until(sim, () => target.charge === 0);
});

test('Kettenreaktion explodiert auch, wenn er besiegt wird, sogar gegenseitig', () => {
  const sim = duel([['blindgaenger', 2, 0]], [['grabenbrecher', 2, 0]], { blindgaenger: { stage: 2, path: 'b' } });
  const [bomb] = all(sim, 'a');
  bomb.stun = 99;
  bomb.hp = 1;
  until(sim, () => bomb.hp <= 0);
  expect(all(sim, 'b')[0].poison).toBeGreaterThanOrEqual(2);
  const mutual = new Battle(
    { units: ['blindgaenger'], upgrades: { blindgaenger: { stage: 2, path: 'b' } } },
    { units: ['blindgaenger'], upgrades: { blindgaenger: { stage: 2, path: 'b' } } },
  );
  for (const side of ['a', 'b'] as const) mutual.place(side, 0, { col: 2, row: 0 });
  for (const f of mutual.fighters) f.hp = 60;
  mutual.start();
  until(mutual, () => mutual.phase === 'over');
});

/** Beide Seiten steuert der Computer, a hat die Stufen. Knappe Ergebnisse brauchen mehr Kämpfe, sonst entscheidet der Zufall. */
function winRate(id: TrainableId, path: PathId): number {
  let wins = 0;
  let fights = 0;
  const deck = buildArmy({ grabenbrecher: 4, schlammwanst: 4, siffer: 4, [id]: 5 });
  while (fights < 24 || (fights < 150 && wins / fights < 0.65)) {
    const seed = ++fights;
    const sim = new Battle({ units: deck, upgrades: { [id]: { stage: 3, path } } }, { units: deck }, seed);
    const players = [new Opponent(sim, 'a', 1), new Opponent(sim, 'b', 1)];
    for (let i = 0; i < 400 / STEP && sim.phase !== 'over'; i++) {
      for (const player of players) player.step();
      sim.step();
    }
    if (sim.winner === 'a') wins++;
  }
  return wins / fights;
}

test('jeder Weg lohnt sich', () => {
  const rates = (Object.keys(PATHS) as TrainableId[]).flatMap((id) => (['a', 'b'] as const).map((path) => [`${PATHS[id][path].name}`, winRate(id, path)] as const));
  for (const [name, rate] of rates) expect(rate, name).toBeGreaterThan(0.5);
}, 60_000); // rechnet hunderte Kämpfe durch

test('Vulkan trifft weiter, Kruste hält mehr aus', () => {
  expect(powerOf('schlot', { stage: 3, path: 'b' }).data.hp).toBeGreaterThan(UNITS.schlot.hp * 2);
  const reach = (upgrades: Partial<Record<UnitId, Upgrade>>) => {
    const sim = duel([['schlot', 2, 0]], [['schlammwanst', 2, 0], ['siffer', 2, 1]], upgrades);
    charge(sim);
    const [near, far] = all(sim, 'b');
    near.stun = far.stun = 99;
    until(sim, () => near.hp < near.maxHp);
    return far.hp < far.maxHp;
  };
  expect([reach({}), reach({ schlot: { stage: 3, path: 'a' } })]).toEqual([false, true]);
});
