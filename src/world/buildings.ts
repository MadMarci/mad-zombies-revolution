import { Group, Mesh, PointLight, type BufferGeometry } from 'three';
import type { Stage } from '../game/upgrades';
import { banner, candles, Decor, gargoyle, streetLamp, toxicBarrel, type Thing } from './decor';
import { glowSprite } from './scenery';
import { ball, box, cone, limb, ring, tube, type Vec } from './shapes';

/** Gebäude der Basis. Jede Stufe baut sichtbar etwas an. Vorderseite bei +z. */

const IRON = 0x3a3f4a;
const RUST = 0x7a4630;
const WOOD = 0x6b4a30;
const DARK_WOOD = 0x3b2a26;
const ROOF = 0x4d3f6b;
const BONE = 0xd6c9a4;
const DARK = 0x120c14;
const MOSS = { spots: 0x4b5d3a };

/** Totenkopf, der nach vorne schaut. */
const skull = (at: Vec, size: number): BufferGeometry[] => [
  ball(size, at, [1, 0.95, 0.85], BONE),
  box([size * 1.05, size * 0.6, size * 0.8], [at[0], at[1] - size * 0.85, at[2] + size * 0.2], BONE),
  ...[-1, 1].map((s) => ball(size * 0.3, [at[0] + s * size * 0.4, at[1] - size * 0.05, at[2] + size * 0.72], [1, 1.1, 0.6], DARK)),
];

/** Ein Kessel aus Glas, in dem es grün leuchtet. */
const vat = (x: number, z: number, h: number, r: number): Thing => ({
  solid: [
    tube(r * 1.18, r * 1.25, 0.24, [x, 0.12, z], IRON, [0, 0, 0], 14),
    tube(r * 1.15, r * 1.15, 0.18, [x, h + 0.25, z], IRON, [0, 0, 0], 14),
    ball(r * 0.9, [x, h + 0.33, z], [1, 0.5, 1], RUST),
    ...[0, 1, 2].map((i) => limb([x + Math.cos(i * 2.1 + 0.5) * r * 1.08, 0.2, z + Math.sin(i * 2.1 + 0.5) * r * 1.08], [x + Math.cos(i * 2.1 + 0.5) * r * 1.08, h + 0.2, z + Math.sin(i * 2.1 + 0.5) * r * 1.08], 0.045, IRON)),
  ],
  bright: [tube(r, r, h, [x, h / 2 + 0.2, z], 0x7fdc3c, [0, 0, 0], 14)],
  glows: [{ color: 0x8bff4a, at: [x, h * 0.55, z + r], size: h * 1.9, opacity: 0.45 }],
});

const join = (...things: Thing[]): Thing => ({
  solid: things.flatMap((thing) => thing.solid),
  bright: things.flatMap((thing) => thing.bright ?? []),
  glows: things.flatMap((thing) => thing.glows ?? []),
});

/** Labor mit Glaskesseln. Mit der Kaserne wächst auch die Zahl der Kessel. */
export function laboratory(stage: Stage): Group {
  const house: Thing = {
    solid: [
      box([1.9, 1.5, 1.7], [-0.15, 0.75, -0.2], 0x59636f, [0, 0, -0.03], { spots: 0x3f4d3a }),
      ...[-1, 1].flatMap((s) => [
        box([1.35, 0.13, 2.1], [-0.15 + s * 0.55, 1.85, -0.2], 0x2f5a4a, [0, 0, -s * 0.75], { spots: 0x274038 }),
        box([0.7, 0.13, 2.18], [-0.15 + s * 0.28, 2.18, -0.2], 0x3a6b52, [0, 0, -s * 0.8], { spots: 0x274038 }),
      ]),
      box([1.05, 0.7, 1.6], [-0.15, 1.65, -0.2], 0x59636f),
      box([0.62, 1.1, 0.12], [-0.4, 0.58, 0.68], DARK_WOOD, [0, 0, -0.03]),
      limb([-0.75, 1.7, -0.6], [-0.8, 2.8, -0.6], 0.13, IRON),
      // Rohr vom Dach in den großen Kessel
      limb([0.5, 2, -0.3], [1.35, 2.5, -0.3], 0.09, RUST),
      limb([1.35, 2.5, -0.3], [1.55, 1.9, -0.3], 0.09, RUST),
    ],
    bright: [box([0.4, 0.4, 0.05], [0.35, 0.95, 0.67], 0x9dff57)],
    glows: [{ color: 0x9dff57, at: [0.35, 0.95, 0.85], size: 1.1, opacity: 0.6 }],
  };
  const vats = [vat(1.6, -0.3, 1.6, 0.6), vat(-1.65, 0.35, 1.4, 0.45), ...(stage >= 2 ? [vat(-1.75, -0.8, 1.9, 0.5)] : []), ...(stage === 3 ? [vat(0.95, 1.15, 0.9, 0.34)] : [])];
  const decor = new Decor().add(join(house, ...vats), [0, 0, 0], 0, 1.25);
  if (stage >= 2) decor.add(streetLamp(), [-3, 0, 1.3]);
  return decor.build();
}

/** Anbauten der Kaserne je Stufe. Der Grundbau steht in base.ts. */
export function barracksExtras(stage: Stage): Group {
  const decor = new Decor();
  if (stage >= 2) {
    decor.add(gargoyle(), [-2.35, 0, 1.5], 0.2).add(gargoyle(), [2.35, 0, 1.5], -0.2);
    decor.add(candles(), [-1.35, 0.4, 1.5]).add(candles(), [0.75, 0.4, 1.5]);
  }
  if (stage === 3) {
    decor.add(banner(), [-1.75, 0.3, 1.45]).add(banner(), [1.75, 0.3, 1.45]);
    decor.add(
      {
        solid: [box([1, 2.6, 1], [-1.35, 2.7, -0.5], 0x747b7d, [0, 0, 0.04], MOSS), cone(0.95, 1.6, [-1.42, 4.8, -0.5], ROOF, [0, Math.PI / 4, 0.07], 4), ...skull([-0.35, 3.75, 1.1], 0.42)],
        bright: [box([0.3, 0.6, 0.05], [-1.37, 3.2, 0.03], 0x9dff57)],
        glows: [{ color: 0x9dff57, at: [-1.37, 3.2, 0.2], size: 1.5, opacity: 0.6 }],
      },
      [0, 0, 0],
    );
  }
  return decor.build();
}

export function pitExtras(stage: Stage): Group {
  const decor = new Decor();
  if (stage >= 2) decor.add(toxicBarrel(), [-1.9, 0, -0.9]).add(toxicBarrel(true), [-2.1, 0, 0.9], 0.5);
  if (stage === 3) {
    // Kran mit Fleischerhaken
    decor.add(
      [
        limb([1.7, 0, -1], [1.5, 3, -1], 0.11, WOOD),
        limb([1.6, 2.9, -1], [-0.1, 3.1, -0.2], 0.08, WOOD),
        limb([1.55, 1.9, -1], [0.7, 2.95, -0.6], 0.06, DARK_WOOD),
        tube(0.025, 0.025, 0.9, [-0.1, 2.6, -0.2], 0xb8a678, [0, 0, 0], 5),
        ring(0.13, 0.04, [-0.1, 2.05, -0.2], IRON),
        ...meat([-0.1, 1.7, -0.2], 0.3),
      ],
      [0, 0, 0],
    );
  }
  return decor.build();
}

const meat = ([x, y, z]: Vec, r: number): BufferGeometry[] => [
  ball(r, [x, y, z], [1.15, 0.8, 0.95], 0xa8434f, { spots: 0x6fae35 }),
  limb([x + r * 0.7, y + r * 0.2, z], [x + r * 1.6, y + r * 0.6, z], r * 0.17, BONE),
];

/** Fleischbrocken in der Grube, `show` blendet so viele ein, wie sie voll ist. */
export function meatHeap(): { object: Group; show: (share: number) => void } {
  const spots: Vec[] = [[-0.5, 0.2, 0.3], [0.45, 0.2, -0.2], [0.05, 0.22, 0.55], [-0.35, 0.3, -0.35], [0.85, 0.22, 0.35], [-0.95, 0.22, -0.05], [0.1, 0.62, 0.1], [-0.35, 0.65, 0.05]];
  const object = new Group();
  const pieces = spots.map((at, i) => {
    const piece = new Decor().add(meat([0, 0, 0], 0.32), at, i * 1.3).build();
    object.add(piece);
    return piece;
  });
  return {
    object,
    show: (share) => pieces.forEach((piece, i) => (piece.visible = share * pieces.length > i)),
  };
}

/** Brutbottich vor der Kaserne: blubbert, solange dort Gefallene nachwachsen. */
export class Brood {
  readonly object = new Group();
  private readonly bubbles = [0, 1, 2, 3].map(() => glowSprite(0xb6ff5a, 1));
  private readonly light = new PointLight(0x8bff4a, 3, 5, 1.8);

  constructor() {
    const tub = new Decor().add(
      {
        solid: [
          tube(0.68, 0.55, 0.62, [0, 0.31, 0], WOOD, [0, 0, 0], 14),
          ...[0.14, 0.5].map((y) => tube(0.6 + y * 0.2, 0.58 + y * 0.2, 0.08, [0, y, 0], IRON, [0, 0, 0], 14)),
          limb([-0.2, 0.55, 0.1], [-0.32, 1.12, 0.16], 0.075, 0x8fae55),
          ball(0.11, [-0.33, 1.22, 0.17], [1, 1.1, 0.8], 0x8fae55),
          ball(0.22, [0.2, 0.66, 0], [1, 0.95, 1], 0x7f9f48),
        ],
        bright: [tube(0.6, 0.6, 0.04, [0, 0.62, 0], 0x4f9a1e, [0, 0, 0], 16)],
      },
      [0, 0, 0],
    );
    this.light.position.y = 1.1;
    this.object.add(tub.build(), this.light, ...this.bubbles);
    this.object.visible = false;
  }

  update(time: number): void {
    if (!this.object.visible) return;
    this.light.intensity = 3 + Math.sin(time * 3) * 0.8;
    this.bubbles.forEach((bubble, i) => {
      const p = (time * 0.45 + i / 4) % 1;
      bubble.position.set(Math.sin(i * 2.6) * 0.38, 0.65 + p * 1.1, Math.cos(i * 2.6) * 0.3);
      bubble.scale.setScalar(0.4 * Math.sin(p * Math.PI) + 0.05);
    });
  }
}

/** Gibt die Formen eines abgerissenen Gebäudes frei. Materialien teilen sich alle. */
export function demolish(group: Group): void {
  group.removeFromParent();
  group.traverse((part) => {
    if (part instanceof Mesh) part.geometry.dispose();
  });
}
