import {
  BackSide,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type CanvasTexture,
  type Object3D,
  type Scene,
} from 'three';
import { glowSprite } from './scenery';
import { canvasTexture, seeded } from './shapes';
import type { Stage } from './stage';

/** Kurzlebige Effekte. Jeder räumt sich selbst weg. */
export class Effects {
  /** Alles liegt hier drin, damit ein abgebrochener Kampf keine Reste lässt. */
  readonly group = new Group();

  /**
   * Das Licht der Explosionen bleibt immer in der Szene. Käme es erst beim Knall dazu, müsste
   * die Grafikkarte dafür jedes Material neu einrichten, und das Bild stünde kurz still.
   */
  private readonly blastLight = new PointLight(0xff9a40, 0, 16, 1.2);

  constructor(private readonly stage: Stage, scene: Scene) {
    scene.add(this.group, this.blastLight);
  }

  /** Je ein Stück von allem, was Effekte benutzen, zum Vorbereiten mit `stage.prepare`. */
  readonly samples: Object3D[] = [
    glowSprite(0xffffff, 1),
    new Sprite(new SpriteMaterial({ map: starTexture(), depthWrite: false, depthTest: false, rotation: 1 })),
    new Sprite(new SpriteMaterial({ map: clawTexture(), depthWrite: false, depthTest: false, rotation: 1 })),
    new Mesh(square, flat(0xffffff)),
    new Mesh(square, new MeshBasicMaterial({ map: splatTexture(), transparent: true, depthWrite: false })),
    new Mesh(square, new MeshBasicMaterial({ map: lavaTexture(), transparent: true, depthWrite: false })),
    new Mesh(sphere, new MeshBasicMaterial()),
    new Mesh(sphere, new MeshBasicMaterial({ side: BackSide })),
    ...[halfArc, fullArc, bladeShape, waveRing].map((shape) => new Mesh(shape, flat(0xffffff))),
  ];

  /** Funken oder Dreckspritzer. */
  burst(at: Vector3, color: number, count = 10, power = 1): void {
    for (let i = 0; i < count; i++) {
      const spark = glowSprite(color, 1);
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.5 + Math.random()) * power;
      const lift = 1 + Math.random() * 1.6 * power;
      const size = (0.16 + Math.random() * 0.24) * Math.sqrt(power);
      void this.play(spark, 420 + Math.random() * 300, (t) => {
        spark.position.set(at.x + Math.cos(angle) * speed * t, at.y + lift * t - 2.4 * t * t, at.z + Math.sin(angle) * speed * t);
        spark.scale.setScalar(size * (1 - t * 0.8));
        spark.material.opacity = 1 - t;
      });
    }
  }

  /** Eine Schwade, die aufsteigt, größer wird und verweht. */
  wisp(at: Vector3, color: number, rise: number): void {
    const puff = glowSprite(color, 0);
    const start = at.clone().add(new Vector3((Math.random() - 0.5) * 0.9, Math.random() * 0.2, (Math.random() - 0.5) * 0.7));
    const drift = (Math.random() - 0.5) * 0.5;
    const size = 0.35 + Math.random() * 0.35;
    void this.play(puff, 800 + Math.random() * 500, (t) => {
      puff.position.set(start.x + drift * t, start.y + rise * t, start.z);
      puff.scale.setScalar(size * (0.6 + t));
      puff.material.opacity = 0.4 * Math.sin(t * Math.PI);
    });
  }

  /** Gezackter Comic-Stern beim Aufprall. */
  pow(at: Vector3, color: number, size = 1): void {
    const star = new Sprite(new SpriteMaterial({ map: starTexture(), color, depthWrite: false, depthTest: false, rotation: Math.random() * 6 }));
    star.position.copy(at);
    void this.play(star, 230, (t) => {
      star.scale.setScalar(size * (0.5 + Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * 0.7));
      star.material.opacity = 1 - t ** 3;
    });
  }

  /** Schwung einer Waffe: Bogen vor dem Angreifer, senkrecht oder rundherum. */
  slash(at: Vector3, facing: number, color: number, size = 1, around = false): void {
    const arc = new Mesh(around ? fullArc : halfArc, flat(color));
    const holder = new Group();
    holder.add(arc);
    holder.position.copy(at);
    holder.rotation.y = facing;
    if (around) arc.rotation.x = -Math.PI / 2;
    else arc.rotation.y = -Math.PI / 2;
    void this.play(holder, around ? 320 : 210, (t) => {
      arc.rotation.z = around ? -t * 5 : 1.1 - t * 1.9;
      holder.scale.setScalar(size * (0.85 + t * 0.3));
      arc.material.opacity = 0.95 * (1 - t * t);
    });
  }

  /** Drei Krallenspuren quer über das Ziel. */
  claws(at: Vector3, color: number, size = 1): void {
    const marks = new Sprite(new SpriteMaterial({ map: clawTexture(), color, depthWrite: false, depthTest: false, rotation: Math.random() < 0.5 ? 0 : 1.5 }));
    marks.position.copy(at);
    void this.play(marks, 260, (t) => {
      marks.scale.set(size, size * Math.min(1, 0.3 + t * 3), 1);
      marks.material.opacity = 1 - t ** 2;
    });
  }

  /** Welle auf dem Boden bis zum Radius in Welteinheiten. */
  shockwave(at: Vector3, color: number, radius: number, ms = 450): void {
    const ring = new Mesh(waveRing, flat(color));
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(at).setY(0.06);
    void this.play(ring, ms, (t) => {
      ring.scale.setScalar(Math.max(0.05, radius * (1 - (1 - t) ** 3)));
      ring.material.opacity = 1 - t;
    });
  }

  /** Lache oder Loch, das liegen bleibt und verblasst. */
  puddle(at: Vector3, color: number, size: number, ms: number, opacity = 0.75): void {
    const lake = new Mesh(square, new MeshBasicMaterial({ map: splatTexture(), color, transparent: true, depthWrite: false }));
    lake.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
    lake.position.copy(at).setY(0.035 + Math.random() * 0.01);
    void this.play(lake, ms, (t) => {
      lake.scale.setScalar(size * Math.min(1, 0.4 + t * 6));
      lake.material.opacity = opacity * Math.min(1, (1 - t) * 3);
    });
  }

  /** Glühender Boden mit Rissen, aus dem Funken steigen. Der Rand zeigt, bis wohin es schadet. */
  embers(at: Vector3, radius: number, ms: number): void {
    const floor = new Mesh(square, new MeshBasicMaterial({ map: lavaTexture(), transparent: true, depthWrite: false }));
    floor.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
    floor.position.copy(at).setY(0.045);
    let sparks = 0;
    void this.play(floor, ms, (t) => {
      const seconds = (t * ms) / 1000;
      floor.scale.setScalar(radius * 2 * Math.min(1, 0.3 + seconds * 2.5));
      floor.material.opacity = Math.min(1, (1 - t) * 5) * (0.85 + Math.sin(seconds * 5) * 0.15);
      for (; sparks < seconds * 5; sparks++) {
        const angle = Math.random() * 6.3;
        const reach = Math.sqrt(Math.random()) * radius * 0.85;
        this.burst(new Vector3(at.x + Math.cos(angle) * reach, 0.05, at.z + Math.sin(angle) * reach), 0xff8a30, 1, 0.5);
      }
    });
  }

  /** Fliegender Schleimklumpen, hinterlässt eine Lache. */
  async glob(from: Vector3, to: Vector3, color: number, size: number, arc: number, ms: number): Promise<void> {
    const blob = new Group();
    const core = new Mesh(sphere, new MeshBasicMaterial({ color }));
    const ink = new Mesh(sphere, new MeshBasicMaterial({ color: 0x0f1a08, side: BackSide }));
    ink.scale.setScalar(1.25);
    const shine = glowSprite(color, 0.7);
    shine.scale.setScalar(5);
    blob.add(core, ink, shine);
    let trail = 0;
    await this.play(blob, ms, (t) => {
      blob.position.lerpVectors(from, to, t);
      blob.position.y += Math.sin(t * Math.PI) * arc;
      blob.scale.set(size * (1 + Math.sin(t * 25) * 0.15), size * (1 - Math.sin(t * 25) * 0.15), size);
      if (t > trail) {
        trail += 0.15;
        this.burst(blob.position, color, 1, 0.3);
      }
    });
    this.burst(to, color, Math.round(size * 60), 0.5 + size * 3);
    this.puddle(to, color, 0.5 + size * 5, 900 + size * 6000);
  }

  /** Zackiger Blitz von einem Punkt zum anderen. */
  bolt(from: Vector3, to: Vector3, color: number): void {
    let last = from;
    for (let i = 1; i <= 5; i++) {
      const next = from.clone().lerp(to, i / 5);
      if (i < 5) next.add(new Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(0.55));
      this.beam(last, next, color, 0.13, 260);
      last = next;
    }
    this.pow(to, color, 0.9);
  }

  /** Geworfene Klinge, dreht sich im Flug und bleibt kurz im Ziel stecken. */
  async blade(from: Vector3, to: Vector3, color: number, ms: number): Promise<void> {
    const knife = new Group();
    const steel = new Mesh(bladeShape, flat(color));
    const ink = new Mesh(bladeShape, flat(0x140a10));
    ink.scale.setScalar(1.35);
    ink.position.y = -0.01;
    knife.add(ink, steel);
    const spin = new Group();
    spin.add(knife);
    spin.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    await this.play(spin, ms, (t) => {
      spin.position.lerpVectors(from, to, t);
      knife.rotation.y = t * 19;
    });
    this.pow(to, color, 0.5);
  }

  /** Schuss: Mündungsfeuer und eine helle Bahn, die sofort verblasst. */
  tracer(from: Vector3, to: Vector3, color: number, width: number, ms = 170): void {
    this.pow(from, 0xffd36a, 0.7);
    this.beam(from, to, color, width, ms);
  }

  private beam(from: Vector3, to: Vector3, color: number, width: number, ms: number): void {
    const line = new Mesh(square, flat(color));
    const length = from.distanceTo(to);
    const holder = new Group();
    holder.position.copy(from).lerp(to, 0.5);
    holder.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    line.rotation.x = -Math.PI / 2;
    holder.add(line);
    void this.play(holder, ms, (t) => {
      line.scale.set(width * (1 - t * 0.7), length, 1);
      line.material.opacity = 1 - t;
    });
  }

  async explode(at: Vector3, radius: number): Promise<void> {
    const flash = glowSprite(0xffa040, 1);
    const light = this.blastLight;
    flash.position.copy(at);
    light.position.copy(at).setY(2);
    this.pow(at, 0xffc23a, radius * 1.5);
    this.burst(at, 0xff8a30, 26, 2.4);
    this.burst(at, 0xffe08a, 12, 1.5);
    this.shockwave(at, 0xff9a3a, radius, 380);
    this.puddle(at, 0x120c0a, radius * 1.5, 5000, 0.8);
    this.stage.rumble(0.35);
    await this.play(flash, 420, (t) => {
      flash.scale.setScalar(1 + t * 6);
      flash.material.opacity = (1 - t) ** 1.5;
      light.intensity = 90 * (1 - t);
    });
  }

  clear(): void {
    for (const child of [...this.group.children]) this.drop(child);
    this.blastLight.intensity = 0;
  }

  private async play(object: Object3D, ms: number, step: (t: number) => void): Promise<void> {
    this.group.add(object);
    await this.stage.tween(ms, step);
    this.drop(object);
  }

  private drop(object: Object3D): void {
    object.removeFromParent();
    object.traverse((o) => {
      if (o instanceof Mesh || o instanceof Sprite) o.material.dispose();
    });
  }
}

const square = new PlaneGeometry(1, 1);
const sphere = new SphereGeometry(1, 12, 9);
const halfArc = new RingGeometry(0.55, 0.95, 18, 1, 0, 2.1);
const fullArc = new RingGeometry(0.75, 1.05, 32, 1, 0, 4.6);
const bladeShape = new ConeGeometry(0.09, 0.55, 4).rotateX(Math.PI / 2).scale(1, 0.25, 1);
const waveRing = new RingGeometry(0.82, 1, 40);

const flat = (color: number) => new MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: DoubleSide });

/** Texturen einmal zeichnen und danach teilen. */
function once(draw: (c: CanvasRenderingContext2D) => void): () => CanvasTexture {
  let texture: CanvasTexture | undefined;
  return () => (texture ??= canvasTexture(128, 128, draw));
}

const lavaTexture = once((c) => {
  const heat = c.createRadialGradient(64, 64, 8, 64, 64, 62);
  heat.addColorStop(0, '#ffb340e6');
  heat.addColorStop(0.55, '#e8501acc');
  heat.addColorStop(0.92, '#7a1a0a99');
  heat.addColorStop(1, '#7a1a0a00');
  c.fillStyle = heat;
  c.fillRect(0, 0, 128, 128);
  // Erkaltete Schollen, dazwischen leuchtet es.
  const random = seeded(5);
  c.fillStyle = '#1c0d0ae0';
  for (let i = 0; i < 46; i++) {
    const angle = random() * 6.3;
    const reach = Math.sqrt(random()) * 55;
    const size = 4 + random() * 5;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const turn = (k / 6) * 6.283 + random() * 0.5;
      c.lineTo(64 + Math.cos(angle) * reach + Math.cos(turn) * size, 64 + Math.sin(angle) * reach + Math.sin(turn) * size);
    }
    c.fill();
  }
});

const starTexture = once((c) => {
  c.beginPath();
  for (let i = 0; i < 18; i++) {
    const r = i % 2 ? 26 + (i % 3) * 4 : 48 + (i % 4) * 4;
    const a = (i / 18) * Math.PI * 2;
    c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 9;
  c.strokeStyle = '#120a10';
  c.stroke();
  c.fillStyle = '#fff';
  c.fill();
});

const clawTexture = once((c) => {
  for (const [width, style] of [[17, '#120a10'], [8, '#fff']] as const) {
    c.fillStyle = c.strokeStyle = style;
    for (const x of [34, 64, 94]) {
      c.beginPath();
      c.moveTo(x + 14, 8);
      c.quadraticCurveTo(x + width / 2, 64, x - 14, 120);
      c.quadraticCurveTo(x - width / 2, 64, x + 14, 8);
      c.fill();
      if (width > 10) c.stroke();
    }
  }
});

const splatTexture = once((c) => {
  c.fillStyle = '#fff';
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 40 + Math.sin(a * 5) * 7 + Math.sin(a * 3 + 1) * 6;
    c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  c.fill();
  for (const [x, y, r] of [[14, 40, 6], [112, 78, 7], [84, 12, 5], [40, 116, 5]]) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
});

export interface Aura {
  color: number;
  /** In Feldern. */
  radius: number;
  opacity: number;
}

/** Dauerzeichen an einer Figur: betäubt, markiert oder mit Wirkung rundherum. */
export class Marks {
  readonly object = new Group();
  private readonly stars = new Group();
  private readonly shield = new Sprite(new SpriteMaterial({ map: shieldTexture(), color: 0x7ac8ff, depthWrite: false, transparent: true }));
  private readonly aim = new Sprite(new SpriteMaterial({ map: aimTexture(), color: 0xff4a5e, depthTest: false, depthWrite: false }));
  private readonly aura = new Mesh(waveRing, flat(0xffa03a));

  /** `field` = Breite eines Felds, gemessen in der Größe der Figur. */
  constructor(private readonly field: number) {
    for (let i = 0; i < 3; i++) {
      const star = new Sprite(new SpriteMaterial({ map: starTexture(), color: 0xffe25a }));
      star.scale.setScalar(0.24);
      star.position.set(Math.cos(i * 2.1) * 0.36, 0, Math.sin(i * 2.1) * 0.36);
      this.stars.add(star);
    }
    this.stars.position.y = 1.65;
    this.aim.position.y = 0.8;
    this.shield.position.y = 0.8;
    this.shield.scale.setScalar(2.1);
    this.aura.rotation.x = -Math.PI / 2;
    this.aura.position.y = 0.05;
    this.object.add(this.stars, this.shield, this.aim, this.aura);
    this.show({ stunned: false, marked: false, shielded: false, aura: null }, 0);
  }

  show({ stunned, marked, shielded, aura }: { stunned: boolean; marked: boolean; shielded: boolean; aura: Aura | null }, time: number): void {
    this.stars.visible = stunned;
    this.aim.visible = marked;
    this.shield.visible = shielded;
    if (shielded) this.shield.material.opacity = 0.6 + Math.sin(time * 4) * 0.12;
    this.aura.visible = !!aura;
    if (stunned) this.stars.rotation.y = time * 5;
    if (marked) this.aim.scale.setScalar(1.15 + Math.sin(time * 8) * 0.1);
    if (!aura) return;
    this.aura.material.color.set(aura.color);
    this.aura.scale.setScalar(aura.radius * this.field);
    this.aura.material.opacity = aura.opacity * (1 + Math.sin(time * 9) * 0.55);
  }

  /** Alles sichtbar machen, zum Vorbereiten mit `stage.prepare`. */
  showAll(): void {
    for (const part of [this.stars, this.shield, this.aim, this.aura]) part.visible = true;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.object.traverse((o) => void ((o instanceof Mesh || o instanceof Sprite) && o.material.dispose()));
  }
}

/** Blase mit hellem Rand. */
const shieldTexture = once((c) => {
  const bubble = c.createRadialGradient(64, 64, 20, 64, 64, 60);
  bubble.addColorStop(0, '#ffffff00');
  bubble.addColorStop(0.7, '#ffffff30');
  bubble.addColorStop(0.92, '#ffffffe0');
  bubble.addColorStop(1, '#ffffff00');
  c.fillStyle = bubble;
  c.fillRect(0, 0, 128, 128);
});

const aimTexture = once((c) => {
  for (const [width, style] of [[16, '#120a10'], [7, '#fff']] as const) {
    c.lineWidth = width;
    c.strokeStyle = style;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(64, 64, 38, 0, 7);
    for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      c.moveTo(64 + x * 24, 64 + y * 24);
      c.lineTo(64 + x * 54, 64 + y * 54);
    }
    c.stroke();
  }
});
