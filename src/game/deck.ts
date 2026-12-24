import { UNITS, type UnitId } from './units';

/** Freie Plätze füllen Schlurfer auf. Im späteren Ranked belegt der König einen der Plätze. */
export const DECK_SIZE = 20;
export const MAX_COPIES = 5;

/** So oft darf dieser Zombie ins Deck, Special-Zombies sind einmalig. */
export const maxCopies = (id: UnitId): number => (UNITS[id].sidequest ? 1 : MAX_COPIES);

export type DeckCounts = Partial<Record<UnitId, number>>;

export const countSpecialists = (deck: DeckCounts): number =>
  Object.entries(deck).reduce((sum, [id, n]) => sum + (id === 'schlurfer' ? 0 : n), 0);

export function buildArmy(deck: DeckCounts): UnitId[] {
  const army = (Object.entries(deck) as [UnitId, number][]).flatMap(([id, n]) =>
    id === 'schlurfer' ? [] : Array<UnitId>(Math.min(n, maxCopies(id))).fill(id),
  );
  army.length = Math.min(army.length, DECK_SIZE);
  while (army.length < DECK_SIZE) army.push('schlurfer');
  return army;
}

/** Neue Anzahl eines Zombies, begrenzt durch freie Plätze und Höchstzahl. */
export function setCopies(deck: DeckCounts, id: UnitId, copies: number): DeckCounts {
  const free = DECK_SIZE - countSpecialists({ ...deck, [id]: 0 });
  return { ...deck, [id]: Math.max(0, Math.min(copies, maxCopies(id), free)) };
}
