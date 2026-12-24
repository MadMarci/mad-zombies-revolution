import { Group, PointLight, Vector3 } from 'three';
import type { UnitId } from '../game/units';
import { createFigure, sizeOf, type Figure } from './figure';
import { bonePile, crate, deadTree, fence, fireBarrel, glowSprite, ground, groundGlow, mist, nightScene, prop, tombstone, turnTo } from './scenery';
import { ball, box, cone, limb, seeded, tube, type Vec } from './shapes';
import type { Place } from './stage';

const windowGlow = 0x9dff57;

/** Die Gruft: schiefe Kapelle mit leuchtenden Fenstern, hier wohnt die Sammlung. */
function crypt(): Group {
  const stone = 0x6b7276;
  const roof = 0x4d3f6b;
  const wood = 0x55381f;
  const moss = { spots: 0x4b5d3a };
  const building = prop(
    [
      box([3.7, 0.4, 3.1], [0, 0.2, 0], 0x555a58, [0, 0, 0], moss),
      box([3, 1.9, 2.4], [0, 1.3, 0], stone, [0, 0, 0.015], moss),
      ...[-1.5, 1.5].flatMap((x) => [-1.2, 1.2].map((z) => box([0.36, 2.2, 0.36], [x, 1.3, z], 0x82898a, [0, 0, 0], moss))),
      // Dach aus versetzten Schindelreihen
      ...[0, 1, 2, 3].flatMap((i) =>
        [-1, 1].map((s) => box([3.7 - i * 0.05, 0.16, 0.62], [0, 2.42 + i * 0.36, s * (1.3 - i * 0.36)], roof, [s * 0.78, 0, 0.02 * (i % 2 ? 1 : -1)], { spots: 0x2f4a48 })),
      ),
      box([3.5, 0.18, 0.24], [0, 3.72, 0], 0x342a4c),
      // Turm
      box([1.15, 3.6, 1.15], [1.35, 2.2, -0.5], 0x747b7d, [0, 0, -0.05], moss),
      box([1.4, 0.2, 1.4], [1.45, 4.05, -0.5], 0x82898a, [0, 0, -0.05]),
      cone(1.05, 1.9, [1.52, 5.05, -0.5], roof, [0, Math.PI / 4, -0.09], 4),
      limb([1.6, 5.9, -0.5], [1.63, 6.5, -0.5], 0.04, 0x9b8a4a),
      limb([1.42, 6.25, -0.5], [1.82, 6.25, -0.5], 0.04, 0x9b8a4a),
      // Portal
      box([1.25, 1.75, 0.25], [-0.35, 1.1, 1.3], 0x82898a, [0, 0, 0], moss),
      box([0.86, 1.4, 0.16], [-0.35, 0.95, 1.42], wood),
      tube(0.62, 0.62, 0.26, [-0.35, 1.95, 1.3], 0x82898a, [Math.PI / 2, 0, 0], 18),
      ...[-0.6, -0.35, -0.1].map((x) => box([0.05, 1.4, 0.05], [x, 0.95, 1.51], 0x2d2118)),
      box([1.5, 0.22, 0.5], [-0.35, 0.12, 1.75], 0x6b7276),
      // Fledermausflügel als eigenes Wahrzeichen über dem Tor
      ball(0.2, [-0.35, 2.62, 1.42], [1, 1.1, 0.6], 0xcfc29c),
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => cone(0.11, 0.85 - i * 0.16, [-0.35 + s * (0.42 + i * 0.05), 2.78 - i * 0.2, 1.4], 0x7a2430, [0, 0, -s * (1.05 + i * 0.32)], 4))),
    ],
    [0, 0, 0],
  );
  for (const [x, y, z] of [[0.75, 1.5, 1.24], [1.35, 2.9, 0.12], [-1.12, 1.5, 1.24]] as Vec[]) {
    building.add(prop([box([0.34, 0.62, 0.06], [x, y, z], 0x1c2418)], [0, 0, 0]));
    for (const size of [0.5, 1.1]) {
      const glow = glowSprite(windowGlow, size < 1 ? 1 : 0.5);
      glow.scale.set(size * 0.8, size * 1.3, 1);
      glow.position.set(x, y, z + 0.1);
      building.add(glow);
    }
  }
  const light = new PointLight(windowGlow, 10, 6, 1.7);
  light.position.set(0.3, 1.4, 2.4);
  building.add(light);
  return building;
}

/** Das Stadttor: hier beginnt jeder Kampf. */
const gate = () =>
  prop(
    [
      ...[-1.25, 1.25].flatMap((x) => [
        box([0.8, 2.7, 0.8], [x, 1.35, 0], 0x74706a, [0, 0, x * 0.02], { spots: 0x515c42 }),
        box([1, 0.2, 1], [x * 1.02, 2.75, 0], 0x8a857c),
        cone(0.5, 0.6, [x * 1.02, 3.12, 0], 0x4a4440, [0, Math.PI / 4, 0], 4),
      ]),
      box([2, 0.12, 0.1], [0, 2.4, 0], 0x33373c),
      // linker Flügel steht offen
      ...[0, 1, 2, 3].map((i) => tube(0.035, 0.035, 2, [0.2 + i * 0.22, 1.1, 0], 0x33373c, [0, 0, 0], 5)),
      ...[0, 1, 2, 3].map((i) => tube(0.035, 0.035, 2, [-0.82, 1.1, 0.12 + i * 0.22], 0x33373c, [0, 0, 0], 5)),
      box([0.82, 0.07, 0.07], [0.5, 1.7, 0], 0x33373c),
      box([0.07, 0.07, 0.82], [-0.82, 1.7, 0.42], 0x33373c),
      ball(0.17, [0, 2.55, 0.1], [1, 1, 1], 0xcfc29c),
    ],
    [6.1, 0, -1.1],
    -0.45,
  );

/** Das Massengrab, aus dem du geklettert bist. */
function pit(): Group {
  const random = seeded(6);
  const group = prop(
    [
      ...Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return ball(0.5, [Math.cos(a) * 1.75, 0.05, Math.sin(a) * 1.25], [1.1, 0.55 + random() * 0.4, 0.9], 0x4b3f2e, { spots: 0x33402a });
      }),
      limb([0.5, 0, 0.4], [0.75, 0.75, 0.55], 0.075, 0x7f9f48),
      ball(0.1, [0.78, 0.85, 0.57], [1, 1, 1], 0x8fae55),
      limb([-0.7, 0, 0.1], [-0.6, 0.5, 0.2], 0.07, 0x6a99a3),
      ball(0.1, [-0.58, 0.58, 0.22], [1, 1, 1], 0x6a99a3),
      limb([1.5, 0.3, 1.3], [2.1, 1.3, 1.0], 0.05, 0x6b4a2b),
      box([0.3, 0.4, 0.06], [2.2, 1.5, 0.95], 0x8f989a, [0, 0, -0.5]),
    ],
    [-5.6, 0, 0.9],
  );
  const slime = groundGlow(0x6fdc3a, 4.2, 0.85);
  slime.scale.y = 0.75;
  const light = new PointLight(0x86f046, 14, 6.5, 1.6);
  light.position.y = 0.9;
  group.add(slime, light);
  return group;
}

interface Walker {
  figure: Figure;
  goal: Vector3;
  rest: number;
}

export class Base implements Place {
  readonly scene = nightScene(12);
  readonly target = new Vector3(0.1, 1.1, 0);
  readonly direction = new Vector3(0, 0.92, 1);
  readonly width = 16;
  readonly height = 10.4;
  /** Wo die Schilder der Orte hängen. */
  readonly signs = { crypt: new Vector3(-0.4, 0.2, 0.1), gate: new Vector3(6.1, 0.35, -0.6) };
  private readonly fire = fireBarrel([2.9, 0, 2.6]);
  private readonly fog = mist(8, 24, 14, 12);
  private readonly hero = createFigure('held');
  private readonly herd = new Group();
  private walkers: Walker[] = [];

  constructor() {
    const { scene } = this;
    const home = crypt();
    home.position.set(0, 0, -2.2);
    home.scale.setScalar(1.12);
    this.hero.root.position.set(1.7, 0, 1.7);
    this.hero.root.rotation.y = 0.25;
    scene.add(
      ground({
        seed: 4,
        size: 52,
        dirt: ['#4b4552', '#5d5560', '#3b3645', '#665c60'],
        grass: ['#28504c', '#356058', '#1f4140', '#4a7352', '#2d5a4a'],
        growth: (x, z) => {
          const path = Math.min(Math.abs(z - 1.1 + x * 0.12) / 1.5, Math.hypot(x + 0.3, z - 0.6) / 2.6);
          return Math.min(1, path * 0.75);
        },
      }),
      home,
      gate(),
      pit(),
      this.hero.root,
      this.herd,
      this.fire.object,
      this.fog.object,
      deadTree([-7.6, 0, -4], 3, 1.6),
      deadTree([-3.7, 0, -5.4], 17, 1.3),
      deadTree([4.3, 0, -5], 8, 1.5),
      deadTree([8.8, 0, -4.6], 5, 1.5),
      deadTree([8.6, 0, 3.6], 25, 1.1),
      fence(4.6, [-6, 0, -3.1], 0.12),
      fence(3.6, [3.6, 0, -3.3], -0.25),
      tombstone([-3.2, 0, -1.9], 0.3, 1),
      tombstone([-4.3, 0, -1.5], 0.1, 0),
      tombstone([-3.4, 0, 3.6], 0.3, 2),
      tombstone([-7.6, 0, 3.4], 0.5, 1),
      tombstone([3.3, 0, -1.2], -0.3, 2),
      tombstone([6.6, 0, 3], -0.3, 3),
      crate([3.8, 0, 2.3], 0.4, 0.8),
      crate([4.4, 0, 2.9], 1.1, 0.6),
      bonePile([-1.8, 0, 3.8]),
      bonePile([5, 0, 0.9]),
    );
  }

  /** Deine Zombies schlurfen in der Basis herum. */
  setHerd(units: UnitId[]): void {
    for (const { figure } of this.walkers) figure.dispose();
    this.walkers = units.map((unit, i) => {
      const figure = createFigure(unit);
      figure.root.position.set(-3 + i * 1.15, 0, 2.6 + (i % 2) * 1.1);
      figure.root.scale.setScalar(sizeOf(unit) * 1.07);
      this.herd.add(figure.root);
      return { figure, goal: figure.root.position.clone(), rest: 1 + i * 0.8 };
    });
  }

  update(dt: number, time: number): void {
    this.fire.update(time);
    this.fog.update(dt);
    this.hero.update(dt, time);
    for (const walker of this.walkers) {
      const { root } = walker.figure;
      const way = walker.goal.clone().sub(root.position);
      const far = way.length();
      if (far > 0.08) {
        root.position.addScaledVector(way.normalize(), Math.min(far, dt * 0.75));
        turnTo(root, Math.atan2(way.x, way.z), dt);
        walker.figure.walking = Math.min(0.55, walker.figure.walking + dt * 2);
      } else {
        walker.figure.walking = Math.max(0, walker.figure.walking - dt * 2);
        walker.rest -= dt;
        if (walker.rest <= 0) {
          walker.rest = 2 + Math.random() * 5;
          walker.goal.set(-4 + Math.random() * 7.6, 0, 2.4 + Math.random() * 1.9);
        }
      }
      walker.figure.update(dt, time);
    }
  }
}
