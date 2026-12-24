import type { Thing } from './decor';
import { ball, box, cone, limb, ring, tube, type Vec } from './shapes';

/** Deko für das Blutschloss. Baukasten wie decor.ts: Formen um den Nullpunkt, Vorderseite bei +z. */

const STONE = 0x6a6478;
const PALE = 0x8d879c;
const ROOF = 0x3d3358;
const WINE = 0x7a1a34;
const BLOOD = 0xc01830;
const GOLD = 0xc9973c;
const WOOD = 0x54362a;
const DARK_WOOD = 0x33211f;
const IRON = 0x2f313a;
const LEAF = 0x2f4a3a;
const BONE = 0xd9cda6;

const flame = (at: Vec): NonNullable<Thing['glows']>[number] => ({ color: 0xffb04a, at: [at[0], at[1], at[2] + 0.08], size: 0.7, opacity: 0.65 });
const wick = ([x, y, z]: Vec) => cone(0.035, 0.12, [x, y, z], 0xffe48a, [0, 0, 0], 6);

/** Schlosstor mit Fallgitter zwischen zwei Rundtürmen. */
export const castleGate = (): Thing => {
  const windows: Vec[] = [[-1.05, 1.75, 0.56], [1.05, 1.75, 0.56]];
  return {
    solid: [
      ...[-1.05, 1.05].flatMap((x) => [
        tube(0.5, 0.6, 2.5, [x, 1.25, 0], STONE, [0, 0, 0], 12),
        ...Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2).map((a) => box([0.2, 0.24, 0.2], [x + Math.sin(a) * 0.5, 2.58, Math.cos(a) * 0.5], PALE, [0, a, 0])),
        cone(0.62, 1.2, [x, 3.15, 0], ROOF, [0, 0, x * 0.04], 10),
      ]),
      box([1.4, 0.6, 0.7], [0, 2.05, 0], STONE, [0, 0, 0], { spots: 0x4c4660 }),
      ...[-0.45, 0, 0.45].map((x) => box([0.24, 0.24, 0.7], [x, 2.45, 0], PALE)),
      box([1.1, 1.75, 0.08], [0, 0.88, -0.25], 0x0f0b16),
      ...[-0.4, -0.2, 0, 0.2, 0.4].flatMap((x) => [limb([x, 0.45, 0.18], [x, 1.8, 0.18], 0.03, IRON), cone(0.045, 0.16, [x, 0.38, 0.18], IRON, [Math.PI, 0, 0], 4)]),
      ...[0.8, 1.2, 1.6].map((y) => limb([-0.5, y, 0.18], [0.5, y, 0.18], 0.028, IRON)),
      // Fledermaus über dem Tor
      ball(0.11, [0, 2.05, 0.4], [0.9, 1.1, 0.5], WINE),
      ...[-1, 1].map((s) => cone(0.12, 0.36, [s * 0.2, 2.08, 0.38], WINE, [0, 0, s * -1.35], 3)),
    ],
    bright: windows.map((at) => box([0.16, 0.4, 0.05], at, 0xffa040)),
    glows: [...windows.map(([x, y, z]) => ({ color: 0xff8a3a, at: [x, y, z + 0.1] as Vec, size: 1 })), { color: 0xff3a4a, at: [0, 0.9, 0.1], size: 1.7, opacity: 0.3 }],
  };
};

/** Heckenstück mit Blutrosen, die Dornen stehen heraus. */
export const roseHedge = (length: number): Thing => {
  const count = Math.round(length / 0.42);
  const at = (i: number) => (i - (count - 1) / 2) * 0.42;
  return {
    solid: Array.from({ length: count }, (_, i) => [
      ball(0.32, [at(i), 0.36 + (i % 2) * 0.06, 0], [1, 1.15, 0.85], LEAF, { spots: 0x1d3228, bumps: 0.04 }),
      ball(0.085, [at(i) + 0.1, 0.55 + (i % 3) * 0.08, 0.22], [1, 0.85, 1], i % 3 ? BLOOD : WINE),
      ball(0.07, [at(i) - 0.12, 0.3 + (i % 2) * 0.1, 0.27], [1, 0.85, 1], BLOOD),
      cone(0.025, 0.2, [at(i) + 0.18, 0.75, 0.05], 0x5a4a52, [0.2, 0, -0.5], 4),
    ]).flat(),
  };
};

/** Rosenbogen über dem Gartenweg. */
export const roseArch = (): Thing => ({
  solid: [
    ...[-0.75, 0.75].map((x) => limb([x, 0, 0], [x, 1.5, 0], 0.06, IRON)),
    ...Array.from({ length: 6 }, (_, i) => {
      const [a, b] = [i, i + 1].map((k) => (k / 6) * Math.PI);
      return limb([Math.cos(a) * 0.75, 1.5 + Math.sin(a) * 0.6, 0], [Math.cos(b) * 0.75, 1.5 + Math.sin(b) * 0.6, 0], 0.06, IRON);
    }),
    ...Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const [x, y] = t < 0.25 ? [0.75, t * 6] : t > 0.75 ? [-0.75, (1 - t) * 6] : [Math.cos((t - 0.25) * 2 * Math.PI) * 0.75, 1.5 + Math.sin((t - 0.25) * 2 * Math.PI) * 0.6];
      return [ball(0.17, [x, y + 0.12, 0], [1, 1, 0.9], LEAF, { bumps: 0.03 }), ball(0.085, [x + (i % 2 ? 0.07 : -0.06), y + 0.16, 0.16], [1, 0.9, 1], i % 3 ? BLOOD : WINE)];
    }).flat(),
  ],
});

/** Schwarze Kutsche, die Pferde sind längst gegangen. */
export const carriage = (): Thing => ({
  solid: [
    box([1.3, 0.9, 0.95], [0, 1.05, 0], 0x2a1c30, [0, 0, 0.03], { spots: 0x4a2a44 }),
    box([1.05, 0.25, 0.85], [0, 0.55, 0], 0x2a1c30),
    ...[-0.24, 0, 0.24].map((z) => tube(0.24, 0.24, 1.4, [0, 1.5, z], WINE, [0, 0, Math.PI / 2], 10)),
    ...[-0.62, 0.62].flatMap((x) => [-0.42, 0.42].map((z) => ball(0.08, [x, 1.72, z], [1, 1.4, 1], GOLD))),
    box([0.5, 0.65, 0.05], [0, 0.98, 0.49], WINE),
    ...[-0.68, 0.75].flatMap((x, i) => [0.55, -0.55].flatMap((z) => {
      const r = i ? 0.32 : 0.42;
      return [ring(r, 0.05, [x, r, z], GOLD), ...[0, 0.8, 1.6, 2.4].map((a) => box([r * 1.9, 0.04, 0.03], [x, r, z], WOOD, [0, 0, a]))];
    })),
    limb([0.8, 0.45, 0], [1.75, 0.2, 0], 0.05, WOOD),
    box([0.4, 0.1, 0.8], [0.9, 0.95, 0], DARK_WOOD),
  ],
  bright: [box([0.32, 0.26, 0.03], [0, 1.15, 0.515], 0xff9a4a), ...[-0.7, 0.7].map((x) => tube(0.05, 0.05, 0.14, [x, 1.25, 0.5], 0xffd884, [0, 0, 0], 6))],
  glows: [flame([-0.7, 1.25, 0.5]), flame([0.7, 1.25, 0.5]), { color: 0xff8a3a, at: [0, 1.15, 0.65], size: 0.9, opacity: 0.4 }],
});

/** Weinfässer im Regal. Der Jahrgang tropft. */
export const wineCellar = (): Thing => {
  const casks: [number, number][] = [[-0.85, 0.45], [0, 0.45], [0.85, 0.45], [-0.42, 1.18], [0.43, 1.18]];
  return {
    solid: [
      box([2.7, 0.14, 0.95], [0, 0.07, 0], DARK_WOOD),
      ...casks.flatMap(([x, y]) => [
        tube(0.38, 0.38, 0.95, [x, y, 0], WOOD, [Math.PI / 2, 0, 0], 14),
        ...[-0.34, 0, 0.34].map((z) => tube(0.4, 0.4, 0.07, [x, y, z], IRON, [Math.PI / 2, 0, 0], 14)),
        limb([x, y - 0.15, 0.48], [x, y - 0.15, 0.62], 0.035, GOLD),
      ]),
      tube(0.13, 0.1, 0.2, [0.02, 0.14, 0.85], WOOD, [0, 0, 0], 10),
      // Leere Kelche
      ...[1.5, 1.68].flatMap((x, i) => [cone(0.06, 0.08, [x, 0.04, 0.5 - i * 0.25], GOLD), tube(0.075, 0.04, 0.12, [x, 0.2, 0.5 - i * 0.25], GOLD, [0, 0, 0], 8)]),
    ],
    bright: [limb([0, 0.27, 0.62], [0, 0.2, 0.7], 0.02, 0xe0203c), tube(0.11, 0.11, 0.02, [0.02, 0.23, 0.85], 0xe0203c, [0, 0, 0], 10)],
    glows: [{ color: 0xe0203c, at: [0, 0.3, 0.9], size: 0.9, opacity: 0.4 }],
  };
};

/** Springbrunnen, es plätschert dunkelrot. */
export const bloodFountain = (): Thing => ({
  solid: [
    tube(1.25, 1.35, 0.36, [0, 0.18, 0], STONE, [0, 0, 0], 18),
    ring(1.22, 0.09, [0, 0.38, 0], PALE, [Math.PI / 2, 0, 0]),
    tube(0.15, 0.22, 1, [0, 0.7, 0], STONE, [0, 0, 0], 10),
    tube(0.62, 0.3, 0.2, [0, 1.2, 0], PALE, [0, 0, 0], 14),
    tube(0.09, 0.13, 0.5, [0, 1.5, 0], STONE, [0, 0, 0], 8),
    // Fledermaus obenauf
    ball(0.15, [0, 1.86, 0], [0.9, 1.2, 0.9], PALE),
    ...[-1, 1].flatMap((s) => [cone(0.14, 0.5, [s * 0.3, 1.95, 0], PALE, [0, 0, s * -1.1], 3), cone(0.04, 0.12, [s * 0.07, 2.08, 0], PALE, [0, 0, 0], 4)]),
  ],
  bright: [
    tube(1.14, 1.14, 0.03, [0, 0.36, 0], 0x8c1226, [0, 0, 0], 18),
    tube(0.56, 0.56, 0.03, [0, 1.3, 0], 0xb01a30, [0, 0, 0], 14),
    ...[0.4, 1.5, 2.6, 3.7, 4.8, 5.9].map((a) => limb([Math.sin(a) * 0.6, 1.26, Math.cos(a) * 0.6], [Math.sin(a) * 0.8, 0.38, Math.cos(a) * 0.8], 0.04, 0xd01a34)),
  ],
  glows: [{ color: 0xff2a4a, at: [0, 0.7, 0.9], size: 2.4, opacity: 0.35 }],
});

/** Festtafel mit Kerzenleuchter. Der Braten schaut zurück. */
export const banquet = (): Thing => {
  const lights: Vec[] = [[-0.55, 1.52, 0], [-0.35, 1.62, 0], [-0.15, 1.52, 0], [0.75, 1.3, 0.05]];
  return {
    solid: [
      box([2.6, 0.1, 0.95], [0, 0.82, 0], DARK_WOOD),
      box([2.45, 0.04, 1.05], [0, 0.88, 0], WINE),
      ...Array.from({ length: 8 }, (_, i) => cone(0.15, 0.22, [-1.07 + i * 0.306, 0.76, 0.52], WINE, [Math.PI, 0, 0], 3)),
      ...[-1.1, 1.1].flatMap((x) => [-0.35, 0.35].map((z) => limb([x, 0, z], [x, 0.8, z], 0.06, DARK_WOOD))),
      // Leuchter
      limb([-0.35, 0.9, 0], [-0.35, 1.45, 0], 0.035, GOLD),
      limb([-0.57, 1.33, 0], [-0.13, 1.33, 0], 0.03, GOLD),
      ...lights.map(([x, y, z]) => tube(0.035, 0.035, 0.16, [x, y - 0.1, z], 0xe8dfc2, [0, 0, 0], 6)),
      // Unter der Haube liegt ein Schädel
      tube(0.26, 0.3, 0.04, [0.3, 0.92, 0.1], PALE, [0, 0, 0], 12),
      ball(0.15, [0.3, 1.05, 0.1], [1, 0.95, 1], BONE),
      ...[0.24, 0.36].map((x) => ball(0.04, [x, 1.07, 0.23], [1, 1, 0.5], 0x1a0d10)),
      ...[-0.95, 0.75].flatMap((x) => [tube(0.075, 0.03, 0.14, [x, 1.04, 0.2], GOLD, [0, 0, 0], 8), limb([x, 0.9, 0.2], [x, 1, 0.2], 0.02, GOLD)]),
      // Zwei Stühle mit hoher Lehne
      ...[-1.65, 1.65].flatMap((x) => {
        const s = Math.sign(x);
        return [box([0.5, 0.1, 0.5], [x, 0.5, 0], WINE), box([0.1, 1.2, 0.52], [x + s * 0.24, 0.95, 0], DARK_WOOD), box([0.06, 0.8, 0.38], [x + s * 0.18, 0.98, 0], WINE), ...[-0.2, 0.2].map((z) => limb([x, 0, z], [x, 0.5, z], 0.05, DARK_WOOD)), cone(0.1, 0.24, [x + s * 0.24, 1.65, 0], GOLD, [0, 0, 0], 4)];
      }),
    ],
    bright: lights.map(wick),
    glows: lights.map(flame),
  };
};

/** Ahnengalerie: drei Porträts, der mittlere Rahmen ist leer. */
export const portraits = (): Thing => ({
  solid: [
    box([3, 2.1, 0.2], [0, 1.05, -0.2], STONE, [0, 0, 0], { spots: 0x4c4660 }),
    box([3.15, 0.16, 0.34], [0, 2.15, -0.2], PALE),
    ...[-0.95, 0, 0.95].flatMap((x, i) => {
      const tilt = [0.04, 0, -0.12][i];
      const canvas = box([0.58, 0.88, 0.05], [x, 1.2, -0.04], i === 1 ? 0x0f0b16 : 0x3d2a30, [0, 0, tilt]);
      const frame = box([0.78, 1.08, 0.07], [x, 1.2, -0.08], GOLD, [0, 0, tilt], { spots: 0x7f5c20 });
      if (i === 1) return [frame, canvas, box([0.3, 0.02, 0.03], [x, 0.8, -0.0], 0x3d2a30, [0, 0, 0.5])];
      return [frame, canvas, ball(0.13, [x, 1.36, 0], [0.9, 1.1, 0.3], 0xc3bccb), ball(0.2, [x, 1.02, 0], [1, 0.8, 0.25], i ? 0x3d4468 : WINE), ball(0.15, [x, 1.44, -0.01], [1, 0.7, 0.3], i ? 0x1a1014 : 0xe2ddd0)];
    }),
    ...[-0.47, 0.47].map((x) => tube(0.035, 0.035, 0.2, [x, 1.55, 0.08], 0xe8dfc2, [0, 0, 0], 6)),
  ],
  bright: [
    ...[-0.47, 0.47].map((x) => wick([x, 1.71, 0.08])),
    ...[-0.95, 0.95].flatMap((x) => [-0.045, 0.045].map((d) => ball(0.022, [x + d, 1.38, 0.05], [1, 1, 0.5], 0xff4a4a))),
  ],
  glows: [-0.47, 0.47].map((x) => flame([x, 1.71, 0.08])),
});

/** Kapelle mit rotem Rosettenfenster. */
export const chapel = (): Thing => ({
  solid: [
    box([1.9, 1.7, 1.6], [0, 0.85, 0], STONE, [0, 0, 0], { spots: 0x4c4660 }),
    ...[-1, 1].map((s) => box([1.55, 0.14, 1.85], [s * 0.55, 2.2, 0], ROOF, [0, 0, -s * 0.9])),
    box([1.3, 0.7, 1.5], [0, 1.85, 0], STONE),
    box([0.6, 1, 0.1], [0, 0.5, 0.82], DARK_WOOD),
    ...[-1, 1].map((s) => tube(0.12, 0.17, 1.9, [s * 0.98, 0.95, 0.8], PALE, [0, 0, 0], 8)),
    ...[-1, 1].map((s) => cone(0.18, 0.5, [s * 0.98, 2.1, 0.8], ROOF, [0, 0, 0], 8)),
    ring(0.32, 0.06, [0, 1.6, 0.83], PALE),
    // Kreuz steht verkehrt herum
    box([0.08, 0.7, 0.08], [0, 3.1, 0.5], IRON, [0, 0, 0.1]),
    box([0.36, 0.08, 0.08], [-0.01, 2.95, 0.5], IRON, [0, 0, 0.1]),
  ],
  bright: [
    ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.1, [Math.sin(i * 1.047) * 0.18, 1.6 + Math.cos(i * 1.047) * 0.18, 0.84], [1, 1, 0.3], i % 2 ? 0xff5a4a : 0xe0203c)),
    ball(0.08, [0, 1.6, 0.85], [1, 1, 0.3], 0xffd45a),
  ],
  glows: [{ color: 0xff3a4a, at: [0, 1.6, 1], size: 1.9, opacity: 0.7 }],
});

/** Kerzenständer mit fünf Armen, für draußen eigentlich zu schade. */
export const candelabrum = (): Thing => {
  const lights: Vec[] = [-0.36, -0.18, 0, 0.18, 0.36].map((x) => [x, 1.72 - Math.abs(x) * 0.5, 0]);
  return {
    solid: [
      cone(0.24, 0.16, [0, 0.08, 0], GOLD, [0, 0, 0], 10),
      tube(0.035, 0.05, 1.2, [0, 0.7, 0], GOLD, [0, 0, 0], 8),
      ...lights.flatMap(([x, y]) => [limb([0, 1.15, 0], [x, y - 0.24, 0], 0.025, GOLD), tube(0.04, 0.04, 0.18, [x, y - 0.15, 0], 0xe8dfc2, [0, 0, 0], 6)]),
    ],
    bright: lights.map(wick),
    glows: [{ color: 0xffb04a, at: [0, 1.65, 0.15], size: 1.9, opacity: 0.6 }],
  };
};
