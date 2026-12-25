import type { Object3D, Vector3 } from 'three';
import type { UnitId } from '../game/units';
import { remainsOf, type Remains } from './dissolve';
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
  /** Worin sie sich nach dem Tod auflöst. */
  readonly remains: Remains;
  /** 0 = steht, 1 = läuft. */
  walking: number;
  /** Aufblähen, klingt von selbst ab. */
  puff: number;
  /** Kippt die Figur zur Kamera, im Bogenmaß. So sieht man schräg von oben Gesichter statt Scheitel. */
  lean?: number;
  attack(): void;
  special(): void;
  /** Schießt aus dem Boden. Fehlt, wenn die Figur das schon in ihrem Special zeigt. */
  emerge?(): void;
  /** Zuckt und leuchtet kurz auf. */
  hit(): void;
  /** Spielt das Sterben ab und sagt, wie viele Sekunden es dauert. */
  die(): number;
  /** Löst die Figur auf: 0 = ganz da, 1 = weg. */
  dissolve(amount: number): void;
  /** Mitte des Körpers in der Welt, auch wenn er schon am Boden liegt. */
  middle(): Vector3;
  /** Durchscheinende Vorschau, wo die Figur landen würde. */
  makeGhost(): void;
  update(dt: number, time: number): void;
  /** Gibt nur frei, was diese Figur nicht mit anderen teilt. */
  dispose(): void;
}

/**
 * Abweichungen fertiger Modelle: `size` = Größe im Spiel (kleine Figuren bewusst größer, sonst erkennt man sie nicht),
 * `stride` = Tempo, zu dem walk in Originalgröße passt.
 */
const BUILD: Partial<Record<FigureId, { size: number; stride: number }>> = {
  siffer: { size: 1.2, stride: 0.93 },
  schlurfer: { size: 1.15, stride: 0.99 },
  grabenbrecher: { size: 1.22, stride: 1 },
  schlammwanst: { size: 1.2, stride: 0.62 },
  knochenschuetze: { size: 1.22, stride: 0.69 },
  rohrkriecher: { size: 1.27, stride: 0.86 },
  blindgaenger: { size: 1.18, stride: 1.44 },
  schlot: { size: 1.4, stride: 0.7 },
};
export const sizeOf = (id: FigureId): number => (modelOf(id) && BUILD[id]?.size) || 1;

/** Fertiges 3D-Modell, wenn es eins gibt, sonst der Platzhalter. */
export function createFigure(id: FigureId): Figure {
  const model = modelOf(id);
  return model ? new ModelFigure(model, remainsOf(id), BUILD[id]?.stride) : new PlaceholderFigure(id);
}
