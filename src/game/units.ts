/** Alle Zombies als reine Daten. Regeln stehen in battle/, Aussehen in world/. */
export type UnitId =
  | 'schlurfer'
  | 'grabenbrecher'
  | 'schlammwanst'
  | 'siffer'
  | 'knochenschuetze'
  | 'rohrkriecher'
  | 'blindgaenger'
  | 'schlot'
  | 'eisenkarl'
  | 'messerjule'
  | 'traenenclown'
  | 'saegeschwester'
  | 'flickenmann'
  | 'schocker'
  | 'aderlasser'
  | 'grufthueter'
  | 'klagefrau';

export type SpecialId = 'rage' | 'taunt' | 'bile' | 'crosshair' | 'burrow' | 'ignite' | 'eruption'
  | 'throw' | 'fan' | 'encore' | 'amputate' | 'patch' | 'jolt' | 'drain' | 'ward' | 'wail';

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
  /** Passiv: Der erste tödliche Treffer lässt ihm 1 Leben. */
  lastStand?: boolean;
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
    damage: 5,
    interval: 1.1,
    range: 0.75,
    speed: 0.85,
    radius: 0.27,
    cooldown: 5,
  },
  grabenbrecher: {
    name: 'Grabenbrecher',
    role: 'Krieger',
    text: 'Haut vorne alles klein.',
    hp: 160,
    damage: 10,
    interval: 1.1,
    range: 0.85,
    speed: 0.95,
    radius: 0.32,
    cooldown: 8,
    special: { id: 'rage', name: 'Sturmlauf', text: 'Schwerer Treffer, der das Ziel kurz betäubt.', charge: 3 },
  },
  schlammwanst: {
    name: 'Schlammwanst',
    role: 'Tank',
    text: 'Wer direkt hinter ihm steht, kann nicht einzeln angegriffen werden.',
    hp: 315,
    damage: 6.5,
    interval: 1.4,
    range: 0.9,
    speed: 0.6,
    radius: 0.42,
    cooldown: 10,
    shieldsBehind: true,
    special: { id: 'taunt', name: 'Breitmachen', text: 'Zieht 4 Sekunden lang alle Gegner in der Nähe auf sich.', charge: 3 },
  },
  siffer: {
    name: 'Siffer',
    role: 'Gift',
    text: 'Spuckt aus der Ferne. Jeder Treffer vergiftet.',
    hp: 85,
    damage: 3.5,
    interval: 1.3,
    range: 3,
    speed: 0.75,
    radius: 0.3,
    cooldown: 8,
    poison: 1,
    special: { id: 'bile', name: 'Gallenwurf', text: 'Legt auf einen Schlag viel Gift auf ein Ziel.', charge: 3 },
  },
  knochenschuetze: {
    name: 'Knochenschütze',
    role: 'Schütze',
    text: 'Trifft von weit hinten. Braucht jemanden vor sich.',
    hp: 80,
    damage: 9,
    interval: 1.6,
    range: 4.2,
    speed: 0.7,
    radius: 0.28,
    cooldown: 8,
    special: { id: 'crosshair', name: 'Fadenkreuz', text: 'Trifft über das ganze Feld und markiert: Der nächste Treffer macht 50 % mehr Schaden.', charge: 3 },
  },
  rohrkriecher: {
    name: 'Rohrkriecher',
    role: 'Schleicher',
    text: 'Umgeht die Front und jagt die Hinteren.',
    hp: 110,
    damage: 9,
    interval: 0.9,
    range: 0.8,
    speed: 1.15,
    radius: 0.32,
    cooldown: 8,
    special: { id: 'burrow', name: 'Aus dem Gully', text: 'Taucht ab und hinter dem hintersten Zombie des Gegners wieder auf.', charge: 6, ready: true },
  },
  blindgaenger: {
    name: 'Blindgänger',
    role: 'Sprenger',
    text: 'Sprengt sich auch, wenn er fast am Ende ist.',
    hp: 145,
    damage: 6.5,
    interval: 1.2,
    range: 0.8,
    speed: 0.9,
    radius: 0.34,
    cooldown: 10,
    special: { id: 'ignite', name: 'Zündung', text: 'Opfert sich und trifft alle in der Nähe. Gift auf den Zielen geht mit hoch.', charge: 3 },
  },
  schlot: {
    name: 'Schlot',
    role: 'Special-Zombie',
    text: 'Magma-Koloss. Wer ihn im Nahkampf schlägt, verbrennt sich.',
    hp: 260,
    damage: 10,
    interval: 1.6,
    range: 1,
    speed: 0.55,
    radius: 0.5,
    cooldown: 14,
    scorch: 2,
    sidequest: 'Die alte Gießerei',
    special: { id: 'eruption', name: 'Ausbruch', text: 'Druckwelle rund um ihn. Danach glüht der Boden 6 Sekunden und schadet Gegnern darauf.', charge: 3 },
  },
  eisenkarl: {
    name: 'Eisenkarl',
    role: 'Krieger',
    text: 'Stärkster Mann der Welt, posthum. Braucht kleine Kameraden neben sich.',
    hp: 185,
    damage: 9,
    interval: 1.3,
    range: 0.9,
    speed: 0.8,
    radius: 0.38,
    cooldown: 10,
    special: { id: 'throw', name: 'Menschenwurf', text: 'Wirft den nächsten kleinen Nahkämpfer aus deinem Team mitten zu den hintersten Gegnern.', charge: 3 },
  },
  messerjule: {
    name: 'Messerjule',
    role: 'Schützin',
    text: 'Trifft jedes Mal. Meistens sogar das Ziel.',
    hp: 85,
    damage: 6.5,
    interval: 1.3,
    range: 3.2,
    speed: 0.8,
    radius: 0.28,
    cooldown: 8,
    special: { id: 'fan', name: 'Klingenfächer', text: 'Trifft bis zu drei Gegner und lässt sie bluten: Jeder eigene Angriff kostet sie Leben.', charge: 3 },
  },
  traenenclown: {
    name: 'Tränenclown',
    role: 'Helfer',
    text: 'Weint bei jeder Vorstellung. Das Publikum steht trotzdem wieder auf.',
    hp: 120,
    damage: 5,
    interval: 1.2,
    range: 2.4,
    speed: 0.75,
    radius: 0.32,
    cooldown: 10,
    special: { id: 'encore', name: 'Letzter Lacher', text: '5 Sekunden lang stehen Kameraden, die in seiner Nähe fallen, als Schlurfer wieder auf.', charge: 3 },
  },
  saegeschwester: {
    name: 'Sägeschwester',
    role: 'Krieger',
    text: 'Verspricht, dass es nicht weh tut. Lügt.',
    hp: 140,
    damage: 9,
    interval: 1,
    range: 0.85,
    speed: 1,
    radius: 0.3,
    cooldown: 8,
    special: { id: 'amputate', name: 'Amputation', text: 'Schwerer Schnitt, der das Ziel bluten lässt: Jeder eigene Angriff kostet es Leben.', charge: 3 },
  },
  flickenmann: {
    name: 'Flickenmann',
    role: 'Tank',
    text: 'Deckt den Zombie direkt hinter sich. Den ersten tödlichen Treffer überlebt er.',
    hp: 270,
    damage: 7,
    interval: 1.4,
    range: 0.9,
    speed: 0.6,
    radius: 0.42,
    cooldown: 10,
    shieldsBehind: true,
    lastStand: true,
    special: { id: 'patch', name: 'Ersatzteile', text: 'Näht sich an, was in seiner Nähe gefallen ist, egal von wem. Heilt 28 je Gefallenem.', charge: 3 },
  },
  schocker: {
    name: 'Schocker',
    role: 'Helfer',
    text: 'Steht seit der Behandlung unter Strom. Das teilt er gern.',
    hp: 95,
    damage: 5.5,
    interval: 1.3,
    range: 2.6,
    speed: 0.75,
    radius: 0.3,
    cooldown: 10,
    special: { id: 'jolt', name: 'Starkstrom', text: 'Lädt den Special Move des stärksten Verbündeten in seiner Nähe sofort ganz auf.', charge: 3 },
  },
  aderlasser: {
    name: 'Aderlasser',
    role: 'Krieger',
    text: 'Trinkt nur aus gutem Hause. Heute ist jedes Haus gut genug.',
    hp: 150,
    damage: 9,
    interval: 1.1,
    range: 0.85,
    speed: 1,
    radius: 0.31,
    cooldown: 8,
    special: { id: 'drain', name: 'Tiefer Biss', text: 'Doppelter Schaden. Die Hälfte davon heilt ihn.', charge: 3 },
  },
  grufthueter: {
    name: 'Grufthüter',
    role: 'Tank',
    text: 'Deckt den Zombie direkt hinter sich. Den Sargdeckel hat er immer dabei.',
    hp: 300,
    damage: 6.5,
    interval: 1.5,
    range: 0.9,
    speed: 0.55,
    radius: 0.43,
    cooldown: 10,
    shieldsBehind: true,
    special: { id: 'ward', name: 'Sargdeckel', text: 'Gibt sich und Verbündeten in der Nähe einen Schild, der 28 Schaden abfängt. Gegen Gift und Blutung hilft er nicht.', charge: 3 },
  },
  klagefrau: {
    name: 'Klagefrau',
    role: 'Störer',
    text: 'Weint seit dreihundert Jahren und wird immer lauter.',
    hp: 90,
    damage: 5.5,
    interval: 1.4,
    range: 2.8,
    speed: 0.7,
    radius: 0.29,
    cooldown: 10,
    special: { id: 'wail', name: 'Totenklage', text: 'Leert die Ladung aller Gegner in der Nähe. Ihre Special Moves müssen von vorn laden.', charge: 3 },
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
  {
    name: 'Masse macht’s',
    units: ['eisenkarl', 'messerjule', 'traenenclown'],
    text: 'Eisenkarl wirft Schlurfer zu den hinteren Gegnern, Messerjule hat freie Bahn, und der Tränenclown sorgt für Nachschub.',
  },
  {
    name: 'Menschliche Kanonenkugel',
    units: ['eisenkarl', 'blindgaenger'],
    text: 'Ein geworfener Blindgänger zündet sofort nach der Landung, mitten zwischen den Schützen.',
  },
  {
    name: 'Vollgas',
    units: ['schocker', 'saegeschwester'],
    text: 'Schocker lädt sie auf, und die Sägeschwester schneidet sofort noch einmal.',
  },
  {
    name: 'Resteverwertung',
    units: ['traenenclown', 'flickenmann'],
    text: 'Jeder Gefallene ist ein Ersatzteil für den Flickenmann. Beim Tränenclown fallen manche sogar zweimal.',
  },
  {
    name: 'Langer Atem',
    units: ['klagefrau', 'grufthueter', 'aderlasser'],
    text: 'Klagefrau nimmt dem Gegner seine Special Moves, Grufthüter schützt, und Aderlasser heilt sich hoch.',
  },
  {
    name: 'Ausbluten',
    units: ['klagefrau', 'saegeschwester'],
    text: 'Ohne Ladung bleibt dem Gegner nur der einfache Angriff, und jeder davon kostet ihn Blut.',
  },
];
