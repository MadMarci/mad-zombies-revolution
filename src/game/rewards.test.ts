import { expect, test } from 'vitest';
import { LEVELS } from './levels';
import { clock, coffinFor, COFFINS, contentsOf, KNOWN_BONUS, meatOf, PITY, recordWin } from './rewards';
import { addUnit, newSave } from './save';

const [first] = LEVELS;
const common = () => 0.99; // nie selten
const rare = () => 0; // immer selten
const total = (drops: { copies: number }[]) => drops.reduce((sum, d) => sum + d.copies, 0);

test('schneller heißt besserer Sarg, die Grenze selbst zählt nicht mehr', () => {
  expect(coffinFor(first, first.blood - 0.1)).toBe('blood');
  expect(coffinFor(first, first.blood)).toBe('iron');
  expect(coffinFor(first, first.iron)).toBe('wood');
  for (const level of LEVELS) {
    const [blood, iron, wood] = COFFINS.map((c) => contentsOf(level, c));
    expect(blood.copies > iron.copies && iron.copies > wood.copies).toBe(true);
    expect(blood.rare > iron.rare && iron.rare > wood.rare).toBe(true);
  }
  expect(clock(83.9)).toBe('1:23');
});

test('erster Sieg bringt den Zombie, jeder Sieg Sarg und Gammelfleisch', () => {
  const save = newSave();
  const win = recordWin(save, 0, first.iron - 1, common);
  expect(win).toMatchObject({ joined: first.reward, coffin: 'iron', record: true, meat: meatOf(first) });
  expect(total(win.drops)).toBe(contentsOf(first, 'iron').copies);

  const again = recordWin(save, 0, first.iron, common);
  expect(again).toMatchObject({ joined: null, coffin: 'wood', record: false });
  expect(save.records.massengrab).toBe(first.iron - 1);
  expect(save.meat).toBe(2 * meatOf(first));
  expect(save.copies.grabenbrecher).toBe(total(win.drops) + total(again.drops));
});

test('seltener Fund schaltet den Zombie frei, sein Level gibt dann Exemplare', () => {
  const save = newSave();
  const win = recordWin(save, 0, first.blood - 1, rare);
  expect(win.drops).toEqual([{ unit: 'rohrkriecher', copies: 5, rare: true, fresh: true }]);
  expect(save.collection).toContain('rohrkriecher');
  const later = recordWin(save, LEVELS.findIndex((l) => l.reward === 'rohrkriecher'), 999, common);
  expect(later.joined).toBeNull();
  expect(later.drops.find((d) => d.unit === 'rohrkriecher')).toMatchObject({ copies: KNOWN_BONUS, fresh: false });
});

test('nach fünf Särgen ohne Seltenen ist im nächsten sicher einer', () => {
  const save = newSave();
  const lucky = () => recordWin(save, 0, 999, common).drops.some((d) => d.rare);
  for (let i = 0; i < PITY; i++) expect(lucky()).toBe(false);
  expect(lucky()).toBe(true);
  expect(lucky()).toBe(false);
});

test('in den Särgen liegen nur Zombies, die man kennt, oder seltene', () => {
  const save = newSave();
  for (const [i, level] of LEVELS.entries()) {
    if (level.reward) addUnit(save, level.reward);
    for (const unit of level.loot.common) expect(save.collection, level.name).toContain(unit);
    expect(level.loot.rare.length, `${level.name} ${i}`).toBeGreaterThan(0);
  }
});
