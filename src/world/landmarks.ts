import {
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import { glowSprite, groundGlow, prop } from './scenery';
import { ball, box, cone, limb, ring, tube, type Vec } from './shapes';

/** Große Einzelstücke der Karten: Gewässer und Wahrzeichen. Wahrzeichen stehen um den Nullpunkt, Vorderseite bei +z. */

export const put = (group: Group, x: number, z: number): Group => {
  group.position.set(x, 0, z);
  return group;
};

/** Flaches, leicht welliges Band entlang einer Kurve, für den Giftkanal und sein Ufer. */
export function ribbon(points: [number, number][], width: number, height: number, color: number): Mesh {
  const line = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, height, z))).getSpacedPoints(70);
  const position: number[] = [];
  const index: number[] = [];
  line.forEach((p, i) => {
    const along = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize();
    const w = width * (1 + Math.sin(i * 0.9) * 0.1 + Math.sin(i * 2.3) * 0.07);
    position.push(p.x + along.z * w, height, p.z - along.x * w, p.x - along.z * w, height, p.z + along.x * w);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return new Mesh(geometry, new MeshBasicMaterial({ color, side: DoubleSide }));
}

/** Teich aus versetzten Kreisen: dunkles Ufer, Brühe, heller Kern. */
export function pool([x, , z]: Vec, r: number, color = 0x4fa32a, core = 0x86dc3c): Group {
  const group = new Group();
  const layers: [number, number, number][] = [[1.18, 0x15131c, 0.012], [1, color, 0.024], [0.62, core, 0.036]];
  for (const [scale, tint, y] of layers) {
    for (const [dx, dz, size] of [[0, 0, 1], [0.5, 0.18, 0.72], [-0.55, 0.12, 0.66]]) {
      const blob = new Mesh(new CircleGeometry(r * size * scale, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: tint }));
      blob.position.set(x + dx * r, y, z + dz * r);
      blob.scale.z = 0.72;
      group.add(blob);
    }
  }
  const glow = groundGlow(color, r * 5, 0.5);
  glow.position.set(x, 0.045, z);
  group.add(glow);
  return group;
}

export const lamp = (color: number, [x, y, z]: Vec, size: number, opacity = 0.8) => {
  const glow = glowSprite(color, opacity);
  glow.scale.setScalar(size);
  glow.position.set(x, y, z);
  return glow;
};

// --- Wahrzeichen ---

const STONE = 0x737a80;
const MOSS = { spots: 0x4b5d3a };
const IRON = 0x3d4248;
const RUST = 0x7a4630;
const WOOD = 0x65472c;

export const grave = () =>
  prop(
    [
      ...Array.from({ length: 13 }, (_, i) => {
        const a = (i / 13) * Math.PI * 2;
        return ball(0.42, [Math.cos(a) * 1.45, 0.05, Math.sin(a) * 0.85], [1.1, 0.6 + (i % 3) * 0.15, 0.9], 0x564838, { spots: 0x33402a });
      }),
      ...[[-0.6, 0.7], [0.1, 1], [0.7, 0.6]].flatMap(([x, h], i) => [
        limb([x, 0, 0], [x + 0.12, h, 0.1], 0.08, i % 2 ? 0x6a99a3 : 0x7f9f48),
        ball(0.12, [x + 0.14, h + 0.08, 0.12], [1, 1, 1], i % 2 ? 0x6a99a3 : 0x8fae55),
      ]),
    ],
    [0, 0, 0],
  );

/** Sandsäcke in zwei Lagen mit Stacheldraht davor. */
export const trench = () =>
  prop(
    [
      ...[0, 1].flatMap((row) =>
        Array.from({ length: 7 - row }, (_, i) => ball(0.3, [-1.5 + i * 0.5 + row * 0.25, 0.17 + row * 0.28, 0], [1, 0.62, 0.75], 0x857755, { spots: 0x5c5a3c })),
      ),
      ...[-1.6, 0, 1.6].map((x) => limb([x, 0, 0.75], [x + 0.08, 0.75, 0.75], 0.05, WOOD)),
      ...Array.from({ length: 8 }, (_, i) => ring(0.2, 0.02, [-1.45 + i * 0.42, 0.5, 0.75], 0x8b8f92, [0, 1.1, 0.3])),
      limb([1.1, 0.4, 0], [1.9, 1.05, 0.35], 0.06, IRON),
      box([0.3, 0.14, 0.5], [1, 0.5, 0], IRON),
    ],
    [0, 0, 0],
    0.1,
  );

/** Betonröhre, aus der die Brühe läuft. */
export const pipe = () => {
  const group = prop(
    [
      box([2.7, 1.9, 0.5], [0, 0.95, -0.35], STONE, [0, 0, 0.02], MOSS),
      box([2.9, 0.22, 0.7], [0, 1.95, -0.35], 0x8a9094, [0, 0, 0.02]),
      tube(0.78, 0.78, 0.7, [0, 0.8, 0.1], 0x5c6468, [Math.PI / 2, 0, 0], 20),
      tube(0.62, 0.62, 0.74, [0, 0.8, 0.12], 0x0c1210, [Math.PI / 2, 0, 0], 20),
      ...[-0.3, 0, 0.3].map((x) => tube(0.035, 0.035, 1.2, [x, 0.8, 0.5], RUST, [0, 0, x * 0.3], 5)),
    ],
    [0, 0, 0],
    0.55,
  );
  group.add(lamp(0x8bff4a, [0, 0.7, 0.6], 1.9, 0.6));
  return group;
};

export const belfry = () => {
  const group = prop(
    [
      box([1.35, 3.1, 1.35], [0, 1.55, 0], STONE, [0, 0, 0.03], MOSS),
      box([1.6, 0.2, 1.6], [-0.05, 3.1, 0], 0x8a9094, [0, 0, 0.03]),
      ...[-0.6, 0.6].flatMap((x) => [-0.6, 0.6].map((z) => box([0.24, 1.1, 0.24], [x - 0.06, 3.7, z], 0x82898a, [0, 0, 0.03]))),
      cone(1.3, 1.7, [-0.1, 5.05, 0], 0x4d3f6b, [0, Math.PI / 4, 0.03], 4),
      tube(0.16, 0.36, 0.55, [-0.06, 3.7, 0], 0xb08a3c),
      box([0.6, 1.1, 0.1], [0, 0.55, 0.7], WOOD),
      box([3, 0.9, 1.3], [1.9, 0.45, -0.1], STONE, [0, 0, -0.03], MOSS),
    ],
    [0, 0, 0],
    0.15,
  );
  group.add(lamp(0xffb347, [0, 3.7, 0.3], 1.5), lamp(0xffb347, [0, 2.1, 0.75], 0.8));
  return group;
};

/** Bunker mit Granaten davor. */
export const depot = () => {
  const shell = (x: number, z: number) => [tube(0.13, 0.13, 0.5, [x, 0.25, z], 0x8a7a3a), cone(0.13, 0.26, [x, 0.63, z], 0xb5452c, [0, 0, 0], 12)];
  const group = prop(
    [
      box([3, 1.15, 1.7], [0, 0.55, 0], 0x5d6152, [0, 0, 0], { spots: 0x3f4a38 }),
      tube(0.85, 0.85, 3.05, [0, 1.05, 0], 0x676b5a, [0, 0, Math.PI / 2], 16),
      box([0.95, 1.1, 0.12], [-0.5, 0.55, 0.87], 0x15130f),
      box([0.16, 1.25, 0.2], [-1.05, 0.6, 0.9], RUST),
      box([0.16, 1.25, 0.2], [0.05, 0.6, 0.9], RUST),
      ...shell(0.7, 1.25),
      ...shell(1.05, 1.4),
      ...shell(1.35, 1.15),
    ],
    [0, 0, 0],
    -0.05,
  );
  group.add(lamp(0xff7a3a, [-0.5, 0.7, 1], 1.5, 0.7));
  return group;
};

/** Wachturm mit Schlagbaum. */
export const checkpoint = () => {
  const group = prop(
    [
      ...[-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => limb([x * 1.35, 0, z * 1.35], [x, 2.1, z], 0.08, WOOD))),
      box([1.5, 0.14, 1.5], [0, 2.15, 0], WOOD),
      box([1.35, 0.55, 1.35], [0, 2.5, 0], 0x5b5a44, [0, 0, 0], { spots: 0x3f4a38 }),
      cone(1.25, 0.7, [0, 3.45, 0], RUST, [0, Math.PI / 4, 0.05], 4),
      ...[-0.55, 0.55].map((x) => limb([x, 2.7, 0.5], [x, 3.2, 0.5], 0.05, WOOD)),
      ...Array.from({ length: 6 }, (_, i) => box([0.42, 0.13, 0.13], [1.3 + i * 0.41, 0.85 + i * 0.07, 0.6], i % 2 ? 0xd8d0ba : 0xb5342a, [0, 0, 0.17])),
      box([0.26, 0.95, 0.26], [1.1, 0.45, 0.6], IRON),
    ],
    [0, 0, 0],
  );
  group.add(lamp(0xffe08a, [0.1, 2.95, 0.6], 1.6));
  return group;
};

export const fortress = () => {
  const wall = 0x5a5360;
  const group = prop(
    [
      box([4.2, 1.7, 1.6], [0, 0.85, 0], wall, [0, 0, 0], { spots: RUST }),
      ...[-2, 2].flatMap((x) => [
        tube(0.75, 0.9, 2.7, [x, 1.35, 0.1], 0x665d68, [0, 0, 0], 10),
        ...Array.from({ length: 5 }, (_, i) => box([0.28, 0.32, 0.28], [x + Math.cos(i * 1.26) * 0.6, 2.8, 0.1 + Math.sin(i * 1.26) * 0.6], 0x776c76)),
      ]),
      ...[-1.1, -0.4, 0.4, 1.1].map((x) => box([0.42, 0.34, 0.5], [x, 1.85, 0.5], 0x776c76)),
      box([1.2, 1.35, 0.2], [0, 0.65, 0.82], 0x1b1412),
      ...[-0.4, -0.13, 0.13, 0.4].map((x) => tube(0.045, 0.045, 1.35, [x, 0.65, 0.95], RUST, [0, 0, 0], 5)),
      tube(0.2, 0.28, 1.6, [0, 2.35, 0.5], IRON, [1.15, 0, 0], 14),
      ball(0.42, [0, 2.1, 0], [1, 0.9, 1], IRON),
      limb([2, 2.8, 0], [2, 4.1, 0], 0.05, WOOD),
      box([0.95, 0.55, 0.05], [2.5, 3.75, 0], 0xa32c22, [0, 0.2, -0.08]),
    ],
    [0, 0, 0],
    -0.08,
  );
  group.add(lamp(0xff6a2a, [0, 0.7, 1.1], 2, 0.8), lamp(0xff6a2a, [-2, 1.9, 0.9], 0.9), lamp(0xff6a2a, [2, 1.9, 0.9], 0.9));
  return group;
};

/** Wehr mit Zahnrad über dem Kanal. */
export const sluice = () =>
  prop(
    [
      ...[-1.15, 1.15].map((x) => box([0.55, 2, 0.7], [x, 1, 0], STONE, [0, 0, x * 0.02], MOSS)),
      box([3.1, 0.26, 0.85], [0, 2.05, 0], 0x8a9094),
      box([1.75, 1.05, 0.14], [0, 1.05, 0.1], RUST, [0, 0, 0.02], { spots: IRON }),
      ring(0.42, 0.075, [0, 2.65, 0.1], IRON),
      ...[0, 1, 2].map((i) => box([0.8, 0.07, 0.07], [0, 2.65, 0.1], IRON, [0, 0, i * 1.05])),
    ],
    [0, 0, 0],
    0.2,
    0.8,
  );

export const basins = () => {
  const group = new Group();
  for (const [x, z, r] of [[-0.95, 0.35, 0.95], [0.95, -0.35, 0.65]]) {
    group.add(
      prop([tube(r, r * 1.06, 0.6, [0, 0.3, 0], STONE, [0, 0, 0], 22), ring(r, 0.1, [0, 0.62, 0], 0x8a9094, [Math.PI / 2, 0, 0])], [x, 0, z]),
    );
    const brew = new Mesh(new CircleGeometry(r * 0.9, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x74cc33 }));
    brew.position.set(x, 0.64, z);
    const shine = groundGlow(0x86f046, r * 3.4, 0.6);
    shine.position.set(x, 0.7, z);
    group.add(brew, shine);
  }
  return group;
};

/** Schiefe Hütte auf Stelzen im Sumpf. */
export const swampHut = () => {
  const group = prop(
    [
      ...[-0.7, 0.7].flatMap((x) => [-0.5, 0.5].map((z) => limb([x * 1.2, 0, z * 1.2], [x, 1.1, z], 0.08, WOOD))),
      box([1.9, 0.14, 1.5], [0, 1.12, 0], WOOD),
      box([1.5, 1.1, 1.1], [0, 1.7, 0], 0x4e5a40, [0, 0, -0.06], { spots: 0x37452f }),
      ...[-1, 1].map((s) => box([1.9, 0.12, 0.95], [0, 2.5, s * 0.36], 0x5b4a72, [s * 0.75, 0, -0.06], { spots: 0x2f4a48 })),
      tube(0.12, 0.15, 0.8, [0.5, 2.95, -0.1], IRON, [0, 0, -0.15]),
      box([0.4, 0.75, 0.06], [-0.3, 1.55, 0.58], 0x1a1512),
      box([0.32, 0.32, 0.06], [0.4, 1.75, 0.57], 0xb8ff6a),
    ],
    [0, 0, 0],
    -0.35,
    1.15,
  );
  group.add(lamp(0xa6ff5a, [0.4, 1.75, 0.8], 1.5));
  return group;
};

export const foundry = () => {
  const group = prop(
    [
      box([2, 1.2, 1.3], [0, 0.6, 0], 0x6b4238, [0, 0, 0], { spots: 0x43302e }),
      ...[-0.6, 0.1].map((x) => box([0.75, 0.12, 1.4], [x, 1.35, 0], IRON, [0, 0, 0.5])),
      tube(0.26, 0.38, 2.9, [0.75, 1.75, -0.2], 0x7a4a3c, [0, 0, -0.03], 12),
      ring(0.29, 0.06, [0.79, 3.15, -0.2], IRON, [Math.PI / 2, 0, 0]),
      box([0.75, 0.6, 0.1], [-0.35, 0.4, 0.65], 0xff9a3a),
    ],
    [0, 0, 0],
    -0.25,
    0.8,
  );
  group.add(lamp(0xff7a2a, [-0.35, 0.45, 0.9], 2, 0.9), lamp(0xff7a2a, [0.79, 3.3, -0.2], 1.3, 0.9));
  return group;
};

export const castle = () => {
  const wall = 0x584e6c;
  const roof = 0x6b2036;
  const spire = (x: number, z: number, h: number, r: number) => [
    tube(r, r * 1.12, h, [x, h / 2, z], wall, [0, 0, 0], 10),
    cone(r * 1.45, r * 3.2, [x, h + r * 1.55, z], roof, [0, 0, 0], 10),
  ];
  const windows: Vec[] = [[-0.5, 2, 1.05], [0.5, 2, 1.05], [-1.9, 2.7, 0.65], [1.9, 2.3, 0.65], [0, 4.2, 0.1]];
  const group = prop(
    [
      ball(3, [0, -0.35, 0], [1.15, 0.38, 0.75], 0x3c3548, { spots: 0x2a3a3c }),
      box([3.2, 2.4, 1.7], [0, 1.9, 0], wall, [0, 0, 0], { spots: 0x463d58 }),
      ...spire(-1.9, 0, 3.6, 0.55),
      ...spire(1.9, 0, 3.1, 0.6),
      ...spire(0, -0.6, 5, 0.65),
      box([0.8, 1.2, 0.15], [0, 1.4, 0.9], 0x150d14),
      ...windows.map(([x, y, z]) => box([0.2, 0.42, 0.06], [x, y, z - 0.12], 0xff5a5a)),
    ],
    [0, 0, 0],
    -0.2,
  );
  for (const [x, y, z] of windows) group.add(lamp(0xff3a4a, [x, y, z + 0.05], 0.9, 0.7));
  return group;
};

/** Zirkuszelt in Streifen, oben eine zerfetzte Fahne, innen brennt Licht. */
export const bigTop = () => {
  const stripes = 14;
  const red = 0x9c2238;
  const cream = 0xcdbb94;
  const slices = Array.from({ length: stripes }, (_, i) => {
    const a = ((i + 0.5) / stripes) * Math.PI * 2;
    const color = i % 2 ? red : cream;
    const open = Math.cos(a) > 0.95;
    return [
      ...(open ? [] : [box([0.84, 1.3, 0.1], [Math.sin(a) * 1.8, 0.65, Math.cos(a) * 1.8], color, [0, a, 0], { spots: 0x55434f })]),
      ...[0, 1, 2, 3].map((k) => {
        const r = 1.75 - k * 0.5;
        return box([0.9 - k * 0.24, 0.1, 0.66], [Math.sin(a) * (r - 0.17), 1.42 + k * 0.4, Math.cos(a) * (r - 0.17)], color, [0.68, a, 0], { spots: 0x55434f });
      }),
      cone(0.16, 0.34, [Math.sin(a) * 1.9, 1.13, Math.cos(a) * 1.9], i % 2 ? cream : red, [Math.PI, 0, 0], 4),
    ];
  }).flat();
  const group = prop(
    [
      tube(1.7, 1.7, 0.06, [0, 0.03, 0], 0x2a1722, [0, 0, 0], 18),
      cone(1.55, 1.7, [0, 2, 0], 0x5a2433, [0, 0, 0], 14),
      ...slices,
      limb([0, 2.6, 0], [0.05, 3.6, 0], 0.05, WOOD),
      box([0.6, 0.3, 0.04], [0.36, 3.42, 0], 0x7a3fa0, [0, 0.2, -0.12]),
      ...[-1, 1].flatMap((s) => [limb([s * 0.55, 0, 2], [s * 0.55, 1.5, 2], 0.06, WOOD), ball(0.12, [s * 0.55, 1.58, 2], [1, 1, 1], 0xe2b04a)]),
    ],
    [0, 0, 0],
    0,
    1.15,
  );
  group.add(lamp(0xffb347, [0, 0.8, 2.1], 2.4, 0.9));
  for (let i = 0; i < 7; i++) group.add(lamp(i % 2 ? 0xff5a7a : 0xffd45a, [Math.sin(i * 0.42 - 1.26) * 2.2, 1.5, Math.cos(i * 0.42 - 1.26) * 2.2], 0.45, 0.9));
  return group;
};

/** Riesenrad mit schiefen Gondeln, eine fehlt. */
export const ferrisWheel = () => {
  const hub = 2.35;
  const r = 1.75;
  const seats = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + 0.2);
  const group = prop(
    [
      ...[-0.3, 0.3].flatMap((z) => [
        limb([-1, 0, z * 1.6], [0, hub, z], 0.08, IRON),
        limb([1, 0, z * 1.6], [0, hub, z], 0.08, IRON),
        ring(r, 0.05, [0, hub, z], RUST),
        ring(r * 0.55, 0.035, [0, hub, z], IRON),
        ...seats.map((a) => limb([0, hub, z], [Math.cos(a) * r, hub + Math.sin(a) * r, z], 0.03, RUST)),
      ]),
      tube(0.16, 0.16, 0.9, [0, hub, 0], IRON, [Math.PI / 2, 0, 0], 10),
      ...seats.flatMap((a, i) =>
        i === 6
          ? []
          : [
              box([0.46, 0.3, 0.5], [Math.cos(a) * r, hub + Math.sin(a) * r - 0.32, 0], i % 2 ? 0x7a3fa0 : 0x9c2238, [0, 0, Math.sin(i * 2.3) * 0.3]),
              cone(0.36, 0.2, [Math.cos(a) * r, hub + Math.sin(a) * r + 0.04, 0], 0xcdbb94, [0, Math.PI / 4, 0], 4),
            ],
      ),
    ],
    [0, 0, 0],
    0.25,
  );
  for (const a of seats) group.add(lamp(0xffc45a, [Math.cos(a) * r * 0.97, hub + Math.sin(a) * r, 0.4], 0.45, 0.9));
  return group;
};

/** Klinik mit grünem Licht, rotem Kreuz und Blitzableiter auf dem Dach. */
export const clinic = () => {
  const wall = 0x7e8a92;
  const windows: Vec[] = [[-1.05, 0.95, 0.83], [1.05, 0.95, 0.83], [-1.05, 1.85, 0.83], [0, 1.85, 0.83], [1.05, 1.85, 0.83]];
  const group = prop(
    [
      box([3.2, 2.4, 1.6], [0, 1.2, 0], wall, [0, 0, 0], { spots: 0x56636a }),
      box([3.4, 0.18, 1.8], [0, 2.45, 0], 0x5a636c),
      box([1.3, 0.8, 1.2], [-0.7, 2.9, -0.1], wall, [0, 0, 0], { spots: 0x56636a }),
      box([0.85, 1.05, 0.1], [0, 0.52, 0.82], 0x15201c),
      box([1.2, 0.12, 0.6], [0, 1.18, 1.05], 0x5a636c),
      box([0.55, 0.17, 0.06], [-0.7, 2.95, 0.53], 0xb5243a),
      box([0.17, 0.55, 0.06], [-0.7, 2.95, 0.53], 0xb5243a),
      ...windows.flatMap(([x, y, z]) => [box([0.56, 0.48, 0.05], [x, y, z - 0.02], 0x9dff6a), box([0.6, 0.07, 0.08], [x, y + 0.05, z], IRON, [0, 0, x * 0.12])]),
      tube(0.1, 0.14, 1.1, [0.95, 3.05, -0.1], IRON),
      ...[2.95, 3.2, 3.45].map((y) => ring(0.2, 0.045, [0.95, y, -0.1], 0xb0793c, [Math.PI / 2, 0, 0])),
      ball(0.2, [0.95, 3.72, -0.1], [1, 1, 1], 0xc3d2dc),
    ],
    [0, 0, 0],
    0.12,
  );
  group.add(lamp(0x7affd0, [0.95, 3.72, 0.1], 1.7, 0.95), ...windows.map(([x, y, z]) => lamp(0x8bff4a, [x, y, z + 0.1], 0.9, 0.55)));
  return group;
};
