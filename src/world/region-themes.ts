import type { Group } from 'three';
import type { RegionId } from '../game/levels';
import {
  banner, boat, candles, crow, gargoyle, jetty, mausoleum, openCoffin, thorns, mushrooms, pumpkin, radioMast, reeds, sandbags, soldierCross, streetLamp, tankTrap, tankWreck, tent, toxicBarrel, warning, wire,
  type Decor, type Thing,
} from './decor';
import { banquet, bloodFountain, candelabrum, carriage, castleGate, chapel, portraits, roseArch, roseHedge, wineCellar } from './decor-castle';
import { ambulance, drip, hospitalBed, isolationCell, medicineShelf, morgue, operatingTable, specimenTank, teslaCoil, wheelchair } from './decor-clinic';
import { balloons, cageWagon, candyCart, caravan, carousel, festoon, knifeWheel, mirrors, shootingStall, strengthTester, ticketBooth } from './decor-fair';
import { basins, belfry, bigTop, castle, checkpoint, clinic, depot, ferrisWheel, fortress, foundry, pipe, pool, sluice, swampHut, trench } from './landmarks';
import { bonePile, crate, fenceShapes } from './scenery';
import { ZONES, type Zone } from './story-map-decor';

/** Was in den Gebieten herumsteht. Wo es steht, entscheidet region-map.ts. */

/** Was eine kleine Szene am Wegrand aufstellen kann, gemessen von ihrer Mitte aus. */
export interface Site {
  add(thing: Thing | Parameters<Decor['add']>[0], x: number, z: number, turn?: number, scale?: number): void;
  place(object: Group, x: number, z: number): void;
  fire(x: number, z: number): void;
}
type Scenery = (site: Site) => void;

export interface Theme {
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

export const THEMES: Partial<Record<RegionId, Theme>> = {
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
  zirkus: {
    zone: ZONES.fair,
    tint: 0xff9a4a,
    stream: null,
    landmarks: [
      (s) => {
        s.add(ticketBooth(), -0.3, 0, 0.1);
        s.add(festoon(2), 1.6, 0.7);
      },
      (s) => s.add(carousel(), 0, 0),
      (s) => {
        s.add(shootingStall(), 0, 0, 0.05);
        s.add(balloons(), 1.7, 0.7);
      },
      (s) => s.add(cageWagon(), 0, 0, 0.12, 1.1),
      (s) => {
        s.add(knifeWheel(), 0, 0.2, 0.1, 1.05);
        s.add(candles(), -1.3, 0.8);
        s.add(candles(), 1.3, 0.8, 1);
      },
      (s) => s.place(ferrisWheel(), 0, 0),
      (s) => {
        s.add(candyCart(), -0.4, 0.3, 0.15, 1.1);
        s.add(strengthTester(), 1.2, 0);
      },
      (s) => s.add(mirrors(), 0, 0),
      (s) => {
        s.add(caravan(0), -0.6, -0.6, 0.15);
        s.add(caravan(1), 0.8, 0.8, -0.2, 0.9);
      },
      (s) => s.place(bigTop(), -0.2, 0),
    ],
    boss: (s) => {
      s.place(bigTop(), 0, -0.3);
      s.add(cageWagon(), -3, 0.4, 0.4, 0.8);
      s.fire(-1.9, 2);
      s.fire(1.9, 2);
    },
    roadside: [
      (s) => {
        s.add(festoon(2.2), 0, 0, 0.1);
        s.add(pumpkin(), -0.4, 0.2, 0.2, 0.8);
      },
      (s) => {
        s.add(balloons(), -0.4, 0);
        s.place(crate([0, 0, 0], 0.4, 0.7), 0.5, 0.1);
      },
      (s) => s.add(strengthTester(), 0, 0, 0.15, 0.85),
      (s) => {
        s.add(streetLamp(), -0.4, 0, 0.1, 0.8);
        s.add(pumpkin(), 0.3, 0.2, -0.3, 0.9);
        s.add(pumpkin(false), 0.8, 0.1, 0.3, 0.7);
      },
      (s) => s.add(candyCart(), 0, 0, -0.15, 0.8),
    ],
  },
  station: {
    zone: ZONES.clinic,
    tint: 0x4affa0,
    stream: null,
    landmarks: [
      (s) => {
        s.place(clinic(), -0.3, -0.2);
        s.add(wheelchair(), 1.7, 1.1, -0.5, 0.9);
      },
      (s) => {
        s.add(hospitalBed(), -0.8, 0, 0.35);
        s.add(wheelchair(), 0.5, 0.4, 0.5);
        s.add(wheelchair(), 1.4, -0.3, -0.6);
        s.add(drip(), -0.1, -0.4);
      },
      (s) => s.add(ambulance(), 0, 0, -0.2, 1.1),
      (s) => {
        s.add(medicineShelf(), -0.8, -0.2, 0.15);
        s.add(medicineShelf(), 0.95, 0, -0.15, 0.95);
      },
      (s) => {
        s.add(operatingTable(), 0, 0);
        s.add(drip(), 1.5, -0.4);
      },
      (s) => s.add(morgue(), 0, 0, 0.05),
      (s) => {
        s.add(specimenTank(0), -1, 0);
        s.add(specimenTank(1), 0.1, -0.4);
        s.add(specimenTank(2), 1.2, 0.1, 0, 0.9);
      },
      (s) => s.add(isolationCell(), 0, 0, 0.1, 1.05),
      (s) => {
        s.add(teslaCoil(), 0, 0, 0.1);
        s.add(warning(), -1.5, 0.6, 0.2, 0.9);
      },
      (s) => {
        s.add(teslaCoil(), -0.8, -0.3, 0.1, 0.95);
        s.add(specimenTank(1), 0.8, 0, 0, 1.15);
      },
    ],
    boss: (s) => {
      s.place(clinic(), 0, -0.6);
      s.add(teslaCoil(), -2.8, 0, 0.2);
      s.add(specimenTank(0), 2.4, 0.2, 0, 1.1);
    },
    roadside: [
      (s) => {
        s.add(hospitalBed(true), 0, 0, 1.2, 0.85);
        s.add(drip(), 0.9, -0.2);
      },
      (s) => {
        s.add(toxicBarrel(), -0.4, 0);
        s.add(toxicBarrel(true), 0.4, 0.1, 0.4);
      },
      (s) => s.add(wheelchair(), 0, 0, 0.6),
      (s) => {
        s.add(specimenTank(2), 0, 0, 0, 0.75);
        s.place(crate([0, 0, 0], 0.4, 0.6), 0.9, 0.1);
      },
      (s) => {
        s.add(streetLamp(), -0.4, 0, 0.1, 0.8);
        s.add(warning(), 0.5, 0, 0.1, 0.85);
      },
    ],
  },
  adel: {
    zone: ZONES.castle,
    tint: 0xff3a5a,
    stream: null,
    landmarks: [
      (s) => {
        s.add(castleGate(), 0, 0);
        s.add(gargoyle(), -2, 0.6, 0.1, 0.8);
      },
      (s) => {
        s.add(roseArch(), 0, 0.3, 0, 1.1);
        s.add(roseHedge(1.6), -1.6, 0.1);
        s.add(roseHedge(1.6), 1.6, 0.1);
        s.add(roseHedge(2.4), 0, -1);
      },
      (s) => s.add(carriage(), 0, 0, -0.15, 1.15),
      (s) => s.add(wineCellar(), -0.2, 0, 0.08),
      (s) => {
        s.add(mausoleum(), 0, -0.2, 0.05, 1.05);
        s.add(openCoffin(), 1.8, 0.6, 0.5, 0.9);
      },
      (s) => s.add(bloodFountain(), 0, 0, 0, 1.1),
      (s) => s.add(banquet(), 0, 0, 0.05, 0.95),
      (s) => s.add(portraits(), 0, 0, 0.03),
      (s) => {
        s.add(chapel(), 0, -0.2, 0.05, 1.05);
        s.add(candles(), 1.4, 0.8);
      },
      (s) => s.place(castle(), 0, -0.3),
    ],
    boss: (s) => {
      s.place(castle(), 0, -0.4);
      s.add(gargoyle(), -2.1, 1, 0.2);
      s.add(gargoyle(), 2.1, 1, -0.2);
      s.add(candelabrum(), -1.2, 1.6);
      s.add(candelabrum(), 1.2, 1.6);
    },
    roadside: [
      (s) => {
        s.add(roseHedge(1.7), 0, 0);
        s.add(candelabrum(), 1.2, 0.1);
      },
      (s) => {
        s.add(gargoyle(), 0, 0, 0.15, 0.8);
        s.add(candles(), 0.7, 0.3);
      },
      (s) => {
        s.add(openCoffin(), 0, 0, 0.7, 0.9);
        s.add(crow(), 0.9, 0.1, 0.5);
      },
      (s) => s.add(thorns(2.2), 0, 0, 0.1),
      (s) => {
        s.add(banner(), -0.4, 0, 0.1, 0.9);
        s.add(candelabrum(), 0.5, 0.1, 0, 0.9);
      },
    ],
  },
};

/** Gießerei steht hinter ihrem eigenen Kreis, egal in welchem Gebiet. */
export const SIDE_LANDMARKS: Record<string, () => Group> = { giesserei: foundry };
