import { maxCopies, type DeckCounts } from './deck';
import { activeDeck, type Save } from './save';
import { copiesFor, isTrainable, MAX_STAGE, type PathId, type Stage } from './upgrades';
import type { UnitId } from './units';

/**
 * Die Basis: ausbauen, nachzüchten, aufwerten, Gammelfleisch sammeln.
 * Ohne Zugriff auf Seite oder Grafik. Zeiten sind Millisekunden, `now` kommt immer von außen (siehe `clockOf`).
 */
export type BarracksId = 'krieger' | 'tank' | 'gift' | 'spezial';
export type BuildingId = 'gruft' | 'grube' | BarracksId;

export interface BuildingType {
  name: string;
  /** Kurz fürs Schild. */
  short: string;
  text: string;
  /** Gammelfleisch für Stufe 2 und Stufe 3. */
  cost: Record<2 | 3, number>;
  /** Zombies, die hier nachwachsen und aufgewertet werden. */
  units?: UnitId[];
}

export const BUILDINGS: Record<BuildingId, BuildingType> = {
  gruft: {
    name: 'Hauptgruft',
    short: 'Hauptgruft',
    text: 'Das Herz deiner Basis. Kein anderes Gebäude kann eine höhere Stufe haben als sie.',
    cost: { 2: 1000, 3: 3000 },
  },
  grube: {
    name: 'Fleischgrube',
    short: 'Fleischgrube',
    text: 'Hier sammelt sich Gammelfleisch, auch wenn du nicht spielst. Irgendwann ist die Grube voll, also schau vorbei.',
    cost: { 2: 400, 3: 1200 },
  },
  krieger: {
    name: 'Krieger-Kaserne',
    short: 'Krieger',
    text: 'Ein Unterstand voller Spaten und schlechter Laune.',
    cost: { 2: 600, 3: 2000 },
    units: ['grabenbrecher', 'eisenkarl', 'saegeschwester', 'aderlasser'],
  },
  tank: {
    name: 'Tank-Kaserne',
    short: 'Tanks',
    text: 'Dicke Mauern für dicke Zombies.',
    cost: { 2: 600, 3: 2000 },
    units: ['schlammwanst', 'flickenmann', 'grufthueter'],
  },
  gift: {
    name: 'Gift- und Schützen-Kaserne',
    short: 'Gift & Schützen',
    text: 'Unten blubbert die Brühe, oben vom Turm wird geschossen.',
    cost: { 2: 600, 3: 2000 },
    units: ['siffer', 'knochenschuetze', 'messerjule'],
  },
  spezial: {
    name: 'Spezialisten-Kaserne',
    short: 'Spezialisten',
    text: 'Für alle, die durch Rohre kriechen oder plötzlich explodieren.',
    cost: { 2: 600, 3: 2000 },
    units: ['rohrkriecher', 'blindgaenger', 'schlot', 'traenenclown', 'schocker', 'klagefrau'],
  },
};

export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];
export const BARRACKS_IDS = BUILDING_IDS.filter((id): id is BarracksId => !!BUILDINGS[id].units);

export const barracksOf = (unit: UnitId): BarracksId | undefined => BARRACKS_IDS.find((id) => BUILDINGS[id].units!.includes(unit));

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

/** Eine Kaserne steht, sobald du den ersten passenden Zombie hast. */
export const isBuilt = (save: Save, id: BuildingId): boolean =>
  BUILDINGS[id].units?.some((unit) => save.collection.includes(unit)) ?? true;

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
export type Obstacle = { need: 'max' } | { need: 'built' } | { need: 'gruft'; stage: Stage } | { need: 'meat'; missing: number };

export function buildObstacle(save: Save, id: BuildingId): Obstacle | null {
  const stage = stageOf(save, id);
  if (stage === MAX_STAGE) return { need: 'max' };
  if (!isBuilt(save, id)) return { need: 'built' };
  const next = (stage + 1) as 2 | 3;
  if (id !== 'gruft' && stageOf(save, 'gruft') < next) return { need: 'gruft', stage: next };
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
  const home = barracksOf(unit);
  if (!home) return;
  const times = growing(save, unit, now);
  if (times.length >= maxCopies(unit)) return;
  save.healing[unit] = [...times, now + BREED_TIME[stageOf(save, home)]].sort((a, b) => a - b);
}

/** Wann die nächsten Gefallenen dieser Sorte fertig sind, der früheste zuerst. */
export const growing = (save: Save, unit: UnitId, now: number): number[] => (save.healing[unit] ?? []).filter((time) => time > now);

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

export type TrainObstacle = { need: 'max' } | { need: 'unknown' } | { need: 'barracks'; stage: Stage } | { need: 'copies'; missing: number };

export function trainObstacle(save: Save, unit: UnitId): TrainObstacle | null {
  const stage = unitStage(save, unit);
  const home = barracksOf(unit);
  if (stage === MAX_STAGE || !home) return { need: 'max' };
  if (!save.collection.includes(unit)) return { need: 'unknown' };
  const next = (stage + 1) as 2 | 3;
  if (stageOf(save, home) < next) return { need: 'barracks', stage: next };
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

/** Gibt es in diesem Gebäude gerade etwas zu tun? Für den Hinweis am Schild. */
export const hasOffer = (save: Save, id: BuildingId): boolean =>
  !buildObstacle(save, id) || !!BUILDINGS[id].units?.some((unit) => !trainObstacle(save, unit));

// --- Testhilfe ---

export function skipTime(save: Save, ms: number): void {
  save.skipped += ms;
}

/** Geschenk zum Ausprobieren: Gammelfleisch und Exemplare für alle bekannten Zombies. */
export function giveSupplies(save: Save): void {
  save.meat += 1000;
  for (const unit of save.collection) {
    if (barracksOf(unit)) save.copies[unit] = (save.copies[unit] ?? 0) + 10;
  }
}
