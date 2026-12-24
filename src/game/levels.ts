import type { DeckCounts } from './deck';
import type { UnitId } from './units';

/** Fünf Gebiete, jedes gehört einer Bande mit eigenem Boss. */
export type RegionId = 'kanal' | 'kompanie' | 'zirkus' | 'station' | 'adel';

/** So viele Level hat eine Etappe, und so viele Etappen liegen vor jedem Boss. */
export const STAGE_LEVELS = 10;
export const STAGES = 5;
export const REGION_LEVELS = STAGE_LEVELS * STAGES;

export interface Level {
  /** Steht im Spielstand, also nie umbenennen. */
  id: string;
  name: string;
  story: string;
  /** Gebiet, null = Tutorial. */
  region: RegionId | null;
  /** Platz im Tutorial oder im Gebiet, ab 1. */
  number: number;
  /** Nebenquest: zählt nicht zu den 50 Leveln. `number` ist dann das Level, hinter dem sie abzweigt. */
  side?: boolean;
  /** Deck des Gegners, Rest sind Schlurfer. */
  enemies: DeckCounts;
  /** Anteil des normalen Lebens der Gegner. */
  enemyHealth: number;
  /** Bedenkzeit des Gegners zwischen zwei Karten in Sekunden. */
  enemyDelay: number;
  /** Offen, sobald eines dieser Level geschafft ist. Leer = von Anfang an offen. */
  after: string[];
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

const TUTORIAL: Level[] = [
  {
    id: 'massengrab',
    name: 'Das Massengrab',
    story: 'Du wachst zwischen Toten auf, und sie hören auf dich. Leider hört am Grubenrand auch jemand auf den Grabwächter.',
    region: null,
    number: 1,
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
    region: null,
    number: 2,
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
    region: null,
    number: 3,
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
];

interface Row extends Pick<Level, 'name' | 'story' | 'enemies' | 'enemyHealth' | 'enemyDelay' | 'iron' | 'blood' | 'reward'> {
  /** Nur für Level, die schon vor den Gebieten im Spielstand standen. */
  id?: string;
}

const levelId = (region: RegionId, number: number) => `${region}-${number}`;

/** Reiht die gebauten Level eines Gebiets hintereinander. Das erste hängt am Ende des Tutorials. */
function route(region: RegionId, loot: Level['loot'], rows: Row[]): Level[] {
  const ids = rows.map((row, i) => row.id ?? levelId(region, i + 1));
  return rows.map((row, i) => ({
    ...row,
    id: ids[i],
    region,
    number: i + 1,
    after: [i ? ids[i - 1] : TUTORIAL[TUTORIAL.length - 1].id],
    stage: i < 3 ? 2 : i < 7 ? 3 : 4,
    loot,
  }));
}

const KANAL = route('kanal', { common: ['schlammwanst', 'siffer'], rare: ['rohrkriecher'] }, [
  {
    id: 'schleusen',
    name: 'Die Schleusen',
    story: 'Die Gullydeckel wackeln. Sie kommen von hinten, also pass auf deine Schützen auf.',
    enemies: { rohrkriecher: 5, siffer: 4, schlammwanst: 4 },
    enemyHealth: 0.88,
    enemyDelay: 2,
    reward: 'rohrkriecher',
    iron: 38,
    blood: 23,
  },
  {
    name: 'Der Rattensteg',
    story: 'Die Ratten sind längst weg. Die wussten schon, warum.',
    enemies: { rohrkriecher: 5, grabenbrecher: 4 },
    enemyHealth: 0.85,
    enemyDelay: 2,
    iron: 22,
    blood: 16,
  },
  {
    name: 'Das Pumpwerk',
    story: 'Die Pumpe läuft noch. Nur Wasser pumpt sie schon lange nicht mehr.',
    enemies: { schlammwanst: 5, grabenbrecher: 4 },
    enemyHealth: 0.9,
    enemyDelay: 2,
    iron: 29,
    blood: 20,
  },
  {
    name: 'Die Faulgrube',
    story: 'Halt die Luft an. Falls du noch welche brauchst.',
    enemies: { siffer: 5, schlammwanst: 3 },
    enemyHealth: 0.95,
    enemyDelay: 1.8,
    iron: 26,
    blood: 17,
  },
  {
    name: 'Der Ertrunkenenhafen',
    story: 'Hier legen Boote an, die nie losgefahren sind.',
    enemies: { siffer: 4, rohrkriecher: 5, grabenbrecher: 3 },
    enemyHealth: 0.95,
    enemyDelay: 1.8,
    iron: 27,
    blood: 18,
  },
  {
    name: 'Die Krötenbrücke',
    story: 'Unter der Brücke quakt etwas. Es hat Hände.',
    enemies: { schlammwanst: 5, siffer: 4, grabenbrecher: 4 },
    enemyHealth: 0.95,
    enemyDelay: 1.6,
    iron: 38,
    blood: 22,
  },
  {
    name: 'Das Sieb',
    story: 'Was hier hängen bleibt, war mal jemand. Einige zappeln noch.',
    enemies: { rohrkriecher: 5, schlammwanst: 5, blindgaenger: 2 },
    enemyHealth: 0.95,
    enemyDelay: 1.6,
    iron: 30,
    blood: 20,
  },
  {
    name: 'Die Blubberteiche',
    story: 'Jede Blase ist ein letzter Atemzug. Es blubbert ziemlich viel.',
    enemies: { siffer: 5, schlammwanst: 5, grabenbrecher: 5 },
    enemyHealth: 1,
    enemyDelay: 1.5,
    iron: 45,
    blood: 30,
  },
  {
    name: 'Der Überlauf',
    story: 'Alles, was oben zu viel war, ist hier unten gelandet. Und hat Hunger.',
    enemies: { rohrkriecher: 5, siffer: 5, grabenbrecher: 5 },
    enemyHealth: 1,
    enemyDelay: 1.4,
    iron: 32,
    blood: 20,
  },
  {
    id: 'klaerwerk',
    name: 'Das Klärwerk',
    story: 'In den Becken schwimmt, was die Stadt vergessen wollte. Jemand rührt noch immer um.',
    enemies: { siffer: 5, schlammwanst: 5, rohrkriecher: 5, blindgaenger: 2 },
    enemyHealth: 1,
    enemyDelay: 1.3,
    iron: 42,
    blood: 26,
  },
]);

const KOMPANIE = route('kompanie', { common: ['grabenbrecher', 'knochenschuetze'], rare: ['blindgaenger'] }, [
  {
    id: 'glockenturm',
    name: 'Der Glockenturm',
    story: 'Vom Turm klappern Schüsse. Hol die Schützen herunter.',
    enemies: { knochenschuetze: 5, grabenbrecher: 4, schlammwanst: 2 },
    enemyHealth: 0.8,
    enemyDelay: 3,
    reward: 'knochenschuetze',
    iron: 28,
    blood: 18,
  },
  {
    name: 'Der Drahtverhau',
    story: 'Im Stacheldraht hängt noch die halbe dritte Kompanie. Die andere Hälfte sucht sie.',
    enemies: { grabenbrecher: 5, knochenschuetze: 3 },
    enemyHealth: 0.85,
    enemyDelay: 2.4,
    iron: 24,
    blood: 17,
  },
  {
    name: 'Die Feldküche',
    story: 'Es gibt seit Jahren denselben Eintopf. Frag nicht, wen.',
    enemies: { schlammwanst: 5, knochenschuetze: 4 },
    enemyHealth: 0.88,
    enemyDelay: 2.2,
    iron: 28,
    blood: 20,
  },
  {
    name: 'Das Lazarett',
    story: 'Der Arzt hat alle entlassen. Gegangen ist keiner.',
    enemies: { siffer: 4, grabenbrecher: 5, knochenschuetze: 3 },
    enemyHealth: 0.92,
    enemyDelay: 2,
    iron: 24,
    blood: 17,
  },
  {
    id: 'munitionslager',
    name: 'Das Munitionslager',
    story: 'Es tickt. Und es läuft auf dich zu.',
    enemies: { blindgaenger: 5, siffer: 5, schlammwanst: 4, grabenbrecher: 4 },
    enemyHealth: 1,
    enemyDelay: 1,
    reward: 'blindgaenger',
    iron: 44,
    blood: 27,
  },
  {
    name: 'Das Minenfeld',
    story: 'Bitte nur auf die markierten Stellen treten. Die Markierungen sind leider explodiert.',
    enemies: { blindgaenger: 5, grabenbrecher: 5, siffer: 4 },
    enemyHealth: 0.95,
    enemyDelay: 1.7,
    iron: 26,
    blood: 17,
  },
  {
    name: 'Der Panzerfriedhof',
    story: 'Rost auf Rost. In einem der Türme klopft jemand von innen.',
    enemies: { schlammwanst: 5, blindgaenger: 3, knochenschuetze: 4 },
    enemyHealth: 0.95,
    enemyDelay: 1.6,
    iron: 32,
    blood: 20,
  },
  {
    name: 'Der Funkturm',
    story: 'Die Durchsage läuft in Schleife: Verstärkung kommt morgen.',
    enemies: { knochenschuetze: 5, rohrkriecher: 4, grabenbrecher: 4 },
    enemyHealth: 1,
    enemyDelay: 1.5,
    iron: 30,
    blood: 21,
  },
  {
    name: 'Der Exerzierplatz',
    story: 'Sie marschieren noch immer im Kreis. Jetzt drehen sie sich zu dir um.',
    enemies: { grabenbrecher: 5, knochenschuetze: 5, schlammwanst: 5 },
    enemyHealth: 1,
    enemyDelay: 1.4,
    iron: 36,
    blood: 27,
  },
  {
    id: 'sperrzone',
    name: 'Die Sperrzone',
    story: 'Halt, wer da? Die Wachen sind seit Jahren tot, aber abgelöst hat sie keiner.',
    enemies: { knochenschuetze: 5, blindgaenger: 4, grabenbrecher: 5, schlammwanst: 4 },
    enemyHealth: 1,
    enemyDelay: 1.2,
    iron: 40,
    blood: 26,
  },
]);

/** Nebenquests. In ihren Särgen liegt der Special-Zombie, den sie freischalten. */
const SIDE_QUESTS: Level[] = [
  {
    id: 'giesserei',
    name: 'Die alte Gießerei',
    story: 'Der Ofen ist nie ausgegangen, und der letzte Arbeiter hat nie Feierabend gemacht. Bring Schützen mit, wer ihn anfasst, verbrennt sich.',
    region: 'kanal',
    number: 10,
    side: true,
    enemies: { schlot: 1, blindgaenger: 4, grabenbrecher: 5, schlammwanst: 3 },
    enemyHealth: 1,
    enemyDelay: 1.3,
    after: ['klaerwerk'],
    reward: 'schlot',
    stage: 4,
    iron: 40,
    blood: 25,
    loot: { common: ['schlammwanst', 'grabenbrecher'], rare: ['schlot'] },
  },
];

/** Alle spielbaren Level. */
export const LEVELS: Level[] = [...TUTORIAL, ...KANAL, ...KOMPANIE, ...SIDE_QUESTS];

export interface Region {
  id: RegionId;
  name: string;
  story: string;
  boss: { name: string; story: string };
}

export const REGIONS: Region[] = [
  {
    id: 'kanal',
    name: 'Die Kanäle',
    story: 'Hier unten haust die Kanalbrut: dick, giftig und immer da, wo du nicht hinschaust.',
    boss: { name: 'Mutter Morast', story: 'Die Chefin des Wasserwerks schloss einst die Schleusen, um die Stadt zu retten. Sie wartet unten im Sumpf auf dich.' },
  },
  {
    id: 'kompanie',
    name: 'Das Sperrgebiet',
    story: 'Die Verlorene Kompanie hält die Stellung. Dass der Krieg vorbei ist, hat ihr keiner gesagt.',
    boss: { name: 'Oberst Rost', story: 'Er bewacht die Sperrzone, obwohl niemand mehr lebt, der es ihm befohlen hat.' },
  },
  {
    id: 'zirkus',
    name: 'Der Totenzirkus',
    story: 'Das Karussell dreht sich noch, und aus dem Zelt kommt Applaus. Das Publikum ist seit Jahren tot.',
    boss: { name: 'Direktor Makaber', story: 'Seine Vorstellung hat nie aufgehört. Er sucht nur noch den richtigen Hauptgewinn: dich.' },
  },
  {
    id: 'station',
    name: 'Station 13',
    story: 'In der alten Klinik brennt grünes Licht. Die Patienten sind genäht, geladen und schlecht gelaunt.',
    boss: { name: 'Professor Naht', story: 'Er hat schon jeden Patienten gerettet. Manche sogar mehrmals, und nie am Stück.' },
  },
  {
    id: 'adel',
    name: 'Das Blutschloss',
    story: 'Hinter dem Nebel brennt noch Licht. Der Blutadel hat die Tafel gedeckt.',
    boss: { name: 'Gräfin Karmesin', story: 'Sie lädt zum Essen ein. Auf der Karte stehst du.' },
  },
];

export const levelsOf = (region: RegionId): Level[] => LEVELS.filter((level) => level.region === region && !level.side);

/** Ein Kreis auf einer Karte. */
export interface Spot {
  id: string;
  /** soon = Level, das es noch nicht gibt, next = Tor zur nächsten Etappe. */
  kind: 'level' | 'soon' | 'region' | 'next' | 'boss' | 'side';
  name: string;
  /** Hier geht es weiter, sobald eines davon geschafft ist. */
  after: string[];
  level?: Level;
  region?: Region;
  story?: string;
}

const levelSpot = (level: Level): Spot => ({ id: level.id, kind: 'level', name: level.name, after: level.after, level });

/** Die Übersicht: kurzes Tutorial, dann gehen alle fünf Wege auf einmal ab. */
export const OVERVIEW: Spot[] = [
  ...TUTORIAL.map(levelSpot),
  ...REGIONS.map((region): Spot => ({ id: region.id, kind: 'region', name: region.name, after: [TUTORIAL[TUTORIAL.length - 1].id], region })),
];

/** Eine Etappe (ab 1) eines Gebiets: zehn Kreise, dahinter die nächste Etappe oder der Boss. */
export function stageSpots(id: RegionId, stage: number): Spot[] {
  const region = REGIONS.find((r) => r.id === id)!;
  const built = levelsOf(id);
  const idAt = (number: number) => built[number - 1]?.id ?? levelId(id, number);
  const first = (stage - 1) * STAGE_LEVELS + 1;
  const spots = Array.from({ length: STAGE_LEVELS }, (_, i): Spot => {
    const number = first + i;
    const level = built[number - 1];
    return level ? levelSpot(level) : { id: idAt(number), kind: 'soon', name: `Level ${number}`, after: number > 1 ? [idAt(number - 1)] : [] };
  });
  const after = [idAt(first + STAGE_LEVELS - 1)];
  spots.push(
    stage < STAGES
      ? { id: 'weiter', kind: 'next', name: `Etappe ${stage + 1}`, after }
      : { id: 'boss', kind: 'boss', name: region.boss.name, story: region.boss.story, after },
  );
  const sides = SIDE_QUESTS.filter((level) => level.region === id && Math.ceil(level.number / STAGE_LEVELS) === stage);
  return [...spots, ...sides.map((level): Spot => ({ ...levelSpot(level), kind: 'side' }))];
}
