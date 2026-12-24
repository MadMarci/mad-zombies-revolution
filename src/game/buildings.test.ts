import { expect, test } from 'vitest';
import { BREED_TIME, build, buildObstacle, collect, fell, hasOffer, isBuilt, missingCount, PIT_HOURS, pitContent, readyDeck, refundOf, settle, train, trainObstacle, untrain } from './buildings';
import { buildArmy } from './deck';
import { activeDeck, addUnit, loadSave, newSave, storeSave, type Save } from './save';

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
function base(more: Partial<Save> = {}): Save {
  const save = { ...newSave(), ...more };
  addUnit(save, 'grabenbrecher');
  settle(save, NOW);
  return save;
}

test('Kaserne erscheint mit dem ersten passenden Zombie', () => {
  expect([isBuilt(base(), 'krieger'), isBuilt(base(), 'tank'), isBuilt(base(), 'grube')]).toEqual([true, false, true]);
});

test('Hauptgruft begrenzt alle anderen Gebäude, und Ausbau kostet', () => {
  const save = base({ meat: 1650 });
  expect(buildObstacle(save, 'krieger')).toEqual({ need: 'gruft', stage: 2 });
  expect(build(save, 'gruft', NOW)).toBe(true);
  expect(build(save, 'krieger', NOW)).toBe(true);
  expect([save.meat, save.buildings]).toEqual([50, { gruft: 2, krieger: 2 }]);
  expect(buildObstacle(save, 'grube')).toEqual({ need: 'meat', missing: 350 });
  expect(build(save, 'tank', NOW)).toBe(false);
});

test('Fleischgrube füllt sich auch offline, aber nur bis zum Rand', () => {
  const save = base();
  expect(pitContent(save, NOW + 90 * 60_000)).toBe(45);
  expect(pitContent(save, NOW + 100 * HOUR)).toBe(30 * PIT_HOURS);
  expect(pitContent(save, NOW - HOUR)).toBe(0);
  // Das angefangene Stück geht beim Einsammeln nicht verloren.
  expect(collect(save, NOW + 3 * 60_000)).toBe(1);
  expect(pitContent(save, NOW + 4 * 60_000)).toBe(1);
  expect(collect(save, NOW + 100 * HOUR)).toBe(240);
  expect([save.meat, pitContent(save, NOW + 100 * HOUR)]).toEqual([241, 0]);
});

test('Ausbau der Grube rechnet Altes nicht mit der neuen Stufe', () => {
  const save = base({ meat: 400, buildings: { gruft: 2 } });
  build(save, 'grube', NOW + HOUR);
  expect([save.meat, pitContent(save, NOW + HOUR), pitContent(save, NOW + 2 * HOUR)]).toEqual([30, 0, 60]);
});

test('Gefallene fehlen bis zum Ende der Zucht, Schlurfer springen ein', () => {
  const save = base();
  expect(activeDeck(save).cards.grabenbrecher).toBe(4);
  for (const unit of ['grabenbrecher', 'grabenbrecher', 'grabenbrecher', 'schlurfer'] as const) fell(save, unit, NOW);
  expect(readyDeck(save, NOW)).toEqual({ grabenbrecher: 2 });
  expect(missingCount(save, NOW)).toBe(2);
  expect(buildArmy(readyDeck(save, NOW)).filter((id) => id === 'schlurfer')).toHaveLength(18);
  expect(readyDeck(save, NOW + BREED_TIME[1])).toEqual({ grabenbrecher: 4 });
  save.buildings.krieger = 3;
  fell(save, 'grabenbrecher', NOW);
  expect(save.healing.grabenbrecher![0]).toBe(NOW + BREED_TIME[3]);
});

test('eine zurückgestellte Uhr sperrt niemanden ewig ein', () => {
  const save = base();
  fell(save, 'grabenbrecher', NOW + 1000 * HOUR);
  save.pitSince = NOW + 1000 * HOUR;
  settle(save, NOW);
  expect(missingCount(save, NOW + BREED_TIME[1])).toBe(0);
  expect(pitContent(save, NOW + HOUR)).toBe(30);
});

test('erst die Kaserne, dann der Zombie; der gewählte Weg bleibt', () => {
  const save = base({ copies: { grabenbrecher: 45 } });
  expect(trainObstacle(save, 'grabenbrecher')).toEqual({ need: 'barracks', stage: 2 });
  save.buildings.krieger = 3;
  expect(hasOffer(save, 'krieger')).toBe(true);
  expect(train(save, 'grabenbrecher', 'b')).toBe(true);
  expect(train(save, 'grabenbrecher', 'a')).toBe(true);
  expect(save.upgrades.grabenbrecher).toEqual({ stage: 3, path: 'b' });
  expect(save.copies.grabenbrecher).toBe(5);
  expect(trainObstacle(save, 'grabenbrecher')).toEqual({ need: 'max' });
  expect(refundOf(save, 'grabenbrecher')).toBe(26);
  untrain(save, 'grabenbrecher');
  expect([save.copies.grabenbrecher, save.upgrades.grabenbrecher]).toEqual([31, undefined]);
});

test('Basis übersteht Speichern, Laden und kaputte Daten', () => {
  const save = base({ buildings: { gruft: 2 }, upgrades: { grabenbrecher: { stage: 2, path: 'a' } }, skipped: 500 });
  fell(save, 'grabenbrecher', NOW);
  let text = '';
  const storage = { getItem: () => text, setItem: (_: string, value: string) => void (text = value) };
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
  text = '{"collection":["siffer"],"buildings":{"gruft":9,"mond":2},"upgrades":{"siffer":{"stage":3,"path":"x"},"schlurfer":{"stage":2,"path":"a"}},"healing":{"siffer":"nie"},"pitSince":"x"}';
  expect(loadSave(storage)).toEqual({ ...newSave(), collection: ['schlurfer', 'siffer'] });
});
