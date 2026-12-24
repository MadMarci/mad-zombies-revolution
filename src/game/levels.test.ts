import { expect, test } from 'vitest';
import { Opponent } from './battle/opponent';
import { Battle } from './battle/sim';
import { buildArmy } from './deck';
import { LEVELS, levelsOf, OVERVIEW, REGION_LEVELS, REGIONS, STAGES, stageSpots, type Level } from './levels';
import { activeDeck, addUnit, deckName, isOpen, loadSave, newSave, nextLevel, storeSave } from './save';
import { UNITS } from './units';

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

test('die Level hängen zusammen, und jeder Zombie ist zu holen', () => {
  const save = newSave();
  expect(LEVELS.filter((l) => isOpen(save, l)).map((l) => l.id)).toEqual(['massengrab']);
  const ids = new Set<string>();
  for (const level of LEVELS) {
    expect(ids.has(level.id)).toBe(false);
    for (const before of level.after) expect(ids.has(before), level.id).toBe(true);
    ids.add(level.id);
  }
  const rewards = LEVELS.flatMap((l) => l.reward ?? []);
  expect(new Set(['schlurfer', ...rewards])).toEqual(new Set(Object.keys(UNITS)));
  expect(new Set(rewards).size).toBe(rewards.length);
});

test('nach drei Tutorial-Leveln öffnen sich alle fünf Gebiete auf einmal', () => {
  const save = saveBefore(LEVELS.find((l) => l.id === 'glockenturm')!);
  expect(Object.keys(save.records)).toHaveLength(3);
  expect(OVERVIEW.filter((spot) => spot.kind === 'region' && isOpen(save, spot)).map((spot) => spot.id)).toEqual(REGIONS.map((r) => r.id));
  const open = LEVELS.filter((l) => isOpen(save, l) && !(l.id in save.records)).map((l) => l.id);
  expect(open).toEqual(['schleusen', 'glockenturm', 'zirkus-1', 'station-1', 'adel-1']);
  expect(LEVELS[nextLevel(save)].id).toBe('schleusen');
});

test('vor jedem Boss liegen 50 Level am Stück', () => {
  for (const { id, boss } of REGIONS) {
    const parts = Array.from({ length: STAGES }, (_, i) => stageSpots(id, i + 1));
    const levels = parts.flat().filter(({ kind }) => kind === 'level' || kind === 'soon');
    expect(levels).toHaveLength(REGION_LEVELS);
    expect(new Set(levels.map((l) => l.id)).size).toBe(REGION_LEVELS);
    levels.slice(1).forEach((spot, i) => expect(spot.after).toEqual([levels[i].id]));
    expect(levels.filter(({ level }) => level).map(({ level }) => level)).toEqual(levelsOf(id));
    const end = parts[STAGES - 1].find(({ kind }) => kind === 'boss')!;
    expect(end).toMatchObject({ name: boss.name, after: [levels[REGION_LEVELS - 1].id] });
  }
});

test('Nebenquests zweigen von ihrer Etappe ab und zählen nicht zu den 50', () => {
  const side = stageSpots('kanal', 1).find(({ kind }) => kind === 'side')!;
  expect(side).toMatchObject({ id: 'giesserei', after: ['klaerwerk'] });
  expect(side.level!.reward).toBe('schlot');
  expect(stageSpots('kanal', 2).some(({ kind }) => kind === 'side')).toBe(false);
});

test('was schon geschafft war, bleibt offen, auch wenn davor neue Level dazukommen', () => {
  const save = { ...newSave(), records: { massengrab: 20, schuetzengraben: 20, abwasserkanal: 20, glockenturm: 20, munitionslager: 20, sperrzone: 20 } };
  for (const id of Object.keys(save.records)) expect(isOpen(save, LEVELS.find((l) => l.id === id)!), id).toBe(true);
  expect(isOpen(save, LEVELS.find((l) => l.id === 'kompanie-2')!)).toBe(true);
});

test('Spielstand übersteht Speichern, Unsinn und unbekannte Zombies', () => {
  const storage = memory();
  const save = { ...newSave(), records: { massengrab: 41.5 }, copies: { siffer: 3 }, meat: 60, dry: 2 };
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);
  expect(loadSave(memory('kaputt{'))).toEqual(newSave());
  expect(
    loadSave(memory('{"collection":["gibtsnicht","siffer"],"records":{"mond":3,"massengrab":"x"},"deck":{"siffer":50},"copies":{"mond":4,"siffer":-2},"meat":"viel"}')),
  ).toEqual({ ...newSave(), collection: ['schlurfer', 'siffer'], decks: [{ name: '', cards: { siffer: 5 } }, ...newSave().decks.slice(1)] });
});

test('mehrere Decks: Neue Zombies kommen ins gewählte, Unsinn wird aussortiert', () => {
  const storage = memory();
  const save = newSave();
  save.active = 2;
  save.decks[2].name = 'Giftbande';
  addUnit(save, 'siffer');
  expect(save.decks.map(({ cards }) => cards)).toEqual([{}, {}, { siffer: 4 }, {}, {}]);
  expect([deckName(save, 1), deckName(save, 2)]).toEqual(['Deck 2', 'Giftbande']);
  storeSave(storage, save);
  expect(loadSave(storage)).toEqual(save);

  const odd = loadSave(memory('{"collection":["siffer"],"active":99,"decks":[null,{"name":7,"cards":{"siffer":9,"mond":2,"grabenbrecher":3}},{"name":"Ein viel zu langer Name für ein Deck"}]}'));
  expect(odd.active).toBe(4);
  expect(odd.decks).toHaveLength(5);
  expect(odd.decks[1]).toEqual({ name: '', cards: { siffer: 5 } });
  expect(odd.decks[2].name).toHaveLength(16);
});

test('alte Spielstände behalten ihre geschafften Level', () => {
  const old = loadSave(memory('{"collection":["schlurfer","grabenbrecher","schlammwanst"],"cleared":2,"deck":{"grabenbrecher":4}}'));
  expect(old.records).toEqual({ massengrab: null, schuetzengraben: null });
  expect(activeDeck(old).cards).toEqual({ grabenbrecher: 4 });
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
        { units: buildArmy(activeDeck(save).cards) },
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
}, 60_000); // rechnet hunderte Kämpfe durch
