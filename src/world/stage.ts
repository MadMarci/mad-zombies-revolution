import {
  ACESFilmicToneMapping,
  Group,
  PCFShadowMap,
  PerspectiveCamera,
  Vector3,
  WebGLRenderer,
  type Object3D,
  type Scene,
} from 'three';
import { Sharpness } from './sharpness';

/** Eine 3D-Kulisse samt Blickrichtung. `width` und `height` um das Ziel sind immer ganz im Bild. */
export interface Place {
  scene: Scene;
  target: Vector3;
  /** Richtung vom Ziel zur Kamera. */
  direction: Vector3;
  width: number;
  height: number;
  update?(dt: number, time: number): void;
}

const FOV = 30;
/** Schatten müssen nicht öfter neu gezeichnet werden als 60-mal je Sekunde, auf langsamen Geräten noch seltener. */
const SHADOW_SECONDS = 0.015;
const SHADOW_SECONDS_SLOW = 0.045;

/**
 * Der eine Renderer des Spiels. Alles Bewegte läuft über seine Uhr:
 * Tempo gilt so für alles, und ein Wechsel der Kulisse bricht alte Abläufe ab.
 */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 120);
  speed = 1;
  private place: Place | null = null;
  private onFrame: ((dt: number, time: number) => void) | null = null;
  private tweens = new Set<(dt: number) => void>();
  private time = 0;
  private last = 0;
  private shake = 0;
  private shadowAge = 0;
  /** Vom Bild verdeckte Pixel oben und unten, z. B. durch die Kartenhand. */
  private insets = { top: 0, bottom: 0 };
  /** 1 = nah dran, größer = Kamera weiter weg. */
  private distance = 1;
  /** Läuft es flüssig, wird feiner gezeichnet, als der Bildschirm zeigt: Das hält Konturen und Schraffur klar. */
  private readonly sharpness = new Sharpness([2, 1.5, 1.25, 1, 0.75, 0.6], Math.max(1, window.devicePixelRatio));

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  /** Zeigt eine Kulisse. Laufende Animationen der vorigen enden dabei stillschweigend. */
  show(place: Place, onFrame: (dt: number, time: number) => void): void {
    this.tweens.clear();
    this.place = place;
    this.onFrame = onFrame;
    this.distance = 1;
    this.shake = 0;
    this.sharpness.restart();
    this.renderer.shadowMap.needsUpdate = true;
    this.setInsets(0, 0);
  }

  /** Nichts mehr zeichnen, bis die nächste Kulisse kommt. */
  rest(): void {
    this.tweens.clear();
    this.place = null;
    this.onFrame = null;
  }

  /**
   * Zeichnet diese Dinge einmal unbemerkt in der aktuellen Kulisse. Danach sind ihre Texturen und
   * Programme auf der Grafikkarte, und ihr erster echter Auftritt ruckelt nicht. Das hält, solange
   * ihre Materialien nicht mit `dispose` weggeräumt werden.
   */
  prepare(objects: Object3D[]): void {
    if (!this.place) return;
    const group = new Group();
    group.add(...objects);
    group.traverse((o) => void (o.frustumCulled = false));
    this.place.scene.add(group);
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.place.scene, this.camera);
    this.place.scene.remove(group);
    // Das nächste Bild kommt vor der Anzeige und übermalt dieses.
    this.renderer.shadowMap.needsUpdate = true;
    this.sharpness.restart();
  }

  /** Hält den wichtigen Bildteil zwischen Leisten frei, auf jeder Bildschirmgröße. */
  setInsets(top: number, bottom: number): void {
    this.insets = { top, bottom };
    this.aim();
  }

  /** Ruft `step` mit 0 bis 1 auf. Erfüllt sich nie, wenn die Kulisse vorher wechselt. */
  tween(ms: number, step: (t: number) => void): Promise<void> {
    step(0);
    return new Promise((resolve) => {
      let elapsed = 0;
      const tick = (dt: number) => {
        elapsed += dt * 1000;
        const t = Math.min(1, elapsed / ms);
        step(t);
        if (t < 1) return;
        this.tweens.delete(tick);
        resolve();
      };
      this.tweens.add(tick);
    });
  }

  wait(ms: number): Promise<void> {
    return this.tween(ms, () => {});
  }

  async zoom(from: number, to: number, ms: number): Promise<void> {
    await this.tween(ms, (t) => {
      this.distance = from + (to - from) * (1 - (1 - t) ** 3);
      this.aim();
    });
  }

  rumble(strength: number): void {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.shake = strength;
  }

  /** Bildschirmposition eines Punkts in CSS-Pixeln. */
  project(point: Vector3): { x: number; y: number } {
    const p = point.clone().project(this.camera);
    return { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight };
  }

  private resize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.renderer.setPixelRatio(this.sharpness.ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.aim();
  }

  private aim(): void {
    if (!this.place) return;
    const { target, direction, width, height } = this.place;
    const half = Math.tan((FOV * Math.PI) / 360);
    const [w, h] = [window.innerWidth, window.innerHeight];
    const { top, bottom } = this.insets;
    this.camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
    const visible = Math.max(0.3, (h - top - bottom) / h);
    const fit = Math.max(height / 2 / half / visible, width / 2 / (half * this.camera.aspect));
    this.camera.position.copy(direction).normalize().multiplyScalar(fit * this.distance).add(target);
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
  }

  private frame(now: number): void {
    const real = (now - this.last) / 1000;
    this.last = now;
    if (!this.place) return;
    if (this.sharpness.frame(real)) this.resize();
    // Nach einer Pause (Tab im Hintergrund) nicht alles auf einmal nachholen.
    const dt = Math.min(real, 0.25) * this.speed;
    this.time += dt;
    for (const tick of [...this.tweens]) tick(dt);
    this.place.update?.(dt, this.time);
    this.onFrame?.(dt, this.time);
    if (this.shake > 0.002) {
      this.aim();
      this.camera.position.x += Math.sin(this.time * 71) * this.shake;
      this.camera.position.y += Math.sin(this.time * 93) * this.shake;
      this.shake *= Math.exp(-7 * dt);
      if (this.shake <= 0.002) this.aim();
    }
    this.shadowAge += real;
    if (this.shadowAge >= (this.sharpness.strained ? SHADOW_SECONDS_SLOW : SHADOW_SECONDS)) {
      this.shadowAge = 0;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.place.scene, this.camera);
  }
}
