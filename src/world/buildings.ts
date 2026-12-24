import { Group, Mesh, PointLight, Vector3, type BufferGeometry } from 'three';
import type { BarracksId } from '../game/buildings';
import type { Stage } from '../game/upgrades';
import { banner, candles, Decor, gargoyle, pumpkin, sandbags, spade, streetLamp, toxicBarrel, warning, type Thing } from './decor';
import { glowSprite } from './scenery';
import { ball, box, cone, limb, ring, seeded, tube, type Vec } from './shapes';

/** Gebäude der Basis. Jede Stufe baut sichtbar etwas an. Vorderseite bei +z. */

const STONE = 0x6b7276;
const PALE = 0x8b919b;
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

/** Schützengraben-Unterstand aus Baumstämmen, davor Sandsäcke. */
const warriors = (stage: Stage): Thing => ({
  solid: [
    ...[0, 1, 2, 3].map((i) => tube(0.21, 0.21, 3, [0, 0.22 + i * 0.38, 0.85], i % 2 ? WOOD : 0x5b3f2a, [0, 0, Math.PI / 2], 9)),
    box([2.8, 1.5, 1.8], [0, 0.75, -0.1], DARK_WOOD),
    ...[-1.45, 1.45].map((x) => tube(0.17, 0.2, 2, [x, 1, 0.95], WOOD, [0, 0, x * 0.03], 9)),
    // Wellblech, notdürftig geflickt
    ...[-1.2, -0.4, 0.4, 1.2].map((x, i) => box([0.86, 0.09, 2.7], [x, 1.86 + (i % 2) * 0.06, 0.05], i % 2 ? RUST : 0x56606c, [0.16, 0, (i % 2 ? 1 : -1) * 0.03], { spots: 0x3d2a26 })),
    box([0.95, 1.25, 0.2], [0, 0.63, 1.02], 0x2a1c1a),
    box([1.25, 0.18, 0.3], [0, 1.34, 1.06], WOOD, [0, 0, 0.04]),
    ...[-1, 1].flatMap((s) => spade().map((shape) => shape.rotateZ(s * 0.75).translate(s * -0.36, 1.45, 1.4))),
    ...[-1, 1].flatMap((s) => sandbags(1.1).map((shape) => shape.translate(s * 1.15, 0, 1.55))),
    ...(stage >= 2
      ? [
          // Ausguck auf dem Dach
          ...[-0.55, 0.55].flatMap((x) => [-0.9, 0].map((z) => limb([x - 0.5, 1.8, z], [x * 0.85 - 0.5, 3, z], 0.07, WOOD))),
          box([1.35, 0.12, 1.25], [-0.5, 3, -0.45], WOOD),
          ...sandbags(1.2).map((shape) => shape.scale(0.9, 0.8, 0.9).translate(-0.5, 3.05, 0.05)),
          cone(1.05, 0.7, [-0.5, 4.1, -0.45], ROOF, [0, Math.PI / 4, 0.05], 4),
          ...[-0.55, 0.55].map((x) => limb([x - 0.5, 3, -0.45], [x - 0.5, 3.8, -0.45], 0.05, DARK_WOOD)),
        ]
      : []),
    ...(stage === 3 ? [...skull([0, 2.05, 1.5], 0.36), ...[-1.75, 1.75].flatMap((x) => banner().map((shape) => shape.translate(x, 0, 0.9)))] : []),
  ],
  bright: [box([0.7, 1, 0.05], [0, 0.55, 1.13], 0xff9a3a)],
  glows: [{ color: 0xff8a3a, at: [0, 0.7, 1.4], size: 2, opacity: 0.55 }],
});

/** Gedrungene Festung mit runder Eisentür. */
const tanks = (stage: Stage): Thing => ({
  solid: [
    box([3.2, 0.3, 2.6], [0, 0.15, 0], 0x555a58, [0, 0, 0], MOSS),
    box([2.8, 1.8, 2], [0, 1.1, -0.1], STONE, [0, 0, 0], MOSS),
    ...[-1.35, 1.35].flatMap((x) => [0.85, -1].map((z) => box([0.6, 2.2, 0.6], [x, 1.2, z], PALE, [0, 0, -x * 0.05], MOSS))),
    box([3, 0.2, 2.2], [0, 2.05, -0.1], PALE, [0, 0, 0], MOSS),
    ...[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => box([0.36, 0.4, 0.34], [x, 2.35, 0.85], i % 2 ? STONE : PALE, [0, i * 0.1, 0], MOSS)),
    tube(0.88, 0.88, 0.24, [0, 1.02, 0.95], IRON, [Math.PI / 2, 0, 0], 20),
    tube(0.7, 0.7, 0.16, [0, 1.02, 1.08], RUST, [Math.PI / 2, 0, 0], 20),
    ...Array.from({ length: 10 }, (_, i) => ball(0.07, [Math.cos(i * 0.628) * 0.79, 1.02 + Math.sin(i * 0.628) * 0.79, 1.08], [1, 1, 0.7], PALE)),
    limb([-0.35, 1.02, 1.2], [0.35, 1.02, 1.2], 0.07, IRON),
    limb([0, 0.67, 1.2], [0, 1.37, 1.2], 0.07, IRON),
    ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => ring(0.13, 0.04, [s * (0.95 + i * 0.13), 1.75 - i * 0.24, 1.18], IRON, [0, i % 2 ? 1.2 : 0.2, 0]))),
    ...(stage >= 2
      ? [
          ...[0.55, 1.5].map((y) => box([2.92, 0.16, 2.12], [0, y, -0.1], IRON)),
          ...[-1.35, 1.35].map((x) => cone(0.36, 0.9, [x * 1.02, 2.72, 0.85], IRON, [0, 0, -x * 0.08], 5)),
          ...[-1, 1].flatMap((s) => [0.55, 1.1].map((y) => cone(0.12, 0.6, [s * 1.88, y + 0.4, 0.85], BONE, [0, 0, -s * 1.3], 5))),
        ]
      : []),
    ...(stage === 3
      ? [
          box([1.9, 1.1, 1.3], [0, 2.7, -0.4], STONE, [0, 0, 0], MOSS),
          box([2.1, 0.2, 1.5], [0, 3.3, -0.4], PALE),
          ...skull([0, 2.95, 0.4], 0.5),
          ...[-1, 1].flatMap((s) => [limb([s * 0.4, 3.2, 0.35], [s * 1.05, 3.4, 0.4], 0.13, BONE), cone(0.13, 0.7, [s * 1.2, 3.72, 0.4], BONE, [0, 0, -s * 0.35], 7)]),
        ]
      : []),
  ],
  bright: [-1.05, 1.05].map((x) => box([0.16, 0.45, 0.05], [x * 0.98, 1.35, 0.93], 0xffb845)),
  glows: [-1.03, 1.03].map((x) => ({ color: 0xffb845, at: [x, 1.35, 1.1] as Vec, size: 0.9, opacity: 0.6 })),
});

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

/** Giftküche mit Glaskesseln, daneben der Turm der Schützen. */
const poisoners = (stage: Stage): Thing => {
  const height = 2 + stage * 0.3;
  return join(
    {
      solid: [
        box([1.9, 1.5, 1.7], [-0.15, 0.75, -0.2], 0x59636f, [0, 0, -0.03], { spots: 0x3f4d3a }),
        ...[-1, 1].flatMap((s) => [
          box([1.35, 0.13, 2.1], [-0.15 + s * 0.55, 1.85, -0.2], 0x2f5a4a, [0, 0, -s * 0.75], { spots: 0x274038 }),
          box([0.7, 0.13, 2.18], [-0.15 + s * 0.28, 2.18, -0.2], 0x3a6b52, [0, 0, -s * 0.8], { spots: 0x274038 }),
        ]),
        box([1.05, 0.7, 1.6], [-0.15, 1.65, -0.2], 0x59636f),
        box([0.62, 1.1, 0.12], [-0.4, 0.58, 0.68], DARK_WOOD, [0, 0, -0.03]),
        limb([-0.75, 1.7, -0.6], [-0.8, 2.8, -0.6], 0.13, IRON),
        // Turm
        ...[-0.38, 0.38].flatMap((x) => [-0.6, 0.16].map((z) => limb([1.6 + x * 1.3, 0, z], [1.6 + x, height, z], 0.075, WOOD))),
        ...[0.7, 1.5].map((y) => limb([1.15, y, 0.2], [2.05, y + 0.6, 0.2], 0.045, DARK_WOOD)),
        box([1.2, 0.12, 1.15], [1.6, height, -0.22], WOOD),
        ...[-0.52, 0.52].map((x) => box([0.1, 0.45, 1.15], [1.6 + x, height + 0.26, -0.22], DARK_WOOD)),
        box([1.2, 0.4, 0.1], [1.6, height + 0.25, 0.33], DARK_WOOD, [0, 0, 0.03]),
        ...[-0.5, 0.5].map((x) => limb([1.6 + x, height, -0.6], [1.6 + x, height + 1.05, -0.6], 0.045, WOOD)),
        cone(1, 0.65, [1.6, height + 1.25, -0.25], ROOF, [0, Math.PI / 4, -0.06], 4),
        // Zielscheibe
        ...[0.32, 0.21, 0.1].map((r, i) => tube(r, r, 0.07 + i * 0.03, [1.6, 1.15, 0.36], i % 2 ? 0xe9dfc4 : 0xa8262f, [Math.PI / 2, 0, 0], 16)),
        ...(stage === 3 ? skull([1.6, height + 1.75, -0.2], 0.27) : []),
      ],
      bright: [box([0.4, 0.4, 0.05], [0.35, 0.95, 0.67], 0x9dff57)],
      glows: [{ color: 0x9dff57, at: [0.35, 0.95, 0.85], size: 1.1, opacity: 0.6 }],
    },
    vat(-1.65, 0.35, 1.4, 0.45),
    ...(stage >= 2 ? [vat(-1.75, -0.8, 1.9, 0.5)] : []),
    ...(stage === 3 ? [vat(0.75, 1.15, 0.9, 0.34)] : []),
  );
};

/** Bombe mit brennender Lunte. */
const bomb = ([x, y, z]: Vec, r: number): Thing => ({
  solid: [
    ball(r, [x, y + r, z], [1, 1, 1], 0x23232e),
    tube(r * 0.3, r * 0.35, r * 0.35, [x, y + r * 2.02, z], IRON, [0, 0, -0.2], 8),
    limb([x, y + r * 2.1, z], [x + r * 0.5, y + r * 2.7, z], r * 0.07, 0xb8a678),
  ],
  bright: [ball(r * 0.14, [x + r * 0.52, y + r * 2.74, z], [1, 1, 1], 0xffe08a)],
  glows: [{ color: 0xffa03a, at: [x + r * 0.52, y + r * 2.74, z + 0.05], size: r * 2.2, opacity: 0.8 }],
});

/** Ein dickes Rohr, das nach vorne offen ist. */
const pipe = (x: number, y: number, r: number, length: number): Thing => ({
  solid: [
    tube(r, r, length, [x, y, 0.9 - length / 2], 0x4b5a68, [Math.PI / 2, 0, 0], 16),
    ring(r, r * 0.16, [x, y, 0.9], RUST),
    ring(r, r * 0.13, [x, y, 0.35], RUST),
    tube(r * 0.86, r * 0.86, 0.05, [x, y, 0.9], DARK, [Math.PI / 2, 0, 0], 16),
  ],
  bright: [-1, 1].map((s) => ball(r * 0.13, [x + s * r * 0.3, y + r * 0.05, 0.95], [1, 1.2, 0.5], 0x8ff2ff)),
});

/** Ziegelbunker über der Kanalisation, voller Rohre und Bomben. */
const specialists = (stage: Stage): Thing =>
  join(
    {
      solid: [
        ball(1.5, [0, 0.45, -0.45], [1.05, 1, 0.8], 0x6a4a5e, { spots: 0x4a3650, bumps: 0.03 }),
        box([3.1, 0.7, 1.9], [0, 0.35, -0.35], 0x5b4356, [0, 0, 0], { spots: 0x40384f }),
        ...Array.from({ length: 9 }, (_, i) => box([0.36, 0.2, 0.1], [-1.35 + (i % 5) * 0.62 + (i > 4 ? 0.3 : 0), 0.2 + Math.floor(i / 5) * 0.3, 0.62], i % 2 ? 0x7a5a6c : 0x4a3650)),
        tube(0.3, 0.34, 1, [-0.75, 1.95, -0.7], 0x5b4356, [0, 0, 0.1], 10),
        tube(0.4, 0.36, 0.16, [-0.8, 2.48, -0.7], IRON, [0, 0, 0.1], 10),
        // Gullydeckel, halb aufgeschoben
        tube(0.52, 0.55, 0.06, [-1.1, 0.04, 1.5], IRON, [0, 0, 0], 18),
        tube(0.45, 0.45, 0.07, [-0.75, 0.14, 1.62], 0x5a6270, [0.12, 0, -0.2], 18),
      ],
      bright: [tube(0.4, 0.4, 0.02, [-1.1, 0.08, 1.5], 0xb06aff, [0, 0, 0], 18)],
      glows: [
        { color: 0xb06aff, at: [-1.1, 0.3, 1.6], size: 1.9, opacity: 0.6 },
        { color: 0xb06aff, at: [-0.8, 2.75, -0.6], size: 1.5, opacity: 0.45 },
      ],
    },
    pipe(0.05, 0.95, 0.62, 1.3),
    bomb([1.25, 0, 1.25], 0.33),
    ...(stage >= 2 ? [pipe(1.15, 1.05, 0.36, 1.4), pipe(-1.1, 1.15, 0.32, 1.4), bomb([1.8, 0, 0.8], 0.42)] : []),
    ...(stage === 3 ? [bomb([0.45, 1.75, -0.45], 0.7), bomb([0.72, 0, 1.6], 0.24)] : []),
  );

const HOUSES: Record<BarracksId, (stage: Stage) => Thing> = {
  krieger: warriors,
  tank: tanks,
  gift: poisoners,
  spezial: specialists,
};

/** Fertige Kaserne, oder nur verschüttete Mauern, solange der passende Zombie fehlt. */
export function barracks(id: BarracksId, stage: Stage | 0): Group {
  const decor = new Decor();
  if (!stage) return decor.add(rubble(id.length), [0, 0, 0]).add(warning(), [0.9, 0, 1.1], -0.2).build();
  decor.add(HOUSES[id](stage), [0, 0, 0], 0, 1 + (stage - 1) * 0.06);
  if (stage >= 2) decor.add(streetLamp(), [-2.4, 0, 1.1]);
  if (stage === 3) decor.add(pumpkin(), [2.3, 0, 1.5], -0.3).add(candles(), [-2, 0, 1.75]);
  return decor.build();
}

function rubble(seed: number): BufferGeometry[] {
  const random = seeded(seed);
  return [
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return box([0.6, 0.3 + random() * 0.6, 0.42], [Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1], i % 3 ? STONE : 0x55606a, [random() * 0.3, -a + Math.PI / 2, random() * 0.3], MOSS);
    }),
    ball(1.1, [0, 0, 0], [1.1, 0.4, 0.75], 0x4a3b30, { spots: 0x34402c }),
    limb([-1, 0.2, 0.3], [0.7, 0.95, -0.1], 0.09, DARK_WOOD),
    limb([0.9, 0.2, 0.4], [-0.4, 0.85, -0.4], 0.08, WOOD),
  ];
}

/** Anbauten der Hauptgruft je Stufe. Der Grundbau steht in base.ts. */
export function cryptExtras(stage: Stage): Group {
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

/** Plätze der Kasernen und Drehung zur Mitte. */
export const PLOTS: Record<BarracksId, { at: Vector3; turn: number }> = {
  krieger: { at: new Vector3(-5.9, 0, -3.7), turn: 0.3 },
  tank: { at: new Vector3(5.9, 0, -3.7), turn: -0.3 },
  gift: { at: new Vector3(-6, 0, 4.5), turn: 0.32 },
  spezial: { at: new Vector3(6, 0, 4.5), turn: -0.32 },
};
