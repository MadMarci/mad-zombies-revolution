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
