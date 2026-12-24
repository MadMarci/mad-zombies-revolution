import type { UnitId } from './units';

/** Ein Deck kennt nur seine Zombies. Wie sie aufgestellt werden, entscheidet der Kampfmodus. */
export interface Deck {
  id: string;
  name: string;
  motto: string;
  units: UnitId[];
  /** Erklärt Einsteigern Schritt für Schritt, wie und warum die Kombo funktioniert. */
  combo: { name: string; steps: string[] };
}

export const DECKS: Deck[] = [
  {
    id: 'kanalbrut',
    name: 'Kanalbrut',
    motto: 'Vergiften, aussitzen, zuschlagen',
    units: ['siffer', 'schlammwanst', 'rohrkriecher'],
    combo: {
      name: 'Giftfalle',
      steps: [
        'Siffer legt mehrere Gift auf ein Ziel.',
        'Schlammwanst macht sich breit und schützt die anderen, während das Gift wirkt.',
        'Rohrkriecher schlägt aus dem Gully zu: Jedes Gift auf dem Ziel macht ihn stärker.',
      ],
    },
  },
  {
    id: 'kompanie',
    name: 'Verlorene Kompanie',
    motto: 'Zielen, stürmen, sprengen',
    units: ['grabenbrecher', 'knochenschuetze', 'blindgaenger'],
    combo: {
      name: 'Feuerbefehl',
      steps: [
        'Knochenschütze markiert ein Ziel mit dem Fadenkreuz.',
        'Grabenbrecher stürmt darauf los: Markierte Ziele nehmen 50 % mehr Schaden.',
        'Blindgänger zündet, wenn er fast am Ende ist, und reißt eine ganze Reihe mit.',
      ],
    },
  },
];
