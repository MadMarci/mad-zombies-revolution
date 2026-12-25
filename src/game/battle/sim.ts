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
/** So viele Karten liegen höchstens auf der Hand. */
export const HAND_SIZE = 5;
export const STEP = 1 / 30;

export const RULES = {
  /** Mit so vielen Zombies beginnt jede Seite. Der Rest rückt im Kampf nach. */
  startHand: 3,
  /** Der erste Nachschub kommt schneller, sonst kippt der Kampf schon beim ersten Zusammenstoß. Anteil der Abklingzeit. */
  firstRefill: 0.5,
  setupSeconds: 30,
  poisonPerSecond: 1.1,
  poisonSeconds: 4,
  maxPoison: 8,
  markFactor: 1.5,
  tauntRadius: 2.2,
  tauntSeconds: 4,
  blastRadius: 1.5,
  blastDamage: 50,
  eruptionRadius: 1.6,
  eruptionDamage: 14,
  emberSeconds: 6,
  emberPerSecond: 3.5,
  /** Blutung: So viel kostet jeder eigene Angriff, so viele Angriffe lang. */
  bleedDamage: 4,
  bleedStrikes: 4,
  /** Wen Eisenkarl noch heben kann, als Radius des Zombies, und wie weit weg er stehen darf. */
  throwSize: 0.35,
  throwReach: 2,
  airSeconds: 0.55,
  encoreRadius: 2.5,
  encoreSeconds: 5,
  /** Anteil des Lebens, mit dem Gefallene als Schlurfer aufstehen. */
  encoreHealth: 0.6,
  /** Ersatzteile: So weit sucht der Flickenmann, so viele trägt er höchstens, so viel heilt jedes. */
  scrapRadius: 3,
  maxScraps: 4,
  scrapHeal: 28,
  /** So weit reichen Starkstrom, Totenklage und Umtrunk. */
  helpRadius: 3,
  wardRadius: 2.2,
  ward: 28,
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
  /** So viele eigene Angriffe lang blutet er noch. */
  bleeding: number;
  /** Fliegt noch so viele Sekunden durch die Luft. */
  air: number;
  /** Lässt noch so viele Sekunden Gefallene in der Nähe aufstehen. */
  encore: number;
  /** Ist schon einmal wieder aufgestanden, das klappt nur einmal. */
  raised: boolean;
  /** Fängt noch so viel Schaden ab. */
  shield: number;
  /** Gefallene in der Nähe, aus denen er sich flicken kann. */
  scraps: number;
  /** Hat den einen tödlichen Treffer schon überstanden. */
  stitched: boolean;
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
  /** Kam schon Nachschub oder ist unterwegs? */
  drawn: boolean;
}

export type Cause = 'hit' | 'poison' | 'blast' | 'fog' | 'burn' | 'bleed';

export type SimEvent =
  | { type: 'spawn'; fighter: number; /** Stand gerade wieder auf. */ raised?: boolean }
  | { type: 'attack'; fighter: number; target: number; ranged: boolean }
  | { type: 'special'; fighter: number; target: number | null; /** Weiteres Ziel desselben Specials. */ again?: boolean }
  /** Trifft auch andere um das Ziel herum, Radius in Feldern. */
  | { type: 'splash'; x: number; y: number; radius: number; kind: 'poison' | 'force' }
  | { type: 'burrow'; fighter: number; fromX: number; fromY: number }
  /** Fliegt von hier zu seinem neuen Platz. */
  | { type: 'throw'; fighter: number; fromX: number; fromY: number }
  /** Hat einen tödlichen Treffer überstanden. */
  | { type: 'survive'; fighter: number }
  | { type: 'heal'; fighter: number; amount: number }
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
  private readonly powers: Record<Side, Partial<Record<UnitId, Power>>> = { a: {}, b: {} };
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
    return { hand: pile.splice(0, RULES.startHand), pile, refill: 0, refillTotal: 0, drawn: false };
  }

  /** Werte einer Zombie-Sorte auf dieser Seite, samt Stufe und Weg. */
  power(side: Side, type: UnitId): Power {
    return (this.powers[side][type] ??= powerOf(type, this.upgrades[side][type]));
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
    this.spawn(side, unit, cellCenter(side, cell));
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
    // Ein leeres Feld wäre sofort verloren. Wer nichts gesetzt hat, schickt seine erste Karte.
    for (const side of ['a', 'b'] as const) if (!this.standing(side)) this.place(side, 0, { col: 2, row: 1 });
    this.phase = 'fight';
    this.time = 0;
    this.events.push({ type: 'start' });
  }

  private spawn(side: Side, type: UnitId, at: { x: number; y: number }, raised = false): void {
    const { data } = this.power(side, type);
    const hp = Math.round(data.hp * this.health[side] * (raised ? RULES.encoreHealth : 1));
    const fighter: Fighter = {
      id: this.nextId++,
      side,
      type,
      ...at,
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
      bleeding: 0,
      air: 0,
      encore: 0,
      raised,
      shield: 0,
      scraps: 0,
      stitched: false,
    };
    this.fighters.push(fighter);
    this.events.push({ type: 'spawn', fighter: fighter.id, ...(raised && { raised }) });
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
    if (!state.pile.length || state.hand.length >= HAND_SIZE) return;
    if (state.refillTotal === 0) {
      state.refill = state.refillTotal = UNITS[state.pile[0]].cooldown * (state.drawn ? 1 : RULES.firstRefill);
      state.drawn = true;
    }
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
    f.encore = Math.max(0, f.encore - STEP);
    if (f.air > 0) {
      f.air = Math.max(0, f.air - STEP);
      return;
    }
    if (f.stun > 0) {
      f.stun -= STEP;
      return;
    }
    f.wait -= STEP;
    const { data, perks } = this.power(f.side, f.type);
    const { special } = data;
    if (special?.id === 'ignite' && f.hp < f.maxHp * 0.3) return this.ignite(f);
    if (special && f.wait <= 0 && f.charge >= special.charge && this.useSpecial(f, data)) return this.bleed(f);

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
      this.bleed(f);
    }
  }

  /** Jede eigene Handlung kostet Blut. */
  private bleed(f: Fighter): void {
    if (!f.bleeding || f.hp <= 0) return;
    f.bleeding -= 1;
    this.hurt(f, RULES.bleedDamage, 'bleed');
  }

  private enemiesOf(f: Fighter): Fighter[] {
    return this.fighters.filter((e) => e.side !== f.side && e.hp > 0);
  }

  private matesOf(f: Fighter): Fighter[] {
    return this.fighters.filter((m) => m.side === f.side && m.hp > 0);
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

  /** Schlägt zu und sagt, wie viel Leben das Ziel verloren hat. */
  private strike(from: Fighter, to: Fighter, damage: number, poison = 0): number {
    const { berserk = 0, execute = 0, steal = 0, butcher = 0 } = this.power(from.side, from.type).perks;
    let amount = damage * (1 + berserk * (1 - from.hp / from.maxHp));
    if (to.hp < to.maxHp / 2) amount *= 1 + execute;
    if (to.bleeding) amount *= 1 + butcher;
    to.charge = Math.max(0, to.charge - steal);
    if (to.marked) {
      amount *= RULES.markFactor;
      to.marked = false;
    }
    if (poison) this.addPoison(to, poison);
    const before = to.hp;
    this.hurt(to, amount, 'hit');
    return before - to.hp;
  }

  /** Heiße Haut: Nahkämpfer verbrennen sich am Ziel. */
  private scorch(f: Fighter, target: Fighter): void {
    const { scorch } = UNITS[target.type];
    if (scorch && UNITS[f.type].range <= 1.2) this.hurt(f, scorch, 'burn');
  }

  private heal(f: Fighter, amount: number): void {
    const healed = Math.min(amount, f.maxHp - f.hp);
    if (f.hp <= 0 || healed <= 0) return;
    f.hp += healed;
    this.events.push({ type: 'heal', fighter: f.id, amount: healed });
  }

  /** Wirft jemanden an einen anderen Platz. In der Luft kann er nichts tun. */
  private toss(f: Fighter, x: number, y: number): void {
    this.events.push({ type: 'throw', fighter: f.id, fromX: f.x, fromY: f.y });
    f.x = clamp(x, 0.2, COLS - 0.2);
    f.y = clamp(y, -ROWS - HALF_GAP, ROWS + HALF_GAP);
    f.air = RULES.airSeconds;
    f.target = null;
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
      case 'throw': {
        if (perks.hurl) {
          if (!inRange) return false;
          announce(target);
          this.strike(f, target, data.damage);
          if (target.hp > 0) {
            this.toss(target, target.x, target.y + (f.side === 'a' ? -1 : 1) * perks.hurl);
            target.stun = Math.max(target.stun, 1);
          }
          return true;
        }
        const back = f.side === 'a' ? -1 : 1;
        const mates = this.matesOf(f)
          .filter((m) => m !== f && !m.air && UNITS[m.type].radius < RULES.throwSize && UNITS[m.type].range <= 1.2 && near(m) <= RULES.throwReach)
          .sort((p, q) => near(p) - near(q))
          .slice(0, perks.throws ?? 1);
        if (!mates.length) return false;
        const prey = closest(enemies, (e) => -e.y * back)!;
        // Wer schon hinten steht, muss nicht mehr geworfen werden.
        if (Math.abs(prey.y - mates[0].y) < 1.5) return false;
        announce(prey);
        mates.forEach((mate, i) => {
          this.toss(mate, prey.x + (i - (mates.length - 1) / 2) * 0.7, prey.y - back * 0.6);
          if (UNITS[mate.type].special?.id === 'ignite') mate.charge = UNITS[mate.type].special!.charge;
          mate.wait = 0;
        });
        return true;
      }
      case 'fan': {
        if (!inRange) return false;
        const others = enemies.filter((e) => e !== target && near(e) <= data.range + 0.6).sort((p, q) => near(p) - near(q));
        const targets = perks.focus ? Array<Fighter>(perks.focus).fill(target) : [target, ...others.slice(0, 2)];
        targets.forEach((enemy, i) => {
          announce(enemy, i > 0);
          enemy.bleeding = Math.max(enemy.bleeding, perks.bleed ?? RULES.bleedStrikes);
          this.strike(f, enemy, data.damage);
        });
        return true;
      }
      case 'amputate':
        if (!inRange) return false;
        announce(target);
        if (perks.cleave) this.events.push({ type: 'splash', x: target.x, y: target.y, radius: perks.cleave, kind: 'force' });
        for (const enemy of [target, ...(perks.cleave ? this.around(f, target, perks.cleave) : [])]) {
          this.strike(f, enemy, data.damage * 1.8);
          enemy.bleeding = Math.max(enemy.bleeding, RULES.bleedStrikes);
        }
        this.scorch(f, target);
        return true;
      case 'patch':
        if (!f.scraps || f.hp > f.maxHp * 0.8) return false;
        announce(null);
        this.heal(f, f.scraps * (perks.scrap ?? RULES.scrapHeal));
        f.scraps = 0;
        return true;
      case 'jolt': {
        const missing = (m: Fighter) => (UNITS[m.type].special?.charge ?? 0) - m.charge;
        const mates = this.matesOf(f)
          .filter((m) => m.type !== f.type && missing(m) >= 1 && near(m) <= RULES.helpRadius)
          .sort((p, q) => UNITS[q.type].damage - UNITS[p.type].damage || near(p) - near(q))
          .slice(0, perks.jolts ?? 1);
        if (!mates.length) return false;
        mates.forEach((mate, i) => {
          announce(mate, i > 0);
          mate.charge = UNITS[mate.type].special!.charge;
          mate.wait = Math.min(mate.wait, 0.3);
          if (perks.defib) this.heal(mate, perks.defib);
        });
        if (perks.shock) this.stunNear(f, perks.shock);
        return true;
      }
      case 'drain': {
        if (!inRange) return false;
        announce(target);
        const blood = this.strike(f, target, data.damage * 2);
        this.heal(f, blood * (perks.drain ?? 0.5));
        if (perks.toast) for (const mate of this.matesOf(f)) if (mate !== f && near(mate) <= RULES.helpRadius) this.heal(mate, blood * perks.toast);
        this.scorch(f, target);
        return true;
      }
      case 'ward': {
        if (!enemies.some((e) => near(e) <= 2.5)) return false;
        announce(null);
        const ward = perks.ward ?? RULES.ward;
        for (const mate of this.matesOf(f)) if (near(mate) <= (perks.wardRadius ?? RULES.wardRadius)) mate.shield = Math.max(mate.shield, ward);
        return true;
      }
      case 'wail': {
        const heard = enemies.filter((e) => near(e) <= RULES.helpRadius);
        if (!heard.some((e) => e.charge >= 1)) return false;
        announce(null);
        for (const enemy of heard) {
          enemy.charge = 0;
          if (perks.dirge) enemy.marked = true;
        }
        if (perks.shock) this.stunNear(f, perks.shock);
        if (perks.echo) for (const mate of this.matesOf(f)) if (mate !== f && near(mate) <= RULES.helpRadius) mate.charge += perks.echo;
        return true;
      }
      case 'encore':
        if (!this.matesOf(f).some((m) => m !== f && near(m) <= RULES.encoreRadius)) return false;
        announce(null);
        f.encore = perks.encore ?? RULES.encoreSeconds;
        return true;
      case 'ignite':
        if (!enemies.some((e) => near(e) <= (perks.blastRadius ?? RULES.blastRadius))) return false;
        this.ignite(f);
        return true;
    }
  }

  private stunNear(f: Fighter, seconds: number): void {
    for (const enemy of this.around(f, f, RULES.helpRadius)) enemy.stun = Math.max(enemy.stun, seconds);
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
    this.fall(f);
  }

  private hurt(f: Fighter, amount: number, cause: Cause): void {
    if (f.hp <= 0) return;
    const { armor = 0, lastBlast, stitches = 0 } = this.power(f.side, f.type).perks;
    if (cause === 'hit' || cause === 'blast') amount *= 1 - armor;
    // Gift, Blutung und Nebel gehen durch jeden Schild.
    if (cause === 'hit' || cause === 'blast' || cause === 'burn') {
      const caught = Math.min(f.shield, amount);
      f.shield -= caught;
      amount -= caught;
      if (!amount) return;
    }
    f.hp = Math.max(0, f.hp - amount);
    if (!f.hp && UNITS[f.type].lastStand && !f.stitched) {
      f.stitched = true;
      f.hp = Math.max(1, Math.round(f.maxHp * stitches));
      this.events.push({ type: 'survive', fighter: f.id });
    }
    this.events.push({ type: 'hurt', fighter: f.id, amount, cause });
    if (f.hp > 0) return;
    if (lastBlast) return this.ignite(f);
    this.fall(f);
    // Gift springt vom Gefallenen auf Kameraden dicht daneben.
    if (!f.poison) return;
    for (const mate of this.fighters) {
      const close = mate.side === f.side && mate.hp > 0 && Math.hypot(mate.x - f.x, mate.y - f.y) < 1.1;
      if (close) this.addPoison(mate, Math.ceil(f.poison / 2));
    }
  }

  /** Meldet den Tod. Ein Tränenclown in der Nähe macht daraus einen zweiten Auftritt. */
  private fall(f: Fighter): void {
    this.events.push({ type: 'death', fighter: f.id });
    for (const mate of this.fighters) {
      const close = Math.hypot(mate.x - f.x, mate.y - f.y) <= RULES.scrapRadius;
      if (mate.hp > 0 && close && UNITS[mate.type].special?.id === 'patch') mate.scraps = Math.min(RULES.maxScraps, mate.scraps + 1);
    }
    const clowns = this.matesOf(f).filter((m) => m.encore > 0 && Math.hypot(m.x - f.x, m.y - f.y) <= RULES.encoreRadius);
    if (!clowns.length) return;
    for (const clown of clowns) {
      const { gloat } = this.power(clown.side, clown.type).perks;
      if (!gloat) continue;
      for (const mate of this.matesOf(f)) {
        if (Math.hypot(mate.x - clown.x, mate.y - clown.y) <= RULES.encoreRadius) this.heal(mate, gloat);
      }
    }
    if (!f.raised) this.spawn(f.side, 'schlurfer', { x: f.x, y: f.y }, true);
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
   * Story-Regel: Wer niemanden mehr auf dem Feld hat, verliert sofort.
   * Ranked entscheidet später über den König, nur diese Methode ist dann anders.
   */
  private finish(): void {
    this.fighters = this.fighters.filter((f) => f.hp > 0);
    const [a, b] = [this.standing('a'), this.standing('b')];
    if (a && b) return;
    if (!a && !b) {
      // Beide Felder leer: Es gewinnt, wer noch mehr Zombies übrig hat.
      const more = this.remaining('a') - this.remaining('b');
      this.winner = more > 0 ? 'a' : more < 0 ? 'b' : 'draw';
    } else {
      this.winner = a ? 'a' : 'b';
    }
    this.phase = 'over';
    this.events.push({ type: 'end', winner: this.winner });
  }

  /** So viele Zombies stehen gerade auf dem Feld. */
  standing(side: Side): number {
    return this.fighters.filter((f) => f.side === side).length;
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
