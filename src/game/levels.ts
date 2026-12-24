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
    iron: 20,
    blood: 13,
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
    blood: 19,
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
    iron: 36,
    blood: 23,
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
    // Was erst weiter hinten zu holen ist, liegt vorher noch nicht im Sarg.
    loot: { ...loot, common: loot.common.filter((unit) => !rows.slice(i + 1).some((later) => later.reward === unit)) },
  }));
}

const KANAL = route('kanal', { common: ['schlammwanst', 'siffer'], rare: ['rohrkriecher'] }, [
  {
    id: 'schleusen',
    name: 'Die Schleusen',
    story: 'Die Gullydeckel wackeln. Sie kommen von hinten, also pass auf deine Schützen auf.',
    enemies: { rohrkriecher: 5, siffer: 4, schlammwanst: 4 },
    enemyHealth: 0.66,
    enemyDelay: 2,
    reward: 'rohrkriecher',
    iron: 29,
    blood: 21,
  },
  {
    name: 'Der Rattensteg',
    story: 'Die Ratten sind längst weg. Die wussten schon, warum.',
    enemies: { rohrkriecher: 5, grabenbrecher: 4 },
    enemyHealth: 1.04,
    enemyDelay: 2,
    iron: 34,
    blood: 25,
  },
  {
    name: 'Das Pumpwerk',
    story: 'Die Pumpe läuft noch. Nur Wasser pumpt sie schon lange nicht mehr.',
    enemies: { schlammwanst: 5, grabenbrecher: 4 },
    enemyHealth: 1.04,
    enemyDelay: 2,
    iron: 50,
    blood: 34,
  },
  {
    name: 'Die Faulgrube',
    story: 'Halt die Luft an. Falls du noch welche brauchst.',
    enemies: { siffer: 5, schlammwanst: 3 },
    enemyHealth: 1.3,
    enemyDelay: 1.8,
    iron: 63,
    blood: 38,
  },
  {
    name: 'Der Ertrunkenenhafen',
    story: 'Hier legen Boote an, die nie losgefahren sind.',
    enemies: { siffer: 4, rohrkriecher: 5, grabenbrecher: 3 },
    enemyHealth: 1.2,
    enemyDelay: 1.8,
    iron: 50,
    blood: 36,
  },
  {
    name: 'Die Krötenbrücke',
    story: 'Unter der Brücke quakt etwas. Es hat Hände.',
    enemies: { schlammwanst: 5, siffer: 4, grabenbrecher: 4 },
    enemyHealth: 0.86,
    enemyDelay: 1.6,
    iron: 41,
    blood: 28,
  },
  {
    name: 'Das Sieb',
    story: 'Was hier hängen bleibt, war mal jemand. Einige zappeln noch.',
    enemies: { rohrkriecher: 5, schlammwanst: 5, blindgaenger: 2 },
    enemyHealth: 1.24,
    enemyDelay: 1.6,
    iron: 61,
    blood: 46,
  },
  {
    name: 'Die Blubberteiche',
    story: 'Jede Blase ist ein letzter Atemzug. Es blubbert ziemlich viel.',
    enemies: { siffer: 5, schlammwanst: 5, grabenbrecher: 5 },
    enemyHealth: 0.86,
    enemyDelay: 1.5,
    iron: 47,
    blood: 32,
  },
  {
    name: 'Der Überlauf',
    story: 'Alles, was oben zu viel war, ist hier unten gelandet. Und hat Hunger.',
    enemies: { rohrkriecher: 5, siffer: 5, grabenbrecher: 5 },
    enemyHealth: 0.98,
    enemyDelay: 1.4,
    iron: 38,
    blood: 27,
  },
  {
    id: 'klaerwerk',
    name: 'Das Klärwerk',
    story: 'In den Becken schwimmt, was die Stadt vergessen wollte. Jemand rührt noch immer um.',
    enemies: { siffer: 5, schlammwanst: 5, rohrkriecher: 5, blindgaenger: 2 },
    enemyHealth: 1.1,
    enemyDelay: 1.3,
    iron: 66,
    blood: 46,
  },
]);

const KOMPANIE = route('kompanie', { common: ['grabenbrecher', 'knochenschuetze'], rare: ['blindgaenger'] }, [
  {
    id: 'glockenturm',
    name: 'Der Glockenturm',
    story: 'Vom Turm klappern Schüsse. Hol die Schützen herunter.',
    enemies: { knochenschuetze: 5, grabenbrecher: 4, schlammwanst: 2 },
    enemyHealth: 0.86,
    enemyDelay: 3,
    reward: 'knochenschuetze',
    iron: 36,
    blood: 28,
  },
  {
    name: 'Der Drahtverhau',
    story: 'Im Stacheldraht hängt noch die halbe dritte Kompanie. Die andere Hälfte sucht sie.',
    enemies: { grabenbrecher: 5, knochenschuetze: 3 },
    enemyHealth: 1.1,
    enemyDelay: 2.4,
    iron: 40,
    blood: 29,
  },
  {
    name: 'Die Feldküche',
    story: 'Es gibt seit Jahren denselben Eintopf. Frag nicht, wen.',
    enemies: { schlammwanst: 5, knochenschuetze: 4 },
    enemyHealth: 1.3,
    enemyDelay: 2.2,
    iron: 66,
    blood: 48,
  },
  {
    name: 'Das Lazarett',
    story: 'Der Arzt hat alle entlassen. Gegangen ist keiner.',
    enemies: { siffer: 4, grabenbrecher: 5, knochenschuetze: 3 },
    enemyHealth: 1.04,
    enemyDelay: 2,
    iron: 41,
    blood: 28,
  },
  {
    id: 'munitionslager',
    name: 'Das Munitionslager',
    story: 'Es tickt. Und es läuft auf dich zu.',
    enemies: { blindgaenger: 5, siffer: 5, schlammwanst: 4, grabenbrecher: 4 },
    enemyHealth: 1.04,
    enemyDelay: 1,
    reward: 'blindgaenger',
    iron: 53,
    blood: 36,
  },
  {
    name: 'Das Minenfeld',
    story: 'Bitte nur auf die markierten Stellen treten. Die Markierungen sind leider explodiert.',
    enemies: { blindgaenger: 5, grabenbrecher: 5, siffer: 4 },
    enemyHealth: 1.1,
    enemyDelay: 1.7,
    iron: 38,
    blood: 24,
  },
  {
    name: 'Der Panzerfriedhof',
    story: 'Rost auf Rost. In einem der Türme klopft jemand von innen.',
    enemies: { schlammwanst: 5, blindgaenger: 3, knochenschuetze: 4 },
    enemyHealth: 1.26,
    enemyDelay: 1.6,
    iron: 62,
    blood: 42,
  },
  {
    name: 'Der Funkturm',
    story: 'Die Durchsage läuft in Schleife: Verstärkung kommt morgen.',
    enemies: { knochenschuetze: 5, rohrkriecher: 4, grabenbrecher: 4 },
    enemyHealth: 0.94,
    enemyDelay: 1.5,
    iron: 34,
    blood: 25,
  },
  {
    name: 'Der Exerzierplatz',
    story: 'Sie marschieren noch immer im Kreis. Jetzt drehen sie sich zu dir um.',
    enemies: { grabenbrecher: 5, knochenschuetze: 5, schlammwanst: 5 },
    enemyHealth: 0.9,
    enemyDelay: 1.4,
    iron: 50,
    blood: 35,
  },
  {
    id: 'sperrzone',
    name: 'Die Sperrzone',
    story: 'Halt, wer da? Die Wachen sind seit Jahren tot, aber abgelöst hat sie keiner.',
    enemies: { knochenschuetze: 5, blindgaenger: 4, grabenbrecher: 5, schlammwanst: 4 },
    enemyHealth: 1.06,
    enemyDelay: 1.2,
    iron: 55,
    blood: 39,
  },
]);

const ZIRKUS = route('zirkus', { common: ['eisenkarl', 'messerjule'], rare: ['traenenclown'] }, [
  {
    name: 'Das Kassenhäuschen',
    story: 'Eintritt: ein Arm oder ein Bein. Der starke Mann am Einlass kassiert persönlich.',
    enemies: { eisenkarl: 4, grabenbrecher: 2 },
    enemyHealth: 1.1,
    enemyDelay: 2.2,
    reward: 'eisenkarl',
    iron: 38,
    blood: 29,
  },
  {
    name: 'Das Knochenkarussell',
    story: 'Steig ein, eine Runde geht noch. Die letzte läuft seit elf Jahren.',
    enemies: { eisenkarl: 4, rohrkriecher: 4, siffer: 2 },
    enemyHealth: 1.28,
    enemyDelay: 2.3,
    iron: 55,
    blood: 41,
  },
  {
    name: 'Die Schießbude',
    story: 'Drei Treffer, ein Hauptgewinn. Der Teddy schießt zurück.',
    enemies: { knochenschuetze: 5, eisenkarl: 4, schlammwanst: 3 },
    enemyHealth: 1.16,
    enemyDelay: 2.2,
    iron: 56,
    blood: 41,
  },
  {
    name: 'Der Raubtierwagen',
    story: 'Das Gitter ist verbogen. Von innen.',
    enemies: { rohrkriecher: 5, eisenkarl: 5, siffer: 3 },
    enemyHealth: 1.12,
    enemyDelay: 2,
    iron: 53,
    blood: 39,
  },
  {
    name: 'Die Messernummer',
    story: 'Es wird noch ein Freiwilliger gesucht. Der letzte hängt noch an der Scheibe, zum Teil.',
    enemies: { messerjule: 5, eisenkarl: 4, schlammwanst: 3 },
    enemyHealth: 1.16,
    enemyDelay: 1.6,
    reward: 'messerjule',
    iron: 54,
    blood: 40,
  },
  {
    name: 'Das Riesenrad',
    story: 'Oben sitzt noch jemand fest. Er winkt. Der Arm kommt schon mal runter.',
    enemies: { eisenkarl: 5, blindgaenger: 5, siffer: 5 },
    enemyHealth: 1.64,
    enemyDelay: 1.5,
    iron: 52,
    blood: 36,
  },
  {
    name: 'Die Zuckerbude',
    story: 'Heute im Angebot: gebrannte Augen und Watte aus dem Verbandskasten.',
    enemies: { messerjule: 5, schlammwanst: 5, siffer: 3 },
    enemyHealth: 1.16,
    enemyDelay: 1.7,
    iron: 61,
    blood: 45,
  },
  {
    name: 'Das Spiegelkabinett',
    story: 'Einer der Spiegel zeigt dich nicht. Einer zeigt dich von hinten.',
    enemies: { messerjule: 5, rohrkriecher: 5, eisenkarl: 5 },
    enemyHealth: 1.36,
    enemyDelay: 1.5,
    iron: 59,
    blood: 42,
  },
  {
    name: 'Der Wohnwagenplatz',
    story: 'Das Ensemble hat Pause. Du hast geklopft. Jetzt hat es keine mehr.',
    enemies: { eisenkarl: 5, messerjule: 5, blindgaenger: 4, schlammwanst: 4 },
    enemyHealth: 1.32,
    enemyDelay: 1.2,
    iron: 72,
    blood: 48,
  },
  {
    name: 'Die Manege',
    story: 'Ein Clown weint im Scheinwerferlicht. Wer hier fällt, muss für die Zugabe wieder aufstehen.',
    enemies: { traenenclown: 5, eisenkarl: 5, messerjule: 5, schlammwanst: 4 },
    enemyHealth: 1.26,
    enemyDelay: 1,
    reward: 'traenenclown',
    iron: 81,
    blood: 69,
  },
]);

const STATION = route('station', { common: ['saegeschwester', 'flickenmann'], rare: ['schocker'] }, [
  {
    name: 'Die Notaufnahme',
    story: 'Bitte eine Nummer ziehen. Die Oberschwester zieht auch, meistens an Armen.',
    enemies: { saegeschwester: 4, schlammwanst: 2 },
    enemyHealth: 1.16,
    enemyDelay: 2.4,
    reward: 'saegeschwester',
    iron: 40,
    blood: 26,
  },
  {
    name: 'Der Wartesaal',
    story: 'Wartezeit: ungefähr elf Jahre. Die Leute werden langsam ungeduldig.',
    enemies: { saegeschwester: 5, rohrkriecher: 4, siffer: 2 },
    enemyHealth: 1.24,
    enemyDelay: 2.2,
    iron: 42,
    blood: 32,
  },
  {
    name: 'Die Krankenwagenhalle',
    story: 'Der letzte Einsatz läuft noch. Die Patienten sind selbst gefahren.',
    enemies: { saegeschwester: 5, grabenbrecher: 5, siffer: 2 },
    enemyHealth: 0.98,
    enemyDelay: 2.1,
    iron: 36,
    blood: 26,
  },
  {
    name: 'Die Apotheke',
    story: 'Nebenwirkungen: alle.',
    enemies: { siffer: 5, saegeschwester: 5, schlammwanst: 3 },
    enemyHealth: 1.02,
    enemyDelay: 1.9,
    iron: 50,
    blood: 32,
  },
  {
    name: 'Der Operationssaal',
    story: 'Auf dem Tisch liegt ein Mann. Eigentlich vier. Er setzt sich gerade auf.',
    enemies: { flickenmann: 5, saegeschwester: 5, siffer: 3 },
    enemyHealth: 0.98,
    enemyDelay: 1.5,
    reward: 'flickenmann',
    iron: 51,
    blood: 36,
  },
  {
    name: 'Die Leichenkammer',
    story: 'Fach sieben klopft. Fach acht klopft zurück.',
    enemies: { flickenmann: 5, rohrkriecher: 5, siffer: 4 },
    enemyHealth: 1.24,
    enemyDelay: 1.8,
    iron: 75,
    blood: 52,
  },
  {
    name: 'Das Präparatelager',
    story: 'Was hier im Glas schwimmt, sollte eigentlich nicht winken.',
    enemies: { siffer: 5, flickenmann: 5, saegeschwester: 5 },
    enemyHealth: 1.16,
    enemyDelay: 1.7,
    iron: 74,
    blood: 54,
  },
  {
    name: 'Die Isolierstation',
    story: 'Die Türen gehen nur von außen auf. Gingen.',
    enemies: { saegeschwester: 5, blindgaenger: 5, siffer: 5, flickenmann: 2 },
    enemyHealth: 1.66,
    enemyDelay: 1.5,
    iron: 76,
    blood: 55,
  },
  {
    name: 'Das Umspannwerk',
    story: 'Vorsicht, Hochspannung. Der Zaun ist noch das Harmloseste.',
    enemies: { flickenmann: 5, saegeschwester: 5, knochenschuetze: 5, siffer: 3 },
    enemyHealth: 1.16,
    enemyDelay: 1.4,
    iron: 70,
    blood: 55,
  },
  {
    name: 'Das Hauptlabor',
    story: 'Es blitzt, und plötzlich sind alle wach. Nimm zuerst den mit den Spulen auf dem Rücken.',
    enemies: { schocker: 5, saegeschwester: 5, flickenmann: 5, siffer: 5 },
    enemyHealth: 1.4,
    enemyDelay: 1.1,
    reward: 'schocker',
    iron: 89,
    blood: 62,
  },
]);

const ADEL = route('adel', { common: ['aderlasser', 'grufthueter'], rare: ['klagefrau'] }, [
  {
    name: 'Das Schlosstor',
    story: 'Ein Herr mit Perücke bittet dich herein. Er hat schon länger nichts Frisches bekommen.',
    enemies: { aderlasser: 4, grabenbrecher: 2 },
    enemyHealth: 1.1,
    enemyDelay: 2.4,
    reward: 'aderlasser',
    iron: 34,
    blood: 25,
  },
  {
    name: 'Der Rosengarten',
    story: 'Die Rosen werden jeden Abend gegossen. Mit Wasser hat das nichts zu tun.',
    enemies: { aderlasser: 5, siffer: 4, schlammwanst: 2 },
    enemyHealth: 1.1,
    enemyDelay: 2.2,
    iron: 48,
    blood: 38,
  },
  {
    name: 'Die Kutschenauffahrt',
    story: 'Die Gäste kommen seit dreihundert Jahren pünktlich um Mitternacht.',
    enemies: { aderlasser: 5, rohrkriecher: 5, siffer: 2 },
    enemyHealth: 1.04,
    enemyDelay: 2,
    iron: 38,
    blood: 28,
  },
  {
    name: 'Der Weinkeller',
    story: 'Ein kräftiger Roter, Jahrgang 1743. Der Winzer liegt daneben.',
    enemies: { aderlasser: 5, schlammwanst: 5, siffer: 4 },
    enemyHealth: 0.98,
    enemyDelay: 1.9,
    iron: 55,
    blood: 39,
  },
  {
    name: 'Die Familiengruft',
    story: 'Der Wächter hat seinen Sargdeckel nie aus der Hand gelegt. Jetzt weißt du, wofür.',
    enemies: { grufthueter: 5, aderlasser: 5, knochenschuetze: 3 },
    enemyHealth: 1.1,
    enemyDelay: 1.5,
    reward: 'grufthueter',
    iron: 70,
    blood: 51,
  },
  {
    name: 'Der Blutbrunnen',
    story: 'Wirf eine Münze hinein und wünsch dir was. Zum Beispiel einen Ausgang.',
    enemies: { aderlasser: 5, knochenschuetze: 5, siffer: 5 },
    enemyHealth: 1.76,
    enemyDelay: 1.8,
    iron: 78,
    blood: 60,
  },
  {
    name: 'Die Festtafel',
    story: 'Es ist für dich gedeckt. Genauer gesagt: mit dir.',
    enemies: { grufthueter: 5, aderlasser: 5, siffer: 4, blindgaenger: 2 },
    enemyHealth: 1.24,
    enemyDelay: 1.7,
    iron: 88,
    blood: 64,
  },
  {
    name: 'Die Ahnengalerie',
    story: 'Aus dem mittleren Rahmen ist jemand ausgestiegen.',
    enemies: { rohrkriecher: 5, aderlasser: 5, siffer: 4, grufthueter: 3 },
    enemyHealth: 1.22,
    enemyDelay: 1.5,
    iron: 82,
    blood: 61,
  },
  {
    name: 'Die Schlosskapelle',
    story: 'Die Messe hält hier schon lange niemand mehr. Die Gemeinde wartet trotzdem.',
    enemies: { grufthueter: 5, knochenschuetze: 5, siffer: 5, aderlasser: 3 },
    enemyHealth: 1.24,
    enemyDelay: 1.4,
    iron: 86,
    blood: 63,
  },
  {
    name: 'Der Ballsaal',
    story: 'Eine Witwe singt, und keiner tanzt mehr. Ihr Lied nimmt dir die Kraft, also bring sie schnell zum Schweigen.',
    enemies: { klagefrau: 5, aderlasser: 5, grufthueter: 5, siffer: 5 },
    enemyHealth: 1.24,
    enemyDelay: 1.1,
    reward: 'klagefrau',
    iron: 95,
    blood: 66,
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
    enemyHealth: 1.08,
    enemyDelay: 1.3,
    after: ['klaerwerk'],
    reward: 'schlot',
    stage: 4,
    iron: 50,
    blood: 34,
    loot: { common: ['schlammwanst', 'grabenbrecher'], rare: ['schlot'] },
  },
];

/** Alle spielbaren Level. */
export const LEVELS: Level[] = [...TUTORIAL, ...KANAL, ...KOMPANIE, ...ZIRKUS, ...STATION, ...ADEL, ...SIDE_QUESTS];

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
