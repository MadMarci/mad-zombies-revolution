import {
  CircleGeometry,
  DirectionalLight,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  QuadraticBezierCurve3,
  Texture,
  Vector3,
  type Scene,
} from 'three';
import { createFigure } from './figure';
import { glowSprite, mist, nightScene, turnTo } from './scenery';
import type { Vec } from './shapes';
import type { Place, Stage } from './stage';

/** Weg von einem Kreis zum nächsten. `bend` biegt ihn zur Seite. */
export interface Link {
  from: string;
  to: string;
  bend: number;
}

/** Zustand eines Wegs: gegangen, frei zum Gehen, noch versperrt. */
export type TrailLook = 'walked' | 'open' | 'closed';
const TRAIL: Record<TrailLook, number> = { walked: 0xa6ee3f, open: 0xffe9b8, closed: 0x6d6480 };

/** Leicht gebogener Weg zwischen zwei Orten. */
function trailCurve(a: Vector3, b: Vector3, bend: number): QuadraticBezierCurve3 {
  const side = new Vector3(a.z - b.z, 0, b.x - a.x).normalize();
  const middle = a.clone().add(b).multiplyScalar(0.5).addScaledVector(side, bend);
  return new QuadraticBezierCurve3(a, middle, b);
}

/** Punkte eines Wegs, mit Abstand zu den Kreisen. */
function trailPoints(curve: QuadraticBezierCurve3): Vector3[] {
  const { v0: a, v2: b } = curve;
  const steps = Math.round(curve.getLength() / 0.52);
  return curve.getSpacedPoints(steps).filter((p) => p.distanceTo(a) > 0.95 && p.distanceTo(b) > 0.95);
}

const dot = new CircleGeometry(0.15, 14).rotateX(-Math.PI / 2);
const dotRim = new CircleGeometry(0.22, 14).rotateX(-Math.PI / 2);
const rimMaterial = new MeshBasicMaterial({ color: 0x0a0a10 });

class Trail {
  readonly object = new Group();
  private readonly color = new MeshBasicMaterial({ toneMapped: false });
  private readonly layers: InstancedMesh[];

  constructor(private readonly points: Vector3[]) {
    this.layers = [new InstancedMesh(dotRim, rimMaterial, points.length), new InstancedMesh(dot, this.color, points.length)];
    const dummy = new Object3D();
    this.layers.forEach((layer, height) => {
      points.forEach((p, i) => {
        dummy.position.copy(p).setY(0.05 + height * 0.02);
        dummy.updateMatrix();
        layer.setMatrixAt(i, dummy.matrix);
      });
      this.object.add(layer);
    });
  }

  look(look: TrailLook): void {
    this.color.color.setHex(TRAIL[look]);
    this.reveal(1);
  }

  /** Zeigt nur den ersten Teil der Punkte, 0 bis 1. */
  reveal(part: number): void {
    for (const layer of this.layers) layer.count = Math.round(this.points.length * part);
  }
}

const VIEW = 13.6;
/** Handy im Querformat. */
const isLow = () => window.innerHeight < 480;

/** Eine Karte aus Kreisen und Punkten, die man nach links und rechts zieht. Die Kulisse liefern die Unterklassen. */
export abstract class TrailMap implements Place {
  readonly scene: Scene = nightScene(19);
  /** Wandert beim Ziehen nach links und rechts. */
  readonly target = new Vector3(0, 0, -0.5);
  readonly direction = new Vector3(0, 1.3, 1);
  readonly width = 13;
  /** Verlauf aller Wege, für das Pflaster darunter. */
  protected readonly roads: Vector3[][] = [];
  /** Hier darf nichts im Weg stehen: Kreise und Punkte. */
  protected readonly occupied: Vector3[] = [];
  /** Am Handy rückt das Bild so weit nach vorn, damit unten kein Name abgeschnitten wird. */
  protected lowShift = 0.5;
  protected readonly moving: { update(time: number): void }[] = [];
  private readonly trails = new Map<string, Trail>();
  private readonly hero = createFigure('held');
  private readonly fog = mist(12, 46, 16, 9);

  constructor(
    private readonly stage: Stage,
    /** Wo die Kreise liegen, als x und z in der Welt. */
    readonly spots: Record<string, [number, number]>,
    links: Link[],
  ) {
    this.occupied.push(...Object.keys(spots).map((id) => this.at(id)));
    for (const { from, to, bend } of links) {
      const curve = trailCurve(this.at(from), this.at(to), bend);
      const points = trailPoints(curve);
      this.roads.push(curve.getSpacedPoints(Math.round(curve.getLength() / 0.27)));
      const trail = new Trail(points);
      this.trails.set(`${from}>${to}`, trail);
      this.occupied.push(...points);
      this.scene.add(trail.object);
    }
    this.hero.root.scale.setScalar(0.95);
    this.scene.add(this.hero.root, this.fog.object);
  }

  protected at(id: string): Vector3 {
    const [x, z] = this.spots[id];
    return new Vector3(x, 0, z);
  }

  /** Giftblasen, die an diesen Stellen aufsteigen. */
  protected bubble(spots: Vec[]): void {
    spots.forEach(([x, , z], i) => {
      const drop = glowSprite(0xb6ff5a, 0);
      this.scene.add(drop);
      this.moving.push({
        update(time) {
          const t = (time * 0.45 + i * 0.37) % 1;
          drop.position.set(x, 0.1 + t * 0.9, z);
          drop.scale.setScalar(0.25 + t * 0.35);
          drop.material.opacity = Math.sin(t * Math.PI) * 0.75;
        },
      });
    });
  }

  /** Auf niedrigen Bildschirmen näher dran, sonst rücken die Kreise zu dicht zusammen. */
  get height(): number {
    return isLow() ? VIEW * 0.88 : VIEW;
  }

  /** Stellt die Karte so, dass x in der Mitte liegt, ohne über ihren Rand hinaus. */
  center(x: number): void {
    const { innerWidth: w, innerHeight: h } = window;
    const half = Math.max(this.width / 2, (this.height / 2) * (w / h));
    const edge = Math.max(0, 20.5 - half);
    this.target.x = Math.min(edge, Math.max(-edge, x));
    this.target.z = isLow() ? this.lowShift : -0.5;
    this.stage.setInsets(0, 0);
  }

  /** Wie viele Weltmaße ein Pixel breit ist, für das Ziehen mit Maus oder Finger. */
  get unitsPerPixel(): number {
    return Math.max(this.height / window.innerHeight, this.width / window.innerWidth);
  }

  look(from: string, to: string, look: TrailLook): void {
    this.trails.get(`${from}>${to}`)?.look(look);
  }

  /** Lässt die Punkte eines frisch geöffneten Wegs nacheinander erscheinen. */
  reveal(from: string, to: string): void {
    const trail = this.trails.get(`${from}>${to}`);
    if (!trail) return;
    trail.reveal(0);
    void this.stage.wait(500).then(() => this.stage.tween(1100, (t) => trail.reveal(t)));
  }

  /** Deine Figur steht neben dem Kreis, an dem du gerade bist. */
  placeHero(id: string): void {
    this.hero.root.position.copy(this.at(id)).add(new Vector3(-1.05, 0, 0.35));
  }

  update(dt: number, time: number): void {
    turnTo(this.hero.root, 0.4, dt);
    this.hero.update(dt, time);
    for (const thing of this.moving) thing.update(time);
    this.fog.update(dt);
  }

  /** Gibt den Grafikspeicher frei, wenn eine andere Karte kommt. */
  dispose(): void {
    this.hero.root.removeFromParent();
    this.hero.dispose();
    this.scene.traverse((object) => {
      if (object instanceof DirectionalLight) object.dispose();
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as Material[]) {
        const { map } = material as Material & { map?: Texture | null };
        // Geteilte Texturen lädt three.js bei Bedarf von selbst neu.
        map?.dispose();
        material.dispose();
      }
    });
  }
}
