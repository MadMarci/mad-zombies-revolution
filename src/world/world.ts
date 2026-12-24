import type { RegionId } from '../game/levels';
import type { UnitId } from '../game/units';
import { Base } from './base';
import { Battlefield } from './battlefield';
import type { FigureId } from './figure';
import { portrait } from './portraits';
import { RegionMap } from './region-map';
import { Stage } from './stage';
import { StoryMap } from './story-map';

/** Die 3D-Welt des Spiels. Kulissen entstehen erst, wenn man sie das erste Mal betritt. */
export class World {
  readonly stage: Stage;
  private builtBase?: Base;
  private builtField?: Battlefield;
  private builtMap?: StoryMap;
  private builtRegion?: RegionMap;

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
  }

  get base(): Base {
    return (this.builtBase ??= new Base());
  }

  get battlefield(): Battlefield {
    return (this.builtField ??= new Battlefield(this.stage));
  }

  get storyMap(): StoryMap {
    return (this.builtMap ??= new StoryMap(this.stage));
  }

  /** Immer nur eine Etappe im Speicher, sonst wird es am Handy eng. */
  regionMap(region: RegionId, part: number): RegionMap {
    if (this.builtRegion?.region !== region || this.builtRegion.part !== part) {
      this.builtRegion?.dispose();
      this.builtRegion = new RegionMap(this.stage, region, part);
    }
    return this.builtRegion;
  }

  portrait(id: FigureId | UnitId): string {
    return portrait(this.stage.renderer, id);
  }
}
