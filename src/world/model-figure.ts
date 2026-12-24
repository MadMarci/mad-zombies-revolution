import {
  AnimationMixer,
  BackSide,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  type AnimationAction,
  type MeshToonMaterial,
} from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Figure } from './figure';
import type { Model } from './models';
import { inkedMaterial } from './shapes';

type Clip = 'idle' | 'walk' | 'attack' | 'special' | 'death';
const OUTLINE = 0.02;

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
  private flash = 0;
  /** Laufender Angriff oder Special. */
  private move: AnimationAction | null = null;
  private dying = false;

  constructor(model: Model) {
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
      const material = inkedMaterial();
      material.map = old.map;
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

      const ink = outlineMaterial();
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

  private start(name: Clip): void {
    if (this.dying) return;
    this.move?.stop();
    this.move = this.clips[name]?.reset().play() ?? null;
  }

  hit(): void {
    this.flash = 1;
  }

  die(): number {
    this.dying = true;
    this.move?.stop();
    this.move = this.clips.death?.reset().play() ?? null;
    return this.move?.getClip().duration ?? 0.4;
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
      weight = Math.min(1, 0.2 + time / 0.08, this.dying ? 1 : left / 0.12);
      this.move.setEffectiveWeight(weight);
    }
    const walk = this.clips.walk ? this.walking : 0;
    this.clips.idle?.setEffectiveWeight((1 - weight) * (1 - walk));
    this.clips.walk?.setEffectiveWeight((1 - weight) * walk);
    this.mixer.update(dt);

    this.inner.scale.setScalar(1 + this.puff * 0.2);
    for (const material of this.materials) {
      const glow = material.userData.glow;
      material.emissive.setRGB(glow.r + this.flash * 0.4, glow.g + this.flash * 0.14, glow.b + this.flash * 0.08);
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    this.mixer.stopAllAction();
    for (const material of this.materials) material.dispose();
    this.inner.traverse((o) => void (o instanceof SkinnedMesh && o.skeleton.dispose()));
  }
}

let ink: MeshBasicMaterial | undefined;
/** Schiebt die Rückseite entlang der Normalen nach außen, auch bei bewegtem Skelett. */
function outlineMaterial(): MeshBasicMaterial {
  if (ink) return ink;
  ink = new MeshBasicMaterial({ color: 0x07080a, side: BackSide });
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
