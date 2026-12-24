import {
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  QuadraticBezierCurve3,
  Vector3,
} from 'three';
import { LEVELS, TEASERS, type PlaceId } from '../game/levels';
import { createFigure } from './figure';
import { bonePile, crate, deadTree, fence, fireBarrel, glowSprite, ground, groundGlow, mist, nightScene, prop, ruinWall, tombstone, turnTo } from './scenery';
import { ball, box, cone, limb, ring, seeded, tube, type Vec } from './shapes';
import type { Place, Stage } from './stage';

/** Wo die Kreise auf der Karte liegen, als x und z in der Welt. Neue Orte brauchen hier einen Platz. */
export const SPOTS: Record<PlaceId, [number, number]> = {
  massengrab: [-15.5, 1.6],
  schuetzengraben: [-11.6, -1.4],
  abwasserkanal: [-7.4, 1.2],
  glockenturm: [-3.4, -2.6],
  munitionslager: [1.4, -3.6],
  sperrzone: [6, -2.6],
  rost: [10.4, -3.4],
  schleusen: [-3.2, 4.2],
  klaerwerk: [0.9, 3.5],
  giesserei: [4.2, 1.1],
  morast: [7.6, 4.2],
  schloss: [14.6, 0.6],
};

/** Zustand eines Wegs: gegangen, frei zum Gehen, noch versperrt. */
export type TrailLook = 'walked' | 'open' | 'closed';
const TRAIL: Record<TrailLook, number> = { walked: 0xa6ee3f, open: 0xffe9b8, closed: 0x6d6480 };

const at = (id: PlaceId): Vector3 => new Vector3(SPOTS[id][0], 0, SPOTS[id][1]);

/** Punkte eines Wegs in leichtem Bogen, mit Abstand zu den Kreisen. */
function trailPoints(from: PlaceId, to: PlaceId, bend: number): Vector3[] {
  const [a, b] = [at(from), at(to)];
  const side = new Vector3(a.z - b.z, 0, b.x - a.x).normalize();
  const middle = a.clone().add(b).multiplyScalar(0.5).addScaledVector(side, bend);
  const curve = new QuadraticBezierCurve3(a, middle, b);
  const steps = Math.round(curve.getLength() / 0.52);
  return curve.getSpacedPoints(steps).filter((p) => p.distanceTo(a) > 0.95 && p.distanceTo(b) > 0.95);
}

const dot = new CircleGeometry(0.15, 14).rotateX(-Math.PI / 2);
const dotRim = new CircleGeometry(0.22, 14).rotateX(-Math.PI / 2);
const rimMaterial = new MeshBasicMaterial({ color: 0x0a0a10 });

class Trail {
  readonly object = new Group();
  private readonly color = new MeshBasicMaterial({ toneMapped: false });
  private readonly layers: InstancedMesh[];

  constructor(private readonly points: Vector3[]) {
    this.layers = [new InstancedMesh(dotRim, rimMaterial, points.length), new InstancedMesh(dot, this.color, points.length)];
    const dummy = new Object3D();
    this.layers.forEach((layer, height) => {
      points.forEach((p, i) => {
        dummy.position.copy(p).setY(0.05 + height * 0.02);
        dummy.updateMatrix();
        layer.setMatrixAt(i, dummy.matrix);
      });
      this.object.add(layer);
    });
  }

  look(look: TrailLook): void {
    this.color.color.setHex(TRAIL[look]);
    this.reveal(1);
  }

  /** Zeigt nur den ersten Teil der Punkte, 0 bis 1. */
  reveal(part: number): void {
    for (const layer of this.layers) layer.count = Math.round(this.points.length * part);
  }
}

/** Flaches, leicht welliges Band entlang einer Kurve, für den Giftkanal und sein Ufer. */
function ribbon(points: [number, number][], width: number, height: number, color: number): Mesh {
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
function pool([x, , z]: Vec, r: number, color = 0x4fa32a, core = 0x86dc3c): Group {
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

const lamp = (color: number, [x, y, z]: Vec, size: number, opacity = 0.8) => {
  const glow = glowSprite(color, opacity);
  glow.scale.setScalar(size);
  glow.position.set(x, y, z);
  return glow;
};

// --- Wahrzeichen. Jedes steht hinter seinem Kreis, damit der frei bleibt. ---

const STONE = 0x737a80;
const MOSS = { spots: 0x4b5d3a };
const IRON = 0x3d4248;
const RUST = 0x7a4630;
const WOOD = 0x65472c;

const grave = () =>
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
    [-15.6, 0, -0.7],
  );

/** Sandsäcke in zwei Lagen mit Stacheldraht davor. */
const trench = () =>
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
    [-11.7, 0, -3.6],
    0.1,
  );

/** Betonröhre, aus der die Brühe läuft. */
const pipe = () => {
  const group = prop(
    [
      box([2.7, 1.9, 0.5], [0, 0.95, -0.35], STONE, [0, 0, 0.02], MOSS),
      box([2.9, 0.22, 0.7], [0, 1.95, -0.35], 0x8a9094, [0, 0, 0.02]),
      tube(0.78, 0.78, 0.7, [0, 0.8, 0.1], 0x5c6468, [Math.PI / 2, 0, 0], 20),
      tube(0.62, 0.62, 0.74, [0, 0.8, 0.12], 0x0c1210, [Math.PI / 2, 0, 0], 20),
      ...[-0.3, 0, 0.3].map((x) => tube(0.035, 0.035, 1.2, [x, 0.8, 0.5], RUST, [0, 0, x * 0.3], 5)),
    ],
    [-10.2, 0, 3.7],
    0.55,
  );
  group.add(lamp(0x8bff4a, [0, 0.7, 0.6], 1.9, 0.6));
  return group;
};

const belfry = () => {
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
    [-3.7, 0, -4.9],
    0.15,
  );
  group.add(lamp(0xffb347, [0, 3.7, 0.3], 1.5), lamp(0xffb347, [0, 2.1, 0.75], 0.8));
  return group;
};

/** Bunker mit Granaten davor. */
const depot = () => {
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
    [1.4, 0, -5.9],
    -0.05,
  );
  group.add(lamp(0xff7a3a, [-0.5, 0.7, 1], 1.5, 0.7));
  return group;
};

/** Wachturm mit Schlagbaum. */
const checkpoint = () => {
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
    [5.1, 0, -4.7],
  );
  group.add(lamp(0xffe08a, [0.1, 2.95, 0.6], 1.6));
  return group;
};

const fortress = () => {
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
    [10.5, 0, -6],
    -0.08,
  );
  group.add(lamp(0xff6a2a, [0, 0.7, 1.1], 2, 0.8), lamp(0xff6a2a, [-2, 1.9, 0.9], 0.9), lamp(0xff6a2a, [2, 1.9, 0.9], 0.9));
  return group;
};

/** Wehr mit Zahnrad über dem Kanal. */
const sluice = () =>
  prop(
    [
      ...[-1.15, 1.15].map((x) => box([0.55, 2, 0.7], [x, 1, 0], STONE, [0, 0, x * 0.02], MOSS)),
      box([3.1, 0.26, 0.85], [0, 2.05, 0], 0x8a9094),
      box([1.75, 1.05, 0.14], [0, 1.05, 0.1], RUST, [0, 0, 0.02], { spots: IRON }),
      ring(0.42, 0.075, [0, 2.65, 0.1], IRON),
      ...[0, 1, 2].map((i) => box([0.8, 0.07, 0.07], [0, 2.65, 0.1], IRON, [0, 0, i * 1.05])),
    ],
    [-6.6, 0, 5.7],
    0.2,
    0.8,
  );

const basins = () => {
  const group = new Group();
  for (const [x, z, r] of [[-0.4, 1.3, 0.95], [1.5, 0.6, 0.65]]) {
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
const swampHut = () => {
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
    [12.6, 0, 5.2],
    -0.35,
    1.15,
  );
  group.add(lamp(0xa6ff5a, [0.4, 1.75, 0.8], 1.5));
  return group;
};

const foundry = () => {
  const group = prop(
    [
      box([2, 1.2, 1.3], [0, 0.6, 0], 0x6b4238, [0, 0, 0], { spots: 0x43302e }),
      ...[-0.6, 0.1].map((x) => box([0.75, 0.12, 1.4], [x, 1.35, 0], IRON, [0, 0, 0.5])),
      tube(0.26, 0.38, 2.9, [0.75, 1.75, -0.2], 0x7a4a3c, [0, 0, -0.03], 12),
      ring(0.29, 0.06, [0.79, 3.15, -0.2], IRON, [Math.PI / 2, 0, 0]),
      box([0.75, 0.6, 0.1], [-0.35, 0.4, 0.65], 0xff9a3a),
    ],
    [6.9, 0, 1.2],
    -0.25,
    0.8,
  );
  group.add(lamp(0xff7a2a, [-0.35, 0.45, 0.9], 2, 0.9), lamp(0xff7a2a, [0.79, 3.3, -0.2], 1.3, 0.9));
  return group;
};

const castle = () => {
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
    [15.4, 0, -3],
    -0.2,
  );
  for (const [x, y, z] of windows) group.add(lamp(0xff3a4a, [x, y, z + 0.05], 0.9, 0.7));
  return group;
};

/** Kahle Bäume überall dort, wo kein Weg und kein Wahrzeichen ist. */
function forest(keepFree: Vector3[]): Group {
  const random = seeded(77);
  const group = new Group();
  const trunks: Vector3[] = [];
  for (let tries = 0; tries < 900 && trunks.length < 34; tries++) {
    const p = new Vector3((random() - 0.5) * 50, 0, -9.5 + random() * 18.5);
    // Die Kamera schaut schräg: Ein Baum verdeckt auch, was ein Stück hinter ihm liegt.
    const covers = (k: Vector3) => Math.hypot(k.x - p.x, k.z - Math.min(p.z, Math.max(p.z - 2.6, k.z))) < 1.7;
    if (keepFree.some(covers) || trunks.some((k) => k.distanceTo(p) < 1.7)) continue;
    trunks.push(p);
    group.add(deadTree([p.x, 0, p.z], tries + 1, 0.75 + random() * 0.6));
  }
  return group;
}

const VIEW = 13.6;
/** Handy im Querformat. */
const isLow = () => window.innerHeight < 480;

export class StoryMap implements Place {
  readonly scene = nightScene(19);
  /** Wandert beim Ziehen nach links und rechts. */
  readonly target = new Vector3(0, 0, -0.5);
  readonly direction = new Vector3(0, 1.3, 1);
  readonly width = 13;
  private readonly trails = new Map<string, Trail>();
  private readonly hero = createFigure('held');
  private heroGoal = new Vector3();
  private readonly fires = [fireBarrel([-9.4, 0, -3.2]), fireBarrel([8.2, 0, -4.4])];
  private readonly fog = mist(12, 46, 16, 9);
  private readonly bubbles: { drop: ReturnType<typeof glowSprite>; phase: number; at: Vec }[] = [];

  constructor(private readonly stage: Stage) {
    const { scene } = this;
    const canal: [number, number][] = [[-9.9, 4.3], [-7.6, 5.5], [-4.2, 6.1], [-0.6, 6.3], [3, 5.8], [5.8, 6.4], [9.4, 6.1]];
    const occupied = [...Object.values(SPOTS).map(([x, z]) => new Vector3(x, 0, z)), ...canal.map(([x, z]) => new Vector3(x, 0, z))];
    [...LEVELS, ...TEASERS].forEach((place, i) => {
      for (const before of place.after) {
        const points = trailPoints(before, place.id, i % 2 ? 0.8 : -0.8);
        const trail = new Trail(points);
        this.trails.set(`${before}>${place.id}`, trail);
        occupied.push(...points);
        scene.add(trail.object);
      }
    });
    const landmarks = [grave(), trench(), pipe(), belfry(), depot(), checkpoint(), fortress(), sluice(), swampHut(), foundry(), castle()];
    for (const { position } of landmarks) {
      occupied.push(position.clone(), position.clone().add(new Vector3(1.8, 0, 0)), position.clone().add(new Vector3(-1.8, 0, 0)));
    }
    occupied.push(new Vector3(0.4, 0, 1));

    const near = (x: number, z: number) => Math.min(...occupied.map((p) => Math.hypot(p.x - x, p.z - z)));
    scene.add(
      ground({
        seed: 21,
        size: 64,
        dirt: ['#544b60', '#64596c', '#453d52', '#6c6070'],
        grass: ['#2c4450', '#36565a', '#263848', '#41604f', '#3d3a5c'],
        growth: (x, z) => near(x, z) / 2.6,
      }),
      ribbon(canal, 0.82, 0.01, 0x15131c),
      ribbon(canal, 0.62, 0.02, 0x4fa32a),
      ribbon(canal, 0.26, 0.03, 0x86dc3c),
      pool([9.4, 0, 6.2], 1.7),
      ...landmarks,
      basins(),
      forest(occupied),
      // Stimmung je Revier: Gift unten, Glut oben, Blut am Schloss
      ...([[-1, 5.6, 0x4fdc2a, 9], [9, 5.6, 0x4fdc2a, 9], [2, -4.4, 0xff7a2a, 9], [10, -4.6, 0xff5a2a, 9], [15, -1, 0xc02a5a, 11], [-15, 1, 0x7a5aff, 9]] as const).map(
        ([x, z, color, size]) => {
          const tint = groundGlow(color, size, 0.22);
          tint.position.set(x, 0.05, z);
          return tint;
        },
      ),
      tombstone([-17.6, 0, 0], 0.3, 1),
      tombstone([-18, 0, 2.2], 0.2, 0),
      tombstone([-13.4, 0, 1.6], -0.2, 2),
      tombstone([-17.2, 0, 3.8], 0.3, 1),
      tombstone([-14, 0, 3.9], -0.1, 3),
      fence(3.2, [-15.6, 0, -2.6], 0.05),
      fence(2.6, [7.9, 0, -5.4], 0.1),
      ruinWall(3, [-7.6, 0, -4.8], 0.1, 5),
      crate([3.6, 0, -5.2], 0.4, 0.8),
      crate([4, 0, -4.5], 1, 0.55),
      bonePile([-9.7, 0, -0.6]),
      bonePile([12.6, 0, 1.6]),
      this.fog.object,
      this.hero.root,
      ...this.fires.map((fire) => fire.object),
    );
    for (const [x, y, z, color] of [[-9.2, 1, 4.8, 0x86f046], [9.6, 1.2, 5.6, 0x86f046], [15.2, 1.6, -0.6, 0xff4a6a]]) {
      const light = new PointLight(color, 16, 7, 1.6);
      light.position.set(x, y, z);
      scene.add(light);
    }
    for (let i = 0; i < 9; i++) {
      const drop = glowSprite(0xb6ff5a, 0);
      const spot: Vec = i < 6 ? [8.2 + (i % 3) * 1.1, 0, 5.7 + (i % 2) * 0.8] : [-4 + (i - 6) * 3, 0, 6.1];
      this.bubbles.push({ drop, phase: i * 0.37, at: spot });
      scene.add(drop);
    }
    this.hero.root.scale.setScalar(0.95);
  }

  /** Auf niedrigen Bildschirmen näher dran, sonst rücken die Kreise zu dicht zusammen. */
  get height(): number {
    return isLow() ? VIEW * 0.88 : VIEW;
  }

  /** Stellt die Karte so, dass x in der Mitte liegt, ohne über ihren Rand hinaus. */
  center(x: number): void {
    const { innerWidth: w, innerHeight: h } = window;
    const half = Math.max(this.width / 2, (this.height / 2) * (w / h));
    const edge = Math.max(0, 19 - half);
    this.target.x = Math.min(edge, Math.max(-edge, x));
    this.target.z = isLow() ? 0.5 : -0.5;
    this.stage.setInsets(0, 0);
  }

  /** Wie viele Weltmaße ein Pixel breit ist, für das Ziehen mit Maus oder Finger. */
  get unitsPerPixel(): number {
    return Math.max(this.height / window.innerHeight, this.width / window.innerWidth);
  }

  look(from: PlaceId, to: PlaceId, look: TrailLook): void {
    this.trails.get(`${from}>${to}`)?.look(look);
  }

  /** Lässt die Punkte eines frisch geöffneten Wegs nacheinander erscheinen. */
  reveal(from: PlaceId, to: PlaceId): void {
    const trail = this.trails.get(`${from}>${to}`);
    if (!trail) return;
    trail.reveal(0);
    void this.stage.wait(500).then(() => this.stage.tween(1100, (t) => trail.reveal(t)));
  }

  /** Deine Figur steht neben dem Kreis, an dem du gerade bist. */
  placeHero(id: PlaceId, walk: boolean): void {
    this.heroGoal = at(id).add(new Vector3(-1.05, 0, 0.35));
    if (!walk) this.hero.root.position.copy(this.heroGoal);
  }

  update(dt: number, time: number): void {
    const { root } = this.hero;
    const way = this.heroGoal.clone().sub(root.position);
    const far = way.length();
    if (far > 0.05) {
      root.position.addScaledVector(way.normalize(), Math.min(far, dt * 5));
      turnTo(root, Math.atan2(way.x, way.z), dt);
    } else turnTo(root, 0.4, dt);
    this.hero.walking += ((far > 0.05 ? 1 : 0) - this.hero.walking) * Math.min(1, dt * 8);
    this.hero.update(dt, time);
    for (const fire of this.fires) fire.update(time);
    this.fog.update(dt);
    for (const { drop, phase, at: spot } of this.bubbles) {
      const t = (time * 0.45 + phase) % 1;
      drop.position.set(spot[0], 0.1 + t * 0.9, spot[2]);
      drop.scale.setScalar(0.25 + t * 0.35);
      drop.material.opacity = Math.sin(t * Math.PI) * 0.75;
    }
  }
}
