import type { DeckCounts } from './deck';
import type { UnitId } from './units';

export type LevelId =
  | 'massengrab'
  | 'schuetzengraben'
  | 'abwasserkanal'
  | 'glockenturm'
  | 'schleusen'
  | 'munitionslager'
  | 'klaerwerk'
  | 'sperrzone';

export interface Level {
  /** Steht im Spielstand, also nie umbenennen. */
  id: LevelId;
  name: string;
  story: string;
  /** Deck des Gegners, Rest sind Schlurfer. */
  enemies: DeckCounts;
  /** Anteil des normalen Lebens der Gegner. */
  enemyHealth: number;
  /** Bedenkzeit des Gegners zwischen zwei Karten in Sekunden. */
  enemyDelay: number;
  /** Offen, sobald eines dieser Level geschafft ist. Leer = von Anfang an offen. */
  after: LevelId[];
  /** Schließt sich beim ersten Sieg an. */
  reward?: UnitId;
  /** Schwierigkeit von 1 bis 4, bestimmt den Inhalt der Särge (siehe rewards.ts). */
  stage: 1 | 2 | 3 | 4;
  /** Kampfzeit in Sekunden, unter der es den besseren Sarg gibt. */
  iron: number;
  blood: number;
  /** Zombies, die in den Särgen dieses Levels liegen können. */
  loot: { common: UnitId[]; rare: UnitId[] };
}

export const LEVELS: Level[] = [
  {
    id: 'massengrab',
    name: 'Das Massengrab',
    story: 'Du wachst zwischen Toten auf, und sie hören auf dich. Leider hört am Grubenrand auch jemand auf den Grabwächter.',
    enemies: {},
    enemyHealth: 0.7,
    enemyDelay: 5,
    after: [],
    reward: 'grabenbrecher',
    stage: 1,
    iron: 30,
    blood: 18,
    loot: { common: ['grabenbrecher'], rare: ['rohrkriecher', 'blindgaenger'] },
  },
  {
    id: 'schuetzengraben',
    name: 'Der alte Schützengraben',
    story: 'Tote Soldaten graben hier noch immer. Räum den Graben, dann graben sie für dich.',
    enemies: { grabenbrecher: 4 },
    enemyHealth: 0.75,
    enemyDelay: 4,
    after: ['massengrab'],
    reward: 'schlammwanst',
    stage: 1,
    iron: 28,
    blood: 18,
    loot: { common: ['grabenbrecher', 'schlammwanst'], rare: ['rohrkriecher', 'blindgaenger'] },
  },
  {
    id: 'abwasserkanal',
    name: 'Der Abwasserkanal',
    story: 'Aus dem Kanal quillt etwas Dickes. Und hinter ihm würgt es grün.',
    enemies: { schlammwanst: 3, siffer: 2, grabenbrecher: 2 },
    enemyHealth: 0.75,
    enemyDelay: 3.5,
    after: ['schuetzengraben'],
    reward: 'siffer',
    stage: 2,
    iron: 34,
    blood: 21,
    loot: { common: ['grabenbrecher', 'schlammwanst', 'siffer'], rare: ['rohrkriecher', 'blindgaenger'] },
  },
  {
    id: 'glockenturm',
    name: 'Der Glockenturm',
    story: 'Vom Turm klappern Schüsse. Hol die Schützen herunter.',
    enemies: { knochenschuetze: 5, grabenbrecher: 4, schlammwanst: 2 },
    enemyHealth: 0.8,
    enemyDelay: 3,
    after: ['abwasserkanal'],
    reward: 'knochenschuetze',
    stage: 2,
    iron: 28,
    blood: 18,
    loot: { common: ['grabenbrecher', 'knochenschuetze'], rare: ['blindgaenger'] },
  },
  {
    id: 'schleusen',
    name: 'Die Schleusen',
    story: 'Die Gullydeckel wackeln. Sie kommen von hinten, also pass auf deine Schützen auf.',
    enemies: { rohrkriecher: 5, siffer: 4, schlammwanst: 4 },
    enemyHealth: 0.88,
    enemyDelay: 2,
    after: ['abwasserkanal'],
    reward: 'rohrkriecher',
    stage: 2,
    iron: 38,
    blood: 23,
    loot: { common: ['schlammwanst', 'siffer'], rare: ['rohrkriecher'] },
  },
  {
    id: 'munitionslager',
    name: 'Das Munitionslager',
    story: 'Es tickt. Und es läuft auf dich zu.',
    enemies: { blindgaenger: 5, siffer: 5, schlammwanst: 4, grabenbrecher: 4 },
    enemyHealth: 1,
    enemyDelay: 1,
    after: ['glockenturm'],
    reward: 'blindgaenger',
    stage: 3,
    iron: 44,
    blood: 27,
    loot: { common: ['grabenbrecher', 'knochenschuetze'], rare: ['blindgaenger'] },
  },
  {
    id: 'klaerwerk',
    name: 'Das Klärwerk',
    story: 'In den Becken schwimmt, was die Stadt vergessen wollte. Jemand rührt noch immer um.',
    enemies: { siffer: 5, schlammwanst: 5, rohrkriecher: 5, blindgaenger: 2 },
    enemyHealth: 1,
    enemyDelay: 1.3,
    after: ['schleusen'],
    stage: 4,
    iron: 42,
    blood: 26,
    loot: { common: ['schlammwanst', 'siffer'], rare: ['rohrkriecher'] },
  },
  {
    id: 'sperrzone',
    name: 'Die Sperrzone',
    story: 'Halt, wer da? Die Wachen sind seit Jahren tot, aber abgelöst hat sie keiner.',
    enemies: { knochenschuetze: 5, blindgaenger: 4, grabenbrecher: 5, schlammwanst: 4 },
    enemyHealth: 1,
    enemyDelay: 1.2,
    after: ['munitionslager'],
    stage: 4,
    iron: 40,
    blood: 26,
    loot: { common: ['grabenbrecher', 'knochenschuetze'], rare: ['blindgaenger'] },
  },
];

/** Orte, die man auf der Karte schon sieht, aber noch nicht spielen kann. */
export type TeaserId = 'morast' | 'rost' | 'giesserei' | 'schloss';
export type PlaceId = LevelId | TeaserId;

export interface Teaser {
  id: TeaserId;
  kind: 'boss' | 'side';
  name: string;
  story: string;
  after: PlaceId[];
}

export const TEASERS: Teaser[] = [
  {
    id: 'morast',
    kind: 'boss',
    name: 'Mutter Morast',
    story: 'Die Chefin des Wasserwerks schloss einst die Schleusen, um die Stadt zu retten. Sie wartet unten im Sumpf auf dich.',
    after: ['klaerwerk'],
  },
  {
    id: 'rost',
    kind: 'boss',
    name: 'Oberst Rost',
    story: 'Er bewacht die Sperrzone, obwohl niemand mehr lebt, der es ihm befohlen hat.',
    after: ['sperrzone'],
  },
  {
    id: 'giesserei',
    kind: 'side',
    name: 'Die alte Gießerei',
    story: 'Der Ofen ist nie ausgegangen. Und der letzte Arbeiter hat nie Feierabend gemacht.',
    after: ['klaerwerk'],
  },
  {
    id: 'schloss',
    kind: 'boss',
    name: 'Das Blutschloss',
    story: 'Hinter dem Nebel brennt noch Licht. Dort lädt Gräfin Karmesin zum Essen ein.',
    after: ['morast', 'rost'],
  },
];
