import { UNITS, type UnitId } from '../units';
import { COLS, STEP, type Battle, type Cell, type Side } from './sim';

/** Bevorzugte Reihen je Zombie, vorne zuerst. Hilft dem Computer und dem Knopf „Automatisch“. */
const ROWS_FOR: Record<UnitId, number[]> = {
  schlammwanst: [0, 1, 2, 3],
  flickenmann: [0, 1, 2, 3],
  grufthueter: [0, 1, 2, 3],
  schlot: [0, 1, 2, 3],
  grabenbrecher: [0, 1, 2, 3],
  eisenkarl: [0, 1, 2, 3],
  saegeschwester: [0, 1, 2, 3],
  aderlasser: [0, 1, 2, 3],
  schlurfer: [0, 1, 2, 3],
  blindgaenger: [1, 0, 2, 3],
  rohrkriecher: [1, 2, 0, 3],
  siffer: [2, 1, 3, 0],
  messerjule: [2, 1, 3, 0],
  traenenclown: [1, 2, 3, 0],
  schocker: [1, 2, 3, 0],
  klagefrau: [1, 2, 3, 0],
  knochenschuetze: [2, 3, 1, 0],
};

/** Ein sinnvolles freies Feld für diese Karte. */
export function suggestCell(battle: Battle, side: Side, unit: UnitId): Cell | null {
  // Dort verstärken, wo der Gegner am nächsten ist, sonst in der Mitte.
  const threat = battle.fighters
    .filter((f) => f.side !== side)
    .sort((p, q) => (side === 'a' ? q.y - p.y : p.y - q.y))[0];
  const center = battle.phase === 'fight' && threat ? Math.floor(threat.x) : 2;
  const cols = Array.from({ length: COLS }, (_, c) => c).sort((p, q) => Math.abs(p - center) - Math.abs(q - center));
  if (UNITS[unit].range > 1.2) {
    // Schützen am liebsten direkt hinter einen Tank.
    const behindTank = cols.find((col) =>
      battle.fighters.some((f) => f.side === side && !!UNITS[f.type].shieldsBehind && Math.floor(f.x) === col),
    );
    if (behindTank !== undefined && battle.isFree(side, { col: behindTank, row: 1 })) return { col: behindTank, row: 1 };
  }
  for (const row of ROWS_FOR[unit]) {
    for (const col of cols) if (battle.isFree(side, { col, row })) return { col, row };
  }
  return null;
}

/** Der Computergegner. Setzt immer eine Karte nach der anderen, je nach Level langsamer. */
export class Opponent {
  private wait = 0.6;

  constructor(
    private readonly battle: Battle,
    private readonly side: Side,
    /** Sekunden Bedenkzeit zwischen zwei Karten im Kampf. */
    private readonly delay: number,
  ) {}

  step(): void {
    this.wait -= STEP;
    const state = this.battle.sides[this.side];
    if (this.battle.phase === 'over') return;
    // Fällt der Letzte, ist es vorbei. Dann nicht lange überlegen.
    if (this.battle.phase === 'fight' && this.battle.standing(this.side) <= 1) this.wait = Math.min(this.wait, 0.8);
    if (this.wait > 0) return;
    this.wait = this.battle.phase === 'setup' ? 0.35 : this.delay;
    const unit = state.hand[0];
    const cell = unit && suggestCell(this.battle, this.side, unit);
    if (cell) this.battle.place(this.side, 0, cell);
  }
}
