/**
 * Alle Zombies als reine Daten. Kein Kampfmodus und keine Grafik:
 * Rundenkampf und späterer Automodus lesen dieselben Einträge.
 */
export type Row = 'front' | 'back';
export type UnitId =
  | 'siffer'
  | 'schlammwanst'
  | 'rohrkriecher'
  | 'grabenbrecher'
  | 'knochenschuetze'
  | 'blindgaenger';

export interface Move {
  name: string;
  /** Ladungen, die der Move verbraucht. Basisangriffe kosten 0. */
  cost: number;
  /** melee: nur von vorne und nur auf die vorderste Reihe. any: jedes Ziel. row: ganze Reihe. */
  target: 'melee' | 'any' | 'row' | 'self';
  damage?: number;
  /** Zusatzschaden je Gift, das schon auf dem Ziel liegt. */
  damagePerPoison?: number;
  poison?: number;
  marks?: boolean;
  /** Fängt bis zum eigenen nächsten Zug Einzelangriffe auf das Team ab. */
  guards?: boolean;
  /** Der Zombie opfert sich dabei. */
  sacrifice?: boolean;
}

export interface Unit {
  id: UnitId;
  name: string;
  role: string;
  hp: number;
  homeRow: Row;
  basic: Move;
  special: Move;
}

export const UNITS: Record<UnitId, Unit> = {
  siffer: {
    id: 'siffer',
    name: 'Siffer',
    role: 'Gift',
    hp: 34,
    homeRow: 'back',
    basic: { name: 'Rotzspucke', cost: 0, target: 'any', damage: 4, poison: 1 },
    special: { name: 'Gallenwurf', cost: 2, target: 'any', damage: 4, poison: 3 },
  },
  schlammwanst: {
    id: 'schlammwanst',
    name: 'Schlammwanst',
    role: 'Tank',
    hp: 60,
    homeRow: 'front',
    basic: { name: 'Bauchklatscher', cost: 0, target: 'melee', damage: 6 },
    special: { name: 'Breitmachen', cost: 2, target: 'self', guards: true },
  },
  rohrkriecher: {
    id: 'rohrkriecher',
    name: 'Rohrkriecher',
    role: 'Schleicher',
    hp: 42,
    homeRow: 'front',
    basic: { name: 'Krallenhieb', cost: 0, target: 'melee', damage: 8 },
    special: { name: 'Aus dem Gully', cost: 2, target: 'any', damage: 12, damagePerPoison: 4 },
  },
  grabenbrecher: {
    id: 'grabenbrecher',
    name: 'Grabenbrecher',
    role: 'Krieger',
    hp: 46,
    homeRow: 'front',
    basic: { name: 'Spatenhieb', cost: 0, target: 'melee', damage: 9 },
    special: { name: 'Sturmlauf', cost: 2, target: 'melee', damage: 18 },
  },
  knochenschuetze: {
    id: 'knochenschuetze',
    name: 'Knochenschütze',
    role: 'Schütze',
    hp: 32,
    homeRow: 'back',
    basic: { name: 'Knochensplitter', cost: 0, target: 'any', damage: 7 },
    special: { name: 'Fadenkreuz', cost: 2, target: 'any', damage: 9, marks: true },
  },
  blindgaenger: {
    id: 'blindgaenger',
    name: 'Blindgänger',
    role: 'Sprenger',
    hp: 38,
    homeRow: 'front',
    basic: { name: 'Kopfstoß', cost: 0, target: 'melee', damage: 7 },
    special: { name: 'Zündung', cost: 3, target: 'row', damage: 18, sacrifice: true },
  },
};

/** Beschreibung aus den Werten, damit Text und Regel nie auseinanderlaufen. */
export function describeMove(move: Move): string {
  const parts: string[] = [];
  if (move.sacrifice) parts.push('Opfert sich');
  if (move.damage) {
    parts.push(`${move.damage} Schaden${move.target === 'row' ? ' auf eine ganze Reihe' : ''}`);
  }
  if (move.damagePerPoison) parts.push(`+${move.damagePerPoison} je Gift auf dem Ziel`);
  if (move.poison) parts.push(`${move.poison} Gift`);
  if (move.marks) parts.push('markiert das Ziel');
  if (move.guards) parts.push('Fängt Einzelangriffe aufs Team ab, nimmt nur halben Schaden');
  if (move.target === 'any') parts.push('trifft auch hinten');
  return parts.join(', ');
}
