import { countSpecialists, DECK_SIZE, setCopies, type DeckCounts } from './deck';
import { LEVELS, type Level, type LevelId } from './levels';
import { UNITS, type UnitId } from './units';

/** Spielstand. Liegt nur im Browser dieses Geräts. */
export interface Save {
  /** Geschaffte Level mit Bestzeit in Sekunden. null = geschafft, bevor es Zeiten gab. */
  records: Partial<Record<LevelId, number | null>>;
  collection: UnitId[];
  deck: DeckCounts;
  /** Gesammelte Exemplare je Zombie, später für Upgrades. */
  copies: Partial<Record<UnitId, number>>;
  /** Gammelfleisch, die Währung für den Ausbau der Basis. */
  meat: number;
  /** Särge in Folge ohne seltenen Zombie. */
  dry: number;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
const KEY = 'mad-zombies-spielstand';
/** So viele Exemplare eines neuen Zombies wandern von selbst ins Deck. */
const WELCOME_COPIES = 4;

export const newSave = (): Save => ({ records: {}, collection: ['schlurfer'], deck: {}, copies: {}, meat: 0, dry: 0 });

const count = (value: unknown): number => Math.max(0, Math.floor(Number(value)) || 0);

export function loadSave(storage: Storage): Save {
  try {
    const data = JSON.parse(storage.getItem(KEY) ?? 'null') as (Partial<Save> & { cleared?: number }) | null;
    if (!data || !Array.isArray(data.collection)) return newSave();
    const known = data.collection.filter((id) => Object.hasOwn(UNITS, id));
    const collection = [...new Set<UnitId>(['schlurfer', ...known])];
    let deck: DeckCounts = {};
    for (const id of collection) {
      if (id !== 'schlurfer') deck = setCopies(deck, id, count(data.deck?.[id]));
    }
    const records: Save['records'] = {};
    for (const [i, { id }] of LEVELS.entries()) {
      const time = data.records?.[id];
      if (typeof time === 'number' && time > 0) records[id] = time;
      // Alte Spielstände kannten nur die Anzahl der ersten sechs Level, der Reihe nach.
      else if (time === null || (!data.records && i < Math.min(6, count(data.cleared)))) records[id] = null;
    }
    const copies: Save['copies'] = {};
    for (const id of Object.keys(UNITS) as UnitId[]) {
      if (count(data.copies?.[id])) copies[id] = count(data.copies?.[id]);
    }
    return { records, collection, deck, copies, meat: count(data.meat), dry: count(data.dry) };
  } catch {
    return newSave(); // gesperrter oder kaputter Speicher: neu anfangen statt abstürzen
  }
}

export function storeSave(storage: Storage, save: Save): void {
  try {
    storage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Privater Modus ohne Speicher: Spiel läuft weiter, nur ohne Speichern.
  }
}

export const isCleared = (save: Save, id: string): boolean => Object.hasOwn(save.records, id);

/** Ein Weg reicht: Offen ist, was hinter mindestens einem geschafften Ort liegt. */
export const isOpen = (save: Save, place: { after: readonly string[] }): boolean =>
  !place.after.length || place.after.some((id) => isCleared(save, id));

/** Index des nächsten offenen Levels, oder des letzten, wenn alles geschafft ist. */
export function nextLevel(save: Save): number {
  const next = LEVELS.findIndex((level: Level) => isOpen(save, level) && !isCleared(save, level.id));
  return next < 0 ? LEVELS.length - 1 : next;
}

/** Nimmt einen neuen Zombie auf. false, wenn er schon da war. */
export function addUnit(save: Save, id: UnitId): boolean {
  if (save.collection.includes(id)) return false;
  save.collection.push(id);
  const free = DECK_SIZE - countSpecialists(save.deck);
  save.deck = setCopies(save.deck, id, Math.min(WELCOME_COPIES, free));
  return true;
}
