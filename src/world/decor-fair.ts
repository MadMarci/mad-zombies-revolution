import type { Thing } from './decor';
import { ball, box, cone, limb, ring, tube, type Vec } from './shapes';

/** Deko für den Totenzirkus. Baukasten wie decor.ts: Formen um den Nullpunkt, Vorderseite bei +z. */

const RED = 0x9c2238;
const CREAM = 0xcdbb94;
const VIOLET = 0x5b3a86;
const GOLD = 0xc9973c;
const WOOD = 0x65472c;
const DARK_WOOD = 0x3b2a26;
const IRON = 0x33373f;
const SKIN = 0x87a578;

/** Gestreiftes Vordach mit Zacken, Mitte bei x = 0. */
const awning = (width: number, y: number, z: number, colors: [number, number] = [RED, CREAM]) => {
  const count = Math.round(width / 0.32);
  return Array.from({ length: count }, (_, i) => {
    const x = (i - (count - 1) / 2) * 0.32;
    return [
      box([0.32, 0.08, 0.95], [x, y, z], colors[i % 2], [0.42, 0, 0], { spots: 0x55434f }),
      cone(0.16, 0.22, [x, y - 0.29, z + 0.43], colors[i % 2], [Math.PI, 0, 0], 4),
    ];
  }).flat();
};
/** Lichterkette aus bunten Birnen. */
const bulbs = (from: Vec, to: Vec, count: number): Pick<Thing, 'bright' | 'glows'> => {
  const spots = Array.from({ length: count }, (_, i): Vec => {
    const t = i / (count - 1);
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.18, from[2] + (to[2] - from[2]) * t];
  });
  const color = (i: number) => [0xffd45a, 0xff5a7a, 0x6ad0ff][i % 3];
  return {
    bright: spots.map((at, i) => ball(0.06, at, [1, 1.2, 1], color(i))),
    glows: spots.map((at, i) => ({ color: color(i), at: [at[0], at[1], at[2] + 0.08] as Vec, size: 0.5, opacity: 0.6 })),
  };
};

/** Kassenhäuschen, dessen Tür ein lachendes Maul ist. */
export const ticketBooth = (): Thing => {
  const lights = bulbs([-0.8, 2.75, 0.75], [0.8, 2.75, 0.75], 7);
  return {
    solid: [
      box([1.7, 2, 1.2], [0, 1, 0], VIOLET, [0, 0, 0.03], { spots: 0x3d2560 }),
      ...[-0.7, 0.7].map((x) => box([0.12, 2, 0.12], [x, 1, 0.62], GOLD)),
      ...awning(1.9, 2.2, 0.55),
      cone(1.15, 0.8, [0, 2.75, 0], RED, [0, Math.PI / 4, 0.05], 4),
      ball(0.13, [0.03, 3.2, 0], [1, 1, 1], GOLD),
      // Fratze: Augen, Nase, aufgerissenes Maul als Schalter
      box([1.1, 0.75, 0.06], [0, 0.95, 0.62], 0x140a12),
      ...[-0.38, -0.13, 0.13, 0.38].map((x) => cone(0.1, 0.2, [x, 1.22, 0.68], CREAM, [Math.PI, 0, 0], 4)),
      ...[-0.27, 0.02, 0.29].map((x) => cone(0.09, 0.17, [x, 0.66, 0.68], CREAM, [0, 0, 0], 4)),
      box([1.4, 0.09, 0.34], [0, 0.52, 0.76], WOOD),
      ball(0.11, [0, 1.42, 0.72], [1, 1, 1], 0xc4263a),
    ],
    bright: [...[-0.35, 0.35].map((x) => ball(0.13, [x, 1.62, 0.62], [1.1, 0.8, 0.4], 0xffe06a)), ...lights.bright!],
    glows: [{ color: 0xff8a3a, at: [0, 0.95, 0.8], size: 1.5, opacity: 0.5 }, ...lights.glows!],
  };
};

/** Karussell mit Knochenpferden, eins ist abgesprungen. */
export const carousel = (): Thing => {
  const seats = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2 + 0.3);
  const lights = Array.from({ length: 12 }, (_, i): Vec => [Math.sin((i / 12) * Math.PI * 2) * 1.55, 1.95, Math.cos((i / 12) * Math.PI * 2) * 1.55]);
  return {
    solid: [
      tube(1.6, 1.7, 0.22, [0, 0.11, 0], RED, [0, 0, 0], 20),
      tube(1.62, 1.62, 0.05, [0, 0.24, 0], GOLD, [0, 0, 0], 20),
      tube(0.32, 0.36, 1.8, [0, 1.1, 0], VIOLET, [0, 0, 0], 10),
      ...[0.6, 1.1, 1.6].map((y) => tube(0.37, 0.37, 0.06, [0, y, 0], GOLD, [0, 0, 0], 10)),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 0.5) / 12) * Math.PI * 2;
        return box([0.84, 0.09, 1.7], [Math.sin(a) * 0.8, 2.3, Math.cos(a) * 0.8], i % 2 ? RED : CREAM, [0.42, a, 0], { spots: 0x55434f });
      }),
      ball(0.17, [0, 2.82, 0], [1, 1, 1], GOLD),
      ...seats.flatMap((a, i) => {
        const [x, z] = [Math.sin(a) * 1.18, Math.cos(a) * 1.18];
        const y = 0.75 + (i % 2) * 0.22;
        const pole = tube(0.03, 0.03, 1.75, [x, 1.12, z], GOLD, [0, 0, 0], 6);
        if (i === 1) return [pole];
        const along = (d: number, h: number): Vec => [x + Math.cos(a) * d, y + h, z - Math.sin(a) * d];
        return [
          pole,
          limb(along(-0.22, 0), along(0.2, 0.02), 0.12, 0xd9cda6),
          limb(along(0.18, 0.05), along(0.33, 0.3), 0.065, 0xd9cda6),
          limb(along(0.3, 0.32), along(0.5, 0.22), 0.07, 0xd9cda6),
          ...[-0.18, 0.18].map((d) => limb(along(d, -0.05), along(d + 0.08, -0.33), 0.035, 0xa79a74)),
          ball(0.13, along(-0.02, 0.1), [1, 0.5, 1], i % 2 ? RED : VIOLET),
        ];
      }),
    ],
    bright: lights.map((at) => ball(0.055, at, [1, 1, 1], 0xffd45a)),
    glows: lights.filter(([, , z]) => z > -0.5).map(([x, y, z]) => ({ color: 0xffc45a, at: [x, y, z + 0.06] as Vec, size: 0.5, opacity: 0.7 })),
  };
};

/** Schießbude: Zielscheiben und Hauptgewinne, die zurückschauen. */
export const shootingStall = (): Thing => {
  const lights = bulbs([-1.15, 2.05, 0.85], [1.15, 2.05, 0.85], 8);
  return {
    solid: [
      box([2.5, 2, 0.1], [0, 1, -0.6], 0x2f2338),
      ...[-1.2, 1.2].map((x) => box([0.1, 2, 1.25], [x, 1, 0], WOOD)),
      box([2.6, 0.75, 0.25], [0, 0.38, 0.6], RED),
      box([2.7, 0.08, 0.42], [0, 0.78, 0.6], WOOD),
      ...awning(2.6, 2.2, 0.4, [VIOLET, CREAM]),
      ...[-0.75, 0, 0.75].flatMap((x, i) => {
        const y = 1.45 - (i % 2) * 0.25;
        return [0.26, 0.17, 0.08].map((r, k) => tube(r, r, 0.05, [x, y, -0.5 + k * 0.03], k % 2 ? CREAM : RED, [Math.PI / 2, 0, 0], 16));
      }),
      // Teddy mit Knopfauge
      ball(0.17, [0.95, 0.98, 0.55], [1, 1, 0.9], 0x7a5230),
      ball(0.13, [0.95, 1.22, 0.57], [1, 1, 0.9], 0x7a5230),
      ...[-0.1, 0.1].map((d) => ball(0.055, [0.95 + d, 1.33, 0.55], [1, 1, 0.6], 0x7a5230)),
      limb([-0.9, 0.86, 0.45], [-0.45, 0.88, 0.85], 0.035, IRON),
    ],
    bright: [ball(0.035, [0.99, 1.24, 0.68], [1, 1, 1], 0xff4a4a), ...lights.bright!],
    glows: lights.glows,
  };
};

/** Raubtierwagen mit Gitter. Was drin sitzt, hat nur noch Augen. */
export const cageWagon = (): Thing => ({
  solid: [
    box([2.4, 0.16, 1.2], [0, 0.55, 0], RED),
    box([2.5, 0.2, 1.3], [0, 1.95, 0], RED),
    box([2.2, 0.12, 1], [0, 2.1, 0], GOLD),
    box([2.3, 1.3, 0.08], [0, 1.25, -0.52], 0x17101a),
    ...Array.from({ length: 9 }, (_, i) => limb([-1.1 + i * 0.275, 0.62, 0.55], [-1.1 + i * 0.275 + (i === 5 ? 0.14 : i === 6 ? -0.1 : 0), 1.86, 0.55 + (i === 5 || i === 6 ? 0.15 : 0)], 0.03, IRON)),
    ...[-0.8, 0.8].flatMap((x) => [
      ring(0.36, 0.06, [x, 0.38, 0.64], GOLD),
      ...[0, 1.05, 2.1].map((a) => box([0.68, 0.06, 0.05], [x, 0.38, 0.64], WOOD, [0, 0, a])),
    ]),
    ball(0.4, [0.35, 0.95, -0.15], [1.4, 0.8, 0.8], 0x2a2030),
  ],
  bright: [-0.1, 0.1].map((x) => ball(0.055, [0.55 + x, 1.1, 0.2], [1.2, 0.7, 0.6], 0xffc04a)),
  glows: [{ color: 0xffa03a, at: [0.55, 1.1, 0.3], size: 0.8, opacity: 0.6 }],
});

/** Drehscheibe für die Messernummer, samt Umriss des letzten Freiwilligen. */
export const knifeWheel = (): Thing => ({
  solid: [
    ...[-0.75, 0.75].map((x) => limb([x, 0, -0.35], [0, 1.5, -0.15], 0.07, DARK_WOOD)),
    ...[1.15, 0.92, 0.5].map((r, i) => tube(r, r, 0.12, [0, 1.35, i * 0.03], [RED, CREAM, RED][i], [Math.PI / 2, 0, 0], 22)),
    // Umriss aus Klingen
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const [x, y] = [Math.sin(a) * 0.62, 1.35 + Math.cos(a) * 0.82];
      return [cone(0.04, 0.24, [x, y, 0.22], 0xc9d3d6, [-Math.PI / 2, 0, 0], 4), limb([x, y, 0.32], [x, y, 0.5], 0.035, i % 2 ? WOOD : VIOLET)];
    }).flat(),
    ...[-1, 1].flatMap((s) => [ring(0.08, 0.025, [s * 0.4, 1.85, 0.16], IRON), ring(0.08, 0.025, [s * 0.35, 0.8, 0.16], IRON)]),
    limb([0.4, 1.85, 0.16], [0.46, 1.5, 0.22], 0.045, SKIN),
    ball(0.06, [0.4, 1.87, 0.19], [1, 1, 1], SKIN),
  ],
});

/** Wagen für Zuckerwatte und Popcorn. Hat Fingerspitzen im Angebot. */
export const candyCart = (): Thing => {
  const lights = bulbs([-0.7, 1.72, 0.62], [0.7, 1.72, 0.62], 6);
  return {
    solid: [
      box([1.5, 0.7, 0.8], [0, 0.65, 0], CREAM, [0, 0, 0], { spots: 0x8a7a5a }),
      box([1.55, 0.12, 0.85], [0, 0.98, 0], RED),
      ...[-0.65, 0.65].map((x) => tube(0.04, 0.04, 0.9, [x, 1.4, 0.3], GOLD, [0, 0, 0], 6)),
      ...awning(1.7, 1.95, 0.2),
      ...[-0.5, 0.5].map((x) => ring(0.27, 0.05, [x, 0.28, 0.44], WOOD)),
      ...([[-0.35, 0xe87aa8], [0, 0x8adfff], [0.33, 0xc78aff]] as const).flatMap(([x, color], i) => [
        limb([x, 1, 0.1], [x, 1.25, 0.1], 0.02, WOOD),
        ball(0.17, [x, 1.38 + (i % 2) * 0.05, 0.1], [1, 1.15, 1], color, { bumps: 0.05 }),
      ]),
    ],
    ...lights,
  };
};

/** Spiegelkabinett: schiefe Rahmen, in einem steht noch jemand. */
export const mirrors = (): Thing => {
  const frames: [number, number, number][] = [[-1.15, 0.35, 0.45], [0, -0.1, 0], [1.15, 0.3, -0.45]];
  return {
    solid: frames.flatMap(([x, z, turn], i) => [
      box([0.95, 1.9 + (i % 2) * 0.4, 0.12], [x, 1 + (i % 2) * 0.2, z], GOLD, [0, turn, (i - 1) * 0.05], { spots: 0x7f5c20 }),
      ball(0.16, [x, 2.05 + (i % 2) * 0.4, z], [1.4, 0.9, 0.6], GOLD),
      box([1.1, 0.16, 0.5], [x, 0.08, z], DARK_WOOD, [0, turn, 0]),
    ]),
    bright: [
      ...frames.map(([x, z, turn], i) => box([0.72, 1.6 + (i % 2) * 0.4, 0.05], [x + Math.sin(turn) * 0.06, 1.02 + (i % 2) * 0.2, z + Math.cos(turn) * 0.06], 0x4a7f9c, [0, turn, (i - 1) * 0.05])),
      ball(0.17, [0, 1.55, 0.0], [0.9, 1.15, 0.2], 0x16202c),
      ball(0.28, [0, 0.95, 0.0], [0.9, 1.6, 0.15], 0x16202c),
      ...[-0.06, 0.06].map((x) => ball(0.03, [x, 1.58, 0.05], [1, 1, 1], 0xff5a5a)),
    ],
    glows: frames.map(([x, z]) => ({ color: 0x6ac0ff, at: [x, 1.1, z + 0.2] as Vec, size: 1.7, opacity: 0.35 })),
  };
};

/** Wohnwagen des Ensembles mit rundem Dach und Licht im Fenster. */
export const caravan = (variant = 0): Thing => {
  const wall = [0x2f6a5a, 0x7a3a5c, 0x40588a][variant % 3];
  return {
    solid: [
      box([2, 1.1, 1.05], [0, 1, 0], wall, [0, 0, 0.02], { spots: 0x2a3038 }),
      ...[-0.26, 0, 0.26].map((z) => tube(0.32, 0.32, 2.15, [0, 1.55, z], CREAM, [0, 0, Math.PI / 2], 10)),
      box([2.1, 0.1, 1.15], [0, 0.48, 0], GOLD),
      box([0.45, 0.85, 0.06], [-0.55, 0.95, 0.54], DARK_WOOD),
      ...[0, 1].map((i) => box([0.5, 0.08, 0.24], [-0.55, 0.38 - i * 0.18, 0.68 + i * 0.2], WOOD)),
      ...[-0.65, 0.65].map((x) => ring(0.27, 0.055, [x, 0.3, 0.56], RED)),
      box([0.62, 0.07, 0.1], [0.4, 0.86, 0.56], GOLD),
      tube(0.06, 0.06, 0.45, [0.7, 2, -0.1], IRON, [0, 0, 0.1], 7),
    ],
    bright: [-0.13, 0.13].map((x) => box([0.21, 0.34, 0.04], [0.4 + x, 1.1, 0.54], 0xffb845)),
    glows: [{ color: 0xffb845, at: [0.4, 1.1, 0.7], size: 1.1, opacity: 0.55 }],
  };
};

/** Lichterkette zwischen zwei Masten. */
export const festoon = (width: number): Thing => ({
  solid: [-1, 1].flatMap((s) => [limb([(s * width) / 2, 0, 0], [(s * width) / 2 + s * 0.05, 1.7, 0], 0.05, WOOD), ball(0.08, [(s * width) / 2 + s * 0.05, 1.75, 0], [1, 1, 1], GOLD)]),
  ...bulbs([-width / 2, 1.65, 0], [width / 2, 1.65, 0], Math.round(width * 3)),
});

/** Traube aus Ballons, an ihrem Gewicht festgebunden. */
export const balloons = (): Thing => ({
  solid: [
    ball(0.16, [0, 0.12, 0], [1.2, 0.8, 1], IRON),
    ...([[-0.24, 1.35, 0xc4263a], [0.2, 1.5, VIOLET], [0.02, 1.8, GOLD], [-0.32, 1.72, 0x2f8a6a]] as const).flatMap(([x, y, color], i) => [
      limb([0, 0.2, 0], [x, y - 0.2, i * 0.05 - 0.1], 0.012, CREAM),
      ball(0.2, [x, y, i * 0.05 - 0.1], [1, 1.2, 1], color),
    ]),
  ],
});

/** „Hau den Lukas“ mit Totenschädel statt Glocke. */
export const strengthTester = (): Thing => ({
  solid: [
    box([0.75, 0.2, 0.55], [0, 0.1, 0.1], DARK_WOOD),
    ball(0.2, [0, 0.24, 0.22], [1, 0.4, 1], RED),
    box([0.34, 2.2, 0.12], [0, 1.3, -0.1], VIOLET),
    ...[0.6, 1, 1.4, 1.8].map((y, i) => box([0.36, 0.05, 0.14], [0, y, -0.09], i % 2 ? RED : CREAM)),
    ball(0.21, [0, 2.55, -0.05], [1, 0.95, 0.9], 0xd9cda6),
    box([0.2, 0.12, 0.15], [0, 2.38, 0.03], 0xc9bc95),
    limb([0.45, 0.1, 0.35], [0.75, 0.85, 0.2], 0.035, WOOD),
    tube(0.13, 0.13, 0.34, [0.78, 0.92, 0.19], IRON, [0, 0, 1.2], 8),
  ],
  bright: [-0.08, 0.08].map((x) => ball(0.05, [x, 2.57, 0.13], [1, 1, 0.6], 0xff5a5a)),
  glows: [{ color: 0xff5a5a, at: [0, 2.57, 0.25], size: 0.6, opacity: 0.5 }],
});
