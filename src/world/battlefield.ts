import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { cellCenter, COLS, ROWS, type Cell, type Side } from '../game/battle/sim';
import { Effects } from './effects';
import { createFigure } from './figure';
import { bonePile, crate, deadTree, fence, fireBarrel, ground, mist, nightScene, ruinWall, tombstone } from './scenery';
import { canvasTexture } from './shapes';
import type { Place, Stage } from './stage';

/** So weit kippen die Figuren zur Kamera, die schräg von oben schaut. */
export const LEAN = -0.18;

const TILE_X = 1.6;
const TILE_Z = 1.26;

export type TileLook = 'none' | 'hint' | 'hover' | 'blocked' | 'enemy';
const LOOKS: Record<Exclude<TileLook, 'none'>, { color: number; opacity: number }> = {
  hint: { color: 0xbfe6a0, opacity: 0.22 },
  hover: { color: 0xa6ff4a, opacity: 0.9 },
  blocked: { color: 0xff5a3c, opacity: 0.6 },
  enemy: { color: 0xff8a6a, opacity: 0.4 },
};

export const tileKey = (side: Side, { row, col }: Cell) => `${side}-${row}-${col}`;

/** Rechnet Felder des Regelwerks in die 3D-Welt um. */
export const toWorld = (x: number, y: number) => new Vector3((x - COLS / 2) * TILE_X, 0, y * TILE_Z);

export class Battlefield implements Place {
  readonly scene = nightScene(11);
  readonly target = new Vector3(0, 0.3, 0.55);
  readonly direction = new Vector3(0, 1, 1);
  readonly width = 9.5;
  readonly height = 9;
  /** Figuren dieses Kampfs. Wird vor jedem Kampf geleert. */
  readonly actors = new Group();
  readonly effects: Effects;
  private readonly tiles = new Map<string, Mesh<PlaneGeometry, MeshBasicMaterial>>();
  private readonly fires = [fireBarrel([-5.1, 0, -5.4]), fireBarrel([5.2, 0, -5.2]), fireBarrel([5.3, 0, 4.2])];
  private readonly fog = mist(7, 24, 14, 5);
  private readonly hero = createFigure('held');

  constructor(private readonly stage: Stage) {
    const { scene } = this;
    this.effects = new Effects(stage, scene);
    // Du selbst schaust vom Rand aus zu und lenkst die Horde.
    this.hero.root.position.set(-5.3, 0, 4.4);
    this.hero.root.rotation.y = 2.3;
    scene.add(
      ground({
        seed: 11,
        size: 44,
        dirt: ['#4e4856', '#5c5563', '#403b4a', '#675d63', '#373342'],
        grass: ['#2f4a52', '#3b5c5a', '#26394a', '#46684f'],
        growth: (x, z) => Math.hypot(x / 5.6, z / 7.2) ** 3 * 0.55 + Math.sin(x * 1.3 + z) * 0.08,
      }),
      this.hero.root,
      ruinWall(5, [-3.2, 0, -7.1], 0.05, 3),
      ruinWall(4, [3.4, 0, -7.3], -0.1, 8),
      ruinWall(3.6, [-6.6, 0, -2.6], 1.5, 21),
      ruinWall(2.5, [7, 0, 0.6], 1.7, 33),
      fence(4.4, [6.5, 0, -3], 1.5),
      fence(3.4, [-6.9, 0, 1.6], 1.6),
      deadTree([-7.7, 0, -5.6], 4, 1.4),
      deadTree([7.9, 0, -5.8], 9, 1.5),
      deadTree([-8.4, 0, 3.2], 25, 1.1),
      deadTree([8.8, 0, 3.6], 14, 1.2),
      tombstone([0.4, 0, -6.8], 0.1, 1),
      tombstone([-8, 0, -1], 0.4, 0),
      tombstone([-8.6, 0, 0.6], 0.3, 1),
      tombstone([7.9, 0, -1.2], -0.4, 2),
      tombstone([8.6, 0, 1.6], -0.3, 3),
      tombstone([6.7, 0, 2.9], -0.4, 1),
      crate([-6.5, 0, 4.9], 0.3, 1),
      crate([-6.7, 0, 3.7], 0.9, 0.7),
      crate([6.4, 0, 4.7], -0.4, 0.9),
      bonePile([-5.2, 0, 0.4]),
      bonePile([5.1, 0, -1.4]),
      this.fog.object,
      this.actors,
    );
    for (const fire of this.fires) scene.add(fire.object);

    const frame = canvasTexture(128, 128, (c) => {
      c.lineWidth = 7;
      c.strokeStyle = '#fff';
      c.fillStyle = '#ffffff50';
      c.beginPath();
      c.roundRect(8, 8, 112, 112, 20);
      c.fill();
      c.stroke();
    });
    const plane = new PlaneGeometry(TILE_X * 0.94, TILE_Z * 0.94);
    for (const side of ['a', 'b'] as const) {
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const tile = new Mesh(plane, new MeshBasicMaterial({ map: frame, transparent: true, depthWrite: false }));
          tile.rotation.x = -Math.PI / 2;
          tile.position.copy(this.cellPosition(side, { row, col })).setY(0.03);
          tile.visible = false;
          scene.add(tile);
          this.tiles.set(tileKey(side, { row, col }), tile);
        }
      }
    }
  }

  cellPosition(side: Side, cell: Cell): Vector3 {
    const { x, y } = cellCenter(side, cell);
    return toWorld(x, y);
  }

  /** Felder sind normal unsichtbar und leuchten nur, wenn sie gerade zählen. */
  lookAt(key: string, look: TileLook): void {
    const tile = this.tiles.get(key)!;
    tile.visible = look !== 'none';
    if (look === 'none') return;
    tile.material.color.set(LOOKS[look].color);
    tile.material.opacity = LOOKS[look].opacity;
  }

  /** Die vier Ecken eines Felds auf dem Bildschirm: links oben, rechts oben, rechts unten, links unten. */
  cellCorners(side: Side, cell: Cell): { x: number; y: number }[] {
    const p = this.cellPosition(side, cell);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dz]) =>
      this.stage.project(new Vector3(p.x + (dx * TILE_X) / 2, 0, p.z + (dz * TILE_Z) / 2)),
    );
  }

  update(dt: number, time: number): void {
    for (const fire of this.fires) fire.update(time);
    this.fog.update(dt);
    this.hero.update(dt, time);
  }

  /** Räumt Reste ab, die ein abgebrochener Kampf liegen ließ. */
  reset(): void {
    this.actors.clear();
    this.effects.clear();
    for (const key of this.tiles.keys()) this.lookAt(key, 'none');
  }
}
