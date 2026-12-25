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
  /** So viele Kameraden wirft er auf einmal. */
  throws?: number;
  /** Wirft stattdessen einen Gegner so viele Felder zurück. */
  hurl?: number;
  /** So viele Klingen treffen alle dasselbe Ziel. */
  focus?: number;
  /** So viele Angriffe lang bluten Getroffene. */
  bleed?: number;
  /** Sekunden, in denen Gefallene wieder aufstehen. */
  encore?: number;
  /** Heilung fürs Team in seiner Nähe, sooft dabei jemand fällt. */
  gloat?: number;
  /** Zusätzlicher Schadensanteil gegen Ziele, die bluten. */
  butcher?: number;
  /** Heilung je Gefallenem durch Ersatzteile. */
  scrap?: number;
  /** Anteil des Lebens, mit dem er den ersten tödlichen Treffer übersteht. */
  stitches?: number;
  /** So viele Verbündete lädt Starkstrom auf. */
  jolts?: number;
  /** Heilung für jeden, den Starkstrom auflädt. */
  defib?: number;
  /** Sekunden, die sein Special Gegner in der Nähe betäubt. */
  shock?: number;
  /** Heilung durch den Tiefen Biss, als Anteil des Schadens: er selbst und Verbündete in der Nähe. */
  drain?: number;
  toast?: number;
  /** Stärke und Reichweite des Schilds. */
  ward?: number;
  wardRadius?: number;
  /** Totenklage markiert, wen sie trifft. */
  dirge?: boolean;
  /** Ladungen, die Totenklage Verbündeten in der Nähe gibt. */
  echo?: number;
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
        2: { text: 'Die Explosion reicht ein gutes Stück weiter.', perks: { blastRadius: 2, blastDamage: 56 } },
        3: { text: 'Riesige Explosion mit mehr Schaden.', perks: { blastRadius: 2.4, blastDamage: 66 } },
      },
    },
    b: {
      name: 'Kettenreaktion',
      stages: {
        2: { text: 'Explodiert auch, wenn er besiegt wird, und vergiftet alle Getroffenen.', perks: { lastBlast: true, blastPoison: 3 } },
        3: { text: 'Explodiert immer und vergiftet alle Getroffenen viel stärker.', perks: { lastBlast: true, blastPoison: 7 } },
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
  eisenkarl: {
    a: {
      name: 'Doppelwurf',
      stages: {
        2: { text: 'Wirft zwei Kameraden auf einmal.', perks: { throws: 2 } },
        3: { text: 'Wirft drei Kameraden auf einmal.', perks: { throws: 3 } },
      },
    },
    b: {
      name: 'Kraftakt',
      stages: {
        2: { text: 'Wirft stattdessen seinen Gegner weit zurück und betäubt ihn kurz. Braucht keine Kameraden mehr.', perks: { hurl: 2.5 } },
        3: { text: 'Wirft seinen Gegner fast bis ans andere Ende.', perks: { hurl: 4 } },
      },
    },
  },
  messerjule: {
    a: {
      name: 'Volltreffer',
      stages: {
        2: { text: 'Alle drei Klingen treffen dasselbe Ziel.', perks: { focus: 3 } },
        3: { text: 'Fünf Klingen treffen dasselbe Ziel.', perks: { focus: 5 } },
      },
    },
    b: {
      name: 'Scharfe Klingen',
      stages: {
        2: { text: 'Getroffene bluten 7 statt 4 Angriffe lang.', perks: { bleed: 7 } },
        3: { text: 'Getroffene bluten 11 statt 4 Angriffe lang.', perks: { bleed: 11 } },
      },
    },
  },
  traenenclown: {
    a: {
      name: 'Zugabe',
      stages: {
        2: { text: 'Der Letzte Lacher wirkt 8 statt 5 Sekunden.', perks: { encore: 8 } },
        3: { text: 'Der Letzte Lacher wirkt 12 statt 5 Sekunden.', perks: { encore: 12 } },
      },
    },
    b: {
      name: 'Schadenfreude',
      stages: {
        2: { text: 'Sooft beim Letzten Lacher ein Kamerad fällt, heilt das Team in der Nähe um 10.', perks: { gloat: 10 } },
        3: { text: 'Sooft beim Letzten Lacher ein Kamerad fällt, heilt das Team in der Nähe um 20.', perks: { gloat: 20 } },
      },
    },
  },
  saegeschwester: {
    a: {
      name: 'Kreissäge',
      stages: {
        2: { text: 'Amputation trifft auch Gegner direkt neben dem Ziel.', perks: { cleave: 1 } },
        3: { text: 'Amputation fegt durch eine noch größere Gruppe.', perks: { cleave: 1.5 } },
      },
    },
    b: {
      name: 'Nachbehandlung',
      stages: {
        2: { text: '50 % mehr Schaden gegen Ziele, die schon bluten.', perks: { butcher: 0.5 } },
        3: { text: 'Doppelter Schaden gegen Ziele, die schon bluten.', perks: { butcher: 1 } },
      },
    },
  },
  flickenmann: {
    a: {
      name: 'Ersatzlager',
      stages: {
        2: { text: 'Ersatzteile heilen 42 statt 28 je Gefallenem.', perks: { scrap: 42 } },
        3: { text: 'Ersatzteile heilen 63 statt 28 je Gefallenem.', perks: { scrap: 63 } },
      },
    },
    b: {
      name: 'Doppelt genäht',
      stages: {
        2: { text: 'Übersteht den ersten tödlichen Treffer mit 30 % Leben.', perks: { stitches: 0.3 } },
        3: { text: 'Übersteht den ersten tödlichen Treffer mit 60 % Leben.', perks: { stitches: 0.6 } },
      },
    },
  },
  schocker: {
    a: {
      name: 'Ringleitung',
      stages: {
        2: { text: 'Starkstrom lädt zwei Verbündete auf und heilt sie um 18.', perks: { jolts: 2, defib: 18 } },
        3: { text: 'Starkstrom lädt drei Verbündete auf und heilt sie um 32.', perks: { jolts: 3, defib: 32 } },
      },
    },
    b: {
      name: 'Kurzschluss',
      stages: {
        2: { text: 'Starkstrom betäubt außerdem alle Gegner in seiner Nähe für 1 Sekunde.', perks: { shock: 1 } },
        3: { text: 'Starkstrom betäubt außerdem alle Gegner in seiner Nähe für 2 Sekunden.', perks: { shock: 2 } },
      },
    },
  },
  aderlasser: {
    a: {
      name: 'Blutdurst',
      stages: {
        2: { text: 'Tiefer Biss heilt ihn um den ganzen Schaden.', perks: { drain: 1 } },
        3: { text: 'Tiefer Biss heilt ihn um das Eineinhalbfache des Schadens.', perks: { drain: 1.5 } },
      },
    },
    b: {
      name: 'Umtrunk',
      stages: {
        2: { text: 'Tiefer Biss heilt auch Verbündete in der Nähe, um ein Drittel des Schadens.', perks: { toast: 0.33 } },
        3: { text: 'Tiefer Biss heilt Verbündete in der Nähe um zwei Drittel des Schadens.', perks: { toast: 0.67 } },
      },
    },
  },
  grufthueter: {
    a: {
      name: 'Eichensarg',
      stages: {
        2: { text: 'Der Schild fängt 45 statt 28 Schaden ab.', perks: { ward: 45 } },
        3: { text: 'Der Schild fängt 66 statt 28 Schaden ab.', perks: { ward: 66 } },
      },
    },
    b: {
      name: 'Familiengruft',
      stages: {
        2: { text: 'Der Schild reicht deutlich weiter.', perks: { wardRadius: 3.5 } },
        3: { text: 'Der Schild reicht übers ganze Feld.', perks: { wardRadius: 12 } },
      },
    },
  },
  klagefrau: {
    a: {
      name: 'Markerschütternd',
      stages: {
        2: { text: 'Totenklage betäubt alle Getroffenen für 1 Sekunde.', perks: { shock: 1 } },
        3: { text: 'Totenklage betäubt alle Getroffenen für 2 Sekunden.', perks: { shock: 2 } },
      },
    },
    b: {
      name: 'Grabgesang',
      stages: {
        2: { text: 'Totenklage markiert alle Getroffenen: Der nächste Treffer macht 50 % mehr Schaden.', perks: { dirge: true } },
        3: { text: 'Totenklage markiert alle Getroffenen und gibt Verbündeten in der Nähe zwei Ladungen.', perks: { dirge: true, echo: 2 } },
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
const RARE: UnitId[] = ['rohrkriecher', 'blindgaenger', 'schlot', 'traenenclown', 'schocker', 'klagefrau'];
export const copiesFor = (type: UnitId, stage: 2 | 3): number => (RARE.includes(type) ? { 2: 5, 3: 15 } : { 2: 10, 3: 30 })[stage];
