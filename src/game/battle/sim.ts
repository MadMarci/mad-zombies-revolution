import { powerOf, type Power, type Upgrade } from '../upgrades';
import { UNITS, type UnitId, type UnitType } from '../units';

/**
 * Der Kampf: aufstellen, dann kämpfen alle von selbst, Nachschub kommt auf Abklingzeit.
 * Läuft in festen Schritten und ohne Zugriff auf Seite oder Grafik. Gleicher Startwert und
 * gleiche Eingaben ergeben denselben Kampf, das brauchen später die Online-Duelle.
 *
 * Maße in Feldern: x von 0 bis 5 (links nach rechts). y wächst zur Seite a hin,
 * die Mitte liegt bei 0. Reihe 0 steht vorne an der Mitte, Reihe 3 ganz hinten.
 */
export type Side = 'a' | 'b';
export const COLS = 5;
export const ROWS = 4;
export const HAND_SIZE = 5;
export const STEP = 1 / 30;

export const RULES = {
  setupSeconds: 30,
  poisonPerSecond: 1.6,
  poisonSeconds: 4,
  maxPoison: 8,
  markFactor: 1.5,
  /** So lange darf eine Seite ohne Zombie auf dem Feld sein, dann hat sie verloren. */
  emptySeconds: 3,
  tauntRadius: 2.2,
  tauntSeconds: 4,
  blastRadius: 1.5,
  blastDamage: 70,
  eruptionRadius: 1.6,
  eruptionDamage: 20,
  emberSeconds: 6,
  emberPerSecond: 5,
  /** Ab hier schadet der Seuchennebel allen, jede Sekunde etwas mehr. */
  fogSeconds: 180,
};

const HALF_GAP = 0.35;

export interface Cell {
  col: number;
  row: number;
}

export interface Fighter {
  id: number;
  side: Side;
  type: UnitId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  charge: number;
  /** Sekunden bis zum nächsten Angriff. */
  wait: number;
  target: number | null;
  moving: boolean;
  poison: number;
  poisonTime: number;
  marked: boolean;
  stun: number;
  taunting: number;
}

/** Glühender Boden, schadet nur den Gegnern von `side`. */
interface Embers {
  side: Side;
  x: number;
  y: number;
  radius: number;
  time: number;
}

interface SideState {
  hand: UnitId[];
  pile: UnitId[];
  /** Sekunden bis zum nächsten Nachschub und wie lange er insgesamt dauert. */
  refill: number;
  refillTotal: number;
  /** Seit wie vielen Sekunden niemand mehr auf dem Feld steht. */
  empty: number;
}

export type Cause = 'hit' | 'poison' | 'blast' | 'fog' | 'burn';

export type SimEvent =
  | { type: 'spawn'; fighter: number }
  | { type: 'attack'; fighter: number; target: number; ranged: boolean }
  | { type: 'special'; fighter: number; target: number | null; /** Weiteres Ziel desselben Specials. */ again?: boolean }
  /** Trifft auch andere um das Ziel herum, Radius in Feldern. */
  | { type: 'splash'; x: number; y: number; radius: number; kind: 'poison' | 'force' }
  | { type: 'burrow'; fighter: number; fromX: number; fromY: number }
  | { type: 'hurt'; fighter: number; amount: number; cause: Cause }
  | { type: 'death'; fighter: number }
  | { type: 'draw'; side: Side }
  | { type: 'start' }
  | { type: 'end'; winner: Side | 'draw' };

export const cellCenter = (side: Side, { col, row }: Cell) => ({
  x: col + 0.5,
  y: (HALF_GAP + row + 0.5) * (side === 'a' ? 1 : -1),
});

export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a');

export interface Army {
  units: UnitId[];
  /** Anteil des normalen Lebens, macht frühe Gegner leichter. */
  health?: number;
  /** Stufen und Wege der Zombies, ohne Eintrag gilt Stufe 1. */
  upgrades?: Partial<Record<UnitId, Upgrade>>;
}

export class Battle {
  phase: 'setup' | 'fight' | 'over' = 'setup';
  /** Sekunden seit Beginn der Phase. */
  time = 0;
  winner: Side | 'draw' | null = null;
  fighters: Fighter[] = [];
  readonly sides: Record<Side, SideState>;
  private readonly health: Record<Side, number>;
  private readonly upgrades: Record<Side, NonNullable<Army['upgrades']>>;
  private readonly powers = new Map<string, Power>();
  private events: SimEvent[] = [];
  private nextId = 1;
  private fogTick = 0;
  private embers: Embers[] = [];

  constructor(a: Army, b: Army, private seed = 1) {
    this.sides = { a: this.deal(a), b: this.deal(b) };
    this.health = { a: a.health ?? 1, b: b.health ?? 1 };
    this.upgrades = { a: a.upgrades ?? {}, b: b.upgrades ?? {} };
  }

  private deal({ units }: Army): SideState {
    const pile = [...units];
    for (let i = pile.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [pile[i], pile[j]] = [pile[j], pile[i]];
    }
    // Special-Zombies zuerst: Ein einzelner käme sonst oft erst, wenn der Kampf schon vorbei ist.
    pile.sort((p, q) => Number(!!UNITS[q].sidequest) - Number(!!UNITS[p].sidequest));
    return { hand: pile.splice(0, HAND_SIZE), pile, refill: 0, refillTotal: 0, empty: 0 };
  }

  /** Werte einer Zombie-Sorte auf dieser Seite, samt Stufe und Weg. */
  power(side: Side, type: UnitId): Power {
    const key = side + type;
    let power = this.powers.get(key);
    if (!power) this.powers.set(key, (power = powerOf(type, this.upgrades[side][type])));
    return power;
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  get(id: number | null): Fighter | undefined {
    return id === null ? undefined : this.fighters.find((f) => f.id === id);
  }

  // --- Eingaben ---

  isFree(side: Side, cell: Cell): boolean {
    if (cell.col < 0 || cell.col >= COLS || cell.row < 0 || cell.row >= ROWS) return false;
    const { x, y } = cellCenter(side, cell);
    return !this.fighters.some((f) => Math.hypot(f.x - x, f.y - y) < 0.55);
  }

  /** Setzt die Karte `index` der Hand. */
  place(side: Side, index: number, cell: Cell): boolean {
    const state = this.sides[side];
    const unit = state.hand[index];
    if (this.phase === 'over' || !unit || !this.isFree(side, cell)) return false;
    state.hand.splice(index, 1);
    this.spawn(side, unit, cell);
    return true;
  }

    /** Nimmt beim Aufstellen einen gesetzten Zombie zurück auf die Hand. */
  takeBack(side: Side, cell: Cell): boolean {
    if (this.phase !== 'setup') return false;
    const { x, y } = cellCenter(side, cell);
    const index = this.fighters.findIndex((f) => f.side === side && f.x === x && f.y === y);
    if (index < 0) return false;
    const [fighter] = this.fighters.splice(index, 1);
    this.sides[side].hand.push(fighter.type);
    return true;
  }

  start(): void {
    if (this.phase !== 'setup') return;
    this.phase = 'fight';
    this.time = 0;
    this.events.push({ type: 'start' });
  }

  private spawn(side: Side, type: UnitId, cell: Cell): void {
    const { data } = this.power(side, type);
    const hp = Math.round(data.hp * this.health[side]);
    const fighter: Fighter = {
      id: this.nextId++,
      side,
      type,
      ...cellCenter(side, cell),
      hp,
      maxHp: hp,
      charge: data.special?.ready ? data.special.charge : 0,
      wait: 0.35 + this.random() * 0.25,
      target: null,
      moving: false,
      poison: 0,
      poisonTime: 0,
      marked: false,
      stun: 0,
      taunting: 0,
    };
    this.fighters.push(fighter);
    this.events.push({ type: 'spawn', fighter: fighter.id });
  }

  /** Holt die Ereignisse seit dem letzten Aufruf ab. */
  takeEvents(): SimEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  // --- Ablauf ---

  /** Ein fester Zeitschritt von STEP Sekunden. */
  step(): void {
    if (this.phase === 'over') return;
    this.time += STEP;
    if (this.phase === 'setup') {
      if (this.time >= RULES.setupSeconds) this.start();
      return;
    }
    this.refill('a');
    this.refill('b');
    this.applyPoison();
    this.applyEmbers();
    this.applyFog();
    for (const fighter of [...this.fighters]) if (fighter.hp > 0) this.act(fighter);
    this.keepApart();
    this.finish();
  }

  private refill(side: Side): void {
    const state = this.sides[side];
    // Auf leerem Feld retten nur noch Karten, die schon auf der Hand sind. Sonst käme der
    // Nachschub immer kurz vor Ablauf der 3 Sekunden und der Kampf nähme kein Ende.
    if (state.empty > 0 || !state.pile.length || state.hand.length >= HAND_SIZE) return;
    if (state.refillTotal === 0) state.refill = state.refillTotal = UNITS[state.pile[0]].cooldown;
    state.refill -= STEP;
    if (state.refill > 0) return;
    state.hand.push(state.pile.shift()!);
    state.refill = state.refillTotal = 0;
    this.events.push({ type: 'draw', side });
  }

  private applyPoison(): void {
    for (const f of this.fighters) {
      if (!f.poison) continue;
      const before = Math.floor(f.poisonTime * 2);
      f.poisonTime -= STEP;
      // Zweimal pro Sekunde statt in jedem Schritt, damit Zahlen lesbar bleiben.
      if (Math.floor(f.poisonTime * 2) < before) {
        this.hurt(f, (f.poison * RULES.poisonPerSecond) / 2, 'poison');
      }
      if (f.poisonTime <= 0) f.poison = 0;
    }
  }

  private applyEmbers(): void {
    for (const glow of this.embers) {
      const before = Math.ceil(glow.time * 2);
      glow.time -= STEP;
      if (Math.ceil(glow.time * 2) === before) continue;
      for (const f of this.fighters) {
        if (f.side === glow.side || Math.hypot(f.x - glow.x, f.y - glow.y) > glow.radius) continue;
        this.hurt(f, RULES.emberPerSecond / 2, 'burn');
      }
    }
    this.embers = this.embers.filter((glow) => glow.time > 0);
  }

  private applyFog(): void {
    const over = this.time - RULES.fogSeconds;
    if (over < 0) return;
    this.fogTick += STEP;
    if (this.fogTick < 1) return;
    this.fogTick -= 1;
    for (const f of this.fighters) this.hurt(f, 3 + over * 0.6, 'fog');
  }

  private act(f: Fighter): void {
    f.moving = false;
    f.taunting = Math.max(0, f.taunting - STEP);
    if (f.stun > 0) {
      f.stun -= STEP;
      return;
    }
    f.wait -= STEP;
    const { data, perks } = this.power(f.side, f.type);
    const { special } = data;
    if (special?.id === 'ignite' && f.hp < f.maxHp * 0.3) return this.ignite(f);
    if (special && f.wait <= 0 && f.charge >= special.charge && this.useSpecial(f, data)) return;

    const target = this.chooseTarget(f, data);
    f.target = target?.id ?? null;
    if (!target) return;
    const distance = Math.hypot(target.x - f.x, target.y - f.y);
    if (distance > data.range + UNITS[target.type].radius) {
      f.moving = true;
      f.x += ((target.x - f.x) / distance) * data.speed * STEP;
      f.y += ((target.y - f.y) / distance) * data.speed * STEP;
    } else if (f.wait <= 0) {
      f.wait = data.interval;
      f.charge += 1;
      this.events.push({ type: 'attack', fighter: f.id, target: target.id, ranged: data.range > 1.2 });
      this.strike(f, target, data.damage, data.poison);
      if (perks.spray && data.poison) this.spray(f, target, perks.spray, data.poison);
      const { spikes } = this.power(target.side, target.type).perks;
      if (spikes && data.range <= 1.2) this.addPoison(f, spikes);
      this.scorch(f, target);
    }
  }

  private enemiesOf(f: Fighter): Fighter[] {
    return this.fighters.filter((e) => e.side !== f.side && e.hp > 0);
  }

  /** Steht direkt hinter einem Tank und ist deshalb nicht einzeln angreifbar. */
  isShielded(f: Fighter): boolean {
    const back = f.side === 'a' ? 1 : -1;
    return this.fighters.some((tank) => {
      const behind = (f.y - tank.y) * back;
      return (
        tank !== f &&
        tank.side === f.side &&
        tank.hp > 0 &&
        !!UNITS[tank.type].shieldsBehind &&
        Math.abs(f.x - tank.x) < 0.5 &&
        behind > 0.2 &&
        behind < 1.6
      );
    });
  }

  private chooseTarget(f: Fighter, data: UnitType): Fighter | undefined {
    const near = (e: Fighter) => Math.hypot(e.x - f.x, e.y - f.y);
    const enemies = this.enemiesOf(f);
    const loud = enemies.filter((e) => e.taunting > 0 && near(e) <= RULES.tauntRadius);
    const open = enemies.filter((e) => !this.isShielded(e));
    const choices = loud.length ? loud : open.length ? open : enemies;
    // Beim alten Ziel bleiben, solange es in Reichweite ist: weniger Hin und Her.
    const current = choices.find((e) => e.id === f.target);
    if (current && near(current) <= data.range + UNITS[current.type].radius) return current;
    return closest(choices, near);
  }

  /** Alle Gegner um das Ziel herum, ohne das Ziel selbst. */
  private around(f: Fighter, center: Fighter, radius: number): Fighter[] {
    return this.enemiesOf(f).filter((e) => e !== center && Math.hypot(e.x - center.x, e.y - center.y) <= radius);
  }

  private spray(f: Fighter, center: Fighter, radius: number, poison: number): void {
    this.events.push({ type: 'splash', x: center.x, y: center.y, radius, kind: 'poison' });
    for (const enemy of this.around(f, center, radius)) this.addPoison(enemy, poison);
  }

  private strike(from: Fighter, to: Fighter, damage: number, poison = 0): void {
    const { berserk = 0, execute = 0, steal = 0 } = this.power(from.side, from.type).perks;
    let amount = damage * (1 + berserk * (1 - from.hp / from.maxHp));
    if (to.hp < to.maxHp / 2) amount *= 1 + execute;
    to.charge = Math.max(0, to.charge - steal);
    if (to.marked) {
      amount *= RULES.markFactor;
      to.marked = false;
    }
    if (poison) this.addPoison(to, poison);
    this.hurt(to, amount, 'hit');
  }

  /** Heiße Haut: Nahkämpfer verbrennen sich am Ziel. */
  private scorch(f: Fighter, target: Fighter): void {
    const { scorch } = UNITS[target.type];
    if (scorch && UNITS[f.type].range <= 1.2) this.hurt(f, scorch, 'burn');
  }

  private addPoison(f: Fighter, amount: number): void {
    f.poison = Math.min(RULES.maxPoison, f.poison + amount);
    f.poisonTime = RULES.poisonSeconds;
  }

  private useSpecial(f: Fighter, data: UnitType): boolean {
    const { perks } = this.power(f.side, f.type);
    const near = (e: Fighter) => Math.hypot(e.x - f.x, e.y - f.y);
    const enemies = this.enemiesOf(f);
    const target = this.chooseTarget(f, data);
    if (!target) return false;
    const inRange = near(target) <= data.range + UNITS[target.type].radius;
    const announce = (on: Fighter | null, again = false) => {
      f.charge = 0;
      f.wait = data.interval;
      this.events.push({ type: 'special', fighter: f.id, target: on?.id ?? null, ...(again && { again }) });
    };
    switch (data.special!.id) {
      case 'rage':
        if (!inRange) return false;
        announce(target);
        if (perks.cleave) this.events.push({ type: 'splash', x: target.x, y: target.y, radius: perks.cleave, kind: 'force' });
        for (const enemy of [target, ...(perks.cleave ? this.around(f, target, perks.cleave) : [])]) {
          enemy.stun = Math.max(enemy.stun, 1);
          this.strike(f, enemy, data.damage * 2.4);
        }
        this.scorch(f, target);
        return true;
      case 'taunt':
        if (!enemies.some((e) => near(e) <= RULES.tauntRadius)) return false;
        announce(null);
        f.taunting = RULES.tauntSeconds;
        return true;
      case 'bile':
        if (!inRange) return false;
        announce(target);
        this.strike(f, target, data.damage, perks.bile ?? 4);
        if (perks.spray) this.spray(f, target, perks.spray, perks.bile ?? 4);
        return true;
      case 'crosshair': {
        // Übers ganze Feld: der gefährlichste, den man anvisieren darf.
        const open = enemies.filter((e) => !this.isShielded(e));
        const choices = open.length ? open : enemies;
        for (let i = 0; i < (perks.marks ?? 1) && choices.length; i++) {
          const best = closest(choices, (e) => -UNITS[e.type].damage * 10 + e.hp / 100)!;
          choices.splice(choices.indexOf(best), 1);
          announce(best, i > 0);
          this.strike(f, best, data.damage * (perks.shot ?? 1.5));
          best.marked = best.hp > 0;
        }
        return true;
      }
      case 'burrow': {
        const back = f.side === 'a' ? -1 : 1;
        const prey = closest(enemies, (e) => -e.y * back)!;
        announce(prey);
        this.events.push({ type: 'burrow', fighter: f.id, fromX: f.x, fromY: f.y });
        f.x = prey.x;
        f.y = clamp(prey.y + back * 0.75, -ROWS - HALF_GAP, ROWS + HALF_GAP);
        f.target = prey.id;
        f.wait = 0.5;
        return true;
      }
      case 'eruption': {
        const radius = perks.eruptionRadius ?? RULES.eruptionRadius;
        const close = enemies.filter((e) => near(e) <= radius);
        if (!close.length) return false;
        announce(null);
        f.wait = 2.2; // so lange stampft und brüllt er
        this.embers.push({ side: f.side, x: f.x, y: f.y, radius, time: RULES.emberSeconds });
        for (const enemy of close) this.strike(f, enemy, RULES.eruptionDamage);
        return true;
      }
      case 'ignite':
        if (!enemies.some((e) => near(e) <= (perks.blastRadius ?? RULES.blastRadius))) return false;
        this.ignite(f);
        return true;
    }
  }

  private ignite(f: Fighter): void {
    const { blastRadius, blastDamage, blastPoison } = this.power(f.side, f.type).perks;
    f.hp = 0; // zuerst, sonst zünden sich zwei Blindgänger endlos gegenseitig
    this.events.push({ type: 'special', fighter: f.id, target: null });
    for (const enemy of this.enemiesOf(f)) {
      if (Math.hypot(enemy.x - f.x, enemy.y - f.y) > (blastRadius ?? RULES.blastRadius)) continue;
      const poison = enemy.poison * RULES.poisonPerSecond * RULES.poisonSeconds;
      enemy.poison = 0;
      if (blastPoison) this.addPoison(enemy, blastPoison);
      this.hurt(enemy, (blastDamage ?? RULES.blastDamage) + poison, 'blast');
    }
    this.events.push({ type: 'death', fighter: f.id });
  }

  private hurt(f: Fighter, amount: number, cause: Cause): void {
    if (f.hp <= 0) return;
    const { armor = 0, lastBlast } = this.power(f.side, f.type).perks;
    if (cause === 'hit' || cause === 'blast') amount *= 1 - armor;
    f.hp = Math.max(0, f.hp - amount);
    this.events.push({ type: 'hurt', fighter: f.id, amount, cause });
    if (f.hp > 0) return;
    if (lastBlast) return this.ignite(f);
    this.events.push({ type: 'death', fighter: f.id });
    // Gift springt vom Gefallenen auf Kameraden dicht daneben.
    if (!f.poison) return;
    for (const mate of this.fighters) {
      const close = mate.side === f.side && mate.hp > 0 && Math.hypot(mate.x - f.x, mate.y - f.y) < 1.1;
      if (close) this.addPoison(mate, Math.ceil(f.poison / 2));
    }
  }

  /** Schiebt Zombies auseinander, die ineinander stehen. */
  private keepApart(): void {
    const all = this.fighters;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const [a, b] = [all[i], all[j]];
        if (a.hp <= 0 || b.hp <= 0) continue;
        const need = UNITS[a.type].radius + UNITS[b.type].radius;
        let dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx === 0 && dy === 0) dx = 0.01;
        const distance = Math.hypot(dx, dy);
        if (distance >= need) continue;
        const push = ((need - distance) / distance) * 0.5;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
    for (const f of all) {
      f.x = clamp(f.x, 0.2, COLS - 0.2);
      f.y = clamp(f.y, -ROWS - HALF_GAP, ROWS + HALF_GAP);
    }
  }

  /**
   * Story-Regel: Wer 3 Sekunden lang niemanden auf dem Feld hat, verliert.
   * Ranked entscheidet später über den König, nur diese Methode ist dann anders.
   */
  private finish(): void {
    this.fighters = this.fighters.filter((f) => f.hp > 0);
    const lost = (side: Side) => {
      const state = this.sides[side];
      const standing = this.fighters.some((f) => f.side === side);
      state.empty = standing ? 0 : state.empty + STEP;
      return state.empty >= RULES.emptySeconds;
    };
    const [a, b] = [lost('a'), lost('b')];
    if (!a && !b) return;
    if (this.sides.a.empty > 0 && this.sides.b.empty > 0) {
      // Beide Felder leer: Es gewinnt, wer noch mehr Zombies übrig hat.
      const more = this.remaining('a') - this.remaining('b');
      this.winner = more > 0 ? 'a' : more < 0 ? 'b' : 'draw';
    } else {
      this.winner = a ? 'b' : 'a';
    }
    this.phase = 'over';
    this.events.push({ type: 'end', winner: this.winner });
  }

  /** Zombies, die noch nicht auf dem Feld waren. */
  remaining(side: Side): number {
    return this.sides[side].hand.length + this.sides[side].pile.length;
  }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function closest(list: Fighter[], measure: (f: Fighter) => number): Fighter | undefined {
  let best: Fighter | undefined;
  let bestValue = Infinity;
  for (const f of list) {
    const value = measure(f);
    if (value < bestValue) [best, bestValue] = [f, value];
  }
  return best;
}
