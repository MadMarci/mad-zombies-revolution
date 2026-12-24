import { expect, test } from 'vitest';
import { Opponent } from './battle/opponent';
import { Battle } from './battle/sim';
import { buildArmy } from './deck';
import { LEVELS, TEASERS, type Level } from './levels';
import { addUnit, isOpen, loadSave, newSave, nextLevel, storeSave } from './save';
import { UNITS, type UnitId } from './units';

const memory = (content: string | null = null) => {
  let value = content;
  return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
};

/** Spielstand mit nur dem kürzesten Weg bis zu diesem Level. */
function saveBefore(level: Level) {
  const save = newSave();
  const walk = (id: string) => {
    const before = LEVELS.find((l) => l.id === id)!;
    if (before.after.length) walk(before.after[0]);
    save.records[before.id] = 60;
    if (before.reward) addUnit(save, before.reward);
  };
  if (level.after.length) walk(level.after[0]);
  return save;
}

test('die Karte hängt zusammen, verzweigt sich, und jeder Zombie ist zu holen', () => {
  const save = newSave();
  expect(LEVELS.filter((l) => isOpen(save, l)).map((l) => l.id)).toEqual(['massengrab']);
  const ids = new Set<string>();
  for (const place of [...LEVELS, ...TEASERS]) {
    expect(ids.has(place.id)).toBe(false);
    for (const before of place.after) expect(ids.has(before), place.id).toBe(true);
    ids.add(place.id);
  }
  const forks = LEVELS.filter((l) => LEVELS.filter((next) => next.after.includes(l.id)).length > 1);
  expect(forks.length).toBeGreaterThan(0);
  const rewards = LEVELS.flatMap((l) => l.reward ?? []);
  expect(new Set(['schlurfer', ...rewards])).toEqual(new Set(Object.keys(UNITS).filter((id) => !UNITS[id as UnitId].sidequest)));
  expect(new Set(rewards).size).toBe(rewards.length);
});

test('nach der Gabelung sind beide Wege offen', () => {
  const save = saveBefore(LEVELS.find((l) => l.id === 'glockenturm')!);
  expect(LEVELS.filter((l) => isOpen(save, l) && !(l.id in save.records)).map((l) => l.id)).toEqual(['glockenturm', 'schleusen']);
  expect(LEVELS[nextLevel(save)].id).toBe('glockenturm');
});

test('Spielstand übersteht Speichern, Unsinn und unbekannte Zombies', () => {
  const storage = memory();
  const save = { ...newSave(), records: { massengrab: 41.5 }, copies: { siffer: 3 }, meat: 60, dry: 2 };
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
  expect(loadSave(memory('kaputt{'))).toEqual(newSave());
  expect(
    loadSave(memory('{"collection":["gibtsnicht","siffer"],"records":{"mond":3,"massengrab":"x"},"deck":{"siffer":50},"copies":{"mond":4,"siffer":-2},"meat":"viel"}')),
  ).toEqual({ ...newSave(), collection: ['schlurfer', 'siffer'], deck: { siffer: 5 } });
});

test('alte Spielstände behalten ihre geschafften Level', () => {
  const old = loadSave(memory('{"collection":["schlurfer","grabenbrecher","schlammwanst"],"cleared":2,"deck":{"grabenbrecher":4}}'));
  expect(old.records).toEqual({ massengrab: null, schuetzengraben: null });
  expect(old.deck).toEqual({ grabenbrecher: 4, schlammwanst: 0 });
  expect(Object.keys(loadSave(memory('{"collection":[],"cleared":99}')).records)).toHaveLength(6);
});

test('jedes Level ist auf dem kürzesten Weg gewinnbar, und jede Zeit ist zu schaffen', () => {
  for (const level of LEVELS) {
    const times: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const save = saveBefore(level);
      // Für die schnellste Zeit darf man mit dem neuen Zombie wiederkommen.
      if (seed > 10 && level.reward) addUnit(save, level.reward);
      const sim = new Battle(
        { units: buildArmy(save.deck) },
        { units: buildArmy(level.enemies), health: level.enemyHealth },
        seed,
      );
      const players = [new Opponent(sim, 'a', 0.5), new Opponent(sim, 'b', level.enemyDelay)];
      while (sim.phase !== 'over') {
        for (const player of players) player.step();
        sim.step();
      }
      if (sim.winner === 'a') times.push(sim.time);
    }
    expect(times.length, level.name).toBeGreaterThan(5);
    expect(level.blood, level.name).toBeLessThan(level.iron);
    expect(Math.min(...times), level.name).toBeLessThan(level.blood);
  }
});
