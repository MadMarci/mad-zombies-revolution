import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  type BufferGeometry,
} from 'three';
import { ball, box, canvasTexture, cone, glowTexture, limb, paintMaterial, seeded, solid, tube, type Vec } from './shapes';

/** PLATZHALTER-KULISSEN: Boden, Licht und Requisiten für Basis und Schlachtfeld. */

const material = paintMaterial();
export const prop = (shapes: BufferGeometry[], at: Vec, turn = 0, scale = 1): Group => {
  const group = solid(shapes, material, 0.03);
  group.position.set(...at);
  group.rotation.y = turn;
  group.scale.setScalar(scale);
  return group;
};

/** Nachtstimmung: kaltes Mondlicht mit Schatten, weiches Umgebungslicht. */
export function nightScene(size: number): Scene {
  const scene = new Scene();
  scene.background = new Color(0x0d1020);
  scene.fog = new Fog(0x141a30, size * 2.2, size * 4.4);
  scene.add(new HemisphereLight(0x9ab0e0, 0x3a2c48, 1.6));
  const moon = new DirectionalLight(0xcfe2ff, 2.7);
  moon.position.set(-size * 0.7, size * 1.1, size * 0.45);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.03;
  Object.assign(moon.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: size * 4 });
  scene.add(moon);
  return scene;
}

interface GroundOptions {
  seed: number;
  size: number;
  dirt: string[];
  grass: string[];
  /** Wo gewachsen ist (1) und wo blanke Erde liegt (0), in Weltkoordinaten. */
  growth: (x: number, z: number) => number;
  /** Eigene Farben je Gegend, sonst gelten `dirt` und `grass` überall. */
  zone?: (x: number, z: number) => { dirt: string[]; grass: string[] };
  /** Kantenlänge der Textur in Pixeln, für große Böden höher. */
  pixels?: number;
  /** Malt zuletzt über den Boden, z. B. Wege. Zeichnet in Weltkoordinaten. */
  paint?: (c: CanvasRenderingContext2D) => void;
}

/** Gemalter Boden aus vielen Pinselflecken, dazu Risse, Gras und Steine. */
export function ground({ seed, size, dirt, grass, growth, zone, pixels: px = 1536, paint }: GroundOptions): Group {
  const random = seeded(seed);
  const fine = px / 1536;
  const world = (v: number) => (v / px - 0.5) * size;
  const texture = canvasTexture(px, px, (c) => {
    c.fillStyle = dirt[0];
    c.fillRect(0, 0, px, px);
    for (let i = 0; i < 9000; i++) {
      const x = random() * px;
      const y = random() * px;
      const grown = growth(world(x), world(y)) + (random() - 0.5) * 0.35 > 0.5;
      const area = zone?.(world(x), world(y)) ?? { dirt, grass };
      const colors = grown ? area.grass : area.dirt;
      c.globalAlpha = 0.1 + random() * 0.24;
      c.fillStyle = colors[Math.floor(random() * colors.length)];
      c.beginPath();
      c.ellipse(x, y, (6 + random() * 38) * fine, (4 + random() * 18) * fine, random() * 3, 0, 7);
      c.fill();
    }
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      let x = random() * px;
      let y = random() * px;
      if (growth(world(x), world(y)) > 0.5) continue;
      let angle = random() * 6;
      for (let j = 0; j < 7; j++) {
        const nx = x + Math.cos(angle) * 16;
        const ny = y + Math.sin(angle) * 16;
        for (const [color, shift] of [['#00000077', 0], ['#ffffff16', 2]] as const) {
          c.globalAlpha = 1;
          c.strokeStyle = color;
          c.lineWidth = 3.2 - j * 0.4;
          c.beginPath();
          c.moveTo(x + shift, y + shift);
          c.lineTo(nx + shift, ny + shift);
          c.stroke();
        }
        [x, y] = [nx, ny];
        angle += (random() - 0.5) * 1.5;
      }
    }
    if (!paint) return;
    c.globalAlpha = 1;
    c.setTransform(px / size, 0, 0, px / size, px / 2, px / 2);
    paint(c);
  });
  const group = new Group();
  const plane = new Mesh(new PlaneGeometry(size, size), new MeshStandardMaterial({ map: texture, roughness: 1 }));
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  group.add(plane);

  const dummy = new Object3D();
  const scatter = (mesh: InstancedMesh, wantsGrass: boolean, scale: () => Vec) => {
    for (let i = 0; i < mesh.count; i++) {
      let x = 0;
      let z = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = (random() - 0.5) * size * 0.7;
        z = (random() - 0.5) * size * 0.6;
        if (growth(x, z) > 0.6 === wantsGrass) break;
      }
      dummy.position.set(x, 0, z);
      dummy.rotation.set((random() - 0.5) * 0.5, random() * 6, (random() - 0.5) * 0.5);
      dummy.scale.set(...scale());
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new Color(wantsGrass ? grass[i % grass.length] : '#6d6a5e').multiplyScalar(0.8 + random() * 0.7));
    }
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const flat = new MeshStandardMaterial({ roughness: 1, flatShading: true });
  scatter(new InstancedMesh(new ConeGeometry(0.09, 0.4, 4), flat, 900), true, () => [1, 0.5 + random() * 0.9, 1]);
  const stones = new InstancedMesh(new DodecahedronGeometry(0.11), flat, 90);
  stones.castShadow = true;
  scatter(stones, false, () => [0.4 + random(), 0.3 + random() * 0.6, 0.4 + random()]);
  return group;
}

export const tombstone = (at: Vec, turn: number, variant: number) => prop(tombstoneShapes(variant), at, turn);

export function tombstoneShapes(variant: number): BufferGeometry[] {
  const stone = 0x6f7a7c;
  const shapes =
    variant % 3 === 0
      ? [box([0.16, 1.05, 0.14], [0, 0.55, 0], stone, [0, 0, 0.06]), box([0.62, 0.16, 0.14], [0, 0.75, 0], stone, [0, 0, 0.06])]
      : [
          box([0.62, 0.62, 0.17], [0, 0.35, 0], stone, [0.08, 0, 0.04], { spots: 0x4d5a4a }),
          tube(0.31, 0.31, 0.17, [0.0, 0.66, 0.02], stone, [Math.PI / 2 + 0.08, 0, 0], 16),
          box([0.36, 0.05, 0.03], [0, 0.55, 0.13], 0x343b3d, [0.08, 0, 0]),
          box([0.26, 0.05, 0.03], [0, 0.42, 0.12], 0x343b3d, [0.08, 0, 0]),
        ];
  shapes.push(ball(0.42, [0, 0, 0.1], [1.1, 0.28, 0.9], 0x3b3527));
  return shapes;
}

/** Kahler Baum mit krummen Ästen. */
export const deadTree = (at: Vec, seed: number, scale = 1): Group => prop(treeShapes(seed), at, 0, scale);

export function treeShapes(seed: number): BufferGeometry[] {
  const random = seeded(seed);
  const shapes: BufferGeometry[] = [];
  const grow = (from: Vec, dir: Vec, length: number, r: number, depth: number) => {
    const to: Vec = [from[0] + dir[0] * length, from[1] + dir[1] * length, from[2] + dir[2] * length];
    shapes.push(limb(from, to, r, 0x3a3336, { spots: 0x57504e }));
    if (depth === 0) return;
    const branches = depth === 3 ? 3 : 2;
    for (let i = 0; i < branches; i++) {
      const d: Vec = [dir[0] + (random() - 0.5) * 1.7, dir[1] * 0.75 + random() * 0.3, dir[2] + (random() - 0.5) * 1.3];
      const n = Math.hypot(...d);
      grow(to, [d[0] / n, d[1] / n, d[2] / n], length * 0.68, r * 0.6, depth - 1);
    }
  };
  grow([0, 0, 0], [0.12, 0.98, 0], 1.3, 0.17, 3);
  for (let i = 0; i < 4; i++) shapes.push(limb([0, 0.2, 0], [Math.cos(i * 1.6) * 0.5, 0, Math.sin(i * 1.6) * 0.5], 0.08, 0x3a3336));
  return shapes;
}

export function ruinWall(length: number, at: Vec, turn: number, seed: number): Group {
  const random = seeded(seed);
  const shapes: BufferGeometry[] = [];
  for (let x = -length / 2; x < length / 2; x += 0.62) {
    const rows = 2 + Math.floor(random() * 3.4);
    for (let y = 0; y < rows; y++) {
      shapes.push(
        box([0.6, 0.36, 0.5], [x + 0.3 + (y % 2) * 0.14, 0.19 + y * 0.37, (random() - 0.5) * 0.08], random() < 0.3 ? 0x4f6a70 : 0x6b8a8c, [0, (random() - 0.5) * 0.12, (random() - 0.5) * 0.07], { spots: 0x44566a }),
      );
    }
  }
  return prop(shapes, at, turn);
}

export const fence = (length: number, at: Vec, turn: number): Group => prop(fenceShapes(length), at, turn);

export function fenceShapes(length: number): BufferGeometry[] {
  const iron = 0x33373c;
  const shapes: BufferGeometry[] = [
    box([length, 0.06, 0.06], [0, 0.35, 0], iron),
    box([length, 0.06, 0.06], [0, 0.95, 0], iron),
  ];
  for (let x = -length / 2; x <= length / 2 + 0.01; x += 0.34) {
    shapes.push(tube(0.03, 0.03, 1.15, [x, 0.57, 0], iron, [0, 0, 0], 5), cone(0.06, 0.18, [x, 1.22, 0], iron, [0, 0, 0], 4));
  }
  return shapes;
}

export const crate = (at: Vec, turn: number, scale = 1) =>
  prop(
    [
      box([0.8, 0.8, 0.8], [0, 0.4, 0], 0x7a5532, [0, 0, 0], { spots: 0x55391f }),
      ...[-0.37, 0.37].flatMap((v) => [
        box([0.86, 0.12, 0.86], [0, 0.4 + v, 0], 0x5c3f24),
        box([0.12, 0.8, 0.86], [v, 0.4, 0], 0x5c3f24),
      ]),
    ],
    at,
    turn,
    scale,
  );

export const bonePile = (at: Vec) =>
  prop(
    [
      ball(0.17, [0, 0.14, 0], [1, 0.95, 1.1], 0xcfc29c),
      ball(0.05, [0.06, 0.15, 0.16], [1, 1, 0.6], 0x120c0e),
      ball(0.05, [-0.06, 0.15, 0.16], [1, 1, 0.6], 0x120c0e),
      limb([-0.4, 0.05, 0.1], [0.05, 0.06, 0.32], 0.04, 0xbfb28c),
      limb([0.15, 0.05, 0.3], [0.45, 0.05, -0.05], 0.04, 0xcfc29c),
    ],
    at,
  );

/** Feuertonne mit flackerndem Licht. */
export function fireBarrel(at: Vec, color = 0xff8a3a): { object: Group; update: (time: number) => void } {
  const object = prop(
    [
      tube(0.3, 0.27, 0.8, [0, 0.4, 0], 0x6e3f28, [0, 0, 0], 16),
      tube(0.32, 0.32, 0.06, [0, 0.25, 0], 0x4e2c1d, [0, 0, 0], 16),
      tube(0.32, 0.32, 0.06, [0, 0.6, 0], 0x4e2c1d, [0, 0, 0], 16),
    ],
    at,
  );
  const light = new PointLight(color, 9, 6.5, 1.8);
  light.position.y = 1.35;
  const flames = [0, 1, 2].map(() => {
    const flame = glowSprite(color, 1);
    object.add(flame);
    return flame;
  });
  object.add(light);
  return {
    object,
    update(time) {
      const f = Math.sin(time * 9 + at[0]) * 0.5 + Math.sin(time * 17.3) * 0.3;
      light.intensity = 9 + f * 2.2;
      flames.forEach((flame, i) => {
        const p = (time * 1.4 + i / 3) % 1;
        flame.position.set(Math.sin(time * 5 + i * 2) * 0.07, 0.85 + p * 0.6, 0);
        flame.scale.setScalar(0.8 * (1 - p) + 0.12);
        flame.material.opacity = 1 - p;
      });
    },
  };
}

export const glowSprite = (color: number, opacity: number) =>
  new Sprite(
    new SpriteMaterial({ map: glowTexture(), color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false }),
  );

/** Flacher Lichtfleck auf dem Boden, z. B. Giftpfütze oder Auswahlkreis. */
export function groundGlow(color: number, size: number, opacity: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ map: glowTexture(), color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

/** Ziehende Nebelschwaden dicht über dem Boden. */
export function mist(count: number, width: number, depth: number, seed: number) {
  const random = seeded(seed);
  const object = new Group();
  const clouds = Array.from({ length: count }, () => {
    const cloud = glowSprite(0x7a90c0, 0.07);
    cloud.scale.set(6 + random() * 4, 2 + random(), 1);
    cloud.position.set((random() - 0.5) * width, 0.7, (random() - 0.5) * depth);
    object.add(cloud);
    return { cloud, speed: 0.15 + random() * 0.25 };
  });
  return {
    object,
    update(dt: number) {
      for (const { cloud, speed } of clouds) {
        cloud.position.x += speed * dt;
        if (cloud.position.x > width / 2) cloud.position.x = -width / 2;
      }
    },
  };
}

/** Dreht ein Objekt weich auf eine Blickrichtung zu, immer auf dem kürzeren Weg. */
export function turnTo(object: Object3D, angle: number, dt: number): void {
  const turn = angle - object.rotation.y;
  object.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
}
