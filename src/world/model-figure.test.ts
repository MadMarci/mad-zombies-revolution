import { AnimationClip, Bone, BoxGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, NumberKeyframeTrack, Skeleton, SkinnedMesh, Uint16BufferAttribute, type Object3D } from 'three';
import { expect, test } from 'vitest';
import { ModelFigure } from './model-figure';

/** Kleinstes Modell mit einem Knochen, der sich je Animation an einen anderen Ort bewegt. */
function model(names: string[]) {
  const geometry = new BoxGeometry(1, 1.6, 1);
  const count = geometry.getAttribute('position').count;
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(new Uint16Array(count * 4), 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
  const bone = new Bone();
  bone.name = 'hips';
  const mesh = new SkinnedMesh(geometry, new MeshStandardMaterial());
  mesh.add(bone);
  mesh.bind(new Skeleton([bone]));
  const places: Record<string, number> = { idle: 1, walk: 2, attack: 3, special: 4, death: 5 };
  const animations = names.map((name) => new AnimationClip(name, 1, [new NumberKeyframeTrack('hips.position[x]', [0, 1], [places[name], places[name]])]));
  return { scene: mesh as Object3D, animations };
}
const hips = (figure: ModelFigure) => figure.root.getObjectByName('hips')!.position.x;
const run = (figure: ModelFigure, seconds: number) => {
  for (let t = 0; t < seconds; t += 0.05) figure.update(0.05);
};

test('Modell steht, läuft, greift an und kehrt danach zurück', () => {
  const figure = new ModelFigure(model(['idle', 'walk', 'attack', 'special', 'death']));
  run(figure, 0.2);
  expect(hips(figure)).toBeCloseTo(1);
  figure.walking = 1;
  run(figure, 0.2);
  expect(hips(figure)).toBeCloseTo(2);
  figure.attack();
  run(figure, 0.4);
  expect(hips(figure)).toBeCloseTo(3);
  figure.special();
  run(figure, 0.4);
  expect(hips(figure)).toBeCloseTo(4);
  run(figure, 1);
  expect(hips(figure)).toBeCloseTo(2);
  expect(figure.die()).toBe(1);
  run(figure, 2);
  expect(hips(figure)).toBeCloseTo(5);
  figure.attack(); // Tote schlagen nicht mehr zu
  run(figure, 0.4);
  expect(hips(figure)).toBeCloseTo(5);
});

test('fehlende Animationen und zwei Figuren aus einem Modell stören nicht', () => {
  const shared = model(['idle']);
  const [one, two] = [new ModelFigure(shared), new ModelFigure(shared)];
  one.attack();
  one.special();
  expect(one.die()).toBeGreaterThan(0);
  one.root.position.x = 3;
  run(one, 0.3);
  run(two, 0.3);
  one.dispose();
  expect(two.root.position.x).toBe(0);
  let meshes = 0;
  two.root.traverse((o) => void (o instanceof Mesh && meshes++));
  expect(meshes).toBe(2); // Körper und Außenlinie
});

test('Schritte richten sich nach dem echten Tempo, laufen aber höchstens anderthalbmal so schnell ab', () => {
  const walk = new AnimationClip('walk', 100, [new NumberKeyframeTrack('hips.position[x]', [0, 100], [0, 100])]);
  const figure = new ModelFigure({ ...model([]), animations: [walk] });
  figure.walking = 1;
  const steps = (speed: number) => {
    const move = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) {
        figure.root.position.z += speed * 0.05;
        figure.update(0.05);
      }
    };
    move(2); // Tempo einpendeln lassen
    const before = hips(figure);
    move(1);
    // Der Startpunkt ist zufällig, die Schleife kann also mittendrin von 100 auf 0 springen.
    return (hips(figure) - before + 100) % 100;
  };
  expect(steps(0.8)).toBeCloseTo(1, 1);
  expect(steps(1.04)).toBeCloseTo(1.3, 1);
  expect(steps(1.6)).toBeCloseTo(1.5, 1);
});

test('Mitte des Körpers folgt dem Skelett, auch wenn die Figur beim Sterben wegfällt', () => {
  const figure = new ModelFigure(model(['idle', 'death']));
  figure.root.position.z = 2;
  figure.die();
  run(figure, 2);
  expect(figure.middle().x).toBeCloseTo(5);
  expect(figure.middle().z).toBeCloseTo(2);
});
