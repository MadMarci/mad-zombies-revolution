import { UNITS, type UnitId, type UnitType } from './units';

/** Stufen der Zombies: Ab Stufe 2 gilt ein gewählter Weg, Stufe 3 verstärkt ihn. Ohne Zugriff auf Seite oder Grafik. */
export type Stage = 1 | 2 | 3;
export type PathId = 'a' | 'b';
export const MAX_STAGE = 3;

export interface Upgrade {
  stage: 2 | 3;
  path: PathId;
}

/** Was ein Weg im Kampf verändert. Wie es wirkt, steht in battle/sim.ts. */
export interface Perks {
  /** Zusätzlicher Schadensanteil, wenn er fast kein Leben mehr hat. */
  berserk?: number;
  /** Radius, in dem der Sturmlauf auch andere trifft. */
  cleave?: number;
  /** Anteil des Schadens, den er abfängt. */
  armor?: number;
  /** Gift für jeden, der ihn im Nahkampf schlägt. */
  spikes?: number;
  /** Gift je normalem Angriff und je Gallenwurf. */
  poison?: number;
  bile?: number;
  /** Radius, in dem sein Gift auch andere trifft. */
  spray?: number;
  /** Schaden des Fadenkreuzes, mal normaler Schaden. */
  shot?: number;
  /** So viele Ziele markiert das Fadenkreuz. */
  marks?: number;
  /** Zusätzlicher Schadensanteil gegen Ziele unter der Hälfte ihres Lebens. */
  execute?: number;
  /** Ladung, die jeder Treffer stiehlt. */
  steal?: number;
  /** Radius von Ausbruch und Glut. */
  eruptionRadius?: number;
  /** Faktoren auf Leben und Schaden, zusätzlich zur Stufe. */
  toughness?: number;
  strength?: number;
  blastRadius?: number;
  blastDamage?: number;
  /** Explodiert auch, wenn er besiegt wird. */
  lastBlast?: boolean;
  /** Gift für alle, die seine Explosion trifft. */
  blastPoison?: number;
}

interface PathStage {
  text: string;
  perks: Perks;
}

export interface Path {
  name: string;
  /** Wirkung auf Stufe 2 und auf Stufe 3. */
  stages: Record<2 | 3, PathStage>;
}

/** Schlurfer sind Füllmaterial und haben keine Stufen. */
export type TrainableId = Exclude<UnitId, 'schlurfer'>;
export const isTrainable = (id: UnitId): id is TrainableId => id !== 'schlurfer';

export const PATHS: Record<TrainableId, Record<PathId, Path>> = {
  grabenbrecher: {
    a: {
      name: 'Berserker',
      stages: {
        2: { text: 'Je weniger Leben er hat, desto härter schlägt er zu, bis zu 80 % mehr.', perks: { berserk: 0.8 } },
        3: { text: 'Kurz vor dem Ende schlägt er bis zu 150 % härter zu.', perks: { berserk: 1.5 } },
      },
    },
    b: {
      name: 'Brecher',
      stages: {
        2: { text: 'Sturmlauf trifft und betäubt auch Gegner direkt neben dem Ziel.', perks: { cleave: 1 } },
        3: { text: 'Sturmlauf fegt durch eine noch größere Gruppe.', perks: { cleave: 1.5 } },
      },
    },
  },
  schlammwanst: {
    a: {
      name: 'Bollwerk',
      stages: {
        2: { text: 'Fängt 20 % von jedem Treffer ab.', perks: { armor: 0.2 } },
        3: { text: 'Fängt 35 % von jedem Treffer ab.', perks: { armor: 0.35 } },
      },
    },
    b: {
      name: 'Giftpanzer',
      stages: {
        2: { text: 'Vergiftet jeden, der ihn im Nahkampf schlägt.', perks: { spikes: 1 } },
        3: { text: 'Vergiftet jeden doppelt, der ihn im Nahkampf schlägt.', perks: { spikes: 2 } },
      },
    },
  },
  siffer: {
    a: {
      name: 'Ätzend',
      stages: {
        2: { text: 'Doppeltes Gift je Treffer, Gallenwurf legt 6 statt 4 auf.', perks: { poison: 2, bile: 6 } },
        3: { text: 'Dreifaches Gift je Treffer, Gallenwurf legt 8 statt 4 auf.', perks: { poison: 3, bile: 8 } },
      },
    },
    b: {
      name: 'Sprühnebel',
      stages: {
        2: { text: 'Sein Gift trifft auch alle dicht um das Ziel. Gallenwurf legt dafür nur 3 auf.', perks: { spray: 0.9, bile: 3 } },
        3: { text: 'Die Giftwolke wird deutlich größer, Gallenwurf legt wieder 4 auf.', perks: { spray: 1.4, bile: 4 } },
      },
    },
  },
  knochenschuetze: {
    a: {
      name: 'Scharfschütze',
      stages: {
        2: { text: 'Fadenkreuz macht doppelt so viel Schaden.', perks: { shot: 3 } },
        3: { text: 'Fadenkreuz macht dreimal so viel Schaden.', perks: { shot: 4.5 } },
      },
    },
    b: {
      name: 'Späher',
      stages: {
        2: { text: 'Fadenkreuz trifft und markiert zwei Ziele.', perks: { marks: 2 } },
        3: { text: 'Fadenkreuz trifft und markiert drei Ziele.', perks: { marks: 3 } },
      },
    },
  },
  rohrkriecher: {
    a: {
      name: 'Meuchler',
      stages: {
        2: { text: '60 % mehr Schaden, wenn das Ziel unter der Hälfte ist.', perks: { execute: 0.6 } },
        3: { text: 'Doppelter Schaden, wenn das Ziel unter der Hälfte ist.', perks: { execute: 1 } },
      },
    },
    b: {
      name: 'Saboteur',
      stages: {
        2: { text: 'Jeder Treffer stiehlt dem Ziel eine halbe Ladung für dessen Special Move.', perks: { steal: 0.5 } },
        3: { text: 'Jeder Treffer stiehlt dem Ziel eine ganze Ladung.', perks: { steal: 1 } },
      },
    },
  },
  blindgaenger: {
    a: {
      name: 'Großkaliber',
      stages: {
        2: { text: 'Die Explosion reicht ein gutes Stück weiter.', perks: { blastRadius: 2, blastDamage: 80 } },
        3: { text: 'Riesige Explosion mit mehr Schaden.', perks: { blastRadius: 2.4, blastDamage: 95 } },
      },
    },
    b: {
      name: 'Kettenreaktion',
      stages: {
        2: { text: 'Explodiert auch, wenn er besiegt wird, und vergiftet alle Getroffenen.', perks: { lastBlast: true, blastPoison: 2 } },
        3: { text: 'Explodiert immer und vergiftet alle Getroffenen doppelt.', perks: { lastBlast: true, blastPoison: 4 } },
      },
    },
  },
  schlot: {
    a: {
      name: 'Vulkan',
      stages: {
        2: { text: 'Ausbruch und Glut reichen deutlich weiter.', perks: { eruptionRadius: 2.1 } },
        3: { text: 'Der Ausbruch setzt eine riesige Fläche in Glut.', perks: { eruptionRadius: 2.6 } },
      },
    },
    b: {
      name: 'Kruste',
      stages: {
        2: { text: 'Hält 40 % mehr aus, schlägt dafür 20 % schwächer zu.', perks: { toughness: 1.4, strength: 0.8 } },
        3: { text: 'Hält 80 % mehr aus, schlägt dafür 20 % schwächer zu.', perks: { toughness: 1.8, strength: 0.8 } },
      },
    },
  },
};

/** Jede Stufe bringt außerdem etwas mehr Leben und Schaden. */
export const GROWTH_PER_STAGE = 0.15;

/** Werte eines Zombies samt Stufe und Weg. */
export interface Power {
  data: UnitType;
  perks: Perks;
  stage: Stage;
}

export function powerOf(type: UnitId, upgrade?: Upgrade): Power {
  const data = UNITS[type];
  if (!upgrade || !isTrainable(type)) return { data, perks: {}, stage: 1 };
  const { stage, path } = upgrade;
  const growth = 1 + GROWTH_PER_STAGE * (stage - 1);
  const { perks } = PATHS[type][path].stages[stage];
  return {
    data: {
      ...data,
      hp: Math.round(data.hp * growth * (perks.toughness ?? 1)),
      damage: Math.round(data.damage * growth * (perks.strength ?? 1) * 10) / 10,
      ...(perks.poison && { poison: perks.poison }),
    },
    perks,
    stage,
  };
}

/** Seltene findet man weniger oft, darum brauchen sie weniger Exemplare. */
const RARE: UnitId[] = ['rohrkriecher', 'blindgaenger', 'schlot'];
export const copiesFor = (type: UnitId, stage: 2 | 3): number => (RARE.includes(type) ? { 2: 5, 3: 15 } : { 2: 10, 3: 30 })[stage];
