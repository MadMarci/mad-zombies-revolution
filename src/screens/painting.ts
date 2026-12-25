import face from '../art/gesicht.webp';
import meat from '../art/fleisch.webp';
import board from '../art/schild.webp';
import { LEVELS, type Spot } from '../game/levels';
import { clock, coffinFor } from '../game/rewards';
import { isCleared, isOpen, type Save } from '../game/save';
import { coffinIcon, spotIcons } from './icons';

/**
 * Bausteine für gemalte Karten: Steinplatten, Wegpunkte, anklickbare Bauwerke, Schilder.
 * Alle Maße sind Bildpunkte des jeweiligen Gemäldes.
 */
export type Point = readonly [x: number, y: number];

const at = ([x, y]: Point) => `transform="translate(${x} ${y})"`;
/** Auf dem Schild ist kein Platz für den Artikel. */
export const shortName = (name: string) => name.replace(/^(Der|Die|Das) (alte )?/, '');

const DEFS = `<defs>
  <radialGradient id="schein"><stop offset="0" stop-color="#ffb04a" stop-opacity="0.75" /><stop offset="1" stop-color="#ff7a1a" stop-opacity="0" /></radialGradient>
  <radialGradient id="strahl"><stop offset="0" stop-color="#f2fbff" stop-opacity="0.9" /><stop offset="1" stop-color="#bfe6ff" stop-opacity="0" /></radialGradient>
  <radialGradient id="nebel"><stop offset="0" stop-color="#8fb0b8" stop-opacity="0.26" /><stop offset="1" stop-color="#8fb0b8" stop-opacity="0" /></radialGradient>
  <filter id="strich" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G" /></filter>
</defs>`;

export interface Canvas {
  picture: string;
  width: number;
  height: number;
}

/** Das Gemälde mit allem, was darauf liegt. Ist es breiter als das Fenster, lässt es sich ziehen. */
export const paintingView = ({ picture, width, height }: Canvas, body: string): string => `
  <div class="pane">
    <svg class="painting" style="--ratio:${width / height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice">
      ${DEFS}
      <image href="${picture}" width="${width}" height="${height}" />
      ${body}
    </svg>
  </div>`;

/** Schild zurück und Fleischvorrat, mehr Bedienung hat eine Karte nicht. */
export const cornersView = (save: Save, back: string, label: string): string => `
  <button class="way-back" type="button" data-back aria-label="${label}"><img src="${board}" alt="" /><span>${back}</span></button>
  <p class="stock"><b>${save.meat.toLocaleString('de')}</b><img class="chunk" src="${meat}" alt="Gammelfleisch" /></p>`;

export const flameView = (spot: Point, i: number, size = 42) =>
  `<circle class="flame" cx="${spot[0]}" cy="${spot[1]}" r="${size}" fill="url(#schein)" style="animation-delay:${-i * 0.9}s" />`;
export const lampView = (spot: Point, i: number) =>
  `<circle class="lamp" cx="${spot[0]}" cy="${spot[1]}" r="60" fill="url(#strahl)" style="animation-delay:${-i * 1.7}s" />`;
export const fogView = (spot: Point, i: number) =>
  `<ellipse class="drift${i % 2 ? ' late' : ''}" cx="${spot[0]}" cy="${spot[1]}" rx="660" ry="145" fill="url(#nebel)" />`;

/** Das Gesicht deiner Figur zeigt auf den Ort, an dem du gerade bist. */
export const heroView = (spot: Point) =>
  `<g class="hero" ${at(spot)}><g><path d="M-16-18L0 8l16-26z" /><image href="${face}" x="-52" y="-122" width="104" height="112" /></g></g>`;
/** Neben der Steinplatte, damit sie frei bleibt. */
export const besideStone = ([x, y]: Point): Point => [x - 62, y - 58];

/** Weiche Linie durch alle Punkte (Catmull-Rom), fein zerlegt, ein Stück je Abschnitt. */
export function smooth(line: Point[]): Point[][] {
  return line.slice(1).map((c, i) => {
    const b = line[i];
    const [a, d] = [line[i - 1] ?? b, line[i + 2] ?? c];
    const on = (k: 0 | 1, t: number) =>
      0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    return Array.from({ length: 21 }, (_, step): Point => [on(0, step / 20), on(1, step / 20)]);
  });
}

/** Wegpunkte in gleichem Abstand. Auf den Steinplatten liegen keine. */
export function trailView(save: Save, { from, to, line, stones, fresh }: { from: string; to: string[]; line: Point[]; stones: Point[]; fresh: string | null }): string {
  const dots = [line[0]];
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    walked += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    if (walked < 37) continue;
    dots.push(line[i]);
    walked = 0;
  }
  const reached = (id: string) => isCleared(save, id) || LEVELS.some((level) => level.region === id && isCleared(save, level.id));
  const look = !isCleared(save, from) ? 'closed' : to.some(reached) ? 'walked' : 'open';
  const grows = from === fresh;
  return `<g class="trail ${look}${grows ? ' fresh' : ''}">${dots
    .filter(([x, y]) => stones.every(([sx, sy]) => Math.hypot((x - sx) / 88, (y - sy) / 66) > 1))
    .map(([x, y], i) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="7"${grows ? ` style="animation-delay:${400 + i * 70}ms"` : ''} />`)
    .join('')}</g>`;
}

const boardView = (spot: Point, name: string, state: string) =>
  `<g class="board" ${at(spot)}><image href="${board}" x="-156" y="-234" width="312" height="338" /><g transform="rotate(-2)"><text y="12"${name.length > 13 ? ' textLength="262" lengthAdjust="spacingAndGlyphs"' : ''}>${name}</text><text class="state" y="48">${state}</text></g></g>`;

/** Wie weit ein Level ist, in einem Wort oder als Bestzeit. */
export function progressOf(save: Save, { id, level, kind }: Spot): string {
  if (!level) return kind === 'soon' ? 'Kommt bald' : 'Gesperrt';
  if (!isOpen(save, level)) return 'Gesperrt';
  if (!isCleared(save, id)) return 'Neu';
  const best = save.records[id];
  return best ? `Bestzeit ${clock(best)}` : 'Geschafft';
}

/** Ein Level als Steinplatte auf dem Weg. In den Gebieten trägt sie ihre Nummer, bis sie offen ist. */
export function stoneView(save: Save, place: Spot, [x, y]: Point, { number, width }: { number?: number; width: number }): string {
  const { id, level } = place;
  const open = !!level && isOpen(save, level);
  const best = save.records[id];
  const look = !open ? 'closed' : isCleared(save, id) ? 'done' : 'open';
  const icon = !open ? spotIcons.lock : look === 'open' ? spotIcons.skull : best ? coffinIcon(coffinFor(level, best)) : spotIcons.done;
  const name = shortName(place.name);
  const wide = 170;
  const state = progressOf(save, place);
  return `
    <g data-spot="${id}">
      <g class="stone ${look}" ${at([x, y])}>
        <ellipse class="glow" rx="74" ry="53" />
        <g filter="url(#strich)">
          <path class="edge" d="M-68 0v13c0 27 30 47 68 47s68-20 68-47V0z" />
          <ellipse class="top" rx="68" ry="47" />
          <path class="crack" d="M-50 14l14-3 7 9M34-28l-5 11 12 5M22 36l8-8" />
          <ellipse class="ring" rx="52" ry="34" />
        </g>
        ${
          number && !open
            ? `<text class="nth" y="15">${number}</text>`
            : `<g class="icon" transform="translate(-39 -62)">${icon.replace('<svg ', '<svg width="78" height="78" ')}</g>`
        }
        <ellipse class="hit" cy="-6" rx="76" ry="66" data-place="${id}" role="button" tabindex="0" aria-label="${place.name}" />
        ${number && !open ? '' : `<text class="label" y="${!number && y < 700 ? -84 : 102}">${name}</text>`}
      </g>
      ${boardView([Math.min(width - wide, Math.max(wide, x)), y + 205], name, number && level && !best ? `Level ${number}: ${state}` : state)}
    </g>`;
}

export interface House {
  /** Umriss im Bild, wie ihn `points` erwartet. */
  outline: string;
  /** Mitte des Schilds, das beim Drüberfahren erscheint. */
  board: Point;
  /** Ohne Maus steht der Name dauerhaft hier. */
  label: Point;
}

/** Ein gemaltes Bauwerk, das selbst die Klickfläche ist. Gesperrt liegt es im Dunkeln. */
export function houseView({ picture, width, height }: Canvas, { id, name }: Spot, { outline, board: boardAt, label }: House, open: boolean, state: string): string {
  return `
    <g data-spot="${id}">
      <g class="house${open ? '' : ' locked'}">
        <polygon class="glow" points="${outline}" />
        <clipPath id="umriss-${id}"><polygon points="${outline}" /></clipPath>
        <g clip-path="url(#umriss-${id})"><image class="picture" href="${picture}" width="${width}" height="${height}" /></g>
        <polygon class="hit" points="${outline}" data-place="${id}" role="button" tabindex="0" aria-label="${name}" />
        <text class="label" x="${label[0]}" y="${label[1]}">${shortName(name)}</text>
      </g>
      ${boardView(boardAt, shortName(name), state)}
    </g>`;
}

/** Macht die Orte im Bild anklickbar, auch per Tastatur: Formen im Bild sind keine echten Knöpfe. */
export function bindPlaces(root: Element, places: Spot[], choose: (place: Spot) => void): void {
  for (const place of places) {
    const hit = root.querySelector<SVGElement>(`[data-place="${place.id}"]`)!;
    hit.addEventListener('click', () => choose(place));
    hit.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      choose(place);
    });
  }
}

/** Ziehen mit der Maus und Mausrad. Wischen kann der Browser selbst. Beginnt bei `x`. */
export function bindPane(root: Element, x: number, width: number): void {
  const pane = root.querySelector<HTMLElement>('.pane')!;
  let drag: { x: number; from: number; moved: boolean } | null = null;
  pane.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0) drag = { x: event.clientX, from: pane.scrollLeft, moved: false };
  });
  pane.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) > 8) {
      drag.moved = true;
      // Der Klick geht danach an die Fläche statt an den Ort unter der Maus.
      pane.setPointerCapture(event.pointerId);
    }
    if (drag.moved) pane.scrollLeft = drag.from - (event.clientX - drag.x);
  });
  const drop = () => (drag = null);
  pane.addEventListener('pointerup', drop);
  pane.addEventListener('pointercancel', drop);
  pane.addEventListener('wheel', (event) => void (pane.scrollLeft += event.deltaY + event.deltaX), { passive: true });
  requestAnimationFrame(() => (pane.scrollLeft = (x / width) * pane.scrollWidth - pane.clientWidth / 2));
}
