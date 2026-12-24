import {
  AdditiveBlending,
  BackSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type BufferGeometry,
  type MeshToonMaterial,
} from 'three';
import { Dissolve, remainsOf, type Remains } from './dissolve';
import type { Figure, FigureId } from './figure';
import { CLUMSY, DEATHS, MOVES, type Move, type Rig } from './moves';
import { ball, box, cone, glowTexture, limb, paintMaterial, ring, solid, tube, type Vec } from './shapes';

/**
 * PLATZHALTER-FIGUREN aus einfachen Formen. Ein Modell in models/ ersetzt sie.
 * Wie sie sich bewegen, steht in moves.ts.
 */

type Part = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR';

interface Design {
  /** Drehpunkte der Körperteile. Formen sind relativ dazu angegeben. */
  joints: Record<Part, Vec>;
  shapes: Record<Part, BufferGeometry[]>;
  eyes: { at: Vec; r: number; color: number }[];
  /** Kriecht statt zu gehen. */
  crawls?: boolean;
}

const BONE = 0xcfc29c;
const DARK = 0x1a0d10;

const teeth = (y: number, z: number, xs: number[], up = false) =>
  xs.map((x) => cone(0.035, 0.1, [x, y, z], BONE, [up ? 0 : Math.PI, 0, 0], 5));

const DESIGNS: Record<FigureId, () => Design> = {
  schlurfer: () => ({
    joints: { body: [0, 0.46, 0], head: [0.03, 1.02, 0.1], armL: [0.27, 0.94, 0.04], armR: [-0.27, 0.94, 0.04], legL: [0.13, 0.46, 0], legR: [-0.13, 0.46, 0] },
    shapes: {
      body: [
        ball(0.29, [0, 0.27, 0], [0.95, 1.1, 0.75], 0x7d4a3a, { spots: 0x4a3228 }),
        box([0.2, 0.3, 0.06], [0.1, 0.2, 0.2], 0xc7bfa8, [0.05, 0, 0.12]),
        box([0.46, 0.09, 0.4], [0, 0.0, 0], 0x2c2622),
        ball(0.12, [-0.2, 0.5, 0], [1.2, 0.8, 1], 0x6f8b62),
      ],
      head: [
        ball(0.3, [0, 0.2, 0], [0.98, 1, 0.95], 0x87a578, { spots: 0x587353 }),
        ball(0.14, [0.02, 0.06, 0.2], [1.25, 0.7, 0.7], DARK),
        ball(0.15, [0.02, -0.02, 0.13], [1.3, 0.45, 1], 0x76936a),
        ...teeth(0.09, 0.31, [-0.06, 0.1]),
        ball(0.2, [0, 0.4, -0.08], [1.25, 0.55, 1.1], 0x3a2c26),
        cone(0.06, 0.2, [0.12, 0.5, 0.02], 0x3a2c26, [0.3, 0, -0.5], 5),
        cone(0.06, 0.18, [-0.1, 0.5, 0.04], 0x3a2c26, [0.4, 0, 0.4], 5),
      ],
      armL: [limb([0, 0, 0], [0.05, -0.16, 0.24], 0.08, 0x7d4a3a), limb([0.05, -0.16, 0.24], [0.03, -0.14, 0.42], 0.06, 0x87a578), ball(0.09, [0.03, -0.14, 0.5], [1, 0.8, 1], 0x93b183)],
      armR: [limb([0, 0, 0], [-0.08, -0.32, 0.08], 0.08, 0x7d4a3a), ball(0.09, [-0.09, -0.43, 0.12], [1, 1, 1], 0x93b183)],
      legL: [limb([0, 0, 0], [0.01, -0.28, 0], 0.095, 0x39434e), box([0.17, 0.12, 0.28], [0.01, -0.39, 0.05], 0x211b18)],
      legR: [limb([0, 0, 0], [-0.01, -0.28, 0], 0.095, 0x39434e), box([0.17, 0.12, 0.28], [-0.01, -0.39, 0.05], 0x7c9a6e)],
    },
    eyes: [
      { at: [0.11, 0.24, 0.26], r: 0.06, color: 0xfff0a0 },
      { at: [-0.11, 0.23, 0.26], r: 0.045, color: 0xfff0a0 },
    ],
  }),

  siffer: () => ({
    joints: { body: [0, 0.42, 0], head: [0, 1.0, 0.12], armL: [0.27, 0.9, 0.05], armR: [-0.27, 0.9, 0.05], legL: [0.13, 0.42, 0], legR: [-0.13, 0.42, 0] },
    shapes: {
      body: [
        ball(0.3, [0, 0.28, 0], [0.95, 1.15, 0.85], 0x4a4460, { spots: 0x2f2b42 }),
        ball(0.24, [0, 0.2, 0.14], [0.55, 1, 0.8], 0xd9802f, { spots: 0xa8571c }),
        // Einmachglas voller Gift auf dem Rücken
        tube(0.25, 0.25, 0.42, [0, 0.42, -0.4], 0x4dff5a, [-0.15, 0, 0], 16),
        tube(0.24, 0.25, 0.12, [0, 0.69, -0.44], 0xa8c8c8, [-0.15, 0, 0], 16),
        tube(0.17, 0.17, 0.1, [0, 0.8, -0.455], 0x8a6a48, [-0.15, 0, 0], 14),
        box([0.07, 0.6, 0.62], [0.2, 0.36, -0.08], 0x3a2c1e),
        box([0.07, 0.6, 0.62], [-0.2, 0.36, -0.08], 0x3a2c1e),
        ring(0.25, 0.045, [0, 0.02, 0], 0x3a2c1e, [Math.PI / 2, 0, 0]),
      ],
      head: [
        ball(0.36, [0, 0.24, 0.02], [1, 0.95, 0.95], 0x9a93b8, { spots: 0x6d6790 }),
        ball(0.2, [0, 0.1, 0.24], [1.15, 0.75, 0.75], DARK),
        ball(0.17, [0, 0.0, 0.2], [1.3, 0.5, 0.9], 0x877fa8),
        ...teeth(0.17, 0.4, [-0.12, 0.02, 0.13]),
        limb([0.06, 0.02, 0.38], [0.07, -0.2, 0.38], 0.03, 0xc6ea3c),
        limb([-0.07, 0.03, 0.37], [-0.07, -0.08, 0.38], 0.025, 0xc6ea3c),
        ball(0.09, [0.2, 0.5, -0.08], [1, 0.7, 1], 0xaaa3c8),
        limb([0.02, 0.56, 0], [-0.08, 0.72, -0.05], 0.018, 0x2a2c18),
        limb([-0.06, 0.55, 0], [-0.2, 0.66, -0.02], 0.016, 0x2a2c18),
      ],
      armL: [limb([0, 0, 0], [0.12, -0.3, 0.12], 0.075, 0x8d86ad), ball(0.1, [0.13, -0.4, 0.16], [1, 1, 1], 0x9a93b8)],
      armR: [limb([0, 0, 0], [-0.12, -0.3, 0.12], 0.075, 0x8d86ad), ball(0.1, [-0.13, -0.4, 0.16], [1, 1, 1], 0x9a93b8)],
      legL: [limb([0, 0, 0], [0.02, -0.28, 0], 0.09, 0x3b3a2c), box([0.17, 0.11, 0.28], [0.02, -0.36, 0.05], 0x8d86ad)],
      legR: [limb([0, 0, 0], [-0.02, -0.28, 0], 0.09, 0x3b3a2c), box([0.17, 0.11, 0.28], [-0.02, -0.36, 0.05], 0x8d86ad)],
    },
    eyes: [
      { at: [0.14, 0.33, 0.33], r: 0.085, color: 0xffa63a },
      { at: [-0.13, 0.34, 0.33], r: 0.06, color: 0xffa63a },
    ],
  }),

  schlammwanst: () => ({
    joints: { body: [0, 0.35, 0], head: [0, 1.22, 0.2], armL: [0.58, 1.02, 0.05], armR: [-0.58, 1.02, 0.05], legL: [0.25, 0.35, 0], legR: [-0.25, 0.35, 0] },
    shapes: {
      body: [
        ball(0.62, [0, 0.45, 0], [1.05, 0.98, 0.9], 0x7a6547, { spots: 0x43372a, bumps: 0.05 }),
        ball(0.48, [0, 0.36, 0.22], [1, 0.95, 0.75], 0xa08a5e, { spots: 0x7b6844 }),
        ball(0.26, [0.4, 0.82, -0.05], [1.2, 0.8, 1], 0x4f6b35, { spots: 0x2f4424 }),
        ball(0.22, [-0.42, 0.8, -0.1], [1.2, 0.7, 1], 0x4f6b35),
        ball(0.2, [0.1, 0.9, -0.3], [1.4, 0.8, 1], 0x3c5529),
        box([0.8, 0.16, 0.1], [0, 0.04, 0.44], 0x3a2a1c, [0.35, 0, 0.03]),
        ball(0.09, [0, 0.06, 0.52], [1, 1, 0.5], 0xb08a3c),
      ],
      head: [
        ball(0.27, [0, 0.12, 0], [1.05, 0.95, 1], 0x9a8558, { spots: 0x6a5a3a }),
        ball(0.17, [0, 0.01, 0.16], [1.3, 0.55, 0.8], DARK),
        ball(0.2, [0, -0.08, 0.1], [1.25, 0.5, 1], 0x8a764e),
        ...teeth(0.0, 0.29, [-0.13, 0.13], true),
        ball(0.12, [0, 0.33, -0.04], [1.5, 0.5, 1.3], 0x3f5a2a),
      ],
      armL: [
        limb([0, 0, 0], [0.18, -0.42, 0.1], 0.16, 0x857049, { spots: 0x4d4030 }),
        ball(0.2, [0.2, -0.58, 0.14], [1, 1, 1], 0x96814f),
        tube(0.42, 0.42, 0.08, [0.3, -0.42, 0.22], 0x5a5e60, [Math.PI / 2, 0, -0.35], 18),
        ring(0.34, 0.035, [0.3, -0.42, 0.27], 0x83888a, [0, 0.0, 0]),
        box([0.5, 0.06, 0.06], [0.3, -0.42, 0.28], 0x83888a),
        box([0.06, 0.5, 0.06], [0.3, -0.42, 0.28], 0x83888a),
      ],
      armR: [limb([0, 0, 0], [-0.18, -0.42, 0.1], 0.16, 0x857049, { spots: 0x4d4030 }), ball(0.21, [-0.2, -0.58, 0.14], [1, 1, 1], 0x96814f)],
      legL: [limb([0, 0, 0], [0, -0.16, 0], 0.18, 0x4a3b2a), box([0.32, 0.14, 0.42], [0, -0.28, 0.06], 0x5d4c33)],
      legR: [limb([0, 0, 0], [0, -0.16, 0], 0.18, 0x4a3b2a), box([0.32, 0.14, 0.42], [0, -0.28, 0.06], 0x5d4c33)],
    },
    eyes: [
      { at: [0.1, 0.18, 0.24], r: 0.05, color: 0xffb347 },
      { at: [-0.1, 0.18, 0.24], r: 0.05, color: 0xffb347 },
    ],
  }),

  // Hat ein fertiges Modell. Nur falls das nicht lädt, steht hier jemand Dickes.
  schlot: () => DESIGNS.schlammwanst(),

  rohrkriecher: () => ({
    crawls: true,
    joints: { body: [0, 0.4, 0], head: [0, 0.62, 0.45], armL: [0.3, 0.6, 0.25], armR: [-0.3, 0.6, 0.25], legL: [0.2, 0.42, -0.35], legR: [-0.2, 0.42, -0.35] },
    shapes: {
      body: [
        ball(0.32, [0, 0.1, 0], [0.95, 0.8, 1.6], 0x4b7480, { spots: 0x274650 }),
        ...[0.32, 0.1, -0.12, -0.34].map((z, i) => cone(0.07, 0.24, [0, 0.4 - i * 0.03, z], 0x8fb4b4, [-0.5, 0, 0], 6)),
        ring(0.33, 0.05, [0, 0.1, -0.18], 0x8a4f2a, [0, 0, 0]),
        box([0.5, 0.2, 0.3], [0, -0.04, -0.4], 0x3b3344),
      ],
      head: [
        ball(0.32, [0, 0.16, 0.1], [1, 0.9, 1.1], 0x6a99a3, { spots: 0x37606c }),
        ball(0.24, [0, 0.04, 0.26], [1.1, 0.6, 0.9], DARK),
        ball(0.22, [0, -0.06, 0.2], [1.15, 0.4, 1.1], 0x588690),
        ...teeth(0.1, 0.45, [-0.15, -0.05, 0.05, 0.15]),
        ...teeth(-0.01, 0.42, [-0.1, 0.1], true),
        cone(0.09, 0.34, [0.3, 0.3, -0.02], 0x588690, [-0.6, 0, -0.9], 6),
        cone(0.09, 0.34, [-0.3, 0.3, -0.02], 0x588690, [-0.6, 0, 0.9], 6),
      ],
      armL: [limb([0, 0, 0], [0.22, -0.25, 0.1], 0.085, 0x5d8a94), limb([0.22, -0.25, 0.1], [0.14, -0.52, 0.36], 0.075, 0x6a99a3), ...[-0.07, 0, 0.07].map((x) => cone(0.035, 0.2, [0.14 + x, -0.54, 0.52], BONE, [Math.PI / 2, 0, 0], 5))],
      armR: [limb([0, 0, 0], [-0.22, -0.25, 0.1], 0.085, 0x5d8a94), limb([-0.22, -0.25, 0.1], [-0.14, -0.52, 0.36], 0.075, 0x6a99a3), ...[-0.07, 0, 0.07].map((x) => cone(0.035, 0.2, [-0.14 + x, -0.54, 0.52], BONE, [Math.PI / 2, 0, 0], 5))],
      legL: [limb([0, 0, 0], [0.18, -0.12, 0.14], 0.1, 0x3b3344), limb([0.18, -0.12, 0.14], [0.14, -0.36, -0.1], 0.075, 0x5d8a94)],
      legR: [limb([0, 0, 0], [-0.18, -0.12, 0.14], 0.1, 0x3b3344), limb([-0.18, -0.12, 0.14], [-0.14, -0.36, -0.1], 0.075, 0x5d8a94)],
    },
    eyes: [
      { at: [0.13, 0.25, 0.38], r: 0.07, color: 0x8ff2ff },
      { at: [-0.13, 0.25, 0.38], r: 0.07, color: 0x8ff2ff },
    ],
  }),

  grabenbrecher: () => ({
    joints: { body: [0, 0.45, 0], head: [0, 1.08, 0.06], armL: [0.36, 0.98, 0], armR: [-0.36, 0.98, 0], legL: [0.16, 0.45, 0], legR: [-0.16, 0.45, 0] },
    shapes: {
      body: [
        ball(0.36, [0, 0.32, 0], [1.05, 1.05, 0.8], 0x6a6a42, { spots: 0x45482e }),
        box([0.1, 0.72, 0.62], [0, 0.32, 0], 0x33261a, [0, 0, 0.75]),
        box([0.62, 0.12, 0.56], [0, 0.04, 0], 0x33261a),
        ball(0.07, [0, 0.05, 0.29], [1.2, 1, 0.5], 0xb98f3f),
        box([0.15, 0.16, 0.12], [0.2, 0.02, 0.28], 0x574a2e),
        ball(0.18, [0.34, 0.55, 0], [1.1, 0.8, 1.1], 0x55583a),
        ball(0.18, [-0.34, 0.55, 0], [1.1, 0.8, 1.1], 0x55583a),
      ],
      head: [
        ball(0.29, [0, 0.16, 0], [1, 1, 0.95], 0x8f9a5e, { spots: 0x606b3c }),
        ball(0.32, [0, 0.27, -0.02], [1.05, 0.75, 1.05], 0x4a5140, { spots: 0x7a4a2c }),
        tube(0.4, 0.42, 0.045, [0, 0.24, 0], 0x3b4234, [0.08, 0, 0], 20),
        ball(0.15, [0, 0.03, 0.2], [1.2, 0.5, 0.7], DARK),
        ball(0.17, [0, -0.05, 0.12], [1.3, 0.5, 1], 0x7f8a52),
        ...teeth(0.02, 0.3, [-0.09, 0.0, 0.1], true),
      ],
      armL: [limb([0, 0, 0], [0.12, -0.34, 0.12], 0.1, 0x6a6a42), ball(0.12, [0.13, -0.45, 0.17], [1, 1, 1], 0x8f9a5e)],
      armR: [
        limb([0, 0, 0], [-0.12, -0.32, 0.2], 0.1, 0x6a6a42),
        ball(0.12, [-0.13, -0.42, 0.25], [1, 1, 1], 0x8f9a5e),
        limb([-0.13, -0.8, 0.25], [-0.13, 0.42, 0.25], 0.035, 0x6b4a2b),
        box([0.32, 0.4, 0.05], [-0.13, 0.6, 0.25], 0x9aa3a5),
        cone(0.2, 0.2, [-0.13, 0.88, 0.25], 0xc3cccd, [0, Math.PI / 4, 0], 4),
      ],
      legL: [limb([0, 0, 0], [0.02, -0.26, 0], 0.11, 0x45482e), box([0.2, 0.18, 0.32], [0.02, -0.36, 0.05], 0x261d16)],
      legR: [limb([0, 0, 0], [-0.02, -0.26, 0], 0.11, 0x45482e), box([0.2, 0.18, 0.32], [-0.02, -0.36, 0.05], 0x261d16)],
    },
    eyes: [
      { at: [0.11, 0.16, 0.26], r: 0.05, color: 0xff7a42 },
      { at: [-0.11, 0.16, 0.26], r: 0.05, color: 0xff7a42 },
    ],
  }),

  knochenschuetze: () => ({
    joints: { body: [0, 0.48, 0], head: [0, 1.12, 0.05], armL: [0.26, 0.98, 0.02], armR: [-0.26, 0.98, 0.02], legL: [0.12, 0.48, 0], legR: [-0.12, 0.48, 0] },
    shapes: {
      body: [
        limb([0, 0, 0], [0, 0.55, 0], 0.06, BONE),
        ...[0.2, 0.32, 0.44].map((y, i) => ring(0.17 + i * 0.025, 0.035, [0, y, 0.02], BONE, [Math.PI / 2, 0, 0])),
        ball(0.16, [0, 0.02, 0], [1.2, 0.6, 0.9], 0x4a3a5e),
        ball(0.36, [0, 0.3, -0.18], [0.95, 1.35, 0.42], 0x4a3a66, { spots: 0x2c2240 }),
        ball(0.26, [0, 0.56, -0.02], [1.2, 0.35, 1], 0x59467c),
        box([0.14, 0.34, 0.12], [0.22, 0.16, -0.24], 0x5a3d25, [0, 0, 0.3]),
      ],
      head: [
        ball(0.27, [0, 0.18, 0], [1, 0.95, 1], 0xd9cda6, { spots: 0xa79a74 }),
        box([0.26, 0.14, 0.2], [0, 0.0, 0.11], 0xc9bc95),
        ...[-0.08, 0, 0.08].map((x) => box([0.018, 0.12, 0.02], [x, 0.0, 0.22], DARK)),
        ball(0.09, [0.1, 0.18, 0.21], [1, 1, 0.6], DARK),
        ball(0.09, [-0.1, 0.18, 0.21], [1, 1, 0.6], DARK),
        tube(0.48, 0.5, 0.04, [0, 0.32, 0], 0x2f2540, [0.12, 0, 0.06], 20),
        tube(0.22, 0.28, 0.24, [0, 0.44, -0.02], 0x3b2f52, [0.12, 0, 0.06], 14),
        ring(0.275, 0.03, [0, 0.36, 0], 0x9b2d2d, [Math.PI / 2 + 0.12, 0, 0]),
      ],
      armL: [limb([0, 0, 0], [0.1, -0.26, 0.1], 0.05, BONE), limb([0.1, -0.26, 0.1], [-0.1, -0.24, 0.42], 0.045, BONE), ball(0.075, [-0.12, -0.24, 0.46], [1, 1, 1], BONE)],
      armR: [
        limb([0, 0, 0], [-0.1, -0.28, 0.02], 0.05, BONE),
        limb([-0.1, -0.28, 0.02], [0.02, -0.26, 0.24], 0.045, BONE),
        box([0.08, 0.16, 0.4], [0.04, -0.25, 0.1], 0x6b4526, [0.12, 0, 0]),
        limb([0.04, -0.19, 0.25], [0.04, -0.17, 1.0], 0.032, 0x6d7478),
        tube(0.045, 0.045, 0.26, [0.04, -0.09, 0.34], 0x3a4044, [Math.PI / 2, 0, 0]),
        tube(0.055, 0.055, 0.1, [0.04, -0.17, 1.02], 0x4a5054, [Math.PI / 2, 0, 0]),
      ],
      legL: [limb([0, 0, 0], [0.02, -0.34, 0], 0.05, BONE), box([0.15, 0.12, 0.28], [0.02, -0.42, 0.05], 0x2f2540)],
      legR: [limb([0, 0, 0], [-0.02, -0.34, 0], 0.05, BONE), box([0.15, 0.12, 0.28], [-0.02, -0.42, 0.05], 0x2f2540)],
    },
    eyes: [
      { at: [0.1, 0.18, 0.25], r: 0.04, color: 0xff5050 },
      { at: [-0.1, 0.18, 0.25], r: 0.04, color: 0xff5050 },
    ],
  }),

  blindgaenger: () => ({
    joints: { body: [0, 0.38, 0], head: [0, 1.02, 0.08], armL: [0.42, 0.88, 0.02], armR: [-0.42, 0.88, 0.02], legL: [0.17, 0.38, 0], legR: [-0.17, 0.38, 0] },
    shapes: {
      body: [
        ball(0.44, [0, 0.32, 0], [1, 0.92, 0.88], 0xa0664a, { spots: 0x6a3c2e }),
        ...[-0.24, -0.08, 0.08, 0.24].map((x) => tube(0.075, 0.075, 0.4, [x, 0.28, 0.39 - Math.abs(x) * 0.35], 0xc23a24, [0, 0, 0], 10)),
        box([0.76, 0.08, 0.2], [0, 0.32, 0.37], 0x2c2119),
        box([0.76, 0.06, 0.2], [0, 0.18, 0.37], 0x2c2119),
        tube(0.17, 0.17, 0.62, [0, 0.42, -0.42], 0x575d42, [0, 0, 0.15], 14),
        cone(0.17, 0.22, [-0.06, 0.84, -0.42], 0x9c3524, [0, 0, 0.15], 14),
      ],
      head: [
        ball(0.31, [0, 0.16, 0], [1, 0.95, 0.98], 0xc08866, { spots: 0x8a5440 }),
        ball(0.18, [0, 0.03, 0.2], [1.25, 0.6, 0.7], DARK),
        ball(0.18, [0, -0.07, 0.13], [1.3, 0.45, 1], 0xae7857),
        ...teeth(0.09, 0.33, [-0.11, 0.04, 0.13]),
        limb([0.0, 0.42, 0], [0.09, 0.62, 0], 0.025, 0xd6bd7c),
        limb([0.09, 0.62, 0], [0.0, 0.76, 0.03], 0.022, 0xd6bd7c),
        box([0.18, 0.03, 0.03], [0.16, 0.35, 0.22], 0x5a2f26, [0, 0.4, 0.6]),
      ],
      armL: [limb([0, 0, 0], [0.16, -0.28, 0.12], 0.115, 0xa0664a), ball(0.14, [0.18, -0.4, 0.17], [1, 1, 1], 0xc08866)],
      armR: [limb([0, 0, 0], [-0.16, -0.28, 0.12], 0.115, 0xa0664a), ball(0.14, [-0.18, -0.4, 0.17], [1, 1, 1], 0xc08866)],
      legL: [limb([0, 0, 0], [0.02, -0.2, 0], 0.12, 0x46372c), box([0.21, 0.14, 0.32], [0.02, -0.31, 0.05], 0x241a14)],
      legR: [limb([0, 0, 0], [-0.02, -0.2, 0], 0.12, 0x46372c), box([0.21, 0.14, 0.32], [-0.02, -0.31, 0.05], 0x241a14)],
    },
    eyes: [
      { at: [0.12, 0.23, 0.27], r: 0.065, color: 0xffd35a },
      { at: [-0.12, 0.23, 0.27], r: 0.05, color: 0xffd35a },
      { at: [0.0, 0.78, 0.03], r: 0.055, color: 0xff9a3a },
    ],
  }),

  /** Du selbst: halb Mensch, halb Zombie, im Kapuzenmantel mit Laterne. */
  held: () => ({
    joints: { body: [0, 0.5, 0], head: [0, 1.2, 0.03], armL: [0.28, 1.08, 0], armR: [-0.28, 1.08, 0], legL: [0.13, 0.5, 0], legR: [-0.13, 0.5, 0] },
    shapes: {
      body: [
        ball(0.32, [0, 0.36, 0], [0.95, 1.2, 0.75], 0x33424c, { spots: 0x1f2a32 }),
        ...[-0.2, 0, 0.2].map((x) => box([0.24, 0.55, 0.05], [x, -0.12, -0.18], 0x28343d, [0.12, 0, x * 0.4])),
        box([0.52, 0.09, 0.46], [0, 0.08, 0], 0x4a2f1d),
        ball(0.24, [0, 0.64, -0.04], [1.15, 0.5, 1.1], 0x7a2430),
      ],
      head: [
        ball(0.25, [0.012, 0.17, 0], [0.9, 1, 0.95], 0xd9a47e),
        ball(0.25, [-0.03, 0.17, 0.004], [0.9, 1.01, 0.96], 0x7fa04a, { spots: 0x567531 }),
        ball(0.29, [0, 0.27, -0.09], [1.05, 1, 0.95], 0x33424c),
        cone(0.16, 0.3, [0, 0.42, -0.26], 0x28343d, [-1.1, 0, 0]),
        box([0.14, 0.025, 0.03], [0, 0.05, 0.23], DARK),
        ball(0.026, [0.1, 0.2, 0.22], [1, 1, 0.6], DARK),
      ],
      armL: [limb([0, 0, 0], [0.1, -0.34, 0.08], 0.085, 0x33424c), ball(0.085, [0.1, -0.45, 0.12], [1, 1, 1], 0xd9a47e)],
      armR: [
        limb([0, 0, 0], [-0.12, -0.26, 0.2], 0.085, 0x33424c),
        ball(0.09, [-0.13, -0.33, 0.28], [1, 1, 1], 0x7fa04a),
        ring(0.07, 0.015, [-0.13, -0.45, 0.32], 0x8a7440),
        box([0.17, 0.05, 0.17], [-0.13, -0.53, 0.32], 0x8a7440),
        box([0.17, 0.05, 0.17], [-0.13, -0.79, 0.32], 0x8a7440),
      ],
      legL: [limb([0, 0, 0], [0.01, -0.32, 0], 0.095, 0x2a2622), box([0.18, 0.14, 0.3], [0.01, -0.43, 0.05], 0x3b2718)],
      legR: [limb([0, 0, 0], [-0.01, -0.32, 0], 0.095, 0x2a2622), box([0.18, 0.14, 0.3], [-0.01, -0.43, 0.05], 0x3b2718)],
    },
    eyes: [{ at: [-0.1, 0.2, 0.22], r: 0.045, color: 0xb8ff5a }],
  }),
};

const PARTS: Part[] = ['body', 'head', 'armL', 'armR', 'legL', 'legR'];
const eyeGeometry = new SphereGeometry(1, 8, 6);

/** Formen einmal je Figur bauen und danach teilen: So bleiben auch 40 Zombies flüssig. */
const models = new Map<FigureId, { design: Design; parts: Record<Part, Group>; material: MeshToonMaterial }>();
function model(id: FigureId) {
  let built = models.get(id);
  if (!built) {
    const design = DESIGNS[id]();
    const material = paintMaterial();
    const parts = {} as Record<Part, Group>;
    for (const part of PARTS) parts[part] = solid(design.shapes[part], material);
    built = { design, parts, material };
    models.set(id, built);
  }
  return built;
}

export class PlaceholderFigure implements Figure {
  readonly root = new Group();
  readonly remains: Remains;
  walking = 0;
  puff = 0;
  private flash = 0;
  /** Zuckt nach einem Treffer zurück, klingt von selbst ab. */
  private recoil = 0;
  private move: Move | null = null;
  private moveTime = 0;
  private dying = false;
  private readonly crawls: boolean;
  private readonly inner = new Group();
  private readonly rig: Rig;
  private readonly joints: Record<Part, Vec>;
  private readonly material: MeshToonMaterial;
  private readonly ink = new MeshBasicMaterial({ color: 0x07080a, side: BackSide });
  private readonly melt: Dissolve;
  private readonly eyes: Mesh[] = [];
  private readonly glow: SpriteMaterial[] = [];
  private readonly phase = Math.random() * 6;

  constructor(private readonly id: FigureId) {
    const { design, parts, material } = model(id);
    this.crawls = !!design.crawls;
    this.joints = design.joints;
    this.remains = remainsOf(id);
    this.melt = new Dissolve(this.remains.color);
    this.material = this.melt.apply(material.clone());
    this.melt.apply(this.ink);
    this.rig = { inner: this.inner, ...parts }; // Teile kommen gleich als Kopien
    for (const part of PARTS) {
      const group = parts[part].clone();
      const [body, hull] = group.children as Mesh[];
      body.material = this.material;
      hull.material = this.ink;
      this.melt.shadow(body);
      this.rig[part] = group;
      this.inner.add(group);
    }
    for (const eye of design.eyes) {
      const ball = new Mesh(eyeGeometry, eyeMaterial(eye.color));
      ball.scale.setScalar(eye.r);
      ball.position.set(...eye.at);
      const shine = new SpriteMaterial({ map: glowTexture(), color: eye.color, opacity: 0.55, blending: AdditiveBlending, depthWrite: false });
      const halo = new Sprite(shine);
      halo.scale.setScalar(eye.r * 6);
      halo.position.set(eye.at[0], eye.at[1], eye.at[2] + 0.06);
      this.glow.push(shine);
      this.eyes.push(ball);
      this.rig.head.add(ball, halo);
    }
    this.root.add(this.inner);
    this.update(0, 0);
  }

  makeGhost(): void {
    this.material.transparent = true;
    this.material.opacity = 0.6;
    for (const part of PARTS) {
      this.rig[part].children[0].castShadow = false;
      this.rig[part].children[1].visible = false;
    }
  }

  attack(): void {
    this.start(MOVES[this.id]?.attack ?? CLUMSY);
  }

  special(): void {
    this.start(MOVES[this.id]?.special ?? CLUMSY);
  }

  private start(move: Move): void {
    if (this.dying) return;
    this.move = move;
    this.moveTime = 0;
  }

  hit(): void {
    this.flash = 1;
    this.recoil = 1;
  }

  die(): number {
    const move = DEATHS[this.id] ?? DEATHS.schlurfer!;
    this.start(move);
    this.dying = true;
    return move.seconds;
  }

  dissolve(amount: number): void {
    this.melt.set(amount);
    const light = Math.max(0, 1 - amount * 2); // Augen erlöschen zuerst
    for (const eye of this.eyes) eye.visible = light > 0;
    for (const shine of this.glow) shine.opacity = 0.55 * light;
  }

  middle(): Vector3 {
    const sum = new Vector3();
    const at = new Vector3();
    for (const part of PARTS) sum.add(this.rig[part].getWorldPosition(at));
    return sum.divideScalar(PARTS.length);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.material.dispose();
    this.ink.dispose();
    this.melt.dispose();
    for (const shine of this.glow) shine.dispose();
  }

  update(dt: number, time: number): void {
    this.flash = Math.max(0, this.flash - dt * 5);
    this.recoil *= Math.exp(-9 * dt);
    this.puff *= Math.exp(-3 * dt);

    const t = time + this.phase;
    const { rig, inner } = this;
    const alive = this.dying ? 0 : 1;
    const w = this.walking * alive;
    const stride = Math.sin(t * 9) * w;
    const breath = Math.sin(t * 2.1) * alive;
    const sway = Math.sin(t * 1.3) * (1 - w) * alive;

    // Grundhaltung: atmen, schwanken, laufen. Die laufende Bewegung kommt obendrauf.
    for (const part of PARTS) rig[part].position.set(...this.joints[part]);
    inner.position.set(0, Math.abs(Math.sin(t * 9)) * 0.08 * w, -this.recoil * 0.14);
    inner.rotation.set(w * 0.12 - this.recoil * 0.22, 0, sway * 0.035 + stride * 0.08);
    inner.scale.set(1 + this.puff * 0.3, 1 + this.puff * 0.1 + breath * 0.012, 1 + this.puff * 0.3);
    const reach = this.crawls ? 0.5 : 1;
    rig.body.scale.set(1 + breath * 0.02, 1, 1 + breath * 0.03);
    rig.body.rotation.set(0, 0, 0);
    rig.head.rotation.set(breath * 0.05 - this.recoil * 0.4, sway * 0.16, sway * 0.09 - stride * 0.06);
    rig.armL.rotation.set(stride * 0.8 * reach + breath * 0.06, 0, 0.05 + breath * 0.03);
    rig.armR.rotation.set(-stride * 0.8 * reach - breath * 0.06, 0, -0.05 - breath * 0.03);
    rig.legL.rotation.set(-stride * 0.75, 0, 0);
    rig.legR.rotation.set(stride * 0.75, 0, 0);

    if (this.move) {
      this.moveTime += dt;
      this.move.pose(rig, Math.min(1, this.moveTime / this.move.seconds));
      if (this.moveTime >= this.move.seconds && !this.dying) this.move = null;
    }
    this.material.emissive.setRGB(1, 0.4, 0.25);
    this.material.emissiveIntensity = this.flash * 0.55;
  }
}

const eyeMaterials = new Map<number, MeshBasicMaterial>();
function eyeMaterial(color: number): MeshBasicMaterial {
  let material = eyeMaterials.get(color);
  if (!material) eyeMaterials.set(color, (material = new MeshBasicMaterial({ color, toneMapped: false })));
  return material;
}
