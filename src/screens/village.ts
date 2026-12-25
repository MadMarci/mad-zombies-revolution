import outlines from '../art/umrisse.json';
import arrow from '../art/ausbau.webp';
import meat from '../art/fleisch.webp';
import board from '../art/schild.webp';
import hourglass from '../art/zeit.webp';
import type { BuildingId } from '../game/buildings';
import type { Stage } from '../game/upgrades';

/** Alle Ziele auf der Basis, `gate` führt zur Story. */
export type PlaceId = BuildingId | 'labor' | 'gate';

/** Je Stufe von Kaserne und Fleischgrube ein ganzes Bild, alle deckungsgleich. */
const PICTURES = import.meta.glob<string>('../art/dorf-*.webp', { eager: true, import: 'default' });

type Point = readonly [x: number, y: number];

/** Alle Maße in Bildpunkten des Hintergrunds. */
interface Spot {
  name: string;
  /** Mitte des Schilds, das beim Drüberfahren erscheint. */
  board: Point;
  /** Ohne Maus steht der Name dauerhaft hier. */
  label: Point;
  /** Mitte des Ausbau-Pfeils. */
  arrow?: Point;
}

/** Zuletzt steht das Labor, damit sein Schild vor dem Kran der Grube hängt. */
const SPOTS: Record<PlaceId, Spot> = {
  kaserne: { name: 'Kaserne', board: [1215, 640], label: [1190, 690], arrow: [1190, 120] },
  grube: { name: 'Fleischgrube', board: [820, 930], label: [600, 1025], arrow: [870, 690] },
  gate: { name: 'Story', board: [1830, 780], label: [1790, 880] },
  labor: { name: 'Labor', board: [690, 660], label: [790, 645], arrow: [505, 300] },
};
export const PLACE_IDS = Object.keys(SPOTS) as PlaceId[];

/** Die beiden Fackeln am Tor. */
const FLAMES: Point[] = [[1737, 652], [1924, 745]];

const at = ([x, y]: Point) => `transform="translate(${x} ${y})"`;

const placeView = (id: PlaceId) => {
  const { name, board: boardAt, label, arrow: arrowAt } = SPOTS[id];
  return `
    <g class="house" data-house="${id}">
      <polygon class="glow" />
      <clipPath id="umriss-${id}"><polygon /></clipPath>
      <image class="picture" width="2400" height="1080" clip-path="url(#umriss-${id})" />
      <polygon class="hit" data-place="${id}" role="button" tabindex="0" aria-label="${name}" />
      <text class="label" x="${label[0]}" y="${label[1]}">${name}</text>
      ${arrowAt ? `<g ${at(arrowAt)}><image class="arrow" href="${arrow}" x="-37" y="-45" width="74" height="90" /></g>` : ''}
    </g>
    <g class="board" ${at(boardAt)}><image href="${board}" x="-120" y="-180" width="240" height="260" /><text y="21" transform="rotate(-2)">${name}</text></g>`;
};

/** Das gemalte Dorf. Jedes Haus ist selbst die Klickfläche. */
export const villageView = (): string => `
  <svg class="village" viewBox="0 0 2400 1080" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="schein"><stop offset="0" stop-color="#ffb04a" stop-opacity="0.75" /><stop offset="1" stop-color="#ff7a1a" stop-opacity="0" /></radialGradient></defs>
    <image class="picture" width="2400" height="1080" />
    ${FLAMES.map(([x, y], i) => `<circle class="flame" cx="${x}" cy="${y}" r="36" fill="url(#schein)" style="animation-delay:${-i * 0.9}s" />`).join('')}
    ${PLACE_IDS.map(placeView).join('')}
    <g class="timer" transform="translate(1500 560)"><image href="${hourglass}" x="-25" y="-37" width="50" height="74" /><text class="count" x="38" y="13" data-timer></text></g>
    <g class="harvest" data-harvest role="button" tabindex="0" aria-label="Gammelfleisch einsammeln" transform="translate(455 640)">
      <rect x="-90" y="-60" width="180" height="125" fill="transparent" />
      <image href="${meat}" x="-75" y="-52" width="150" height="83" /><text class="count" y="60"></text>
    </g>
  </svg>`;

export interface VillageLook extends Record<BuildingId, Stage> {
  offers: Partial<Record<PlaceId, boolean>>;
  /** Restzeit, bis der Nächste nachgewachsen ist, oder leer. */
  time: string;
  /** Gammelfleisch in der Grube. */
  content: number;
}

/** Bringt das Bild auf den aktuellen Stand der Basis. */
export function paintVillage(view: SVGSVGElement, { kaserne, grube, offers, time, content }: VillageLook): void {
  const picture = PICTURES[`../art/dorf-k${kaserne}-f${grube}.webp`];
  if (view.dataset.picture !== picture) {
    view.dataset.picture = picture;
    for (const image of view.querySelectorAll('.picture')) image.setAttribute('href', picture);
    const stages: Partial<Record<PlaceId, Stage>> = { kaserne, grube };
    for (const id of PLACE_IDS) {
      for (const shape of view.querySelectorAll(`[data-house="${id}"] polygon`)) shape.setAttribute('points', outlines[id][(stages[id] ?? 1) - 1]);
    }
  }
  for (const id of PLACE_IDS) view.querySelector(`[data-house="${id}"]`)!.classList.toggle('offer', !!offers[id]);
  view.querySelector('.timer')!.classList.toggle('off', !time);
  view.querySelector('[data-timer]')!.textContent = time;
  // Erst ab einem kleinen Haufen, sonst ploppt das Fleisch ständig wieder auf.
  view.querySelector('.harvest')!.classList.toggle('off', content < 5);
  view.querySelector('.harvest text')!.textContent = `+${content}`;
}
