import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { Decor } from './decor';
import { treeShapes } from './scenery';
import { seeded, type Vec } from './shapes';

/** Bodenfarben der Gegenden. */
export interface Zone {
  dirt: string[];
  grass: string[];
}

export const ZONES: Record<'graves' | 'town' | 'army' | 'swamp' | 'fair' | 'castle' | 'clinic', Zone> = {
  graves: { dirt: ['#4a4a5c', '#565466', '#3e4052'], grass: ['#2d4a4c', '#37595a', '#284048', '#43664f'] },
  town: { dirt: ['#565068', '#625a74', '#484259'], grass: ['#3b4058', '#464a62', '#343850'] },
  army: { dirt: ['#62524e', '#6e5b50', '#524547', '#75614f'], grass: ['#4d4a48', '#575146', '#443f45'] },
  swamp: { dirt: ['#3f4c4c', '#4a5a50', '#36424a'], grass: ['#28483f', '#335c46', '#223c3f', '#3f6e45'] },
  fair: { dirt: ['#5e4a52', '#6c5558', '#523f4c'], grass: ['#4a4152', '#574a55', '#3d374a'] },
  castle: { dirt: ['#5a4060', '#684669', '#4b3654'], grass: ['#43304f', '#4f3558', '#392a48'] },
  clinic: { dirt: ['#46585e', '#526668', '#3d4e58'], grass: ['#2f4a50', '#3a5a58', '#2a4048'] },
};

/** Malt unter die Punkte gepflasterte Wege, dazu Fahrspuren (x, z, Bogen). */
export function paintRoads(
  c: CanvasRenderingContext2D,
  roads: Vector3[][],
  { tracks = [] }: { tracks?: [number, number, number][] } = {},
): void {
  const random = seeded(31);
  const line = (points: Vector3[], width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z)));
    c.stroke();
  };
  c.lineCap = c.lineJoin = 'round';
  c.globalAlpha = 0.75;
  for (const road of roads) line(road, 1.75, '#17131f');
  c.globalAlpha = 1;
  for (const road of roads) line(road, 1.5, '#393347');
  const tones = ['#665d78', '#716680', '#594f6b', '#7b7088'];
  const stone = (x: number, z: number, r: number) => {
    c.fillStyle = tones[Math.floor(random() * tones.length)];
    c.beginPath();
    c.ellipse(x, z, r * (0.95 + random() * 0.3), r * (0.75 + random() * 0.2), random() * 0.6 - 0.3, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff18';
    c.beginPath();
    c.ellipse(x - r * 0.2, z - r * 0.25, r * 0.5, r * 0.25, 0, 0, 7);
    c.fill();
  };
  // Pflaster in Reihen quer zum Weg, einzelne Steine fehlen.
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const p = road[i];
      const along = p.clone().sub(road[i - 1]).normalize();
      for (let k = -2; k <= 2; k++) {
        if (random() < 0.12) continue;
        const off = k * 0.29 + (i % 2 ? 0.07 : -0.07);
        stone(p.x - along.z * off, p.z + along.x * off, 0.135);
      }
    }
  }
  c.globalAlpha = 0.4;
  for (const [x, z, bend] of tracks) {
    for (const side of [-0.22, 0.22]) {
      c.setLineDash([0.12, 0.08]);
      c.strokeStyle = '#1d1620';
      c.lineWidth = 0.17;
      c.beginPath();
      c.moveTo(x - 2, z + side + bend);
      c.quadraticCurveTo(x, z + side - bend, x + 2, z + side + bend * 0.4);
      c.stroke();
    }
  }
  c.setLineDash([]);
  c.globalAlpha = 1;
}

/** Kahle Bäume als Rahmen: hinten ein dichter Waldrand, vorne nur an den Ecken. */
export function forest(keepFree: Vector3[]): Group {
  const random = seeded(77);
  const decor = new Decor();
  const trunks: Vector3[] = [];
  for (let tries = 0; tries < 1500 && trunks.length < 26; tries++) {
    const back = trunks.length < 19;
    const p = back ? new Vector3(-26 + random() * 52, 0, -11 + random() * 3.6) : new Vector3((random() < 0.5 ? -1 : 1) * (21 + random() * 4), 0, -6 + random() * 14);
    // Die Kamera schaut schräg: Ein Baum verdeckt auch, was ein Stück hinter ihm liegt.
    const covers = (k: Vector3) => Math.hypot(k.x - p.x, k.z - Math.min(p.z, Math.max(p.z - 2.6, k.z))) < 1.5;
    if (keepFree.some(covers) || trunks.some((k) => k.distanceTo(p) < 1.6)) continue;
    trunks.push(p);
    decor.add(treeShapes(tries + 1), [p.x, 0, p.z], random() * 6, 0.85 + random() * 0.6);
  }
  return decor.build();
}

/** Fledermäuse kreisen um einen Punkt. */
export function bats(center: Vec, count: number, radius: number, seed: number) {
  const random = seeded(seed);
  const object = new Group();
  const wing = new BufferGeometry();
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.12, 0.3, 0, -0.2, 0.62, 0, 0.02, 0, 0, 0.1, 0.24, 0, 0.06, 0.42, 0, 0.17], 3));
  wing.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
  const material = new MeshBasicMaterial({ color: 0x171223, side: DoubleSide });
  const flock = Array.from({ length: count }, (_, i) => {
    const bat = new Group();
    const wings = [1, -1].map((side) => {
      const half = new Mesh(wing, material);
      half.scale.x = side;
      bat.add(half);
      return half;
    });
    bat.scale.setScalar(0.8 + random() * 0.4);
    object.add(bat);
    return { bat, wings, angle: (i / count) * Math.PI * 2 + random(), r: radius * (0.6 + random() * 0.6), speed: 0.35 + random() * 0.3, lift: random() * 1.2, beat: 11 + random() * 5 };
  });
  return {
    object,
    update(time: number) {
      for (const { bat, wings, angle, r, speed, lift, beat } of flock) {
        const a = angle + time * speed;
        bat.position.set(center[0] + Math.cos(a) * r, center[1] + lift + Math.sin(time * 1.7 + angle) * 0.25, center[2] + Math.sin(a) * r * 0.6);
        bat.rotation.y = -a;
        const flap = Math.sin(time * beat + angle) * 0.75 + 0.15;
        wings[0].rotation.z = flap;
        wings[1].rotation.z = -flap;
      }
    },
  };
}
