import { Group, PointLight, Vector3 } from 'three';
import { STAGE_LEVELS, stageSpots, STAGES, type RegionId } from '../game/levels';
import {
  boat, candles, crow, Decor, gatePost, jetty, mushrooms, radioMast, reeds, sandbags, soldierCross, tankTrap, tankWreck, tent, toxicBarrel, warning, wire,
  type Thing,
} from './decor';
import { basins, belfry, checkpoint, depot, fortress, foundry, pipe, pool, put, ribbon, sluice, swampHut, trench } from './landmarks';
import { bonePile, crate, fenceShapes, fireBarrel, ground, groundGlow } from './scenery';
import { seeded, type Vec } from './shapes';
import type { Stage } from './stage';
import { bats, forest, paintRoads, ZONES, type Zone } from './story-map-decor';
import { TrailMap } from './trail-map';

/** Was eine kleine Szene am Wegrand aufstellen kann, gemessen von ihrer Mitte aus. */
interface Site {
  add(thing: Thing | Parameters<Decor['add']>[0], x: number, z: number, turn?: number, scale?: number): void;
  place(object: Group, x: number, z: number): void;
  fire(x: number, z: number): void;
}
type Scenery = (site: Site) => void;

interface Theme {
  zone: Zone;
  tint: number;
  /** Hintere Reihe: je Level der ersten Etappe das passende Wahrzeichen. Spätere Etappen mischen sie neu. */
  landmarks: Scenery[];
  boss: Scenery;
  /** Kleine Szenen im Freiraum neben dem Weg. */
  roadside: Scenery[];
  /** Vorne am Bildrand entlang. */
  stream: { shore: number; fill: number; core: number } | null;
}

const row = (count: number, gap: number, each: (x: number, i: number) => void) => {
  for (let i = 0; i < count; i++) each((i - (count - 1) / 2) * gap, i);
};

const THEMES: Partial<Record<RegionId, Theme>> = {
  kanal: {
    zone: ZONES.swamp,
    tint: 0x4fdc2a,
    stream: { shore: 0x15131c, fill: 0x4fa32a, core: 0x86dc3c },
    landmarks: [
      (s) => s.place(sluice(), 0, 0),
      (s) => {
        s.add(jetty(2.8), 0, 0.2);
        s.add(reeds(2), -1.5, 0.5);
        s.add(reeds(5), 1.5, -0.2);
      },
      (s) => {
        s.place(pipe(), 0, 0);
        s.add(toxicBarrel(), 1.7, 0.6);
      },
      (s) => {
        s.place(pool([0, 0, 0], 1.1), 0, 0);
        s.add(toxicBarrel(true), -1.3, -0.5, 0.5);
        s.add(toxicBarrel(), 1.4, -0.6);
        s.add(warning(), 0.2, -1.1);
      },
      (s) => {
        s.place(pool([0, 0, 0], 1.2), 0, 0);
        s.add(boat(), -0.6, 0.1, 0.5);
        s.add(boat(), 0.8, -0.1, -0.9, 0.9);
        s.add(jetty(1.6), 0.1, -1.1);
      },
      (s) => s.place(swampHut(), 0, 0),
      (s) => {
        s.place(pipe(), 0, 0);
        s.add(fenceShapes(2.4), 0.2, 1);
        s.add(crow(), 0.6, 0.1);
      },
      (s) => {
        s.place(pool([0, 0, 0], 1.25), 0, 0);
        s.add(mushrooms(), -1.6, 0);
        s.add(mushrooms(0x5ad8ff), 1.7, 0.2, 1);
      },
      (s) => {
        s.place(sluice(), 0, 0);
        s.add(toxicBarrel(true), 1.7, 0.7, 0.3);
      },
      (s) => s.place(basins(), 0, 0),
    ],
    boss: (s) => {
      s.place(pool([0, 0, 0], 1.7), 0, 0.6);
      s.place(swampHut(), 0.3, -0.6);
      s.add(mushrooms(), -2, 0.4, 0, 1.3);
      s.add(mushrooms(0x5ad8ff), 2.2, 0.6, 1, 1.2);
    },
    roadside: [
      (s) => {
        s.add(mushrooms(), 0, 0);
        s.add(mushrooms(0x5ad8ff), 0.75, 0.25, 1, 0.75);
        s.add(reeds(3), -0.7, 0);
      },
      (s) => {
        s.add(toxicBarrel(), -0.3, 0);
        s.add(toxicBarrel(true), 0.55, 0.05, 0.4);
        s.add(warning(), -0.95, 0, 0.1, 0.85);
      },
      (s) => {
        s.place(pool([0, 0, 0], 0.6), 0, 0);
        s.add(boat(), 0.05, 0, 1, 0.75);
        s.add(reeds(7), 1, -0.2);
        s.add(reeds(1), -1, 0.1);
      },
      (s) => {
        s.place(bonePile([0, 0, 0]), 0, 0);
        s.add(candles(), 0.75, 0.2);
        s.add(crow(), -0.7, 0.2, 0.6);
      },
    ],
  },
  kompanie: {
    zone: ZONES.army,
    tint: 0xff7a2a,
    stream: null,
    landmarks: [
      (s) => s.place(belfry(), -0.6, 0),
      (s) => {
        s.place(trench(), 0, 0);
        s.add(wire(3), 0, 1.5);
      },
      (s) => {
        s.add(tent(), -0.9, 0, 0.3, 1.15);
        s.fire(0.6, 0.5);
        s.place(crate([0, 0, 0], 0.4, 0.8), 1.5, 0);
      },
      (s) => {
        s.add(tent(), -0.8, 0, 0.15, 1.2);
        s.add(tent(), 0.9, -0.1, -0.15, 1.2);
        row(3, 0.8, (x) => s.add(soldierCross(), x, 1.4, 0, 0.8));
      },
      (s) => s.place(depot(), 0, 0),
      (s) => {
        s.add(warning(), 0, 0.4, 0, 1.2);
        s.add(tankTrap(), -1.2, 0, 0.4, 0.9);
        s.add(tankTrap(), 1.2, 0, 1.3, 0.9);
        s.add(wire(3), 0, -0.9);
      },
      (s) => {
        s.add(tankWreck(), 0, 0.3, -0.2);
        s.add(tankWreck(), 0.4, -1.8, 0.35, 0.9);
      },
      (s) => {
        s.add(radioMast(), -0.3, 0);
        s.add(sandbags(1.9), 0.2, 1.2);
      },
      (s) => {
        for (const z of [-0.9, 0, 0.9]) row(4, 0.85, (x) => s.add(soldierCross(), x + z * 0.2, z, 0, 0.85));
      },
      (s) => s.place(checkpoint(), -0.6, 0),
    ],
    boss: (s) => {
      s.place(fortress(), 0, -0.2);
      s.fire(-1.6, 1.3);
      s.fire(1.6, 1.3);
    },
    roadside: [
      (s) => {
        s.add(sandbags(1.8), 0, 0);
        s.add(soldierCross(), 1.3, 0, 0.1, 0.85);
      },
      (s) => {
        s.add(tankTrap(), -0.6, 0, 0.3, 0.75);
        s.add(tankTrap(), 0.6, 0.1, 1.2, 0.75);
      },
      (s) => {
        s.add(wire(2.2), 0, 0, 0.1);
        s.add(warning(), 0, -0.4, 0.1, 0.8);
      },
      (s) => {
        s.place(crate([0, 0, 0], 0.4, 0.75), -0.4, 0);
        s.place(crate([0, 0, 0], 1.1, 0.55), 0.4, 0.2);
        s.fire(1.1, 0);
      },
      (s) => row(3, 0.75, (x, i) => s.add(soldierCross(), x, 0, i * 0.1 - 0.1, 0.8)),
    ],
  },
};

/** Gießerei steht hinter ihrem eigenen Kreis, egal in welchem Gebiet. */
const SIDE_LANDMARKS: Record<string, () => Group> = { giesserei: foundry };

const STEP = 3.32;
/** Hier stehen die Wahrzeichen, hinter allen Wegen. */
const BACK = -5.7;
/** Schlangenlinie von links nach rechts, jede Etappe schwingt etwas anders. */
const onPath = (i: number, stage: number): [number, number] => [-16.6 + i * STEP, 0.5 + 2.4 * Math.sin(i * 1.3 + stage * 1.1)];

function layout(region: RegionId, stage: number): Record<string, [number, number]> {
  const spots = stageSpots(region, stage);
  const main = spots.filter(({ kind }) => kind !== 'side');
  const places: Record<string, [number, number]> = Object.fromEntries(main.map(({ id }, i) => [id, onPath(i, stage)]));
  for (const { id, kind, after } of spots) {
    if (kind !== 'side') continue;
    const [x, z] = places[after[0]];
    places[id] = [x + 0.5, z > 0.5 ? z - 4.4 : z + 4.6];
  }
  return places;
}

/** Karte einer Etappe: zehn Level am Weg, am Ende das nächste Tor oder der Boss. */
export class RegionMap extends TrailMap {
  constructor(
    stage: Stage,
    readonly region: RegionId,
    readonly part: number,
  ) {
    const spots = stageSpots(region, part);
    const places = layout(region, part);
    super(
      stage,
      places,
      spots.flatMap(({ id, after }, i) => after.filter((from) => places[from]).map((from) => ({ from, to: id, bend: i % 2 ? 0.5 : -0.5 }))),
    );
    this.lowShift = 1.2; // Platz für die Etappen-Leiste
    const theme = THEMES[region]!;
    const { scene, occupied } = this;
    const path = [...occupied];
    const random = seeded(part * 31 + region.length);
    const decor = new Decor();
    const site = (cx: number, cz: number): Site => ({
      add: (thing, x, z, turn, scale) => {
        occupied.push(new Vector3(cx + x, 0, cz + z));
        decor.add(thing, [cx + x, 0, cz + z], turn, scale);
      },
      place: (object, x, z) => {
        occupied.push(new Vector3(cx + x, 0, cz + z));
        scene.add(put(object, cx + x, cz + z));
      },
      fire: (x, z) => {
        const fire = fireBarrel([cx + x, 0, cz + z]);
        this.moving.push(fire);
        scene.add(fire.object);
      },
    });

    const { landmarks, roadside } = theme;
    const sides = spots.filter(({ kind }) => kind === 'side');
    for (const { id } of sides) scene.add(put(SIDE_LANDMARKS[id](), places[id][0], places[id][1] - 1.9));
    // Frei ist, wo weder Weg noch Namen verdeckt werden.
    const taken: [number, number][] = [];
    const free = ([x, z]: [number, number]) =>
      path.every((p) => Math.hypot(p.x - x, (p.z - z) * 1.15) > 1.75 && !(Math.abs(p.x - x) < 1.3 && z > p.z && z < p.z + 1.9)) &&
      taken.every(([tx, tz]) => Math.abs(tx - x) > 2.6 || Math.abs(tz - z) > 1.7);
    for (let i = 0; i < STAGE_LEVELS; i++) {
      const [x, z] = onPath(i, part);
      if (!sides.some(({ id }) => places[id][1] < 0 && Math.abs(places[id][0] - x) < 2)) {
        landmarks[(i * (part === 1 ? 1 : 3) + (part - 1) * 4) % landmarks.length](site(x, BACK));
      }
      const candidates: [number, number][] = [[x, z + 3.6], [x, z - 3], [x + STEP / 2, 5.4], [x + STEP / 2, -2.4], [x, -2.2]];
      for (const at of candidates) {
        if (at[1] > 6 || at[1] < -2.8 || !free(at)) continue;
        roadside[(taken.length + part) % roadside.length](site(...at));
        taken.push(at);
      }
    }
    const [endX, endZ] = onPath(STAGE_LEVELS, part);
    if (part === STAGES) theme.boss(site(endX, Math.min(endZ - 2.6, -2.4)));
    else for (const side of [-1.35, 1.35]) site(endX + 1.7, endZ).add(gatePost(), 0, side, 0, 0.9);

    const near = (x: number, z: number) => Math.min(...occupied.map((p) => Math.hypot(p.x - x, p.z - z)));
    const flocks = [bats([-9 + random() * 4, 4.2, -4], 4, 2.6, part + 3), bats([10 + random() * 4, 4.4, -4], 5, 2.8, part + 9)];
    this.moving.push(...flocks);
    if (theme.stream) {
      const line = Array.from({ length: 11 }, (_, i): [number, number] => [-24 + i * 4.8, 7.2 + Math.sin(i * 1.4 + part) * 0.5]);
      scene.add(ribbon(line, 1, 0.01, theme.stream.shore), ribbon(line, 0.78, 0.02, theme.stream.fill), ribbon(line, 0.32, 0.03, theme.stream.core));
      occupied.push(...line.map(([x, z]) => new Vector3(x, 0, z)));
      line.forEach(([x, z], i) => decor.add(reeds(i * 1.7), [x + 1.4, 0, z - 1.1], i, 1.05));
      this.bubble(line.slice(2, 9).map(([x, z]): Vec => [x, 0, z]));
    }
    scene.add(
      ground({
        seed: 40 + part,
        size: 64,
        pixels: 2560,
        ...theme.zone,
        growth: (x, z) => near(x, z) / 2.6,
        paint: (c) => paintRoads(c, this.roads, { tracks: region === 'kompanie' ? [[-12, 5.4, 0.5], [-2, 5.8, -0.4], [9, 5.5, 0.4]] : [] }),
      }),
      decor.build(),
      forest(occupied),
      ...flocks.map(({ object }) => object),
      ...[-14, -5, 4, 13].map((x) => {
        const tint = groundGlow(theme.tint, 11, 0.16);
        tint.position.set(x, 0.05, -2);
        return tint;
      }),
    );
    for (const x of [-11, 9]) {
      const light = new PointLight(theme.tint, 14, 8, 1.6);
      light.position.set(x, 1.6, -3.6);
      scene.add(light);
    }
  }
}
