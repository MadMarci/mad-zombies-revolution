import type { Object3D } from 'three';
import type { FigureId } from './figure';

/** Bewegungen der Platzhalter. Jede legt sich auf die Grundhaltung, s läuft von 0 bis 1. */
export type Rig = Record<'inner' | 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR', Object3D>;

export interface Move {
  seconds: number;
  pose(rig: Rig, s: number): void;
}

/** Weicher Verlauf durch Stützpunkte: [Zeit, Wert], ... */
function path(s: number, ...points: [number, number][]): number {
  let [t0, v0] = points[0];
  for (const [t1, v1] of points) {
    if (s <= t1) {
      if (t1 === t0) return v1;
      const k = (s - t0) / (t1 - t0);
      return v0 + (v1 - v0) * k * k * (3 - 2 * k);
    }
    [t0, v0] = [t1, v1];
  }
  return v0;
}

// Arme: negativ = nach vorne, -3 = über dem Kopf.

/** Beißt zu, beide Arme greifen nach vorne. */
export const CLUMSY: Move = {
  seconds: 0.55,
  pose(rig, s) {
    const grab = path(s, [0, 0], [0.18, -0.4], [0.38, 1], [0.6, 0.9], [1, 0]);
    rig.inner.position.z += grab * 0.32;
    rig.inner.rotation.x += grab * 0.3;
    rig.armL.rotation.x -= grab * 1.5;
    rig.armR.rotation.x -= grab * 1.5;
    rig.head.rotation.x += path(s, [0, 0], [0.25, -0.6], [0.4, 0.5], [1, 0]);
  },
};

export const MOVES: Partial<Record<FigureId, { attack: Move; special: Move }>> = {
  schlurfer: { attack: CLUMSY, special: CLUMSY },

  grabenbrecher: {
    // Spaten über den Kopf und runter.
    attack: {
      seconds: 0.7,
      pose(rig, s) {
        const swing = path(s, [0, 0], [0.18, -2.7], [0.34, -0.5], [0.6, -0.45], [1, 0]);
        rig.armR.rotation.x += swing;
        rig.armL.rotation.x += swing * 0.7;
        rig.inner.rotation.x += path(s, [0, 0], [0.18, -0.3], [0.34, 0.55], [0.6, 0.45], [1, 0]);
        rig.inner.position.z += path(s, [0, 0], [0.34, 0.25], [1, 0]);
      },
    },
    // Sprung mit voller Drehung.
    special: {
      seconds: 0.85,
      pose(rig, s) {
        rig.inner.rotation.y += path(s, [0, 0], [0.12, -0.5], [0.55, Math.PI * 2], [1, Math.PI * 2]);
        rig.inner.position.y += path(s, [0, 0], [0.25, 0.75], [0.48, 0], [1, 0]);
        rig.inner.position.z += path(s, [0, -0.2], [0.45, 0.45], [1, 0]);
        rig.armR.rotation.z -= path(s, [0, 0], [0.15, 1.4], [0.6, 1.4], [1, 0]);
        rig.armL.rotation.z += path(s, [0, 0], [0.15, 1.4], [0.6, 1.4], [1, 0]);
      },
    },
  },

  schlammwanst: {
    // Rempelt mit Bauch und Gullydeckel.
    attack: {
      seconds: 0.75,
      pose(rig, s) {
        const push = path(s, [0, 0], [0.2, -0.6], [0.38, 1], [0.6, 0.8], [1, 0]);
        rig.inner.position.z += push * 0.38;
        rig.inner.rotation.x -= push * 0.18;
        rig.inner.rotation.y -= push * 0.5;
        rig.armL.rotation.x -= push * 1.3;
        rig.inner.scale.x *= 1 + Math.max(0, push) * 0.08;
      },
    },
    // Trommelt sich auf die Brust und stampft.
    special: {
      seconds: 1.3,
      pose(rig, s) {
        const up = path(s, [0, 0], [0.12, 1], [0.8, 1], [1, 0]);
        const drum = Math.sin(s * 42) * up;
        rig.armL.rotation.x -= up * 1.3 + drum * 0.5;
        rig.armR.rotation.x -= up * 1.3 - drum * 0.5;
        rig.armL.rotation.z -= up * 0.6;
        rig.armR.rotation.z += up * 0.6;
        rig.head.rotation.x -= up * 0.6;
        rig.inner.position.y += Math.abs(Math.sin(s * 21)) * 0.12 * up;
      },
    },
  },

  siffer: {
    // Holt tief Luft, Kopf schnellt vor.
    attack: {
      seconds: 0.6,
      pose(rig, s) {
        const spit = path(s, [0, 0], [0.2, -1], [0.34, 1], [0.55, 0.6], [1, 0]);
        rig.head.rotation.x += spit * 0.6;
        rig.head.position.z += spit * 0.12;
        rig.inner.rotation.x += spit * 0.22;
        rig.armL.rotation.x += Math.abs(spit) * 0.6;
        rig.armR.rotation.x += Math.abs(spit) * 0.6;
      },
    },
    // Bläht sich auf und würgt eine ganze Ladung hoch.
    special: {
      seconds: 1,
      pose(rig, s) {
        const heave = path(s, [0, 0], [0.24, -1], [0.36, 1.2], [0.7, 1], [1, 0]);
        const swell = 1 + path(s, [0, 0], [0.24, 0.35], [0.36, -0.08], [1, 0]);
        rig.body.scale.multiplyScalar(swell);
        rig.head.rotation.x += heave * 0.75;
        rig.inner.rotation.x += heave * 0.4;
        rig.armL.rotation.z += Math.abs(heave) * 1;
        rig.armR.rotation.z -= Math.abs(heave) * 1;
      },
    },
  },

  knochenschuetze: {
    // Rückstoß reißt Lauf und Oberkörper hoch.
    attack: {
      seconds: 0.6,
      pose(rig, s) {
        const kick = path(s, [0, 0], [0.1, 1], [0.3, 0.7], [1, 0]);
        rig.armR.rotation.x -= kick * 0.7;
        rig.armL.rotation.x -= kick * 0.7;
        rig.inner.rotation.x -= kick * 0.3;
        rig.inner.position.z -= kick * 0.2;
      },
    },
    // Geht auf ein Knie, zielt, schießt.
    special: {
      seconds: 1.1,
      pose(rig, s) {
        const kneel = path(s, [0, 0], [0.16, 1], [0.75, 1], [1, 0]);
        const kick = path(s, [0, 0], [0.24, 0], [0.32, 1], [0.6, 0], [1, 0]);
        rig.inner.position.y -= kneel * 0.2;
        rig.legL.rotation.x -= kneel * 1.2;
        rig.legR.rotation.x += kneel * 1.2;
        rig.armR.rotation.x -= kneel * 0.15 + kick * 0.8;
        rig.armL.rotation.x -= kneel * 0.15 + kick * 0.8;
        rig.inner.position.z -= kick * 0.25;
        rig.inner.rotation.x -= kick * 0.25;
      },
    },
  },

  rohrkriecher: {
    // Springt an und kratzt links, rechts.
    attack: {
      seconds: 0.5,
      pose(rig, s) {
        rig.inner.position.y += path(s, [0, 0], [0.3, 0.32], [0.6, 0], [1, 0]);
        rig.inner.position.z += path(s, [0, 0], [0.3, 0.4], [1, 0]);
        rig.armL.rotation.x -= path(s, [0, 0], [0.18, 2.2], [0.36, 0], [1, 0]);
        rig.armR.rotation.x -= path(s, [0, 0], [0.3, 0.4], [0.48, 2.2], [0.68, 0], [1, 0]);
        rig.head.rotation.x -= path(s, [0, 0], [0.3, 0.5], [1, 0]);
      },
    },
    // Schießt aus dem Boden.
    special: {
      seconds: 0.8,
      pose(rig, s) {
        rig.inner.position.y += path(s, [0, -1.5], [0.35, -1.5], [0.62, 0.8], [0.85, 0], [1, 0]);
        rig.inner.rotation.x -= path(s, [0, 0], [0.35, 1.2], [0.85, 0], [1, 0]);
        const claw = path(s, [0, 0], [0.4, 2.4], [0.8, 0], [1, 0]);
        rig.armL.rotation.x -= claw;
        rig.armR.rotation.x -= claw;
      },
    },
  },

  eisenkarl: {
    // Wuchtiger Haken mit dem Eisenarm.
    attack: {
      seconds: 0.7,
      pose(rig, s) {
        const punch = path(s, [0, 0], [0.22, -1], [0.38, 1], [0.6, 0.8], [1, 0]);
        rig.inner.rotation.y += punch * 0.7;
        rig.inner.position.z += Math.max(0, punch) * 0.3;
        rig.armR.rotation.x -= path(s, [0, 0], [0.22, -0.7], [0.38, 1.7], [0.6, 1.5], [1, 0]);
        rig.armL.rotation.x -= Math.abs(punch) * 0.5;
      },
    },
    // Geht in die Knie, stemmt und schleudert über den Kopf.
    special: {
      seconds: 1,
      pose(rig, s) {
        const squat = path(s, [0, 0], [0.16, 1], [0.34, 0], [1, 0]);
        const lift = path(s, [0, 0], [0.16, 0.3], [0.34, 3], [0.5, 1.2], [0.7, 1.1], [1, 0]);
        rig.inner.position.y -= squat * 0.16;
        rig.inner.rotation.x += path(s, [0, 0], [0.16, 0.5], [0.34, -0.35], [0.5, 0.45], [1, 0]);
        rig.armL.rotation.x -= lift;
        rig.armR.rotation.x -= lift;
      },
    },
  },

  messerjule: {
    // Schnippt eine Klinge aus dem Handgelenk.
    attack: {
      seconds: 0.5,
      pose(rig, s) {
        const flick = path(s, [0, 0], [0.22, -1], [0.38, 1], [1, 0]);
        rig.armR.rotation.x -= path(s, [0, 0], [0.22, 2.6], [0.38, 1.1], [1, 0]);
        rig.inner.rotation.y += flick * 0.5;
        rig.head.rotation.x += flick * 0.15;
      },
    },
    // Volle Pirouette, am Ende fliegt der ganze Fächer.
    special: {
      seconds: 0.9,
      pose(rig, s) {
        const open = path(s, [0, 0], [0.15, 1], [0.6, 1], [1, 0]);
        rig.inner.rotation.y += path(s, [0, 0], [0.1, -0.4], [0.6, Math.PI * 2], [1, Math.PI * 2]);
        rig.inner.position.y += path(s, [0, 0], [0.3, 0.3], [0.6, 0], [1, 0]);
        rig.armL.rotation.z += open * 1.5;
        rig.armR.rotation.z -= open * 1.5;
        rig.legL.rotation.x -= open * 0.9;
      },
    },
  },

  traenenclown: {
    // Schluchzt laut los, die Tränen fliegen.
    attack: {
      seconds: 0.65,
      pose(rig, s) {
        const sob = path(s, [0, 0], [0.24, -1], [0.4, 1], [0.6, 0.7], [1, 0]);
        rig.head.rotation.x += sob * 0.55;
        rig.inner.rotation.x += sob * 0.15;
        rig.armL.rotation.x -= Math.abs(sob) * 1.2;
      },
    },
    // Breitet die Arme aus, hüpft und verbeugt sich tief.
    special: {
      seconds: 1.4,
      pose(rig, s) {
        const show = path(s, [0, 0], [0.12, 1], [0.5, 1], [0.65, 0.5], [1, 0]);
        const bow = path(s, [0, 0], [0.5, 0], [0.68, 1], [0.85, 1], [1, 0]);
        rig.armL.rotation.z += show * 2.1;
        rig.armR.rotation.z -= show * 1.2;
        rig.inner.position.y += Math.abs(Math.sin(Math.min(s, 0.5) * Math.PI * 4)) * 0.28;
        rig.inner.rotation.z += Math.sin(s * 25) * 0.1 * show;
        rig.inner.rotation.x += bow * 0.7;
        rig.head.rotation.x += bow * 0.4;
      },
    },
  },

  saegeschwester: {
    // Zieht das Sägeblatt quer durch.
    attack: {
      seconds: 0.55,
      pose(rig, s) {
        const cut = path(s, [0, 0], [0.2, -1], [0.4, 1], [0.6, 0.8], [1, 0]);
        rig.inner.rotation.y += cut * 0.6;
        rig.armR.rotation.x -= path(s, [0, 0], [0.2, 1.5], [0.4, 1.4], [1, 0]);
        rig.armR.rotation.z -= cut * 0.7;
        rig.inner.position.z += Math.max(0, cut) * 0.25;
      },
    },
    // Hebt die Säge hoch, stemmt sich drauf und rüttelt.
    special: {
      seconds: 1,
      pose(rig, s) {
        const down = path(s, [0, 0], [0.22, -1], [0.38, 1], [0.8, 1], [1, 0]);
        const grind = Math.sin(s * 75) * path(s, [0, 0], [0.38, 0], [0.45, 1], [0.8, 1], [0.9, 0], [1, 0]);
        rig.armR.rotation.x -= path(s, [0, 0], [0.22, 2.8], [0.38, 1.1], [0.8, 1.1], [1, 0]) + grind * 0.1;
        rig.armL.rotation.x -= path(s, [0, 0], [0.22, 2.4], [0.38, 1.2], [0.8, 1.2], [1, 0]);
        rig.inner.rotation.x += down * 0.35;
        rig.inner.position.z += Math.max(0, down) * 0.35 + grind * 0.03;
      },
    },
  },

  flickenmann: {
    // Der große Arm klatscht von oben.
    attack: {
      seconds: 0.8,
      pose(rig, s) {
        rig.armL.rotation.x -= path(s, [0, 0], [0.24, 2.9], [0.42, 0.7], [0.6, 0.7], [1, 0]);
        rig.inner.rotation.x += path(s, [0, 0], [0.24, -0.25], [0.42, 0.4], [0.6, 0.35], [1, 0]);
        rig.inner.rotation.z += path(s, [0, 0], [0.24, 0.2], [0.42, -0.15], [1, 0]);
        rig.inner.position.z += path(s, [0, 0], [0.42, 0.25], [1, 0]);
      },
    },
    // Greift in den Haufen, drückt sich das Teil an die Brust und zieht den Faden fest.
    special: {
      seconds: 1.3,
      pose(rig, s) {
        const stoop = path(s, [0, 0], [0.2, 1], [0.32, 1], [0.5, -0.2], [1, 0]);
        const tug = path(s, [0, 0], [0.5, 0], [0.6, 1], [0.68, 0.2], [0.78, 1], [1, 0]);
        rig.inner.rotation.x += stoop * 0.7;
        rig.armL.rotation.x -= stoop * 0.7 + tug * 1.1;
        rig.armR.rotation.x -= stoop * 0.7 + (1 - tug) * path(s, [0, 0], [0.5, 1.4], [0.8, 1.4], [1, 0]);
        rig.armR.rotation.z -= tug * 1.1;
        rig.head.rotation.x += path(s, [0, 0], [0.5, 0.4], [0.8, 0.4], [1, 0]);
      },
    },
  },

  schocker: {
    // Zuckt, und aus dem Arm springt der Funke.
    attack: {
      seconds: 0.5,
      pose(rig, s) {
        const zap = path(s, [0, 0], [0.25, 1], [0.5, 0.8], [1, 0]);
        rig.armR.rotation.x -= zap * 1.5;
        rig.inner.rotation.z += Math.sin(s * 60) * 0.08 * zap;
        rig.head.rotation.z += Math.sin(s * 80) * 0.15 * zap;
      },
    },
    // Reißt beide Arme hoch und schüttelt sich unter Strom.
    special: {
      seconds: 1.1,
      pose(rig, s) {
        const live = path(s, [0, 0], [0.12, 1], [0.7, 1], [1, 0]);
        const jitter = Math.sin(s * 110) * live;
        rig.armL.rotation.x -= live * 2.7 + jitter * 0.15;
        rig.armR.rotation.x -= live * 2.7 - jitter * 0.15;
        rig.armL.rotation.z += live * 0.6;
        rig.armR.rotation.z -= live * 0.6;
        rig.head.rotation.x -= live * 0.4;
        rig.inner.position.x += jitter * 0.04;
        rig.inner.position.y += live * 0.1;
      },
    },
  },

  aderlasser: {
    // Eleganter Hieb mit den Krallen, die andere Hand bleibt hinter dem Rücken.
    attack: {
      seconds: 0.55,
      pose(rig, s) {
        const swipe = path(s, [0, 0], [0.22, -1], [0.4, 1], [1, 0]);
        rig.armR.rotation.x -= path(s, [0, 0], [0.22, 2.2], [0.4, 0.9], [1, 0]);
        rig.armL.rotation.x += Math.abs(swipe) * 0.8;
        rig.inner.rotation.y += swipe * 0.45;
        rig.inner.position.z += Math.max(0, swipe) * 0.3;
      },
    },
    // Packt zu, Kopf in den Nacken, Biss.
    special: {
      seconds: 1,
      pose(rig, s) {
        const grip = path(s, [0, 0], [0.18, 1], [0.7, 1], [1, 0]);
        const bite = path(s, [0, 0], [0.18, -1], [0.32, 1], [0.7, 0.9], [1, 0]);
        rig.armL.rotation.x -= grip * 1.6;
        rig.armR.rotation.x -= grip * 1.6;
        rig.head.rotation.x += bite * 0.6;
        rig.inner.rotation.x += bite * 0.3;
        rig.inner.position.z += grip * 0.42;
        rig.inner.position.y += grip * 0.08;
      },
    },
  },

  grufthueter: {
    // Schlägt mit der Deckelkante zu.
    attack: {
      seconds: 0.8,
      pose(rig, s) {
        const bash = path(s, [0, 0], [0.24, -0.7], [0.42, 1], [0.62, 0.8], [1, 0]);
        rig.armL.rotation.x -= Math.max(0, bash) * 1.2;
        rig.inner.rotation.y -= bash * 0.55;
        rig.inner.position.z += bash * 0.3;
      },
    },
    // Rammt den Sargdeckel in den Boden, dass es staubt.
    special: {
      seconds: 1.2,
      pose(rig, s) {
        const lift = path(s, [0, 0], [0.2, 1], [0.32, 0], [1, 0]);
        const brace = path(s, [0, 0], [0.32, 0], [0.38, 1], [0.8, 1], [1, 0]);
        rig.armL.rotation.x -= lift * 2.2 + brace * 0.5;
        rig.armR.rotation.x -= lift * 2 + brace * 0.9;
        rig.inner.position.y += lift * 0.22 - brace * 0.08;
        rig.inner.rotation.x += brace * 0.22;
      },
    },
  },

  klagefrau: {
    // Haucht eine kalte Träne herüber.
    attack: {
      seconds: 0.65,
      pose(rig, s) {
        const sigh = path(s, [0, 0], [0.24, -1], [0.42, 1], [1, 0]);
        rig.head.rotation.x += sigh * 0.4;
        rig.armR.rotation.x -= path(s, [0, 0], [0.24, 0.6], [0.42, 1.6], [1, 0]);
        rig.inner.position.y += path(s, [0, 0], [0.42, 0.12], [1, 0]);
      },
    },
    // Steigt in die Höhe, Arme weit, und schreit.
    special: {
      seconds: 1.4,
      pose(rig, s) {
        const rise = path(s, [0, 0], [0.2, 1], [0.75, 1], [1, 0]);
        rig.inner.position.y += rise * 0.45;
        rig.armL.rotation.z += rise * 1.7;
        rig.armR.rotation.z -= rise * 1.7;
        rig.head.rotation.x -= rise * 0.5;
        rig.head.rotation.z += Math.sin(s * 60) * 0.06 * rise;
        rig.body.scale.multiplyScalar(1 + rise * 0.06);
      },
    },
  },

  blindgaenger: {
    // Bauchplatscher.
    attack: {
      seconds: 0.65,
      pose(rig, s) {
        const slam = path(s, [0, 0], [0.18, -0.6], [0.36, 1], [0.55, 0.9], [1, 0]);
        rig.inner.position.z += slam * 0.42;
        rig.inner.position.y += path(s, [0, 0], [0.24, 0.35], [0.4, 0], [1, 0]);
        rig.inner.rotation.x -= slam * 0.25;
        rig.armL.rotation.z += Math.abs(slam) * 1.2;
        rig.armR.rotation.z -= Math.abs(slam) * 1.2;
      },
    },
    // Zittert und schwillt an, gleich knallt es.
    special: {
      seconds: 0.45,
      pose(rig, s) {
        rig.inner.scale.multiplyScalar(1 + s * s * 0.55);
        rig.inner.rotation.z += Math.sin(s * 70) * 0.1;
        rig.armL.rotation.x -= 2.6 * Math.min(1, s * 3);
        rig.armR.rotation.x -= 2.6 * Math.min(1, s * 3);
        rig.head.rotation.x -= s * 0.5;
      },
    },
  },
};

/** Sackt erst in die Knie, kippt dann nach hinten und federt kurz nach. */
const collapse: Move = {
  seconds: 0.85,
  pose(rig, s) {
    const knees = path(s, [0, 0], [0.3, 1], [1, 1]);
    const tip = path(s, [0, 0], [0.25, -0.15], [0.68, 1], [0.8, 0.93], [0.92, 1], [1, 1]);
    rig.legL.rotation.x += knees * 1.1;
    rig.legR.rotation.x += knees * 0.7;
    rig.inner.position.y += -knees * 0.18 + path(s, [0, 0], [0.68, 0.24], [1, 0.24]);
    rig.inner.rotation.x -= tip * 1.5;
    rig.inner.rotation.y += tip * 0.5;
    rig.armL.rotation.x -= path(s, [0, 0], [0.5, 2.4], [0.8, 1.2], [1, 0.9]);
    rig.armR.rotation.x -= path(s, [0, 0], [0.45, 1.6], [0.85, 2.7], [1, 2.6]);
    rig.armL.rotation.z += tip * 0.8;
    rig.head.rotation.x += path(s, [0, 0], [0.3, 0.6], [0.68, -0.3], [0.8, 0.4], [1, 0.1]);
    rig.head.rotation.z += tip * 0.5;
  },
};

const scatter = { head: [0.5, 0.4], armL: [0.6, -0.1], armR: [-0.6, 0.15], legL: [0.25, -0.35], legR: [-0.3, -0.3], body: [0, 0] } as const;

export const DEATHS: Partial<Record<FigureId, Move>> = {
  schlurfer: collapse,

  // Zerfällt in einen Haufen Knochen.
  knochenschuetze: {
    seconds: 0.9,
    pose(rig, s) {
      for (const [part, [x, z]] of Object.entries(scatter)) {
        const bone = rig[part as keyof typeof scatter];
        const ground = part === 'head' ? 0.1 : 0.16;
        const fall = path(s, [0, 0], [0.55, 1], [1, 1]);
        const hop = Math.sin(Math.min(1, Math.max(0, s - 0.55) / 0.35) * Math.PI) * 0.16;
        bone.position.y += (ground - bone.position.y) * fall * fall + hop;
        bone.position.x += x * fall;
        bone.position.z += z * fall;
        bone.rotation.x += fall * 1.5;
        bone.rotation.z += fall * x * 3;
      }
    },
  },

  // Läuft auseinander wie nasser Schlamm.
  schlammwanst: {
    seconds: 1.1,
    pose(rig, s) {
      const melt = path(s, [0, 0], [0.2, -0.12], [0.8, 1], [1, 1]);
      rig.inner.scale.x *= 1 + melt * 0.55;
      rig.inner.scale.z *= 1 + melt * 0.55;
      rig.inner.scale.y *= 1 - melt * 0.82;
      rig.head.rotation.x += melt * 0.5;
      rig.armL.rotation.z += melt * 1.2;
      rig.armR.rotation.z -= melt * 1.2;
    },
  },

  // Überschlägt sich auf den Rücken, die Beine zucken nach.
  rohrkriecher: {
    seconds: 0.95,
    pose(rig, s) {
      const flip = path(s, [0, 0], [0.55, 1], [1, 1]);
      rig.inner.rotation.z += flip * Math.PI;
      rig.inner.position.y += path(s, [0, 0], [0.28, 0.8], [0.55, 0.85], [1, 0.8]);
      const twitch = Math.sin(s * 50) * path(s, [0, 0], [0.55, 0.5], [1, 0]);
      rig.legL.rotation.x += twitch;
      rig.legR.rotation.x -= twitch;
      rig.armL.rotation.x -= twitch;
      rig.armR.rotation.x += twitch;
    },
  },
};
