import { PointLight, Vector3 } from 'three';
import { OVERVIEW } from '../game/levels';
import { bigTop, castle, clinic, ferrisWheel, fortress, grave, pipe, pool, put, ribbon, sluice, swampHut, trench } from './landmarks';
import { bonePile, crate, fireBarrel, ground, groundGlow } from './scenery';
import type { Stage } from './stage';
import { bats, dressMap, forest, paintRoads, zoneAt } from './story-map-decor';
import { TrailMap } from './trail-map';

/** Wo die Kreise auf der Übersicht liegen, als x und z in der Welt. Neue Orte brauchen hier einen Platz. */
const SPOTS: Record<string, [number, number]> = {
  massengrab: [-15.5, 1.6],
  schuetzengraben: [-11.6, -1.4],
  abwasserkanal: [-7.4, 1.2],
  station: [-2.2, -3.4],
  kanal: [-1.8, 4.5],
  kompanie: [5, -3],
  zirkus: [7.6, 3.7],
  adel: [14.4, 0.5],
};
/** So fächern sich die fünf Wege auf. */
const BENDS: Record<string, number> = { schuetzengraben: -0.8, abwasserkanal: 0.8, station: -0.7, kanal: 0.9, kompanie: 0.4, zirkus: 0.9, adel: -0.3 };
const CROSSROADS: [number, number, number] = [-4, 1, 1.75];

/** Die Übersicht von Aschfurt: links das Tutorial, dahinter die Tore zu den fünf Gebieten. */
export class StoryMap extends TrailMap {
  constructor(stage: Stage) {
    super(
      stage,
      SPOTS,
      OVERVIEW.flatMap(({ id, after }) => after.map((from) => ({ from, to: id, bend: BENDS[id] ?? 0 }))),
    );
    const { scene, occupied } = this;
    const canal: [number, number][] = [[-9.9, 4.3], [-7.6, 5.5], [-4.2, 6.3], [-0.6, 6.8], [2.4, 7], [4.4, 7]];
    occupied.push(...canal.map(([x, z]) => new Vector3(x, 0, z)));
    const landmarks = [
      put(grave(), -15.6, -0.7),
      put(trench(), -11.7, -3.6),
      put(pipe(), -10.2, 3.7),
      put(sluice(), -6.6, 5.7),
      put(clinic(), -2.2, -6),
      put(fortress(), 5.2, -5.8),
      put(swampHut(), 1.7, 6.6),
      put(bigTop(), 11, 5.4),
      put(ferrisWheel(), 14.6, 5.8),
      put(castle(), 15.4, -3),
    ];
    for (const { position } of landmarks) {
      occupied.push(position.clone(), position.clone().add(new Vector3(1.8, 0, 0)), position.clone().add(new Vector3(-1.8, 0, 0)));
    }
    const dressing = dressMap();
    const near = (x: number, z: number) => Math.min(...occupied.map((p) => Math.hypot(p.x - x, p.z - z)));
    const fires = [fireBarrel([-10, 0, -3.1]), fireBarrel([8.1, 0, -4.4])];
    const flocks = [bats([15.2, 4.2, -2.4], 6, 3, 3), bats([-4, 4.6, -4.4], 4, 2.4, 8), bats([-17, 3, -2], 4, 2.4, 5)];
    this.moving.push(...fires, ...flocks);
    scene.add(
      ground({
        seed: 21,
        size: 64,
        pixels: 2560,
        ...zoneAt(0, 0),
        zone: zoneAt,
        growth: (x, z) => near(x, z) / 2.6,
        paint: (c) => paintRoads(c, this.roads, { plaza: CROSSROADS, tracks: [[7.8, -3.9, -0.4]] }),
      }),
      ribbon(canal, 0.82, 0.01, 0x15131c),
      ribbon(canal, 0.62, 0.02, 0x4fa32a),
      ribbon(canal, 0.26, 0.03, 0x86dc3c),
      pool([4.4, 0, 6.8], 1.2),
      ...landmarks,
      ...dressing.objects,
      forest([...occupied, ...dressing.keepFree]),
      // Stimmung je Gebiet: Gift, Glut, Jahrmarktslicht, Kliniklicht, Blut
      ...([[-1, 5.6, 0x4fdc2a, 9], [5, -4.4, 0xff6a2a, 10], [11, 5, 0xffa04a, 11], [-2.2, -4.6, 0x4affb0, 8], [15, -1, 0xc02a5a, 11], [-15, 1, 0x7a5aff, 9]] as const).map(
        ([x, z, color, size]) => {
          const tint = groundGlow(color, size, 0.22);
          tint.position.set(x, 0.05, z);
          return tint;
        },
      ),
      crate([2.7, 0, -5.4], 0.4, 0.8),
      crate([3, 0, -4.6], 1, 0.55),
      bonePile([-9.7, 0, -0.6]),
      bonePile([12.6, 0, 1.9]),
      ...[...fires, ...flocks].map(({ object }) => object),
    );
    for (const [x, y, z, color] of [[-9.2, 1, 4.8, 0x86f046], [10.6, 1.4, 7.4, 0xffa04a], [15.2, 1.6, -0.6, 0xff4a6a]]) {
      const light = new PointLight(color, 16, 7, 1.6);
      light.position.set(x, y, z);
      scene.add(light);
    }
    this.bubble([[4, 0, 6.5], [4.9, 0, 7], [3.6, 0, 7.1], [-4, 0, 6.3], [-1, 0, 6.8], [1.6, 0, 7]]);
  }
}
