import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderTarget, SRGBColorSpace, type WebGLRenderer } from 'three';
import { createFigure, type FigureId } from './figure';

const SIZE = 320;
const cache = new Map<FigureId, string>();

/** Bild einer Figur für Karten und Knöpfe, direkt aus dem 3D-Modell. So passt es immer dazu. */
export function portrait(renderer: WebGLRenderer, id: FigureId): string {
  const known = cache.get(id);
  if (known) return known;

  const figure = createFigure(id);
  figure.root.rotation.y = 0.4;
  figure.update(0, 0);
  const scene = new Scene();
  const key = new DirectionalLight(0xfff0d8, 3.4);
  key.position.set(2, 3, 4);
  const rim = new DirectionalLight(0x7dff6a, 2.6);
  rim.position.set(-3, 2, -2);
  scene.add(figure.root, key, rim, new HemisphereLight(0xbcd4e0, 0x3a3424, 1.8));
  const camera = new PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.set(0, 1.3, 4.1);
  camera.lookAt(0, 0.86, 0);

  const target = new WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  target.texture.colorSpace = SRGBColorSpace;
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
  renderer.setRenderTarget(null);
  target.dispose();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    const row = (SIZE - 1 - y) * SIZE * 4; // WebGL zählt Zeilen von unten
    image.data.set(pixels.subarray(row, row + SIZE * 4), y * SIZE * 4);
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  cache.set(id, url);
  return url;
}
