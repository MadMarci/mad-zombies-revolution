/** Alle Zombies als reine Daten. Regeln stehen in battle/, Aussehen in world/. */
export type UnitId =
  | 'schlurfer'
  | 'grabenbrecher'
  | 'schlammwanst'
  | 'siffer'
  | 'knochenschuetze'
  | 'rohrkriecher'
  | 'blindgaenger'
  | 'schlot';

export type SpecialId = 'rage' | 'taunt' | 'bile' | 'crosshair' | 'burrow' | 'ignite' | 'eruption';

export interface UnitType {
  name: string;
  role: string;
  hp: number;
  damage: number;
  /** Sekunden zwischen zwei Angriffen. */
  interval: number;
  /** Reichweite in Feldern. */
  range: number;
  /** Felder pro Sekunde, 0 = bleibt stehen. */
  speed: number;
  /** Platz, den er braucht, als Radius in Feldern. */
  radius: number;
  /** Gift, das jeder normale Angriff auflegt. */
  poison?: number;
  /** Passiv: Wer direkt hinter ihm steht, kann nicht einzeln angegriffen werden. */
  shieldsBehind?: boolean;
  /** Passiv: So viel Schaden nimmt, wer ihn im Nahkampf schlägt. */
  scorch?: number;
  /** Special-Zombie: nur einmal im Deck, dafür immer auf der Starthand. Kommt aus dieser Sidequest. */
  sidequest?: string;
  special?: {
    id: SpecialId;
    name: string;
    text: string;
    /** So viele eigene Angriffe laden ihn auf. */
    charge: number;
    /** Ist gleich beim Betreten des Felds bereit. */
    ready?: boolean;
  };
  /** Sekunden, bis der nächste Zombie nachrückt, wenn dieser gezogen wird. */
  cooldown: number;
  text: string;
}

export const UNITS: Record<UnitId, UnitType> = {
  schlurfer: {
    name: 'Schlurfer',
    role: 'Fußvolk',
    text: 'Einfach und schwach, aber davon hast du immer genug.',
    hp: 70,
    damage: 7,
    interval: 1.1,
    range: 0.75,
    speed: 0.85,
    radius: 0.27,
    cooldown: 3,
  },
  grabenbrecher: {
    name: 'Grabenbrecher',
    role: 'Krieger',
    text: 'Haut vorne alles klein.',
    hp: 160,
    damage: 14,
    interval: 1.1,
    range: 0.85,
    speed: 0.95,
    radius: 0.32,
    cooldown: 5,
    special: { id: 'rage', name: 'Sturmlauf', text: 'Schwerer Treffer, der das Ziel kurz betäubt.', charge: 3 },
  },
  schlammwanst: {
    name: 'Schlammwanst',
    role: 'Tank',
    text: 'Wer direkt hinter ihm steht, kann nicht einzeln angegriffen werden.',
    hp: 315,
    damage: 9,
    interval: 1.4,
    range: 0.9,
    speed: 0.6,
    radius: 0.42,
    cooldown: 6,
    shieldsBehind: true,
    special: { id: 'taunt', name: 'Breitmachen', text: 'Zieht 4 Sekunden lang alle Gegner in der Nähe auf sich.', charge: 3 },
  },
  siffer: {
    name: 'Siffer',
    role: 'Gift',
    text: 'Spuckt aus der Ferne. Jeder Treffer vergiftet.',
    hp: 85,
    damage: 5,
    interval: 1.3,
    range: 3,
    speed: 0.75,
    radius: 0.3,
    cooldown: 5,
    poison: 1,
    special: { id: 'bile', name: 'Gallenwurf', text: 'Legt auf einen Schlag viel Gift auf ein Ziel.', charge: 3 },
  },
  knochenschuetze: {
    name: 'Knochenschütze',
    role: 'Schütze',
    text: 'Trifft von weit hinten. Braucht jemanden vor sich.',
    hp: 80,
    damage: 13,
    interval: 1.6,
    range: 4.2,
    speed: 0.7,
    radius: 0.28,
    cooldown: 5,
    special: { id: 'crosshair', name: 'Fadenkreuz', text: 'Trifft über das ganze Feld und markiert: Der nächste Treffer macht 50 % mehr Schaden.', charge: 3 },
  },
  rohrkriecher: {
    name: 'Rohrkriecher',
    role: 'Schleicher',
    text: 'Umgeht die Front und jagt die Hinteren.',
    hp: 110,
    damage: 13,
    interval: 0.9,
    range: 0.8,
    speed: 1.15,
    radius: 0.32,
    cooldown: 5,
    special: { id: 'burrow', name: 'Aus dem Gully', text: 'Taucht ab und hinter dem hintersten Zombie des Gegners wieder auf.', charge: 6, ready: true },
  },
  blindgaenger: {
    name: 'Blindgänger',
    role: 'Sprenger',
    text: 'Sprengt sich auch, wenn er fast am Ende ist.',
    hp: 145,
    damage: 9,
    interval: 1.2,
    range: 0.8,
    speed: 0.9,
    radius: 0.34,
    cooldown: 6,
    special: { id: 'ignite', name: 'Zündung', text: 'Opfert sich und trifft alle in der Nähe. Gift auf den Zielen geht mit hoch.', charge: 3 },
  },
  schlot: {
    name: 'Schlot',
    role: 'Special-Zombie',
    text: 'Magma-Koloss. Wer ihn im Nahkampf schlägt, verbrennt sich.',
    hp: 260,
    damage: 14,
    interval: 1.6,
    range: 1,
    speed: 0.55,
    radius: 0.5,
    cooldown: 8,
    scorch: 3,
    sidequest: 'Die alte Gießerei',
    special: { id: 'eruption', name: 'Ausbruch', text: 'Druckwelle rund um ihn. Danach glüht der Boden 6 Sekunden und schadet Gegnern darauf.', charge: 3 },
  },
};

export interface Combo {
  name: string;
  units: UnitId[];
  text: string;
}

/** Kombos erklären, was zusammenpasst und warum. */
export const COMBOS: Combo[] = [
  {
    name: 'Zeit schinden',
    units: ['schlammwanst', 'siffer'],
    text: 'Stell Siffer direkt hinter Schlammwanst. Der hält die Schläge aus, das Gift erledigt den Rest.',
  },
  {
    name: 'Ziel und Feuer',
    units: ['knochenschuetze', 'grabenbrecher'],
    text: 'Knochenschütze markiert, Grabenbrecher schlägt mit 50 % mehr Schaden zu.',
  },
  {
    name: 'Giftbombe',
    units: ['siffer', 'blindgaenger'],
    text: 'Erst vergiften, dann zünden: Die Explosion lässt alles Gift auf den Zielen sofort hochgehen.',
  },
  {
    name: 'Grillplatz',
    units: ['schlot', 'schlammwanst'],
    text: 'Schlammwanst zieht die Gegner auf sich und hält sie so in Schlots Glut fest.',
  },
];
