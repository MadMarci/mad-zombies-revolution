import '@fontsource/new-rocker/latin-400.css';
import './style.css';
import { LEVELS } from './game/levels';
import { loadSave, type Save } from './game/save';
import { baseScreen } from './screens/base';
import { battleScreen } from './screens/battle';
import { createScreenManager } from './screens/screen-manager';
import { World } from './world/world';

export type ScreenName = 'base' | 'battle';

/** Was alle Ansichten teilen. */
export interface Game {
  world: World;
  save: Save;
  storage: Storage;
  /** Gewähltes Level, Index in LEVELS. */
  level: number;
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
  const save = loadSave(localStorage);
  const game: Game = { world, save, storage: localStorage, level: Math.min(save.cleared, LEVELS.length - 1), entered: false };
  createScreenManager<ScreenName>(app, {
    base: (go) => baseScreen(game, go),
    battle: (go) => battleScreen(game, go),
  }).go('base');
} else {
  app.innerHTML =
    '<p class="fatal">Dein Browser kann gerade keine 3D-Grafik anzeigen. Schalte in den Browser-Einstellungen die Hardwarebeschleunigung ein und lade die Seite neu.</p>';
}
