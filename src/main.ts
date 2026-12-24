import '@fontsource/new-rocker/latin-400.css';
import './style.css';
import { clockOf, settle } from './game/buildings';
import type { LevelId } from './game/levels';
import { loadSave, nextLevel, type Save } from './game/save';
import { baseScreen } from './screens/base';
import { battleScreen } from './screens/battle';
import { mapScreen } from './screens/map';
import { createScreenManager } from './screens/screen-manager';
import { loadModels } from './world/models';
import { World } from './world/world';

export type ScreenName = 'base' | 'map' | 'battle';

/** Was alle Ansichten teilen. */
export interface Game {
  world: World;
  save: Save;
  storage: Storage;
  /** Gewähltes Level, Index in LEVELS. */
  level: number;
  /** Gerade zum ersten Mal geschafft: Die Karte lässt von hier aus die neuen Wege wachsen. */
  justCleared: LevelId | null;
  /** Titelbild schon weggeklickt? */
  entered: boolean;
}

const app = document.querySelector<HTMLElement>('#app')!;

function createWorld(): World | null {
  try {
    return new World(document.querySelector<HTMLCanvasElement>('#world')!);
  } catch {
    return null;
  }
}

const world = createWorld();
if (world) {
  await loadModels();
  const save = loadSave(localStorage);
  settle(save, clockOf(save));
  const game: Game = { world, save, storage: localStorage, level: nextLevel(save), justCleared: null, entered: false };
  createScreenManager<ScreenName>(app, {
    base: (go) => baseScreen(game, go),
    map: (go) => mapScreen(game, go),
    battle: (go) => battleScreen(game, go),
  }).go('base');
} else {
  app.innerHTML =
    '<p class="fatal">Dein Browser kann gerade keine 3D-Grafik anzeigen. Schalte in den Browser-Einstellungen die Hardwarebeschleunigung ein und lade die Seite neu.</p>';
}
