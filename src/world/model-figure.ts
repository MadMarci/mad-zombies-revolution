import {
  AnimationMixer,
  BackSide,
  Bone,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  type AnimationAction,
  Vector3,
  type MeshToonMaterial,
} from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ASH, Dissolve } from './dissolve';
import type { Figure } from './figure';
import type { Model } from './models';
import { inkedMaterial } from './shapes';

type Clip = 'idle' | 'walk' | 'attack' | 'special' | 'death';
const OUTLINE = 0.03;
/** Auftauchen: so lange unter der Erde, so lange im Sprung, in Sekunden. */
const UNDERGROUND = 0.28;
const LEAP = 0.42;
/** Schneller läuft kein Gang ab, sonst schlackert der Kopf. Ein leichtes Rutschen fällt weniger auf. */
const MAX_PACE = 1.5;
/** So schnell geht eine abgebrochene Bewegung in die nächste über. */
const FADE_SECONDS = 0.15;

/** Figur aus einer GLB-Datei mit Skelett. Welche Animationen sie braucht, steht in models/README.md. */
export class ModelFigure implements Figure {
  readonly root = new Group();
  walking = 0;
  puff = 0;
  private readonly inner: Group;
  private readonly mixer: AnimationMixer;
  private readonly clips: Partial<Record<Clip, AnimationAction>> = {};
  private readonly materials: MeshToonMaterial[] = [];
  private readonly outlines: Mesh[] = [];
  private readonly ink = outlineMaterial();
  private readonly melt: Dissolve;
  private flash = 0;
  /** Sekunden seit dem Abtauchen, null = steht normal auf dem Boden. */
  private emerging: number | null = null;
  /** Laufender Angriff oder Special. */
  private move: AnimationAction | null = null;
  /** Abgebrochene Bewegung, die noch ausklingt. */
  private old: AnimationAction | null = null;
  private oldWeight = 0;
  private dying = false;
  private readonly lastPlace = new Vector3();
  private speed = 0;

  constructor(model: Model, readonly remains = ASH, private readonly stride = 0.8) {
    this.melt = new Dissolve(remains.color);
    this.melt.apply(this.ink);
    this.inner = new Group();
    this.inner.add(clone(model.scene));
    this.root.add(this.inner);
    this.paint();
    this.mixer = new AnimationMixer(this.inner);
    for (const clip of model.animations) {
      const name = clip.name.toLowerCase() as Clip;
      const action = this.mixer.clipAction(clip);
      if (name === 'attack' || name === 'special' || name === 'death') {
        action.setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.clips[name] = action;
    }
    // Nicht im Gleichschritt mit den Nachbarn.
    for (const name of ['idle', 'walk'] as const) {
      const action = this.clips[name];
      if (action) action.play().time = Math.random() * action.getClip().duration;
    }
  }

  /** Comic-Licht und dunkle Außenlinie wie beim Rest des Spiels. */
  private paint(): void {
    const meshes: Mesh[] = [];
    this.inner.traverse((o) => void (o instanceof Mesh && meshes.push(o)));
    for (const mesh of meshes) {
      const old = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as MeshStandardMaterial;
      const material = this.melt.apply(painted(inkedMaterial()));
      material.map = old.map;
      if (old.map) old.map.anisotropy = 8;
      material.color.copy(old.color);
      material.vertexColors = old.vertexColors;
      // Wo das Modell selbst leuchtet (Augen, Gift), bleibt es hell.
      if (old.emissiveMap) {
        material.emissiveMap = old.emissiveMap;
        material.emissive.copy(old.emissive);
      }
      material.userData.glow = material.emissive.clone();
      mesh.material = material;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // das Skelett bewegt sich aus der Ausgangsform heraus
      this.materials.push(material);
      this.melt.shadow(mesh);

      const { ink } = this;
      const hull = mesh instanceof SkinnedMesh ? new SkinnedMesh(mesh.geometry, ink) : new Mesh(mesh.geometry, ink);
      if (mesh instanceof SkinnedMesh) (hull as SkinnedMesh).bind(mesh.skeleton, mesh.bindMatrix);
      hull.frustumCulled = false;
      mesh.add(hull);
      this.outlines.push(hull);
    }
  }

  attack(): void {
    this.start('attack');
  }

  special(): void {
    this.start(this.clips.special ? 'special' : 'attack');
  }

  emerge(): void {
    this.emerging = 0;
  }

  private start(name: Clip): void {
    const next = this.clips[name];
    if (this.dying || !next) return;
    if (this.move && this.move !== next) {
      this.old?.stop();
      this.old = this.move;
      this.oldWeight = this.move.getEffectiveWeight();
    }
    if (this.old === next) this.old = null;
    this.move = next.reset().play();
  }

  hit(): void {
    this.flash = 1;
  }

  die(): number {
    this.start('death');
    this.dying = true;
    return this.clips.death?.getClip().duration ?? 0.4;
  }

  dissolve(amount: number): void {
    this.melt.set(amount);
  }

  middle(): Vector3 {
    const sum = new Vector3();
    const at = new Vector3();
    let bones = 0;
    this.inner.traverse((o) => {
      if (!(o instanceof Bone)) return;
      sum.add(o.getWorldPosition(at));
      bones++;
    });
    return bones ? sum.divideScalar(bones) : this.root.getWorldPosition(sum);
  }

  makeGhost(): void {
    for (const hull of this.outlines) hull.visible = false;
    for (const material of this.materials) {
      material.transparent = true;
      material.opacity = 0.6;
    }
  }

  update(dt: number): void {
    this.flash = Math.max(0, this.flash - dt * 5);
    this.puff *= Math.exp(-3 * dt);
    if (this.move && !this.dying && !this.move.isRunning()) {
      this.move.stop();
      this.move = null;
    }
    // Weich in die Bewegung hinein und wieder heraus.
    let weight = 0;
    if (this.move) {
      const { time } = this.move;
      const left = this.move.getClip().duration - time;
      weight = Math.min(1, time / 0.08, this.dying ? 1 : left / 0.12);
      this.move.setEffectiveWeight(weight);
    }
    let rest = 1 - weight;
    if (this.old) {
      this.oldWeight -= dt / FADE_SECONDS;
      const share = Math.max(0, this.oldWeight) * rest;
      this.old.setEffectiveWeight(share);
      rest -= share;
      if (this.oldWeight <= 0) {
        this.old.stop();
        this.old = null;
      }
    }
    const walk = this.clips.walk ? Math.min(1, this.walking * 2) : 0;
    this.clips.idle?.setEffectiveWeight(rest * (1 - walk));
    this.clips.walk?.setEffectiveWeight(rest * walk).setEffectiveTimeScale(this.pace(dt));
    this.mixer.update(dt);

    this.inner.scale.setScalar(1 + this.puff * 0.2);
    if (this.emerging !== null) {
      this.emerging += dt;
      const t = (this.emerging - UNDERGROUND) / LEAP;
      // Von ganz unten im Bogen über den Boden hinaus und landen.
      this.inner.position.y = t <= 0 ? -2 : t >= 1 ? 0 : -2 * (1 - t) ** 3 + Math.sin(t * Math.PI) * 0.8;
      if (t >= 1) this.emerging = null;
    }
    for (const material of this.materials) {
      const glow = material.userData.glow;
      material.emissive.setRGB(glow.r + this.flash * 0.4, glow.g + this.flash * 0.14, glow.b + this.flash * 0.08);
    }
  }

  /** `stride` ist das Tempo, zu dem walk in Originalgröße passt. Schritte passen zum echten Weg über den Boden, sonst rutschen die Füße. */
  private pace(dt: number): number {
    const { position, scale } = this.root;
    if (dt > 0) {
      const now = Math.min(3, position.distanceTo(this.lastPlace) / dt);
      this.speed += (now - this.speed) * Math.min(1, dt * 8);
      this.lastPlace.copy(position);
    }
    return Math.min(MAX_PACE, Math.max(0.3, this.speed / (this.stride * scale.z)));
  }

  dispose(): void {
    this.root.removeFromParent();
    this.mixer.stopAllAction();
    for (const material of this.materials) material.dispose();
    this.ink.dispose();
    this.melt.dispose();
    this.inner.traverse((o) => void (o instanceof SkinnedMesh && o.skeleton.dispose()));
  }
}

/** Schiebt die Rückseite entlang der Normalen nach außen, auch bei bewegtem Skelett. */
function outlineMaterial(): MeshBasicMaterial {
  const ink = new MeshBasicMaterial({ color: 0x07080a, side: BackSide });
  ink.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#ifdef USE_SKINNING
        vec3 inkNormal = normalize((bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix * vec4(normal, 0.0)).xyz);
      #else
        vec3 inkNormal = normalize(normal);
      #endif
      transformed += inkNormal * ${OUTLINE} / length(modelMatrix[1].xyz);
      #include <project_vertex>`,
    );
  };
  return ink;
}

/**
 * Die Texturen sind fertig gemalt, samt Schatten und Schraffur. Das Licht der Szene tönt sie deshalb nur
 * in zwei Stufen, statt sie abzudunkeln, und bunte Kanten heben die Figur vom Boden ab wie auf den Vorlagen.
 */
function painted(material: MeshToonMaterial): MeshToonMaterial {
  material.toneMapped = false; // sonst wäscht die Filmkurve die Farben aus
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        // Etwas schärfere Verkleinerungsstufe: Kleine Figuren behalten ihre Striche.
        `#ifdef USE_MAP
          diffuseColor *= texture2D(map, vMapUv, -0.7);
        #endif`,
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 paintLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02));
        float paintLit = smoothstep(0.45, 0.8, dot(paintLight, vec3(0.3, 0.6, 0.1)));
        float paintEdge = smoothstep(0.62, 0.8, 1.0 - abs(dot(normal, normalize(vViewPosition))));
        vec3 paintRim = normal.x < 0.0 ? vec3(0.1, 0.75, 0.6) : vec3(0.75, 0.12, 0.55);
        outgoingLight = diffuseColor.rgb * mix(vec3(0.72, 0.7, 0.9), vec3(1.3, 1.27, 1.2), paintLit)
          + paintRim * paintEdge * abs(normal.x) * 0.5 + totalEmissiveRadiance;
        #include <opaque_fragment>`,
      );
  };
  return material;
}
