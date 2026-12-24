import { countSpecialists, DECK_SIZE, setCopies, type DeckCounts } from './deck';
import { LEVELS } from './levels';
import { UNITS, type UnitId } from './units';

/** Spielstand. Liegt nur im Browser dieses Geräts. */
export interface Save {
  /** Anzahl geschaffter Level, zugleich Index des nächsten. */
  cleared: number;
  collection: UnitId[];
  deck: DeckCounts;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
const KEY = 'mad-zombies-spielstand';
/** So viele Exemplare eines neuen Zombies wandern von selbst ins Deck. */
const WELCOME_COPIES = 4;

export const newSave = (): Save => ({ cleared: 0, collection: ['schlurfer'], deck: {} });

export function loadSave(storage: Storage): Save {
  try {
    const data = JSON.parse(storage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (!data || !Array.isArray(data.collection)) return newSave();
    const known = data.collection.filter((id) => Object.hasOwn(UNITS, id));
    const collection = [...new Set<UnitId>(['schlurfer', ...known])];
    let deck: DeckCounts = {};
    for (const id of collection) {
      if (id !== 'schlurfer') deck = setCopies(deck, id, Math.floor(Number(data.deck?.[id])) || 0);
    }
    const cleared = Math.min(LEVELS.length, Math.max(0, Math.floor(Number(data.cleared)) || 0));
    return { cleared, collection, deck };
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

/** Verbucht einen Sieg. Gibt den neuen Zombie zurück, falls sich einer anschließt. */
export function recordWin(save: Save, levelIndex: number): UnitId | null {
  save.cleared = Math.max(save.cleared, levelIndex + 1);
  const { reward } = LEVELS[levelIndex];
  if (save.collection.includes(reward)) return null;
  save.collection.push(reward);
  const free = DECK_SIZE - countSpecialists(save.deck);
  save.deck = setCopies(save.deck, reward, Math.min(WELCOME_COPIES, free));
  return reward;
}
