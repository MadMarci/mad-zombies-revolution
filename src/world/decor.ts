import { Group, Matrix4, Mesh, MeshBasicMaterial, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowSprite, prop } from './scenery';
import { ball, box, cone, limb, ring, tube, type Vec } from './shapes';

/** Halloween-Deko als Baukasten. Jede Funktion liefert Formen um den Nullpunkt, Vorderseite bei +z. */

/** Ein Ding aus matten und selbst leuchtenden Formen, dazu weiche Lichtflecken. */
export interface Thing {
  solid: BufferGeometry[];
  /** Fenster, Flammen, Fratzen: leuchten auch im Schatten. */
  bright?: BufferGeometry[];
  glows?: { color: number; at: Vec; size: number; opacity?: number }[];
}

const brightMaterial = new MeshBasicMaterial({ vertexColors: true });

/** Sammelt viele Dinge und macht daraus ganz wenige Netze, damit volle Szenen schnell bleiben. */
export class Decor {
  private readonly solid: BufferGeometry[] = [];
  private readonly bright: BufferGeometry[] = [];
  private readonly glows = new Group();

  add(thing: Thing | BufferGeometry[], [x, y, z]: Vec, turn = 0, scale = 1): this {
    const { solid, bright = [], glows = [] } = Array.isArray(thing) ? { solid: thing } : thing;
    const matrix = new Matrix4().makeRotationY(turn).scale(new Vector3(scale, scale, scale));
    matrix.setPosition(x, y, z);
    for (const shape of solid) this.solid.push(shape.applyMatrix4(matrix));
    for (const shape of bright) this.bright.push(shape.applyMatrix4(matrix));
    for (const { color, at, size, opacity = 0.7 } of glows) {
      const glow = glowSprite(color, opacity);
      glow.position.set(...at).applyMatrix4(matrix);
      glow.scale.setScalar(size * scale);
      this.glows.add(glow);
    }
    return this;
  }

  build(): Group {
    const group = this.solid.length ? prop(this.solid, [0, 0, 0]) : new Group();
    if (this.bright.length) group.add(new Mesh(mergeGeometries(this.bright)!, brightMaterial));
    group.add(this.glows);
    return group;
  }
}

const STONE = 0x6f7680;
const PALE = 0x8b919b;
const MOSS = { spots: 0x46583c };
const IRON = 0x33373f;
const WOOD = 0x5b4030;
const DARK_WOOD = 0x3b2a26;
const RUST = 0x7a4630;
const CANDLE = 0xffc45a;

/** Schiefes Fachwerkhaus: oben breiter als unten, krummes Dach, Licht in wenigen Fenstern. */
export function house(variant: number, lit = true): Thing {
  const wall = [0x6a5f74, 0x59636f, 0x75605e][variant % 3];
  const roof = [0x4a3a66, 0x3b4560, 0x5c3448][variant % 3];
  const h = 1.5 + (variant % 2) * 0.35;
  const lean = variant % 2 ? 0.05 : -0.06;
  const top = h + 1.15;
  const glass = lit ? 0xffb845 : 0x14131c;
  const windows: Vec[] = [[-0.45, h + 0.55, 0.93], [0.45, h + 0.55, 0.93], [0.5, 0.85, 0.76]];
  return {
    solid: [
      box([1.7, h, 1.45], [0, h / 2, 0], wall, [0, 0, lean], { spots: 0x474455 }),
      box([2, 1.1, 1.75], [lean * -2, h + 0.55, 0], wall, [0, 0, -lean], { spots: 0x474455 }),
      ...[-0.95, 0, 0.95].map((x) => box([0.12, 1.12, 0.08], [x, h + 0.55, 0.9], DARK_WOOD, [0, 0, -lean])),
      box([2.1, 0.13, 1.85], [0, h, 0], DARK_WOOD),
      box([2.06, 0.1, 0.1], [0, top - 0.1, 0.88], DARK_WOOD, [0, 0, -lean]),
      // Dach: zwei Flächen aus je zwei versetzten Lagen
      ...[-1, 1].flatMap((s) => [
        box([1.45, 0.13, 2.15], [s * 0.72, top + 0.32, 0], roof, [0, 0, -s * 0.85 + lean], { spots: 0x2b3a48 }),
        box([0.75, 0.15, 2.22], [s * 0.36, top + 0.78, 0], roof, [0, 0, -s * 0.95 + lean], { spots: 0x2b3a48 }),
      ]),
      box([1.1, 0.95, 1.6], [0, top + 0.22, 0], wall),
      box([0.36, 1.1, 0.36], [0.62, top + 0.95, -0.35], STONE, [0, 0, -0.08], MOSS),
      box([0.46, 0.12, 0.46], [0.66, top + 1.5, -0.35], PALE, [0, 0, -0.08]),
      box([0.55, 1, 0.1], [-0.35, 0.5, 0.74], DARK_WOOD, [0, 0, lean]),
      ...windows.map(([x, y, z]) => box([0.5, 0.07, 0.12], [x, y - 0.3, z], DARK_WOOD)),
    ],
    bright: [
      ...windows.flatMap(([x, y, z]) => [-0.1, 0.1].flatMap((dx) => [-0.12, 0.12].map((dy) => box([0.16, 0.2, 0.05], [x + dx, y + dy, z], glass)))),
    ],
    glows: lit ? windows.slice(0, 2).map(([x, y, z]) => ({ color: CANDLE, at: [x, y, z + 0.1] as Vec, size: 0.95, opacity: 0.5 })) : [],
  };
}

/** Geschwungene Straßenlaterne. */
export const streetLamp = (): Thing => ({
  solid: [
    tube(0.14, 0.2, 0.25, [0, 0.12, 0], IRON, [0, 0, 0], 8),
    tube(0.05, 0.07, 2, [0, 1.1, 0], IRON, [0, 0, 0.04], 7),
    limb([-0.04, 2.08, 0], [0.42, 2.25, 0], 0.045, IRON),
    cone(0.16, 0.2, [0.45, 2.2, 0], IRON, [0, 0, 0], 6),
    tube(0.11, 0.08, 0.05, [0.45, 1.74, 0], IRON, [0, 0, 0], 6),
  ],
  bright: [tube(0.18, 0.1, 0.36, [0.45, 1.93, 0], 0xffd884, [0, 0, 0], 6)],
  glows: [{ color: CANDLE, at: [0.45, 1.92, 0.12], size: 1.7 }],
});

/** Kürbis mit leuchtender Fratze. */
export const pumpkin = (carved = true): Thing => ({
  solid: [
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return ball(0.2, [Math.sin(a) * 0.15, 0.2, Math.cos(a) * 0.15], [0.85, 0.98, 0.85], i % 2 ? 0xd9661c : 0xc4530f);
    }),
    limb([0, 0.36, 0], [0.06, 0.52, 0.02], 0.035, 0x4b5a2c),
  ],
  bright: carved
    ? [
        ...[-0.11, 0.11].map((x) => cone(0.065, 0.1, [x, 0.27, 0.32], 0xfff08a, [0, 0, 0], 3)),
        box([0.24, 0.055, 0.04], [0, 0.13, 0.325], 0xffe06a),
        ...[-0.09, 0.03].map((x) => box([0.045, 0.06, 0.04], [x, 0.165, 0.33], 0xffe06a)),
      ]
    : [],
  glows: carved ? [{ color: 0xff9a2a, at: [0, 0.22, 0.4], size: 0.95 }] : [],
});

/** Drei Kerzen auf Wachs, eine etwas schief. */
export const candles = (): Thing => {
  const spots: [number, number, number][] = [[0, 0.32, 0], [0.16, 0.2, 0.06], [-0.13, 0.24, 0.09]];
  return {
    solid: [ball(0.24, [0, 0, 0.04], [1, 0.2, 0.8], 0xd9cfae), ...spots.map(([x, h, z]) => tube(0.05, 0.06, h, [x, h / 2, z], 0xe8dfc2, [0, 0, 0], 8))],
    bright: spots.map(([x, h, z]) => cone(0.035, 0.12, [x, h + 0.07, z], 0xffe48a, [0, 0, 0], 6)),
    glows: [{ color: CANDLE, at: [0, 0.4, 0.1], size: 0.8, opacity: 0.35 }],
  };
};

/** Familiengruft mit Säulen und offener Tür, aus der es grün leuchtet. */
export const mausoleum = (): Thing => ({
  solid: [
    box([2.6, 0.2, 2.2], [0, 0.1, 0], STONE, [0, 0, 0], MOSS),
    box([2.2, 0.18, 1.9], [0, 0.28, 0], PALE, [0, 0, 0], MOSS),
    box([1.8, 1.5, 1.3], [0, 1.1, -0.2], STONE, [0, 0, 0], MOSS),
    ...[-0.85, -0.42, 0.42, 0.85].map((x) => tube(0.1, 0.13, 1.45, [x, 1.08, 0.72], PALE, [0, 0, 0], 10)),
    box([2.3, 0.22, 2], [0, 1.92, 0], PALE, [0, 0, 0], MOSS),
    ...[-1, 1].map((s) => box([1.35, 0.14, 2.1], [s * 0.6, 2.28, 0], 0x4a3a66, [0, 0, -s * 0.5], { spots: 0x2b3a48 })),
    cone(1.05, 0.55, [0, 2.24, 0.9], STONE, [0, 0, 0], 3),
    limb([0, 2.55, 0.9], [0, 3.1, 0.9], 0.05, PALE),
    limb([-0.17, 2.9, 0.9], [0.17, 2.9, 0.9], 0.05, PALE),
    box([0.34, 1.15, 0.08], [0.42, 0.92, 0.66], IRON, [0, 0.9, 0]),
  ],
  bright: [box([0.55, 1.15, 0.06], [0, 0.93, 0.47], 0x7fdc3c)],
  glows: [{ color: 0x9dff57, at: [0, 0.95, 0.75], size: 1.9, opacity: 0.6 }],
});

/** Trauernder Engel, ein Flügel ist abgebrochen. */
export const angel = (): Thing => ({
  solid: [
    box([0.8, 0.45, 0.8], [0, 0.22, 0], STONE, [0, 0, 0], MOSS),
    box([0.62, 0.15, 0.62], [0, 0.52, 0], PALE),
    cone(0.36, 1.15, [0, 1.1, 0], PALE, [0.08, 0, 0], 9),
    ball(0.17, [0, 1.66, 0.09], [0.9, 1.1, 0.95], PALE),
    limb([-0.2, 1.38, 0.05], [0, 1.45, 0.28], 0.06, PALE),
    limb([0.2, 1.38, 0.05], [0, 1.45, 0.28], 0.06, PALE),
    ...[0, 1, 2].map((i) => box([0.13, 0.85 - i * 0.2, 0.07], [-0.27 - i * 0.14, 1.52 - i * 0.05, -0.12], STONE, [0, 0.3, 0.45 + i * 0.18])),
    box([0.14, 0.42, 0.07], [0.27, 1.45, -0.12], STONE, [0, -0.3, -0.5]),
  ],
});

/** Offener Sarg, der Deckel liegt schief daneben. */
export const openCoffin = (): Thing => ({
  solid: [
    box([0.7, 0.3, 1.6], [0, 0.17, 0], WOOD),
    box([0.52, 0.05, 1.42], [0, 0.32, 0], 0x3a1220),
    box([0.7, 0.09, 1.62], [0.62, 0.3, 0.1], 0x7a5534, [0, 0.12, -0.55]),
    limb([0.05, 0.3, -0.3], [-0.05, 0.75, -0.2], 0.055, 0x7f9f48),
    ball(0.08, [-0.06, 0.82, -0.19], [1, 1.1, 0.8], 0x8fae55),
  ],
});

/** Frisches Grab: Erdhügel mit Stein, der Spaten steckt noch. */
export const mound = (): BufferGeometry[] => [
  ball(0.5, [0, 0, 0.55], [0.85, 0.42, 1.35], 0x4a3b30, { spots: 0x34402c }),
];

export const spade = (): BufferGeometry[] => [
  limb([0, 0.2, 0], [0.12, 1.1, 0], 0.04, WOOD),
  limb([0.02, 1.12, 0], [0.24, 1.09, 0], 0.04, WOOD),
  box([0.24, 0.3, 0.05], [-0.02, 0.18, 0], 0x7d868c, [0, 0, -0.13]),
];

export const gallows = (): Thing => ({
  solid: [
    box([1.7, 0.14, 1.3], [0, 0.55, 0], WOOD),
    ...[-0.7, 0.7].flatMap((x) => [-0.5, 0.5].map((z) => box([0.12, 0.55, 0.12], [x, 0.27, z], DARK_WOOD))),
    ...[0, 1, 2].map((i) => box([0.55, 0.08, 0.24], [0.3, 0.42 - i * 0.16, 0.75 + i * 0.2], WOOD)),
    box([0.15, 2.3, 0.15], [-0.6, 1.7, -0.2], DARK_WOOD, [0, 0, 0.03]),
    box([1.35, 0.14, 0.14], [-0.02, 2.8, -0.2], DARK_WOOD),
    limb([-0.55, 2.2, -0.2], [-0.15, 2.72, -0.2], 0.055, DARK_WOOD),
    tube(0.022, 0.022, 0.55, [0.45, 2.48, -0.2], 0xb8a678, [0, 0, 0], 5),
    ring(0.15, 0.028, [0.45, 2.06, -0.2], 0xb8a678),
    ...crow().map((shape) => shape.translate(-0.35, 2.88, -0.2)),
  ],
});

/** Krähe, etwa handgroß. */
export const crow = (): BufferGeometry[] => [
  ball(0.13, [0, 0.13, 0], [0.8, 0.8, 1.35], 0x1d1c2a),
  ball(0.08, [0, 0.26, 0.13], [1, 1, 1], 0x1d1c2a),
  cone(0.035, 0.12, [0, 0.25, 0.25], 0xb58a3a, [Math.PI / 2, 0, 0], 4),
  cone(0.07, 0.24, [0, 0.13, -0.23], 0x15141f, [-Math.PI / 2, 0, 0], 4),
];

/** Brunnen mit Dächlein auf dem alten Marktplatz. */
export const well = (): Thing => ({
  solid: [
    tube(0.62, 0.7, 0.6, [0, 0.3, 0], STONE, [0, 0, 0], 12),
    ring(0.6, 0.1, [0, 0.62, 0], PALE, [Math.PI / 2, 0, 0]),
    ...[-0.6, 0.6].map((x) => box([0.1, 1.4, 0.1], [x, 1.2, 0], DARK_WOOD)),
    tube(0.06, 0.06, 1.2, [0, 1.45, 0], WOOD, [0, 0, Math.PI / 2], 7),
    ...[-1, 1].map((s) => box([1.6, 0.08, 0.62], [0, 2.03, s * 0.22], 0x4a3a66, [s * 0.7, 0, 0], { spots: 0x2b3a48 })),
    tube(0.13, 0.1, 0.2, [0.05, 0.98, 0], WOOD, [0, 0, 0], 8),
  ],
  bright: [tube(0.5, 0.5, 0.03, [0, 0.6, 0], 0x6fd238, [0, 0, 0], 16)],
  glows: [{ color: 0x8bff4a, at: [0, 0.75, 0.1], size: 1.6, opacity: 0.55 }],
});

/** Klappriger Leichenkarren, ein Rad ist ab, der Sarg rutscht. */
export const corpseCart = (): Thing => {
  const wheel = (x: number, y: number, z: number, tilt = 0) => [
    ring(0.36, 0.05, [x, y, z], DARK_WOOD, [tilt, 0, 0]),
    ...[0, 1, 2].map((i) => box([0.7, 0.05, 0.05], [x, y, z], WOOD, [tilt, 0, (i * Math.PI) / 3])),
  ];
  return {
    solid: [
      box([2, 0.12, 0.95], [0, 0.6, 0], WOOD, [0, 0, 0.08]),
      ...[-0.48, 0.48].map((z) => box([2, 0.26, 0.07], [0, 0.78, z], DARK_WOOD, [0, 0, 0.08])),
      ...wheel(-0.6, 0.36, 0.56),
      ...wheel(0.62, 0.36, -0.56),
      ...wheel(1.1, 0.06, 0.85, Math.PI / 2),
      limb([-1, 0.5, 0], [-1.9, 0.12, 0.15], 0.05, DARK_WOOD),
      box([1.35, 0.32, 0.55], [0.15, 0.92, 0], 0x4a3040, [0, 0.12, 0.14]),
      box([1.4, 0.08, 0.6], [0.13, 1.11, 0.02], 0x6b4256, [0, 0.12, 0.14]),
      box([0.45, 0.03, 0.08], [0.1, 1.17, 0.02], 0xd2b25a, [0, 0.12, 0.14]),
      box([0.08, 0.03, 0.28], [0, 1.16, 0.02], 0xd2b25a, [0, 0.12, 0.14]),
    ],
  };
};

/** Warnschild mit Totenkopf. */
export const warning = (): Thing => ({
  solid: [
    box([0.1, 1.25, 0.1], [0, 0.6, 0], DARK_WOOD, [0, 0, 0.07]),
    box([0.78, 0.56, 0.07], [-0.05, 1.15, 0.06], 0xc39a2f, [0, 0, -0.08], { spots: RUST }),
    ball(0.15, [-0.05, 1.2, 0.1], [1, 0.95, 0.35], 0xe9dfc4),
    box([0.15, 0.09, 0.04], [-0.05, 1.05, 0.12], 0xe9dfc4),
    ...[-0.11, 0.01].map((x) => ball(0.04, [x, 1.2, 0.16], [1, 1, 0.4], 0x120c0e)),
  ],
});

/** Giftfass, stehend oder umgekippt mit Pfütze. */
export const toxicBarrel = (tipped = false): Thing => {
  const turn: Vec = tipped ? [Math.PI / 2, 0, 0.3] : [0, 0, 0];
  const y = tipped ? 0.27 : 0.38;
  const shapes = [tube(0.27, 0.27, 0.76, [0, y, 0], 0xa8842c, turn, 14)];
  if (!tipped) {
    shapes.push(...[0.16, 0.6].map((h) => tube(0.29, 0.29, 0.06, [0, h, 0], IRON, [0, 0, 0], 14)), ball(0.11, [0, 0.4, 0.25], [1, 1, 0.3], 0x1a1512));
  }
  return {
    solid: shapes,
    bright: [tipped ? tube(0.55, 0.5, 0.03, [0.1, 0.03, 0.75], 0x7fd63a, [0, 0, 0], 14) : tube(0.21, 0.21, 0.03, [0, 0.77, 0], 0x7fd63a, [0, 0, 0], 12)],
    glows: [{ color: 0x8bff4a, at: tipped ? [0.1, 0.2, 0.8] : [0, 0.85, 0], size: 1.1, opacity: 0.28 }],
  };
};

/** Panzersperre aus drei gekreuzten Trägern. */
export const tankTrap = (): BufferGeometry[] => [
  box([0.13, 1.5, 0.13], [0, 0.5, 0], RUST, [0.8, 0, 0.5]),
  box([0.13, 1.5, 0.13], [0, 0.5, 0], IRON, [-0.8, 0, 0.5]),
  box([0.13, 1.5, 0.13], [0, 0.5, 0], RUST, [0, 0, -1.05]),
];

export const wire = (length: number): BufferGeometry[] => [
  ...Array.from({ length: Math.round(length / 0.3) + 1 }, (_, i) => ring(0.26, 0.018, [-length / 2 + i * 0.3, 0.27, 0], 0x8d8f98, [0, 1.15, 0])),
  ...[-0.5, 0.5].map((s) => limb([s * length, 0, 0], [s * length + 0.06, 0.8, 0], 0.045, DARK_WOOD)),
];

export const sandbags = (length: number): BufferGeometry[] =>
  [0, 1].flatMap((row) =>
    Array.from({ length: Math.round(length / 0.46) - row }, (_, i) =>
      ball(0.27, [-length / 2 + 0.23 + i * 0.46 + row * 0.23, 0.15 + row * 0.26, 0], [1, 0.62, 0.8], 0x7d7056, { spots: 0x55553c }),
    ),
  );

/** Holzkreuz mit Stahlhelm. */
export const soldierCross = (): BufferGeometry[] => [
  box([0.1, 1, 0.09], [0, 0.48, 0], DARK_WOOD, [0, 0, 0.05]),
  box([0.52, 0.1, 0.09], [-0.01, 0.7, 0], DARK_WOOD, [0, 0, 0.05]),
  ball(0.2, [-0.03, 1.02, 0], [1.05, 0.7, 1.15], 0x56604a),
  tube(0.24, 0.25, 0.04, [-0.03, 0.95, 0], 0x4a5340, [0, 0, 0.05], 12),
  ball(0.4, [0, 0, 0.25], [0.9, 0.3, 1.2], 0x4a3b30),
];

/** Feldzelt, die Plane ist aufgerissen. */
export const tent = (): Thing => ({
  solid: [
    ...[-1, 1].map((s) => box([1.35, 0.06, 1.9], [s * 0.42, 0.58, 0], 0x59614a, [0, 0, -s * 0.95], { spots: 0x3f4738 })),
    limb([0, 1.12, -1.05], [0, 1.16, 1.05], 0.045, DARK_WOOD),
    limb([0, 0, 1], [0, 1.15, 1], 0.05, DARK_WOOD),
  ],
  bright: [cone(0.42, 0.8, [0, 0.4, 0.5], 0x7a4a1c, [0, Math.PI / 4, 0], 4)],
  glows: [{ color: 0xff9a3a, at: [0, 0.45, 0.9], size: 1.3, opacity: 0.5 }],
});

/** Leuchtende Pilze. */
export const mushrooms = (color = 0xb06aff): Thing => {
  const caps: [number, number, number, number][] = [[0, 0.46, 0, 0.26], [0.32, 0.28, 0.14, 0.18], [-0.27, 0.32, 0.17, 0.2], [0.1, 0.17, 0.34, 0.12]];
  return {
    solid: caps.flatMap(([x, h, z, r]) => [
      tube(0.045, 0.07, h, [x, h / 2, z], 0xcfc6b4, [0, 0, 0], 7),
      ball(r * 1.15, [x, h, z], [1, 0.62, 1], color),
    ]),
    bright: caps.flatMap(([x, h, z, r]) => [-0.45, 0.1, 0.55].map((d, i) => ball(r * 0.2, [x + d * r, h + r * 0.56, z + r * (i % 2 ? 0.55 : 0.2)], [1, 0.5, 1], 0xffffff))),
    glows: [{ color, at: [0, 0.35, 0.2], size: 1.9, opacity: 0.22 }],
  };
};

export const reeds = (seed: number): BufferGeometry[] =>
  Array.from({ length: 7 }, (_, i) => {
    const x = Math.sin(seed + i * 2.4) * 0.34;
    const z = Math.cos(seed * 1.7 + i * 1.9) * 0.2;
    return i % 3 ? cone(0.05, 0.85 + (i % 2) * 0.3, [x, 0.45, z], 0x56783e, [0, 0, x * 0.5], 4) : tube(0.055, 0.055, 0.25, [x, 0.95, z], 0x5b3a26, [0, 0, 0], 6);
  });

/** Halb versunkenes Ruderboot. */
export const boat = (): BufferGeometry[] => [
  ball(0.6, [0, 0.12, 0], [0.62, 0.42, 1.6], WOOD, { spots: 0x3f4a38 }),
  ball(0.52, [0, 0.27, 0], [0.55, 0.22, 1.55], 0x241a1a),
  box([0.62, 0.06, 0.2], [0, 0.34, 0.2], 0x7a5534),
  limb([0.3, 0.35, 0.3], [0.95, 0.2, -0.35], 0.035, 0x7a5534),
];

/** Gemauerter Pfeiler mit hockendem Wasserspeier. */
export const gargoyle = (): Thing => ({
  solid: [
    box([0.7, 1.35, 0.7], [0, 0.67, 0], 0x584e6c, [0, 0, 0], { spots: 0x40384f }),
    box([0.88, 0.16, 0.88], [0, 1.42, 0], 0x776a8e),
    ball(0.25, [0, 1.75, 0], [0.95, 1.05, 0.9], 0x4b4560),
    ball(0.16, [0, 2.02, 0.17], [1, 0.95, 1.1], 0x4b4560),
    ...[-1, 1].flatMap((s) => [
      cone(0.045, 0.2, [s * 0.11, 2.2, 0.12], 0x4b4560, [0, 0, -s * 0.35], 5),
      cone(0.2, 0.75, [s * 0.36, 2.02, -0.12], 0x3a3450, [0, 0, -s * 0.6], 3),
      limb([s * 0.13, 1.7, 0.15], [s * 0.16, 1.52, 0.33], 0.06, 0x4b4560),
    ]),
  ],
  bright: [-0.06, 0.06].map((x) => ball(0.03, [x, 2.05, 0.33], [1, 1, 0.6], 0xff5a4a)),
  glows: [{ color: 0xff3a4a, at: [0, 2.05, 0.4], size: 0.6 }],
});

/** Dornenranke in Bögen mit Blutrosen. */
export function thorns(length: number): BufferGeometry[] {
  const shapes: BufferGeometry[] = [];
  const arcs = Math.max(1, Math.round(length / 0.95));
  for (let i = 0; i < arcs; i++) {
    const x = (i - (arcs - 1) / 2) * 0.95;
    const height = 0.6 + (i % 2) * 0.25;
    const points: Vec[] = [0, 1, 2, 3, 4].map((j) => [x - 0.6 + j * 0.3, Math.sin((j / 4) * Math.PI) * height, Math.sin(i * 2 + j) * 0.14]);
    for (let j = 0; j < 4; j++) {
      shapes.push(limb(points[j], points[j + 1], 0.055, 0x3c4a34));
      const [px, py, pz] = points[j + 1];
      shapes.push(cone(0.04, 0.17, [px, py + 0.09, pz], 0x5a5f48, [0, 0, j * 0.6 - 0.9], 4));
    }
    shapes.push(ball(0.13, [x - 0.12, height + 0.03, 0.1], [1, 0.85, 1], 0xc21f38), ball(0.1, [x + 0.33, height * 0.62, 0.15], [1, 0.85, 1], 0xa3162e));
  }
  return shapes;
}

/** Wappenbanner des Blutadels. */
export const banner = (): BufferGeometry[] => [
  limb([0, 0, 0], [0.04, 2.5, 0], 0.05, DARK_WOOD),
  limb([-0.32, 2.38, 0.04], [0.42, 2.42, 0.04], 0.035, 0xb58a3a),
  box([0.62, 1.15, 0.05], [0.04, 1.82, 0.06], 0x8f1730, [0.05, 0, 0]),
  ...[-0.17, 0.25].map((x) => cone(0.16, 0.32, [x, 1.13, 0.09], 0x8f1730, [Math.PI, 0, 0], 4)),
  ball(0.13, [0.04, 1.95, 0.1], [1, 1, 0.3], 0xe9c46a),
  ...[-1, 1].map((s) => cone(0.07, 0.32, [0.04 + s * 0.2, 1.95, 0.1], 0xe9c46a, [0, 0, -s * 1.4], 3)),
];

/** Vogelscheuche mit Kürbiskopf. */
export const scarecrow = (): Thing => {
  const head = pumpkin();
  const lift = (shape: BufferGeometry) => shape.scale(1.05, 1.05, 1.05).translate(0, 1.55, 0);
  return {
    solid: [
      limb([0, 0, 0], [0, 1.6, 0], 0.06, DARK_WOOD),
      limb([-0.85, 1.32, 0], [0.85, 1.38, 0], 0.05, DARK_WOOD),
      cone(0.5, 1.15, [0, 0.98, 0], 0x4b3a5e, [0, 0, 0], 8),
      ...[-1, 1].map((s) => box([0.6, 0.3, 0.2], [s * 0.42, 1.27, 0], 0x4b3a5e, [0, 0, -s * 0.12])),
      ...head.solid.map(lift),
      tube(0.42, 0.42, 0.05, [0, 1.98, 0], 0x231c2e, [0.1, 0, 0], 12),
      cone(0.26, 0.6, [0.05, 2.27, -0.02], 0x231c2e, [0, 0, -0.18], 9),
      ...crow().map((shape) => shape.translate(0.75, 1.42, 0)),
    ],
    bright: head.bright!.map(lift),
    glows: [{ color: 0xff9a2a, at: [0, 1.8, 0.45], size: 1.1 }],
  };
};

/** Stück Stadtmauer mit Zinnen, läuft entlang x. */
export function cityWall(length: number): BufferGeometry[] {
  const stones = Math.round(length / 0.62);
  return [
    box([length, 1.15, 0.6], [0, 0.57, 0], STONE, [0, 0, 0], MOSS),
    box([length + 0.1, 0.14, 0.78], [0, 1.2, 0], PALE, [0, 0, 0], MOSS),
    ...Array.from({ length: stones }, (_, i) => box([0.36, 0.38, 0.66], [-length / 2 + 0.31 + (i * length) / stones, 1.43, 0], i % 3 ? STONE : 0x5f6570, [0, (i % 2) * 0.08, 0], MOSS)),
    ...Array.from({ length: stones * 2 }, (_, i) => box([0.34, 0.17, 0.05], [-length / 2 + 0.2 + (i * length) / (stones * 2), 0.3 + (i % 3) * 0.3, 0.31], i % 2 ? 0x5f6570 : 0x7e8590)),
  ];
}

/** Torpfeiler mit Spitze und Kürbis obenauf. */
export const gatePost = (): Thing => {
  const top = pumpkin();
  const lift = (shape: BufferGeometry) => shape.translate(0, 2.2, 0);
  return {
    solid: [box([0.85, 2, 0.85], [0, 1, 0], STONE, [0, 0, 0], MOSS), box([1.05, 0.2, 1.05], [0, 2.1, 0], PALE), ...top.solid.map(lift)],
    bright: top.bright!.map(lift),
    glows: [{ color: 0xff9a2a, at: [0, 2.42, 0.4], size: 1.2 }],
  };
};

/** Ausgebrannter Panzer, das Rohr hängt. */
export const tankWreck = (): Thing => ({
  solid: [
    box([2.5, 0.5, 1.5], [0, 0.65, 0], 0x5a5f4a, [0, 0, 0.04], { spots: RUST }),
    ...[-0.75, 0.75].flatMap((z) => [
      box([2.8, 0.5, 0.36], [0, 0.32, z], IRON, [0, 0, 0.04]),
      ...[-1, -0.5, 0, 0.5, 1].map((x) => tube(0.22, 0.22, 0.42, [x, 0.28 + x * 0.04, z], RUST, [Math.PI / 2, 0, 0], 10)),
    ]),
    tube(0.55, 0.7, 0.5, [-0.15, 1.1, 0], 0x66694f, [0.05, 0, 0.12], 10),
    limb([0.35, 1.12, 0.1], [2, 0.72, 0.45], 0.09, IRON),
    tube(0.24, 0.24, 0.06, [-0.4, 1.5, -0.12], IRON, [0, 0, 0.9], 10),
    limb([-0.4, 1.3, 0.1], [-0.35, 1.75, 0.2], 0.06, 0x7f9f48),
  ],
  glows: [{ color: 0xff7a2a, at: [-0.2, 1.4, 0.2], size: 1.3, opacity: 0.55 }],
});

/** Funkmast aus Gitterwerk mit rotem Licht. */
export const radioMast = (): Thing => {
  const width = (y: number) => 0.62 - y * 0.12;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return {
    solid: [
      ...corners.map(([x, z]) => limb([x * width(0), 0, z * width(0)], [x * width(4), 4, z * width(4)], 0.05, IRON)),
      ...[0.2, 1.1, 2, 2.9].flatMap((y) =>
        corners.map(([x, z], i) => {
          const [nx, nz] = corners[(i + 1) % 4];
          return limb([x * width(y), y, z * width(y)], [nx * width(y + 0.9), y + 0.9, nz * width(y + 0.9)], 0.028, RUST);
        }),
      ),
      limb([0, 4, 0], [0.05, 5, 0], 0.035, IRON),
      ball(0.32, [0.3, 3.3, 0.35], [1, 1, 0.4], 0x8b919b),
      box([1.1, 0.8, 0.9], [1.1, 0.4, 0.1], 0x5b5a44, [0, 0, 0], { spots: 0x3f4a38 }),
    ],
    bright: [ball(0.09, [0.05, 5, 0], [1, 1, 1], 0xff5a4a), box([0.4, 0.28, 0.05], [1.1, 0.5, 0.56], 0xffc45a)],
    glows: [{ color: 0xff3a2a, at: [0.05, 5, 0.1], size: 1.4, opacity: 0.8 }],
  };
};

/** Bohlensteg, läuft entlang x. */
export const jetty = (length: number): BufferGeometry[] => [
  ...Array.from({ length: Math.round(length / 0.32) }, (_, i) => box([0.27, 0.08, 1], [-length / 2 + 0.16 + i * 0.32, 0.42 + Math.sin(i * 2.1) * 0.03, 0], i % 3 ? WOOD : 0x7a5534, [0, Math.sin(i * 1.7) * 0.08, 0])),
  ...[-0.5, 0, 0.5].flatMap((s) => [-0.48, 0.48].map((z) => limb([s * length * 0.94, 0, z], [s * length * 0.94, 0.85, z], 0.06, DARK_WOOD))),
];
