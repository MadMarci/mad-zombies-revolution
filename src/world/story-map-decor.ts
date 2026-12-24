import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import {
  angel, banner, boat, candles, cityWall, corpseCart, crow, Decor, gallows, gargoyle, gatePost, house, mausoleum, mound, mushrooms, openCoffin,
  pumpkin, reeds, sandbags, scarecrow, soldierCross, spade, streetLamp, tankTrap, tent, thorns, toxicBarrel, warning, well, wire,
} from './decor';
import { fenceShapes, tombstoneShapes, treeShapes } from './scenery';
import { seeded, type Vec } from './shapes';

/**
 * Bühnenbild der Übersicht. Sechs Gegenden mit eigenem Boden und eigenem Thema:
 * links der Friedhof, hinter der Stadtmauer die Altstadt mit der Klinik, oben das Militärgelände,
 * unten Giftsumpf und Jahrmarkt, ganz rechts das Schloss.
 */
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

export function zoneAt(x: number, z: number): Zone {
  const wave = Math.sin(x * 0.9 + z * 0.6) * 0.5;
  if (x < -9.9 + wave * 0.4) return ZONES.graves;
  if (x + z * 0.35 > 12 + wave) return ZONES.castle;
  if (z > 2.6 + wave) return x < 4.6 + wave ? ZONES.swamp : ZONES.fair;
  if (x > 1.6 + wave) return ZONES.army;
  return ZONES.town;
}

/** Malt unter die Punkte gepflasterte Wege, dazu einen runden Platz (x, z, Radius) und Fahrspuren (x, z, Bogen). */
export function paintRoads(
  c: CanvasRenderingContext2D,
  roads: Vector3[][],
  { plaza: square, tracks = [] }: { plaza?: [number, number, number]; tracks?: [number, number, number][] } = {},
): void {
  const random = seeded(31);
  const line = (points: Vector3[], width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z)));
    c.stroke();
  };
  const plaza = (r: number, color: string) => {
    if (!square) return;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(square[0], square[1], square[2] * 1.15 + r, square[2] + r, 0, 0, 7);
    c.fill();
  };
  c.lineCap = c.lineJoin = 'round';
  c.globalAlpha = 0.75;
  for (const road of roads) line(road, 1.75, '#17131f');
  plaza(0.18, '#17131f');
  c.globalAlpha = 1;
  for (const road of roads) line(road, 1.5, '#393347');
  plaza(0.05, '#393347');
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
  for (let ringNumber = 0; square && ringNumber < 7; ringNumber++) {
    const r = ringNumber * 0.28;
    const count = Math.max(1, Math.round((r * 2 * Math.PI) / 0.3));
    for (let i = 0; i < count; i++) {
      if (random() < 0.06) continue;
      const a = (i / count) * Math.PI * 2;
      stone(square[0] + Math.cos(a) * r * 1.15, square[1] + Math.sin(a) * r, 0.135);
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

/** Alles Feste. `keepFree` sind Stellen, an denen keine Bäume mehr stehen sollen. */
export function dressMap(): { objects: Group[]; keepFree: Vector3[] } {
  const keepFree: Vector3[] = [];
  const area = (place: (put: Decor['add']) => void): Group => {
    const decor = new Decor();
    place((thing, at, turn, scale) => {
      keepFree.push(new Vector3(at[0], 0, at[2]));
      return decor.add(thing, at, turn, scale);
    });
    return decor.build();
  };

  const graves = area((put) => {
    put(mausoleum(), [-18.6, 0, -3.9], 0.3, 1.15);
    put(angel(), [-13.3, 0, -5.6], 0.1, 1.15);
    put(openCoffin(), [-13, 0, 3], 0.5);
    put(pumpkin(), [-13.9, 0, 3.2], -0.2, 0.85);
    put(candles(), [-14.3, 0, 0.3], 0);
    // Gräber in Reihen, wie auf einem echten Friedhof, nur ein paar stehen schief.
    for (const [row, z] of [4.1, 5.7, 7.3].entries()) {
      for (let i = 0; i < 6; i++) {
        const x = -19 + i * 1.35 + (row % 2) * 0.4;
        if (x > -14.6 && row === 0) continue;
        const n = row * 6 + i;
        put(tombstoneShapes(n * 7 + 1), [x, 0, z], Math.sin(n * 2.7) * 0.16, 0.95);
        if (n % 3 !== 1) put(mound(), [x, 0, z + 0.05], 0, 0.8);
        if (n % 5 === 2) put(candles(), [x + 0.42, 0, z + 0.35], 0, 0.8);
        if (n % 7 === 3) put(crow(), [x, 0.92, z], 0.8);
        if (n === 8) put(spade(), [x + 0.5, 0, z + 0.7]);
      }
    }
    for (const [i, x] of [-20.2, -18.9, -14.6, -12.1, -10.9].entries()) put(tombstoneShapes(i + 4), [x, 0, -6.4 + (i % 2) * 0.2], 0.1, 0.95);
    put(fenceShapes(9.6), [-15.4, 0, -7.5]);
    put(fenceShapes(3), [-19, 0, 2.6], 0.02);
    for (const x of [-17.2, -14.4, -11.8]) put(crow(), [x, 1.28, -7.5], x);
    put(treeShapes(12), [-20.4, 0, 1.2], 0, 1.35);
    put(treeShapes(5), [-10.9, 0, -5.6], 0, 1.15);
  });

  const town = area((put) => {
    // Die Mauer trennt Friedhof und Stadt, der Kanal kommt an ihrem Ende heraus.
    put(cityWall(4.6), [-9.5, 0, -4.3], Math.PI / 2);
    put(cityWall(1.1), [-9.9, 0, 2.6], Math.PI / 2);
    put(gatePost(), [-9.4, 0, -1.6], 0.1, 0.9);
    put(gatePost(), [-10.1, 0, 2.4], 0.1, 0.9);
    put(house(0), [-7.6, 0, -4.6], 0.12);
    put(house(1), [-5.75, 0, -6.6], -0.05);
    put(house(2), [-8.1, 0, -7.4], 0.2);
    put(house(4, false), [1.3, 0, -7.6], 0.05);
    put(house(3), [-4.7, 0, -8.8], 0);
    put(well(), [1.6, 0, -4.1], 0.3, 0.95);
    put(gallows(), [-6.1, 0, -2.3], 0.35, 0.9);
    put(corpseCart(), [8.6, 0, -0.9], -0.25, 0.8);
    put(streetLamp(), [-6.4, 0, -0.5], 0);
    put(streetLamp(), [0, 0, -4.4], Math.PI);
    put(pumpkin(), [-4.7, 0, -4.1], 0.2);
    put(pumpkin(), [-4.2, 0, -3.95], -0.3, 0.7);
  });

  const army = area((put) => {
    put(sandbags(2.3), [7.2, 0, -5.6], -0.1);
    put(wire(2.4), [7.4, 0, -1.9], 0.1);
    put(wire(2.4), [10.4, 0, -1.7], -0.12);
    put(tankTrap(), [9.4, 0, -3.6], 0.4, 0.85);
    put(tankTrap(), [10.4, 0, -4.2], 1.3, 0.85);
    put(warning(), [7, 0, -2.7], 0.15);
    put(tent(), [9.8, 0, -6.9], 0.35, 1.1);
    for (const [i, [x, z]] of ([[-13, -3.6], [-14.1, -3.7], [5.2, -0.9], [6.2, -0.7]] as const).entries()) put(soldierCross(), [x, 0, z], 0.1 * (i - 2), 0.9);
  });

  const swamp = area((put) => {
    put(toxicBarrel(), [0.2, 0, 4.5], 0);
    put(toxicBarrel(true), [-4.3, 0, 5], 0.4);
    put(warning(), [-6.2, 0, 4.1], 0.1, 0.9);
    put(boat(), [4, 0.02, 7], 1.1, 0.9);
    for (const [i, [x, z]] of ([[-8.6, 6.6], [-4.8, 7.6], [-0.9, 7.9], [2.6, 8], [3.1, 5.8], [5.9, 7.4]] as const).entries()) {
      put(reeds(i * 1.3), [x, 0, z], i, 1.05);
    }
    put(mushrooms(), [3.5, 0, 4.9], 0.3);
    put(mushrooms(0x5ad8ff), [-9.4, 0, 6.9], 0.6, 1.1);
  });

  const fair = area((put) => {
    put(scarecrow(), [6, 0, 5.6], 0.1, 0.85);
    // Kürbisfeld in Reihen, bewacht von der Vogelscheuche
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 3; i++) put(pumpkin((row + i) % 2 === 0), [6.7 + i * 0.8 + row * 0.3, 0, 5.9 + row * 0.75], Math.sin(row * 5 + i) * 0.4, 0.8 + (i % 3) * 0.12);
    }
    for (const x of [9.6, 12.5]) put(streetLamp(), [x, 0, 2.7], x > 11 ? Math.PI : 0, 0.95);
    put(corpseCart(), [12.8, 0, 7.4], 0.3, 0.85);
  });

  const castle = area((put) => {
    put(gargoyle(), [13, 0, -1.1], 0.05, 1.05);
    put(gargoyle(), [16.4, 0, -0.7], -0.2, 1.05);
    put(banner(), [12, 0, -4.1], 0.1, 1.1);
    put(banner(), [18.7, 0, -2.7], -0.3, 1.1);
    put(thorns(3.4), [17.9, 0, 1.2], -0.35);
    put(thorns(2.4), [19, 0, 3.8], -0.4);
    put(candles(), [13.7, 0, -0.5], 0, 1.2);
    put(candles(), [15.7, 0, -0.3], 0, 1.2);
    put(openCoffin(), [17.3, 0, 2.6], -0.5, 1.05);
    put(fenceShapes(4.4), [18.6, 0, -5.8], -0.1);
    put(treeShapes(17), [19.6, 0, 0.2], 0, 1.3);
  });

  return { objects: [graves, town, army, swamp, fair, castle], keepFree };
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
