import type { Thing } from './decor';
import { ball, box, limb, ring, tube, type Vec } from './shapes';

/** Deko für Station 13. Baukasten wie decor.ts: Formen um den Nullpunkt, Vorderseite bei +z. */

const WALL = 0x8a979b;
const TILE = 0xb9c4bd;
const MINT = 0x6aa39a;
const IRON = 0x3a4148;
const STEEL = 0x8b9498;
const COPPER = 0xb8692e;
const RED = 0xb3243a;
const LINEN = 0xc9c6b2;
const WOOD = 0x65472c;
const SLIME = 0x7dff5a;

const cross = (at: Vec, size: number) => [box([size, size * 0.3, 0.05], at, RED), box([size * 0.3, size, 0.05], at, RED)];

/** Rostiges Klinikbett mit zerwühltem Laken. */
export const hospitalBed = (occupied = false): Thing => ({
  solid: [
    box([0.8, 0.1, 1.7], [0, 0.42, 0], STEEL, [0, 0, 0], { spots: 0x7a4630 }),
    box([0.76, 0.14, 1.55], [0, 0.54, 0], LINEN, [0, 0, 0.03], { spots: 0x8a8068 }),
    box([0.55, 0.12, 0.35], [0.02, 0.66, -0.55], 0xe2e0d0, [0.15, 0.1, 0]),
    ...[-0.85, 0.85].flatMap((z) => [
      ...[-0.38, 0.38].map((x) => limb([x, 0, z], [x, z < 0 ? 1.05 : 0.75, z], 0.035, STEEL)),
      limb([-0.38, z < 0 ? 1.03 : 0.73, z], [0.38, z < 0 ? 1.03 : 0.73, z], 0.035, STEEL),
      ...[-0.13, 0.13].map((x) => limb([x, 0.45, z], [x, z < 0 ? 1.03 : 0.73, z], 0.02, STEEL)),
    ]),
    ...(occupied
      ? [ball(0.32, [0, 0.66, 0.15], [0.95, 0.55, 1.7], MINT, { spots: 0x4a7a74 }), ball(0.16, [0.02, 0.8, -0.52], [1, 1, 1], 0x87a578), limb([0.3, 0.6, -0.1], [0.55, 0.22, 0], 0.05, 0x87a578)]
      : [ball(0.3, [0.1, 0.6, 0.4], [1.1, 0.4, 1.1], MINT)]),
  ],
});

/** Tropf mit leuchtender Flüssigkeit. */
export const drip = (): Thing => ({
  solid: [
    limb([0, 0.05, 0], [0, 1.75, 0], 0.03, STEEL),
    ...[0, 2.1, 4.2].map((a) => limb([0, 0.12, 0], [Math.sin(a) * 0.28, 0.04, Math.cos(a) * 0.28], 0.03, STEEL)),
    limb([-0.2, 1.72, 0], [0.2, 1.72, 0], 0.025, STEEL),
    limb([0.18, 1.2, 0], [0.32, 0.4, 0.18], 0.014, 0x4fa32a),
  ],
  bright: [box([0.2, 0.34, 0.08], [0.18, 1.48, 0], SLIME)],
  glows: [{ color: SLIME, at: [0.18, 1.45, 0.1], size: 0.8, opacity: 0.5 }],
});

/** Leerer Rollstuhl. Ein Rad dreht sich noch, sagt man. */
export const wheelchair = (): Thing => ({
  solid: [
    box([0.55, 0.07, 0.5], [0, 0.48, 0], 0x2f3a44),
    box([0.55, 0.6, 0.07], [0, 0.8, -0.25], 0x2f3a44, [-0.12, 0, 0]),
    ...[-1, 1].flatMap((s) => [
      ring(0.36, 0.035, [s * 0.34, 0.37, -0.05], IRON, [0, Math.PI / 2, 0]),
      ...[0, 1.05, 2.1].map((a) => limb([s * 0.34, 0.37 + Math.cos(a) * 0.34, -0.05 + Math.sin(a) * 0.34], [s * 0.34, 0.37 - Math.cos(a) * 0.34, -0.05 - Math.sin(a) * 0.34], 0.012, STEEL)),
      limb([s * 0.28, 0.68, 0.22], [s * 0.28, 0.68, -0.25], 0.035, STEEL),
      limb([s * 0.2, 0.45, 0.22], [s * 0.2, 0.12, 0.45], 0.03, STEEL),
      limb([s * 0.26, 1.05, -0.3], [s * 0.26, 1.05, -0.48], 0.03, IRON),
    ]),
    box([0.5, 0.04, 0.2], [0, 0.1, 0.5], STEEL),
  ],
});

/** Zerbeulter Krankenwagen, das Blaulicht blinkt noch. */
export const ambulance = (): Thing => ({
  solid: [
    box([2.3, 1.25, 1.25], [-0.25, 1, 0], TILE, [0, 0, 0.03], { spots: 0x7a6a58 }),
    box([0.9, 0.8, 1.2], [1.3, 0.75, 0], TILE, [0, 0, -0.05], { spots: 0x7a6a58 }),
    box([0.08, 0.5, 1], [1.15, 1.35, 0], 0x1c2630, [0, 0, 0.45]),
    box([2.32, 0.16, 1.28], [-0.25, 0.85, 0], RED, [0, 0, 0.03]),
    ...cross([-0.45, 1.25, 0.65], 0.42),
    // Hintertür hängt offen, jemand hat Platz gemacht
    box([0.08, 1.1, 0.6], [-1.6, 0.95, 0.55], TILE, [0, -0.7, 0.1]),
    box([0.08, 1, 1], [-1.4, 0.98, 0], 0x14181c),
    ...[-0.95, 1.15].flatMap((x) => [0.62, -0.62].map((z) => tube(0.32, 0.32, 0.2, [x, 0.32, z], 0x1c1d22, [Math.PI / 2, 0, 0], 14))),
    ...[-0.95, 1.15].map((x) => tube(0.14, 0.14, 0.22, [x, 0.32, 0.63], STEEL, [Math.PI / 2, 0, 0], 10)),
    box([0.5, 0.1, 0.3], [0.5, 1.7, 0], IRON),
  ],
  bright: [box([0.18, 0.16, 0.24], [0.36, 1.8, 0], 0x5ab8ff), box([0.18, 0.16, 0.24], [0.64, 1.8, 0], 0xff5a5a), ball(0.09, [1.76, 0.7, 0.4], [0.5, 1, 1], 0xfff0b0)],
  glows: [{ color: 0x5ab8ff, at: [0.36, 1.85, 0.2], size: 1.6, opacity: 0.8 }, { color: 0xff5a5a, at: [0.68, 1.85, 0.2], size: 1.2, opacity: 0.6 }, { color: 0xffe9a0, at: [1.85, 0.7, 0.45], size: 0.9 }],
});

/** Glastank mit etwas drin, das atmet. */
export const specimenTank = (inhabitant = 0): Thing => {
  const [glass, shape] = ([[0x5fe08a, 0x1d4a34], [0x5ad0d8, 0x1a4450], [0xb8e05a, 0x3f4a1a]] as const)[inhabitant % 3];
  return {
    solid: [
      tube(0.5, 0.58, 0.3, [0, 0.15, 0], IRON, [0, 0, 0], 14),
      tube(0.52, 0.48, 0.24, [0, 1.92, 0], IRON, [0, 0, 0], 14),
      ...[0.3, 1.8].map((y) => ring(0.49, 0.045, [0, y, 0], COPPER, [Math.PI / 2, 0, 0])),
      ...[-0.42, 0.42].map((x) => limb([x, 0.3, 0.2], [x, 1.8, 0.2], 0.03, STEEL)),
      limb([0.2, 2, 0], [0.55, 2.35, -0.3], 0.07, COPPER),
    ],
    bright: [
      tube(0.44, 0.44, 1.5, [0, 1.05, 0], glass, [0, 0, 0], 16),
      // Schatten im Glas
      ball(0.19, [0.02, 1.4, 0.33], [1, 1.05, 0.5], shape),
      ball(0.2, [0, 0.98, 0.32], [0.95, 1.5, 0.5], shape),
      limb([0.12, 1.1, 0.38], [0.27, 1.28, 0.38], 0.045, shape),
      ...[-0.05, 0.08].map((x) => ball(0.026, [x, 1.42, 0.44], [1, 1, 1], 0xfff2a0)),
      ...[[-0.25, 1.6], [0.26, 0.6], [-0.2, 0.75]].map(([x, y]) => ball(0.04, [x, y, 0.38], [1, 1, 0.6], 0xe8ffe0)),
    ],
    glows: [{ color: glass, at: [0, 1.05, 0.5], size: 2.4, opacity: 0.45 }],
  };
};

/** Teslaspule, zwischen den Kugeln springt es. */
export const teslaCoil = (): Thing => {
  const zig: Vec[] = [[-0.55, 2.35, 0.1], [-0.3, 2.55, 0.15], [-0.05, 2.3, 0.12], [0.2, 2.52, 0.14], [0.55, 2.35, 0.1]];
  return {
    solid: [
      box([1.7, 0.25, 0.8], [0, 0.12, 0], IRON),
      ...[-0.55, 0.55].flatMap((x) => [
        tube(0.13, 0.2, 2, [x, 1.2, 0], WALL, [0, 0, 0], 10),
        ...[0.55, 0.8, 1.05, 1.3, 1.55, 1.8].map((y) => ring(0.22 - y * 0.025, 0.045, [x, y, 0], COPPER, [Math.PI / 2, 0, 0])),
        ball(0.24, [x, 2.35, 0], [1, 0.85, 1], 0xc3d2dc),
      ]),
      box([0.5, 0.55, 0.4], [0, 0.5, 0.15], 0x4d5a60, [0, 0, 0], { spots: 0x7a4630 }),
      ...[-0.12, 0.12].map((x) => tube(0.08, 0.08, 0.04, [x, 0.58, 0.37], 0xe6e0c8, [Math.PI / 2, 0, 0], 10)),
      limb([0.22, 0.4, 0.37], [0.3, 0.62, 0.48], 0.03, RED),
    ],
    bright: zig.slice(1).map((to, i) => limb(zig[i], to, 0.025, 0xd8fbff)),
    glows: [{ color: 0x7af0ff, at: [0, 2.42, 0.25], size: 2.1, opacity: 0.75 }, ...[-0.55, 0.55].map((x) => ({ color: 0x7af0ff, at: [x, 2.35, 0.25] as Vec, size: 1 }))],
  };
};

/** OP-Tisch unter der Lampe, die Instrumente liegen bereit. */
export const operatingTable = (): Thing => ({
  solid: [
    tube(1.45, 1.5, 0.06, [0, 0.03, 0], TILE, [0, 0, 0], 20),
    tube(0.13, 0.22, 0.6, [0, 0.3, 0], STEEL),
    box([1.7, 0.12, 0.7], [0, 0.66, 0], STEEL),
    box([1.6, 0.08, 0.62], [0, 0.75, 0], MINT, [0, 0, 0], { spots: 0x7a2f3a }),
    ...[-0.45, 0.3].map((x) => box([0.09, 0.05, 0.76], [x, 0.81, 0], WOOD)),
    // Lampe am Schwenkarm
    limb([-0.9, 0, -0.6], [-0.9, 2.3, -0.6], 0.06, IRON),
    limb([-0.9, 2.3, -0.6], [0, 2.4, -0.1], 0.05, IRON),
    tube(0.18, 0.46, 0.22, [0, 2.2, 0], STEEL, [0.15, 0, 0], 14),
    // Beistelltisch mit Säge
    box([0.5, 0.05, 0.4], [1.15, 0.72, 0.45], STEEL),
    limb([1.15, 0, 0.45], [1.15, 0.72, 0.45], 0.035, STEEL),
    box([0.34, 0.02, 0.1], [1.1, 0.77, 0.45], 0xe6eef2, [0, 0.3, 0]),
    limb([1.26, 0.77, 0.4], [1.38, 0.77, 0.36], 0.03, WOOD),
  ],
  bright: [tube(0.4, 0.4, 0.03, [0, 2.09, 0.02], 0xf4ffe0, [0.15, 0, 0], 14)],
  glows: [{ color: 0xe8ffc0, at: [0, 2, 0.2], size: 1.9 }, { color: 0xe8ffc0, at: [0, 0.9, 0.2], size: 2.3, opacity: 0.3 }],
});

/** Kühlfächer der Leichenkammer, zwei stehen offen. */
export const morgue = (): Thing => ({
  solid: [
    box([2.6, 2, 0.8], [0, 1, -0.3], WALL, [0, 0, 0], { spots: 0x5a686c }),
    box([2.75, 0.14, 0.95], [0, 2.05, -0.3], IRON),
    ...[-0.85, 0, 0.85].flatMap((x, i) => [0.5, 1.4].flatMap((y, k) => {
      const open = (i === 1 && k === 0) || (i === 2 && k === 1);
      return open
        ? [box([0.72, 0.72, 0.03], [x, y, 0.11], 0x0d1114), box([0.6, 0.07, 1], [x, y - 0.22, 0.55], STEEL), ball(0.22, [x, y - 0.08, 0.6], [1, 0.5, 1.8], LINEN), limb([x + 0.2, y - 0.12, 0.8], [x + 0.36, y - 0.38, 0.85], 0.04, 0x87a578)]
        : [box([0.74, 0.76, 0.08], [x, y, 0.13], TILE), box([0.26, 0.05, 0.07], [x, y + 0.1, 0.2], IRON), box([0.18, 0.12, 0.03], [x, y - 0.12, 0.18], 0xe2d6b0)];
    })),
  ],
  glows: [{ color: 0x9ae0ff, at: [0, 0.5, 0.3], size: 1.4, opacity: 0.5 }, { color: 0x9ae0ff, at: [0.85, 1.4, 0.3], size: 1.3, opacity: 0.5 }],
});

/** Medizinschrank voller leuchtender Flaschen. */
export const medicineShelf = (): Thing => {
  const colors = [0x9dff6a, 0xff6a8a, 0x6ad0ff, 0xffc45a, 0xc78aff];
  const bottles = [0.52, 1.02, 1.52].flatMap((y, row) => [-0.62, -0.3, 0.02, 0.34, 0.62].filter((_, i) => (i + row * 2) % 6 !== 4).map((x, i) => ({ x, y, color: colors[(i + row * 2) % 5] })));
  return {
    solid: [
      box([1.7, 2.1, 0.5], [0, 1.05, -0.15], 0x4b5a5c),
      box([1.5, 1.7, 0.1], [0, 1.1, 0.08], 0x16201f),
      ...[0.38, 0.88, 1.38].map((y) => box([1.55, 0.06, 0.36], [0, y, 0.18], WOOD)),
      box([1.85, 0.12, 0.62], [0, 2.14, -0.12], IRON),
      ...cross([0, 2.42, 0], 0.42),
      ...bottles.map(({ x, y }) => tube(0.035, 0.035, 0.08, [x, y + 0.21, 0.24], 0xe2d6b0, [0, 0, 0], 6)),
    ],
    bright: bottles.map(({ x, y, color }) => tube(0.08, 0.09, 0.24, [x, y + 0.04, 0.24], color, [0, 0, 0], 8)),
    glows: [0.52, 1.02, 1.52].map((y, i) => ({ color: colors[i], at: [i * 0.3 - 0.3, y, 0.4] as Vec, size: 1.2, opacity: 0.4 })),
  };
};

/** Gummizelle hinter Panzerglas. Jemand hat Striche gezählt. */
export const isolationCell = (): Thing => ({
  solid: [
    box([2.1, 2.1, 0.12], [0, 1.05, -0.6], LINEN, [0, 0, 0], { spots: 0x8a8068 }),
    ...[-0.7, 0, 0.7].flatMap((x) => [0.5, 1.1, 1.7].map((y) => ball(0.06, [x, y, -0.52], [1, 1, 0.5], 0x8a8068))),
    ...[-1.05, 1.05].map((x) => box([0.12, 2.1, 1.3], [x, 1.05, 0], WALL)),
    box([2.3, 0.14, 1.4], [0, 2.15, 0], IRON),
    ...Array.from({ length: 8 }, (_, i) => limb([-0.92 + i * 0.262, 0, 0.6], [-0.92 + i * 0.262, 2.1, 0.6], 0.03, STEEL)),
    ...[0.7, 1.45].map((y) => limb([-1, y, 0.6], [1, y, 0.6], 0.035, STEEL)),
    ...[0, 1, 2, 3].map((i) => box([0.025, 0.26, 0.02], [0.35 + i * 0.09, 1.45, -0.53], 0x5a2f33)),
    box([0.42, 0.025, 0.02], [0.48, 1.45, -0.52], 0x5a2f33, [0, 0, 0.4]),
    ball(0.3, [-0.35, 0.3, -0.2], [1, 1, 0.9], 0xcfc7ae),
    ball(0.19, [-0.35, 0.72, -0.14], [1, 1, 1], 0x9ec0b8),
  ],
  bright: [-0.42, -0.28].map((x) => ball(0.035, [x, 0.75, 0.04], [1, 1, 0.6], 0xffe96a)),
  glows: [{ color: 0xffe96a, at: [-0.35, 0.75, 0.15], size: 0.8, opacity: 0.6 }],
});
