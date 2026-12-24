import type { Object3D } from 'three';
import type { UnitId } from '../game/units';
import { ModelFigure } from './model-figure';
import { modelOf } from './models';
import { PlaceholderFigure } from './placeholders';

export type FigureId = UnitId | 'held';

/**
 * Alles, was das Spiel über eine Figur weiß. Wie sie innen gebaut ist, bleibt ihr überlassen.
 * Vereinbarung: Füße bei y = 0, Blick nach +z, etwa 1,6 hoch.
 */
export interface Figure {
  readonly root: Object3D;
  /** 0 = steht, 1 = läuft. */
  walking: number;
  /** Aufblähen, klingt von selbst ab. */
  puff: number;
  attack(): void;
  special(): void;
  /** Zuckt und leuchtet kurz auf. */
  hit(): void;
  /** Spielt das Sterben ab und sagt, wie viele Sekunden es dauert. */
  die(): number;
  /** Durchscheinende Vorschau, wo die Figur landen würde. */
  makeGhost(): void;
  update(dt: number, time: number): void;
  /** Gibt nur frei, was diese Figur nicht mit anderen teilt. */
  dispose(): void;
}

/** Fertiges 3D-Modell, wenn es eins gibt, sonst der Platzhalter. */
export function createFigure(id: FigureId): Figure {
  const model = modelOf(id);
  return model ? new ModelFigure(model) : new PlaceholderFigure(id);
}
