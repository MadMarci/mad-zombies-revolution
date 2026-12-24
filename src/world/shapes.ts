import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  Euler,
  Group,
  Matrix4,
  Mesh,
  type Object3D,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  Quaternion,
  RedFormat,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Baukasten für Figuren und Kulissen: knubbelige, handbemalt wirkende Formen. */

export type Vec = [number, number, number];

export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Weiches Rauschen von -1 bis 1, reicht für Beulen und Farbflecken. */
const noise = (x: number, y: number, z: number) =>
  (Math.sin(x * 1.7 + y * 2.3 + 1.3) + Math.sin(y * 2.9 - z * 1.9 + 0.7) + Math.sin(z * 2.6 + x * 3.1)) / 3;

interface Paint {
  /** Zweite Farbe für Flecken. */
  spots?: number;
  /** Beulen in Welteinheiten. */
  bumps?: number;
}

/** Bemalt und verbeult eine Form: unten dunkler, oben heller, mit Farbflecken. */
function finish(geometry: BufferGeometry, color: number, matrix: Matrix4, paint: Paint): BufferGeometry {
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(matrix);
  if (paint.bumps) {
    geometry.deleteAttribute('normal');
    geometry = mergeVertices(geometry, 1e-4);
    geometry.computeVertexNormals();
    const p = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      const d = noise(p.getX(i) * 5, p.getY(i) * 5, p.getZ(i) * 5) * paint.bumps;
      p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
    }
    geometry.computeVertexNormals();
  }
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const p = geometry.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const base = new Color(color);
  const spots = new Color(paint.spots ?? color);
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const up = (y - min.y) / Math.max(0.001, max.y - min.y);
    const spot = Math.min(1, Math.max(0, noise(x * 7 + 3, y * 7, z * 7) * 3 - 0.6));
    c.copy(base).lerp(spots, spot).multiplyScalar((0.5 + 0.6 * up) * (1 + 0.14 * noise(x * 19, y * 19, z * 19)));
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

const place = (at: Vec, turn: Vec = [0, 0, 0], scale: Vec = [1, 1, 1]) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    new Vector3(...scale),
  );

export const ball = (r: number, at: Vec, scale: Vec, color: number, paint: Paint = {}) =>
  finish(new SphereGeometry(r, 16, 11), color, place(at, [0, 0, 0], scale), { bumps: r * 0.07, ...paint });

export const box = (size: Vec, at: Vec, color: number, turn: Vec = [0, 0, 0], paint: Paint = {}) =>
  finish(new BoxGeometry(...size), color, place(at, turn), paint);

export const cone = (r: number, h: number, at: Vec, color: number, turn: Vec = [0, 0, 0], sides = 8) =>
  finish(new ConeGeometry(r, h, sides), color, place(at, turn), {});

export const tube = (r1: number, r2: number, h: number, at: Vec, color: number, turn: Vec = [0, 0, 0], sides = 12) =>
  finish(new CylinderGeometry(r1, r2, h, sides), color, place(at, turn), {});

export const ring = (r: number, thick: number, at: Vec, color: number, turn: Vec = [0, 0, 0]) =>
  finish(new TorusGeometry(r, thick, 6, 20), color, place(at, turn), {});

/** Runder Stab zwischen zwei Punkten, für Arme, Beine, Äste und Stiele. */
export function limb(from: Vec, to: Vec, r: number, color: number, paint: Paint = {}): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const matrix = new Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    new Vector3(1, 1, 1),
  );
  return finish(new CapsuleGeometry(r, a.distanceTo(b), 4, 10), color, matrix, { bumps: r * 0.12, ...paint });
}

const outlineMaterial = new MeshBasicMaterial({ color: 0x07080a, side: BackSide });
const litOutlineMaterial = new MeshBasicMaterial({ color: 0xa6ee3f, side: BackSide, fog: false });
// Dicker als die Tuschelinie, damit man es sofort sieht.
litOutlineMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.06;');
};

/** Lässt die Außenlinien aufleuchten, z. B. unter dem Mauszeiger. */
export function lightOutline(object: Object3D, lit: boolean): void {
  object.traverse((part) => {
    if (part instanceof Mesh && (part.material === outlineMaterial || part.material === litOutlineMaterial)) {
      part.material = lit ? litOutlineMaterial : outlineMaterial;
    }
  });
}

/** Fügt Formen zu einem Netz mit dunkler Außenlinie zusammen. Wenige Netze halten das Spiel schnell. */
export function solid(shapes: BufferGeometry[], material: MeshToonMaterial, outline = 0.03): Group {
  const merged = mergeGeometries(shapes)!;
  const group = new Group();
  const mesh = new Mesh(merged, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  if (outline) {
    let hull = new BufferGeometry();
    hull.setAttribute('position', merged.getAttribute('position').clone());
    hull.setIndex(merged.getIndex()!.clone());
    hull = mergeVertices(hull, 1e-4);
    hull.computeVertexNormals();
    const p = hull.getAttribute('position');
    const n = hull.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) + n.getX(i) * outline, p.getY(i) + n.getY(i) * outline, p.getZ(i) + n.getZ(i) * outline);
    }
    group.add(new Mesh(hull, outlineMaterial));
  }
  return group;
}

/** Licht in wenigen harten Stufen: der Look eines getuschten Comics. */
const inkSteps = new DataTexture(new Uint8Array([70, 125, 190, 255]), 4, 1, RedFormat);
inkSteps.minFilter = inkSteps.magFilter = NearestFilter;
inkSteps.needsUpdate = true;

export const inkedMaterial = () => new MeshToonMaterial({ gradientMap: inkSteps });

export function paintMaterial(): MeshToonMaterial {
  const material = inkedMaterial();
  material.vertexColors = true;
  return material;
}

export function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

let glow: CanvasTexture | undefined;
/** Weicher runder Lichtfleck, wird überall mitbenutzt. */
export const glowTexture = () =>
  (glow ??= canvasTexture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#ffffff88');
    g.addColorStop(1, '#fff0');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }));
