import { maxCopies, type DeckCounts } from './deck';
import { activeDeck, type Save } from './save';
import { copiesFor, isTrainable, MAX_STAGE, type PathId, type Stage } from './upgrades';
import type { UnitId } from './units';

/**
 * Die Basis: ausbauen, nachzüchten, aufwerten, Gammelfleisch sammeln.
 * Ohne Zugriff auf Seite oder Grafik. Zeiten sind Millisekunden, `now` kommt immer von außen (siehe `clockOf`).
 */
export type BuildingId = 'kaserne' | 'grube';

export interface BuildingType {
  name: string;
  /** Gammelfleisch für Stufe 2 und Stufe 3. */
  cost: Record<2 | 3, number>;
}

export const BUILDINGS: Record<BuildingId, BuildingType> = {
  /** Alle Truppen: Decks und Nachzucht. Ihre Stufe begrenzt die Stufe der Zombies und der Grube. */
  kaserne: { name: 'Kaserne', cost: { 2: 1200, 3: 4000 } },
  grube: { name: 'Fleischgrube', cost: { 2: 400, 3: 1200 } },
};

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Zeit, bis ein Gefallener wieder da ist, je Stufe der Kaserne. */
export const BREED_TIME: Record<Stage, number> = { 1: 10 * MINUTE, 2: 8 * MINUTE, 3: 6 * MINUTE };
/** Gammelfleisch pro Stunde. Nach PIT_HOURS ist die Grube voll. */
export const PIT_RATE: Record<Stage, number> = { 1: 30, 2: 60, 3: 100 };
export const PIT_HOURS = 8;

/** Uhr des Spielstands. Die Testhilfe spult sie vor. */
export const clockOf = (save: Save): number => Date.now() + save.skipped;

export const stageOf = (save: Save, id: BuildingId): Stage => save.buildings[id] ?? 1;

/** Bringt die Zeiten eines geladenen Spielstands in Ordnung, z. B. nach einer verstellten Uhr. */
export function settle(save: Save, now: number): void {
  if (!save.pitSince || save.pitSince > now) save.pitSince = now;
  for (const [id, times] of Object.entries(save.healing) as [UnitId, number[]][]) {
    save.healing[id] = times.map((time) => Math.min(time, now + BREED_TIME[1]));
  }
  tidy(save, now);
}

// --- Ausbauen ---

/** Was dem Ausbau im Weg steht. null = es kann losgehen. */
export type Obstacle = { need: 'max' } | { need: 'kaserne'; stage: Stage } | { need: 'meat'; missing: number };

export function buildObstacle(save: Save, id: BuildingId): Obstacle | null {
  const stage = stageOf(save, id);
  if (stage === MAX_STAGE) return { need: 'max' };
  const next = (stage + 1) as 2 | 3;
  if (id !== 'kaserne' && stageOf(save, 'kaserne') < next) return { need: 'kaserne', stage: next };
  const missing = BUILDINGS[id].cost[next] - save.meat;
  return missing > 0 ? { need: 'meat', missing } : null;
}

export function build(save: Save, id: BuildingId, now: number): boolean {
  if (buildObstacle(save, id)) return false;
  // Was schon in der Grube liegt, wurde noch mit der alten Stufe gesammelt.
  if (id === 'grube') collect(save, now);
  const next = (stageOf(save, id) + 1) as 2 | 3;
  save.meat -= BUILDINGS[id].cost[next];
  save.buildings[id] = next;
  return true;
}

// --- Fleischgrube ---

export const pitSize = (save: Save): number => PIT_RATE[stageOf(save, 'grube')] * PIT_HOURS;

export function pitContent(save: Save, now: number): number {
  const hours = Math.max(0, now - save.pitSince) / HOUR;
  return Math.min(pitSize(save), Math.floor(hours * PIT_RATE[stageOf(save, 'grube')]));
}

/** Leert die Grube und sagt, wie viel drin war. */
export function collect(save: Save, now: number): number {
  const meat = pitContent(save, now);
  if (!meat) return 0;
  save.meat += meat;
  // Angefangene Stücke bleiben liegen, außer die Grube war voll.
  const used = (meat / PIT_RATE[stageOf(save, 'grube')]) * HOUR;
  save.pitSince = meat >= pitSize(save) ? now : save.pitSince + used;
  return meat;
}

// --- Nachzüchten ---

/** Verbucht einen Gefallenen. Schlurfer sind immer genug da. */
export function fell(save: Save, unit: UnitId, now: number): void {
  if (!isTrainable(unit)) return;
  const times = growing(save, unit, now);
  if (times.length >= maxCopies(unit)) return;
  save.healing[unit] = [...times, now + BREED_TIME[stageOf(save, 'kaserne')]].sort((a, b) => a - b);
}

/** Wann die nächsten Gefallenen dieser Sorte fertig sind, der früheste zuerst. */
export const growing = (save: Save, unit: UnitId, now: number): number[] => (save.healing[unit] ?? []).filter((time) => time > now);

/** Wann alle Gefallenen fertig sind, der früheste zuerst. */
export const allGrowing = (save: Save, now: number): number[] =>
  save.collection.flatMap((unit) => growing(save, unit, now)).sort((a, b) => a - b);

/** Von jeder Sorte gibt es höchstens `maxCopies`. So viele davon sind kampfbereit. */
export const readyCount = (save: Save, unit: UnitId, now: number): number => maxCopies(unit) - growing(save, unit, now).length;

/** Das Deck, wie es jetzt kämpfen kann. Lücken füllen beim Aufstellen Schlurfer. */
export function readyDeck(save: Save, now: number): DeckCounts {
  const deck: DeckCounts = {};
  for (const [unit, count] of Object.entries(activeDeck(save).cards) as [UnitId, number][]) {
    deck[unit] = Math.min(count, readyCount(save, unit, now));
  }
  return deck;
}

/** Wie viele Plätze im Deck gerade Schlurfer vertreten müssen. */
export function missingCount(save: Save, now: number): number {
  const ready = readyDeck(save, now);
  return (Object.entries(activeDeck(save).cards) as [UnitId, number][]).reduce((sum, [unit, count]) => sum + count - ready[unit]!, 0);
}

function tidy(save: Save, now: number): void {
  for (const unit of Object.keys(save.healing) as UnitId[]) {
    const times = growing(save, unit, now);
    if (times.length) save.healing[unit] = times;
    else delete save.healing[unit];
  }
}

// --- Zombies aufwerten ---

export const unitStage = (save: Save, unit: UnitId): Stage => save.upgrades[unit]?.stage ?? 1;

export type TrainObstacle = { need: 'max' } | { need: 'unknown' } | { need: 'kaserne'; stage: Stage } | { need: 'copies'; missing: number };

export function trainObstacle(save: Save, unit: UnitId): TrainObstacle | null {
  const stage = unitStage(save, unit);
  if (stage === MAX_STAGE || !isTrainable(unit)) return { need: 'max' };
  if (!save.collection.includes(unit)) return { need: 'unknown' };
  const next = (stage + 1) as 2 | 3;
  if (stageOf(save, 'kaserne') < next) return { need: 'kaserne', stage: next };
  const missing = copiesFor(unit, next) - (save.copies[unit] ?? 0);
  return missing > 0 ? { need: 'copies', missing } : null;
}

/** Hebt einen Zombie eine Stufe. Den Weg wählt man auf Stufe 2, danach gilt er weiter. */
export function train(save: Save, unit: UnitId, path: PathId): boolean {
  if (!isTrainable(unit) || trainObstacle(save, unit)) return false;
  const old = save.upgrades[unit];
  const stage = old ? 3 : 2;
  save.copies[unit] = (save.copies[unit] ?? 0) - copiesFor(unit, stage);
  save.upgrades[unit] = { stage, path: old?.path ?? path };
  return true;
}

/** So viele Exemplare kommen beim Zurücksetzen wieder, zwei Drittel der bezahlten. */
export function refundOf(save: Save, unit: UnitId): number {
  const stage = unitStage(save, unit);
  const paid = (stage >= 2 ? copiesFor(unit, 2) : 0) + (stage === 3 ? copiesFor(unit, 3) : 0);
  return Math.floor((paid * 2) / 3);
}

export function untrain(save: Save, unit: UnitId): void {
  save.copies[unit] = (save.copies[unit] ?? 0) + refundOf(save, unit);
  delete save.upgrades[unit];
}

/** Zombies, die gerade eine Stufe aufsteigen können. */
export const trainable = (save: Save): UnitId[] => save.collection.filter((unit) => !trainObstacle(save, unit));

// --- Testhilfe ---

export function skipTime(save: Save, ms: number): void {
  save.skipped += ms;
}

/** Geschenk zum Ausprobieren: Gammelfleisch und Exemplare für alle bekannten Zombies. */
export function giveSupplies(save: Save): void {
  save.meat += 1000;
  for (const unit of save.collection) {
    if (isTrainable(unit)) save.copies[unit] = (save.copies[unit] ?? 0) + 10;
  }
}
