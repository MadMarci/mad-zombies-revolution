import type { DeckCounts } from './deck';
import type { UnitId } from './units';

export interface Level {
  name: string;
  story: string;
  /** Deck des Gegners, Rest sind Schlurfer. */
  enemies: DeckCounts;
  /** Anteil des normalen Lebens der Gegner. */
  enemyHealth: number;
  /** Bedenkzeit des Gegners zwischen zwei Karten in Sekunden. */
  enemyDelay: number;
  /** Schließt sich beim ersten Sieg an. */
  reward: UnitId;
}

export const LEVELS: Level[] = [
  {
    name: 'Das Massengrab',
    story: 'Du wachst zwischen Toten auf, und sie hören auf dich. Leider hört am Grubenrand auch jemand auf den Grabwächter.',
    enemies: {},
    enemyHealth: 0.7,
    enemyDelay: 5,
    reward: 'grabenbrecher',
  },
  {
    name: 'Der alte Schützengraben',
    story: 'Tote Soldaten graben hier noch immer. Räum den Graben, dann graben sie für dich.',
    enemies: { grabenbrecher: 4 },
    enemyHealth: 0.75,
    enemyDelay: 4,
    reward: 'schlammwanst',
  },
  {
    name: 'Der Abwasserkanal',
    story: 'Aus dem Kanal quillt etwas Dickes. Und hinter ihm würgt es grün.',
    enemies: { schlammwanst: 3, siffer: 2, grabenbrecher: 2 },
    enemyHealth: 0.75,
    enemyDelay: 3.5,
    reward: 'siffer',
  },
  {
    name: 'Der Glockenturm',
    story: 'Vom Turm klappern Schüsse. Hol die Schützen herunter.',
    enemies: { knochenschuetze: 5, grabenbrecher: 4, schlammwanst: 2 },
    enemyHealth: 0.8,
    enemyDelay: 3,
    reward: 'knochenschuetze',
  },
  {
    name: 'Die Schleusen',
    story: 'Die Gullydeckel wackeln. Sie kommen von hinten, also pass auf deine Schützen auf.',
    enemies: { rohrkriecher: 5, siffer: 4, schlammwanst: 4 },
    enemyHealth: 0.88,
    enemyDelay: 2,
    reward: 'rohrkriecher',
  },
  {
    name: 'Das Munitionslager',
    story: 'Es tickt. Und es läuft auf dich zu.',
    enemies: { blindgaenger: 5, siffer: 5, schlammwanst: 4, grabenbrecher: 4 },
    enemyHealth: 1,
    enemyDelay: 1,
    reward: 'blindgaenger',
  },
];
