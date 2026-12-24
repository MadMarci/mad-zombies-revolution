import { LEVELS, type Level } from './levels';
import { addUnit, isCleared, type Save } from './save';
import type { UnitId } from './units';

/** Belohnungen: Je schneller der Sieg, desto besser der Sarg. Ohne Zugriff auf Seite oder Grafik. */
export type Coffin = 'wood' | 'iron' | 'blood';

/** Vom besten zum einfachsten. */
export const COFFINS: Coffin[] = ['blood', 'iron', 'wood'];
export const COFFIN_NAMES: Record<Coffin, string> = { wood: 'Holzsarg', iron: 'Eisensarg', blood: 'Blutsarg' };

export interface Contents {
  copies: number;
  /** Chance je Exemplar, dass es ein seltener Zombie ist. */
  rare: number;
}

const STAGES: Record<Level['stage'], { meat: number } & Record<Coffin, Contents>> = {
  1: { meat: 60, wood: { copies: 2, rare: 0.05 }, iron: { copies: 3, rare: 0.1 }, blood: { copies: 5, rare: 0.2 } },
  2: { meat: 80, wood: { copies: 2, rare: 0.06 }, iron: { copies: 4, rare: 0.12 }, blood: { copies: 6, rare: 0.24 } },
  3: { meat: 110, wood: { copies: 3, rare: 0.08 }, iron: { copies: 5, rare: 0.16 }, blood: { copies: 7, rare: 0.3 } },
  4: { meat: 140, wood: { copies: 3, rare: 0.1 }, iron: { copies: 5, rare: 0.2 }, blood: { copies: 8, rare: 0.35 } },
};

/** Nach so vielen Särgen ohne seltenen Zombie liegt im nächsten sicher einer. */
export const PITY = 5;
/** Kennst du den Zombie eines Levels schon, gibt es beim ersten Sieg Exemplare. */
export const KNOWN_BONUS = 5;

export const contentsOf = (level: Level, coffin: Coffin): Contents => STAGES[level.stage][coffin];
export const meatOf = (level: Level): number => STAGES[level.stage].meat;

export const coffinFor = (level: Level, seconds: number): Coffin =>
  seconds < level.blood ? 'blood' : seconds < level.iron ? 'iron' : 'wood';

/** 83.4 wird zu "1:23". Abgerundet, damit "unter 0:30" auf den Punkt stimmt. */
export const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export interface Spoils {
  coffin: Coffin;
  seconds: number;
  /** Bisherige Bestzeit unterboten (oder erste Zeit überhaupt). */
  record: boolean;
  meat: number;
  /** Zombie des Levels, der sich beim ersten Sieg anschließt. */
  joined: UnitId | null;
  /** Inhalt des Sargs samt Bonus, zusammengezählt. `fresh` = gerade zum ersten Mal gefunden. */
  drops: { unit: UnitId; copies: number; rare: boolean; fresh: boolean }[];
}

/** Verbucht einen Sieg im Spielstand und sagt, was es gab. */
export function recordWin(save: Save, levelIndex: number, seconds: number, random: () => number = Math.random): Spoils {
  const level = LEVELS[levelIndex];
  const first = !isCleared(save, level.id);
  const before = save.records[level.id] ?? Infinity;
  const coffin = coffinFor(level, seconds);
  const meat = meatOf(level);
  save.records[level.id] = Math.min(before, seconds);
  save.meat += meat;

  const found = new Map<UnitId, number>();
  const find = (unit: UnitId, copies: number) => found.set(unit, (found.get(unit) ?? 0) + copies);
  const joined = first && level.reward && addUnit(save, level.reward) ? level.reward : null;
  if (first && level.reward && !joined) find(level.reward, KNOWN_BONUS);

  const { copies, rare } = contentsOf(level, coffin);
  const pick = (units: UnitId[]) => units[Math.floor(random() * units.length)];
  let lucky = false;
  for (let i = 0; i < copies; i++) {
    const sure: boolean = !lucky && save.dry >= PITY && i === copies - 1;
    const isRare: boolean = random() < rare || sure;
    lucky ||= isRare;
    find(pick(isRare ? level.loot.rare : level.loot.common), 1);
  }
  save.dry = lucky ? 0 : save.dry + 1;

  const drops = [...found].map(([unit, amount]) => {
    save.copies[unit] = (save.copies[unit] ?? 0) + amount;
    return { unit, copies: amount, rare: level.loot.rare.includes(unit), fresh: addUnit(save, unit) };
  });
  drops.sort((a, b) => Number(a.rare) - Number(b.rare)); // das Beste zum Schluss
  return { coffin, seconds, record: seconds < before, meat, joined, drops };
}
