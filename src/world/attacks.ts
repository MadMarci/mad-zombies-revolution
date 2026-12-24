import { Vector3 } from 'three';
import { RULES } from '../game/battle/sim';
import type { UnitId } from '../game/units';
import type { Effects } from './effects';
import type { Stage } from './stage';

/** So sieht jeder Angriff aus. Schaden und Regeln stehen in game/battle/sim.ts. */
export interface Blow {
  fx: Effects;
  stage: Stage;
  /** Füße des Angreifers und des Ziels. */
  from: Vector3;
  to: Vector3;
  /** Blickrichtung des Angreifers. */
  facing: number;
  /** Reichweite von Schlots Ausbruch in Feldern, wenn ein Weg sie ändert. */
  radius?: number;
}

/** Ein Feld ist in der Welt ungefähr so breit. */
export const FIELD = 1.45;
const high = (at: Vector3, y: number) => at.clone().setY(y);
/** Siffers Mund: kurz vor dem Gesicht, damit nichts aus dem Hinterkopf fliegt. */
const mouth = ({ from, facing }: Blow) => new Vector3(from.x + Math.sin(facing) * 0.37, 1.28, from.z + Math.cos(facing) * 0.37);
const between = ({ from, to }: Blow, share: number, y: number) => from.clone().lerp(to, share).setY(y);

export const ATTACKS: Record<UnitId, (blow: Blow) => void> = {
  schlurfer: ({ fx, to }) => fx.claws(high(to, 0.85), 0xe9f0c8, 0.65),
  grabenbrecher: (blow) => {
    blow.fx.slash(high(blow.from, 0.9), blow.facing, 0xe8f2f5, 1.15);
    blow.fx.pow(high(blow.to, 0.8), 0xffffff, 0.7);
  },
  schlammwanst: (blow) => {
    blow.fx.pow(between(blow, 0.6, 0.8), 0xd9b36a, 1.05);
    blow.fx.burst(high(blow.to, 0.2), 0x8a6f45, 8, 0.9);
    blow.fx.shockwave(blow.to, 0xb08a4c, 0.8, 280);
  },
  siffer: (blow) => void blow.fx.glob(mouth(blow), high(blow.to, 0.7), 0x9be84a, 0.13, 0.8, 330),
  knochenschuetze: ({ fx, from, to }) => {
    fx.tracer(high(from, 0.85), high(to, 0.8), 0xffe9a8, 0.09);
    fx.pow(high(to, 0.8), 0xffe9a8, 0.45);
  },
  rohrkriecher: ({ fx, to }) => {
    fx.claws(high(to, 0.75), 0x8ff2ff, 0.95);
    fx.burst(high(to, 0.7), 0x6fc6d8, 5, 0.7);
  },
  schlot: ({ fx, to }) => {
    fx.pow(high(to, 0.8), 0xff7a2a, 1.3);
    fx.burst(high(to, 0.6), 0xff6a1a, 14, 1.3);
    fx.shockwave(to, 0xff7a2a, 0.9, 300);
  },
  eisenkarl: (blow) => {
    blow.fx.pow(high(blow.to, 0.9), 0xffd9a0, 1.1);
    blow.fx.burst(high(blow.to, 0.8), 0xbfc8cc, 7, 1);
  },
  messerjule: ({ fx, from, to }) => void fx.blade(high(from, 0.95), high(to, 0.8), 0xe6eef2, 230),
  traenenclown: ({ fx, from, to }) => void fx.glob(high(from, 1.05), high(to, 0.7), 0x5ac8ff, 0.11, 0.7, 320),
  saegeschwester: (blow) => {
    blow.fx.slash(high(blow.from, 0.85), blow.facing, 0xf2f6f8, 1);
    blow.fx.burst(high(blow.to, 0.75), 0xffd98a, 9, 1.2); // Funken
  },
  flickenmann: (blow) => {
    blow.fx.pow(between(blow, 0.6, 0.9), 0xc8e0a0, 1.1);
    blow.fx.shockwave(blow.to, 0x9ab07a, 0.7, 260);
  },
  schocker: ({ fx, from, to }) => fx.bolt(high(from, 1.15), high(to, 0.8), 0x8af0ff),
  aderlasser: ({ fx, to }) => {
    fx.claws(high(to, 0.85), 0xff4a6a, 0.85);
    fx.burst(high(to, 0.8), 0xb0122a, 4, 0.7);
  },
  grufthueter: (blow) => {
    blow.fx.pow(between(blow, 0.6, 0.8), 0xd9c08a, 1.05);
    blow.fx.burst(high(blow.to, 0.3), 0x6b5a48, 8, 0.9);
  },
  klagefrau: ({ fx, from, to }) => void fx.glob(high(from, 1.15), high(to, 0.8), 0xc8d8ff, 0.12, 0.35, 300),
  blindgaenger: (blow) => {
    blow.fx.pow(between(blow, 0.6, 0.75), 0xff8a3a, 0.9);
    blow.fx.burst(between(blow, 0.6, 0.75), 0xffc04a, 9, 1);
  },
};

export const SPECIALS: Record<Exclude<UnitId, 'schlurfer' | 'blindgaenger' | 'rohrkriecher'>, (blow: Blow) => void> = {
  grabenbrecher: ({ fx, stage, from, to, facing }) => {
    fx.slash(high(from, 0.8), facing, 0xff7a42, 1.4, true);
    fx.pow(high(to, 0.9), 0xff5a2a, 1.6);
    fx.shockwave(to, 0xff7a42, 1.5);
    fx.burst(high(to, 0.2), 0xa08a66, 14, 1.3);
    stage.rumble(0.1);
  },
  schlammwanst: ({ fx, stage, from }) => {
    fx.shockwave(from, 0xffa03a, RULES.tauntRadius * FIELD, 600);
    fx.burst(high(from, 0.2), 0x8a6f45, 16, 1.4);
    stage.rumble(0.07);
  },
  siffer: (blow) => void blow.fx.glob(mouth(blow), high(blow.to, 0.4), 0xb6ff3a, 0.32, 2, 480),
  schlot: ({ fx, stage, from, radius = RULES.eruptionRadius }) => {
    const lava = radius * FIELD;
    fx.shockwave(from, 0xff6a1a, lava, 520);
    fx.burst(high(from, 0.2), 0xff6a1a, 30, 2.4);
    fx.burst(high(from, 0.3), 0xffd05a, 12, 1.7);
    fx.embers(from, lava, RULES.emberSeconds * 1000);
    stage.rumble(0.2);
    // Danach brüllt er.
    void stage.wait(870).then(() => {
      fx.shockwave(high(from, 0), 0xffc04a, lava * 0.7, 600);
      fx.burst(high(from, 2), 0xff8a30, 10, 1.2);
      stage.rumble(0.08);
    });
  },
  eisenkarl: ({ fx, stage, from }) => {
    fx.shockwave(from, 0xffd9a0, 1.2, 350);
    fx.burst(high(from, 0.2), 0xa08a66, 12, 1.2);
    stage.rumble(0.05);
  },
  messerjule: ({ fx, from, to }) =>
    void fx.blade(high(from, 0.95), high(to, 0.8), 0xff5a78, 230).then(() => fx.burst(high(to, 0.7), 0xb0122a, 6, 0.8)),
  traenenclown: ({ fx, from }) => {
    fx.shockwave(from, 0xc06aff, RULES.encoreRadius * FIELD, 650);
    for (const color of [0xffd45a, 0xff5a9a, 0x5ac8ff, 0x8aff6a]) fx.burst(high(from, 1.4), color, 7, 1.6);
  },
  saegeschwester: ({ fx, stage, from, to, facing }) => {
    fx.slash(high(from, 0.8), facing, 0xff4a5e, 1.35);
    fx.burst(high(to, 0.75), 0xb0122a, 12, 1.2);
    fx.burst(high(to, 0.8), 0xffd98a, 14, 1.6);
    stage.rumble(0.05);
  },
  flickenmann: ({ fx, from }) => {
    fx.shockwave(from, 0x8aff7a, RULES.scrapRadius * FIELD * 0.6, 500);
    fx.burst(high(from, 0.8), 0x8aff7a, 16, 1.2);
  },
  schocker: ({ fx, from, to }) => {
    fx.bolt(high(from, 1.3), high(to, 1), 0xffe96a);
    fx.burst(high(to, 1), 0xffe96a, 14, 1.4);
    fx.shockwave(to, 0xffe96a, 0.9, 350);
  },
  aderlasser: ({ fx, from, to }) => {
    fx.claws(high(to, 0.95), 0xff2a4a, 1.3);
    // Das Blut fließt zurück zu ihm.
    void fx.glob(high(to, 0.9), high(from, 1), 0xd01a34, 0.14, 0.5, 380);
  },
  grufthueter: ({ fx, stage, from }) => {
    fx.shockwave(from, 0x7ac8ff, RULES.wardRadius * FIELD, 550);
    fx.burst(high(from, 0.3), 0x9ad8ff, 16, 1.3);
    stage.rumble(0.07);
  },
  klagefrau: ({ fx, stage, from }) => {
    for (const [wait, share] of [[0, 0.6], [140, 0.8], [280, 1]]) {
      void stage.wait(wait).then(() => fx.shockwave(high(from, 0), 0xc8d8ff, RULES.helpRadius * FIELD * share, 480));
    }
  },
  knochenschuetze: ({ fx, stage, from, to }) => {
    fx.tracer(high(from, 0.8), high(to, 0.8), 0xff4a5e, 0.22, 420);
    fx.pow(high(to, 0.85), 0xff4a5e, 1.1);
    stage.rumble(0.05);
  },
};

/** Kreise um Zombies, deren Special gerade rundherum wirkt. */
export const AURAS = {
  taunt: { color: 0xffa03a, radius: RULES.tauntRadius, opacity: 0.35 },
  encore: { color: 0xc06aff, radius: RULES.encoreRadius, opacity: 0.2 },
};
