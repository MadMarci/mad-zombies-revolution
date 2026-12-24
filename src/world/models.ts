import type { AnimationClip, Object3D } from 'three';
import type { FigureId } from './figure';

export interface Model {
  scene: Object3D;
  animations: AnimationClip[];
}

const files = import.meta.glob<string>('./models/*.glb', { eager: true, query: '?url', import: 'default' });
const models = new Map<string, Model>();

/** Lädt alle Dateien aus models/. Klappt eine nicht, bleibt für sie der Platzhalter. */
export async function loadModels(): Promise<void> {
  const entries = Object.entries(files);
  if (!entries.length) return;
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  await Promise.all(
    entries.map(async ([path, url]) => {
      const id = path.replace(/^.*\/|\.glb$/g, '');
      try {
        models.set(id, await loader.loadAsync(url));
      } catch (error) {
        console.warn(`Modell ${id} lässt sich nicht laden:`, error);
      }
    }),
  );
}

export const modelOf = (id: FigureId): Model | undefined => models.get(id);
