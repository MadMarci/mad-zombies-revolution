import { Color, MeshDepthMaterial, type Material, type Mesh } from 'three';
import type { FigureId } from './figure';

/** Worin sich eine tote Figur auflöst: Farbe der Ränder und der Schwaden, `rise` = wie schnell sie aufsteigen. */
export interface Remains {
  color: number;
  rise: number;
}

export const ASH: Remains = { color: 0xb79ad6, rise: 0.8 };
const REMAINS: Partial<Record<FigureId, Remains>> = {
  siffer: { color: 0x7dff4a, rise: 0.7 }, // Giftnebel
  schlammwanst: { color: 0x9ab04a, rise: 0.35 }, // Sumpfgas
  rohrkriecher: { color: 0x5fd8e8, rise: 0.6 }, // kalter Dunst
  knochenschuetze: { color: 0xe8dcb0, rise: 0.6 }, // Knochenstaub
  grabenbrecher: { color: 0xff8a3a, rise: 1.1 }, // Glut
  schlot: { color: 0xff5a1a, rise: 1.2 }, // Glut
  eisenkarl: { color: 0xff5a6a, rise: 0.7 }, // Rauch in Zirkusrot
  messerjule: { color: 0xff4a7a, rise: 0.8 },
  traenenclown: { color: 0x6ad0ff, rise: 0.9 }, // Tränendampf
  saegeschwester: { color: 0xff5a6a, rise: 0.7 },
  flickenmann: { color: 0x8aff7a, rise: 0.4 }, // Laborbrühe
  schocker: { color: 0x7af0ff, rise: 1.2 }, // Funken
  aderlasser: { color: 0xd01a34, rise: 0.9 }, // Blutnebel
  grufthueter: { color: 0x7ab0a0, rise: 0.35 }, // Gruftstaub
  klagefrau: { color: 0xc8d8ff, rise: 1.4 }, // Geisternebel
  blindgaenger: { color: 0xff6a2a, rise: 1.3 }, // Glut
};
export const remainsOf = (id: FigureId): Remains => REMAINS[id] ?? ASH;

const NOISE = `
uniform float meltAmount;
uniform vec3 meltColor;
varying vec3 vMelt;
float meltHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float meltNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(meltHash(i), meltHash(i + vec3(1, 0, 0)), f.x), mix(meltHash(i + vec3(0, 1, 0)), meltHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(meltHash(i + vec3(0, 0, 1)), meltHash(i + vec3(1, 0, 1)), f.x), mix(meltHash(i + vec3(0, 1, 1)), meltHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
void main() {
  float meltLeft = 1.0;
  if (meltAmount > 0.0) {
    meltLeft = 0.7 * meltNoise(vMelt * 6.0) + 0.3 * meltNoise(vMelt * 17.0) - (0.1 + meltAmount * 0.86);
    if (meltLeft < 0.0) discard;
  }`;

/**
 * Frisst Löcher mit leuchtendem Rand in eine Figur, bis nichts mehr da ist.
 * Steckt von Anfang an in allen Materialien, damit beim ersten Toten nichts nachgeladen wird und ruckelt.
 */
export class Dissolve {
  private readonly amount = { value: 0 };
  private readonly color: { value: Color };
  private readonly shadows: Material[] = [];

  constructor(color: number) {
    this.color = { value: new Color(color) };
  }

  /** 0 = ganz da, 1 = weg. */
  set(amount: number): void {
    this.amount.value = amount;
  }

  apply<T extends Material>(material: T): T {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      shader.uniforms.meltAmount = this.amount;
      shader.uniforms.meltColor = this.color;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'varying vec3 vMelt;\nvoid main() {')
        .replace('#include <project_vertex>', 'vMelt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', NOISE)
        .replace('#include <opaque_fragment>', 'if (meltLeft < 0.07) outgoingLight = meltColor * 0.9;\n#include <opaque_fragment>');
    };
    // Gleicher Schlüssel = gleiches Programm für alle Figuren.
    material.customProgramCacheKey = () => `dissolve ${before.toString()}`;
    return material;
  }

  /** Auch der Schatten bekommt Löcher. */
  shadow(mesh: Mesh): void {
    const material = this.apply(new MeshDepthMaterial());
    mesh.customDepthMaterial = material;
    this.shadows.push(material);
  }

  dispose(): void {
    for (const material of this.shadows) material.dispose();
  }
}
