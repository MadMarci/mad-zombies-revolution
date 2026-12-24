import { expect, test } from 'vitest';
import { Opponent } from './battle/opponent';
import { Battle } from './battle/sim';
import { buildArmy } from './deck';
import { LEVELS } from './levels';
import { loadSave, newSave, recordWin, storeSave } from './save';

const memory = (content: string | null = null) => {
  let value = content;
  return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
};

test('jedes Level bringt genau einmal einen neuen Zombie', () => {
  const save = newSave();
  for (const [i, level] of LEVELS.entries()) {
    expect(recordWin(save, i)).toBe(level.reward);
    expect(recordWin(save, i)).toBeNull();
    expect(buildArmy(save.deck)).toHaveLength(20);
  }
  expect(save.cleared).toBe(LEVELS.length);
});

test('Spielstand übersteht Speichern, Unsinn und unbekannte Zombies', () => {
  const storage = memory();
  const save = newSave();
  recordWin(save, 0);
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
  expect(loadSave(memory('kaputt{'))).toEqual(newSave());
  expect(loadSave(memory('{"collection":["gibtsnicht","siffer"],"cleared":99,"deck":{"siffer":50}}'))).toEqual({
    cleared: LEVELS.length,
    collection: ['schlurfer', 'siffer'],
    deck: { siffer: 5 },
  });
});

test('jedes Level ist mit den bis dahin gesammelten Zombies gewinnbar', () => {
  const save = newSave();
  for (const [i, level] of LEVELS.entries()) {
    let wins = 0;
    for (let seed = 1; seed <= 10; seed++) {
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
      if (sim.winner === 'a') wins++;
    }
    expect(wins, level.name).toBeGreaterThan(2);
    recordWin(save, i);
  }
});
