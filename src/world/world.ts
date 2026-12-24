import type { UnitId } from '../game/units';
import { Base } from './base';
import { Battlefield } from './battlefield';
import type { FigureId } from './figures';
import { portrait } from './portraits';
import { Stage } from './stage';
import { StoryMap } from './story-map';

/** Die 3D-Welt des Spiels. Kulissen entstehen erst, wenn man sie das erste Mal betritt. */
export class World {
  readonly stage: Stage;
  private builtBase?: Base;
  private builtField?: Battlefield;
  private builtMap?: StoryMap;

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

  portrait(id: FigureId | UnitId): string {
    return portrait(this.stage.renderer, id);
  }
}
