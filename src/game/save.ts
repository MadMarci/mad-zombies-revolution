import { countSpecialists, DECK_SIZE, maxCopies, setCopies, type DeckCounts } from './deck';
import { LEVELS, type Level } from './levels';
import type { BuildingId } from './buildings';
import { isTrainable, type Upgrade } from './upgrades';
import { UNITS, type UnitId } from './units';

/** Spielstand. Liegt nur im Browser dieses Geräts. */
export interface Save {
  /** Geschaffte Level mit Bestzeit in Sekunden. null = geschafft, bevor es Zeiten gab. */
  records: Partial<Record<string, number | null>>;
  collection: UnitId[];
  deck: DeckCounts;
  /** Gesammelte Exemplare je Zombie, bezahlen seine Stufen. */
  copies: Partial<Record<UnitId, number>>;
  /** Gammelfleisch, die Währung für den Ausbau der Basis. */
  meat: number;
  /** Särge in Folge ohne seltenen Zombie. */
  dry: number;
  /** Ausgebaute Gebäude. Was fehlt, ist auf Stufe 1. */
  buildings: Partial<Record<BuildingId, 2 | 3>>;
  /** Stufe und Weg je Zombie. Was fehlt, ist auf Stufe 1. */
  upgrades: Partial<Record<UnitId, Upgrade>>;
  /** Gefallene: Zeitpunkte in Millisekunden, zu denen sie nachgezüchtet sind. */
  healing: Partial<Record<UnitId, number[]>>;
  /** Seit wann sich die Fleischgrube füllt. 0 = noch nie (siehe `settle`). */
  pitSince: number;
  /** So viele Millisekunden hat die Testhilfe vorgespult. */
  skipped: number;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
const KEY = 'mad-zombies-spielstand';
/** Alte Spielstände kannten nur die Anzahl dieser Level, der Reihe nach. */
const FIRST_LEVELS = ['massengrab', 'schuetzengraben', 'abwasserkanal', 'glockenturm', 'schleusen', 'munitionslager'];
/** So viele Exemplare eines neuen Zombies wandern von selbst ins Deck. */
const WELCOME_COPIES = 4;

export const newSave = (): Save => ({
  records: {},
  collection: ['schlurfer'],
  deck: {},
  copies: {},
  meat: 0,
  dry: 0,
  buildings: {},
  upgrades: {},
  healing: {},
  pitSince: 0,
  skipped: 0,
});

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
    const old = data.records ? [] : FIRST_LEVELS.slice(0, count(data.cleared));
    for (const { id } of LEVELS) {
      const time = data.records?.[id];
      if (typeof time === 'number' && time > 0) records[id] = time;
      else if (time === null || old.includes(id)) records[id] = null;
    }
    const copies: Save['copies'] = {};
    for (const id of Object.keys(UNITS) as UnitId[]) {
      if (count(data.copies?.[id])) copies[id] = count(data.copies?.[id]);
    }
    const buildings: Save['buildings'] = {};
    for (const id of ['gruft', 'grube', 'krieger', 'tank', 'gift', 'spezial'] as const) {
      const stage = data.buildings?.[id];
      if (stage === 2 || stage === 3) buildings[id] = stage;
    }
    const upgrades: Save['upgrades'] = {};
    const healing: Save['healing'] = {};
    for (const id of collection.filter(isTrainable)) {
      const { stage, path } = data.upgrades?.[id] ?? {};
      if ((stage === 2 || stage === 3) && (path === 'a' || path === 'b')) upgrades[id] = { stage, path };
      const times = data.healing?.[id];
      if (Array.isArray(times)) healing[id] = times.map(count).filter(Boolean).slice(0, maxCopies(id));
    }
    return {
      records,
      collection,
      deck,
      copies,
      meat: count(data.meat),
      dry: count(data.dry),
      buildings,
      upgrades,
      healing,
      pitSince: count(data.pitSince),
      skipped: count(data.skipped),
    };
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

/** Offen ist, was geschafft ist oder hinter mindestens einem geschafften Ort liegt. */
export const isOpen = (save: Save, place: { id: string; after: readonly string[] }): boolean =>
  !place.after.length || isCleared(save, place.id) || place.after.some((id) => isCleared(save, id));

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
