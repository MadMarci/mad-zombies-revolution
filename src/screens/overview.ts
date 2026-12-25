import picture from '../art/aschfurt.webp';
import face from '../art/gesicht.webp';
import meat from '../art/fleisch.webp';
import board from '../art/schild.webp';
import outlines from '../art/umrisse-aschfurt.json';
import { LEVELS, levelsOf, OVERVIEW, REGION_LEVELS, type RegionId, type Spot } from '../game/levels';
import { clock, coffinFor } from '../game/rewards';
import { isCleared, isOpen, type Save } from '../game/save';
import type { Game, ScreenName } from '../main';
import { html } from './html';
import { coffinIcon, spotIcons } from './icons';
import { openLevel, openRegion } from './level-sheet';

type Point = readonly [x: number, y: number];

const [WIDTH, HEIGHT] = [2560, 1440];

/** Die drei Tutorial-Level liegen als Steinplatten auf dem Weg. Alle Maße sind Bildpunkte des Gemäldes. */
const STONES: Record<string, Point> = {
  massengrab: [215, 790],
  schuetzengraben: [391, 655],
  abwasserkanal: [711, 795],
};

interface House {
  /** Mitte des Schilds, das beim Drüberfahren erscheint. */
  board: Point;
  /** Ohne Maus steht der Name dauerhaft hier. */
  label: Point;
  /** Hier steht deine Figur, wenn du zuletzt in diesem Gebiet warst. */
  hero: Point;
}
const HOUSES: Record<RegionId, House> = {
  station: { board: [1125, 560], label: [1125, 560], hero: [1010, 640] },
  kompanie: { board: [1660, 565], label: [1660, 572], hero: [1510, 610] },
  adel: { board: [2190, 760], label: [2190, 775], hero: [1960, 780] },
  kanal: { board: [1050, 1200], label: [1050, 1305], hero: [1040, 925] },
  zirkus: { board: [1770, 1200], label: [1770, 1300], hero: [1470, 1230] },
};

/** Wegstücke auf dem gemalten Weg. `to` nennt alle Ziele, zu denen das Stück führt. */
const TRAILS: { from: string; to: string[]; line: Point[] }[] = [
  { from: 'massengrab', to: ['schuetzengraben'], line: [[215, 790], [282, 738], [334, 690], [391, 655]] },
  { from: 'schuetzengraben', to: ['abwasserkanal'], line: [[391, 655], [490, 662], [580, 706], [646, 766], [711, 795]] },
  { from: 'abwasserkanal', to: ['station', 'kompanie', 'adel', 'kanal', 'zirkus'], line: [[711, 795], [800, 800], [880, 778]] },
  { from: 'abwasserkanal', to: ['station'], line: [[905, 745], [972, 690], [1010, 625], [1058, 572], [1125, 530]] },
  { from: 'abwasserkanal', to: ['kompanie', 'adel'], line: [[925, 768], [1010, 726], [1130, 688], [1260, 676], [1370, 674]] },
  { from: 'abwasserkanal', to: ['kompanie'], line: [[1395, 652], [1470, 612], [1560, 574], [1665, 535]] },
  { from: 'abwasserkanal', to: ['adel'], line: [[1400, 700], [1475, 742], [1580, 776], [1740, 786], [1920, 772], [2060, 752], [2175, 745]] },
  { from: 'abwasserkanal', to: ['kanal'], line: [[905, 815], [955, 868], [1025, 915], [1075, 940]] },
  { from: 'abwasserkanal', to: ['zirkus'], line: [[935, 800], [1040, 824], [1180, 850], [1330, 878], [1450, 930], [1540, 1000], [1560, 1085], [1530, 1165], [1520, 1235], [1590, 1290], [1700, 1285]] },
];

/** Fackeln und Laternen, die im Bild gemalt sind. */
const FLAMES: Point[] = [[1608, 390], [1748, 390], [2104, 626], [2286, 626], [852, 1112], [1181, 1085]];
/** Suchscheinwerfer auf Klinik und Festung. */
const LAMPS: Point[] = [[1115, 123], [1544, 156]];

const at = ([x, y]: Point) => `transform="translate(${x} ${y})"`;
/** Auf dem Schild ist kein Platz für den Artikel. */
const shortName = (name: string) => name.replace(/^(Der|Die|Das) (alte )?/, '');

/** Weiche Linie durch alle Punkte (Catmull-Rom), in gleichmäßige Schritte zerlegt. */
function dotsAlong(line: Point[], gap = 37): Point[] {
  const fine: Point[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b, c, d] = [line[i - 1] ?? line[i], line[i], line[i + 1], line[i + 2] ?? line[i + 1]];
    for (let t = 0; t < 1; t += 0.05) {
      const on = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      fine.push([on(0), on(1)]);
    }
  }
  fine.push(line[line.length - 1]);
  const dots = [fine[0]];
  let walked = 0;
  for (let i = 1; i < fine.length; i++) {
    walked += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (walked < gap) continue;
    dots.push(fine[i]);
    walked = 0;
  }
  // Auf den Steinplatten liegen keine Punkte.
  return dots.filter(([x, y]) => Object.values(STONES).every(([sx, sy]) => Math.hypot((x - sx) / 88, (y - sy) / 66) > 1));
}

const boardView = (spot: Point, name: string, state: string) =>
  `<g class="board" ${at(spot)}><image href="${board}" x="-156" y="-234" width="312" height="338" /><g transform="rotate(-2)"><text y="12">${name}</text><text class="state" y="48">${state}</text></g></g>`;

const walkedTo = (save: Save, id: string) => isCleared(save, id) || LEVELS.some((level) => level.region === id && isCleared(save, level.id));

function trailView(save: Save, { from, to, line }: (typeof TRAILS)[number], fresh: string | null): string {
  const look = !isCleared(save, from) ? 'closed' : to.some((id) => walkedTo(save, id)) ? 'walked' : 'open';
  const dots = dotsAlong(line).map(
    ([x, y], i) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="7"${from === fresh ? ` style="animation-delay:${400 + i * 70}ms"` : ''} />`,
  );
  return `<g class="trail ${look}${from === fresh ? ' fresh' : ''}">${dots.join('')}</g>`;
}

function stoneView(save: Save, { id, name, level }: Spot): string {
  const open = isOpen(save, level!);
  const best = save.records[id];
  const [look, icon, state] = !open
    ? ['closed', spotIcons.lock, 'Gesperrt']
    : !isCleared(save, id)
      ? ['open', spotIcons.skull, 'Neu']
      : best
        ? ['done', coffinIcon(coffinFor(level!, best)), `Bestzeit ${clock(best)}`]
        : ['done', spotIcons.done, 'Geschafft'];
  const [x, y] = STONES[id];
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
        <g class="icon" transform="translate(-39 -62)">${icon.replace('<svg ', '<svg width="78" height="78" ')}</g>
        <ellipse class="hit" cy="-6" rx="76" ry="66" data-place="${id}" role="button" tabindex="0" aria-label="${name}" />
        <text class="label" y="${y < 700 ? -84 : 102}">${shortName(name)}</text>
      </g>
      ${boardView([x < 260 ? 260 : x, y + 205], shortName(name), state)}
    </g>`;
}

function houseView(save: Save, place: Spot): string {
  const id = place.region!.id;
  const { board: boardAt, label } = HOUSES[id];
  const open = isOpen(save, place);
  const done = levelsOf(id).filter((level) => isCleared(save, level.id)).length;
  const name = shortName(place.name);
  return `
    <g data-spot="${id}">
      <g class="house${open ? '' : ' locked'}">
        <polygon class="glow" points="${outlines[id]}" />
        <clipPath id="umriss-${id}"><polygon points="${outlines[id]}" /></clipPath>
        <g clip-path="url(#umriss-${id})"><image class="picture" href="${picture}" width="${WIDTH}" height="${HEIGHT}" /></g>
        <polygon class="hit" points="${outlines[id]}" data-place="${id}" role="button" tabindex="0" aria-label="${place.name}" />
        <text class="label" x="${label[0]}" y="${label[1]}">${name}</text>
      </g>
      ${boardView(boardAt, name, open ? `${done} von ${REGION_LEVELS}` : 'Gesperrt')}
    </g>`;
}

/** Die gemalte Übersicht von Aschfurt: links das Tutorial, dahinter die fünf Gebiete. Jedes Bauwerk ist selbst die Klickfläche. */
export function overviewScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { save } = game;
  const current = LEVELS[game.level];
  const here = current.region ? HOUSES[current.region].hero : [STONES[current.id][0] - 62, STONES[current.id][1] - 58];
  const fresh = game.justCleared;
  game.justCleared = null;

  const root = html(`
    <section class="overview">
      <h2>Aschfurt</h2>
      <div class="pane">
        <svg class="painting" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="schein"><stop offset="0" stop-color="#ffb04a" stop-opacity="0.75" /><stop offset="1" stop-color="#ff7a1a" stop-opacity="0" /></radialGradient>
            <radialGradient id="strahl"><stop offset="0" stop-color="#f2fbff" stop-opacity="0.9" /><stop offset="1" stop-color="#bfe6ff" stop-opacity="0" /></radialGradient>
            <radialGradient id="nebel"><stop offset="0" stop-color="#8fb0b8" stop-opacity="0.26" /><stop offset="1" stop-color="#8fb0b8" stop-opacity="0" /></radialGradient>
            <filter id="strich" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G" /></filter>
          </defs>
          <image href="${picture}" width="${WIDTH}" height="${HEIGHT}" />
          ${TRAILS.map((trail) => trailView(save, trail, fresh)).join('')}
          ${FLAMES.map(([x, y], i) => `<circle class="flame" cx="${x}" cy="${y}" r="42" fill="url(#schein)" style="animation-delay:${-i * 0.9}s" />`).join('')}
          ${LAMPS.map(([x, y], i) => `<circle class="lamp" cx="${x}" cy="${y}" r="60" fill="url(#strahl)" style="animation-delay:${-i * 1.7}s" />`).join('')}
          ${OVERVIEW.filter(({ region }) => region).map((place) => houseView(save, place)).join('')}
          ${OVERVIEW.filter(({ level }) => level).map((place) => stoneView(save, place)).join('')}
          <ellipse class="drift" cx="700" cy="560" rx="620" ry="150" fill="url(#nebel)" />
          <ellipse class="drift late" cx="1900" cy="860" rx="700" ry="140" fill="url(#nebel)" />
          <g class="hero" ${at([here[0], here[1]])}><g><path d="M-16-18L0 8l16-26z" /><image href="${face}" x="-52" y="-122" width="104" height="112" /></g></g>
        </svg>
      </div>
      <button class="way-back" type="button" data-home aria-label="Zur Basis"><img src="${board}" alt="" /><span>Dorf</span></button>
      <p class="stock"><b>${save.meat.toLocaleString('de')}</b><img class="chunk" src="${meat}" alt="Gammelfleisch" /></p>
    </section>`);

  const choose = (place: Spot) => {
    const { level, region } = place;
    if (level) {
      openLevel(game, level, () => {
        game.level = LEVELS.indexOf(level);
        go('battle');
      });
    } else if (region && isOpen(save, place) && levelsOf(region.id).length) {
      game.view = { region: region.id, part: 1 };
      go('map');
    } else openRegion(game, region!, place);
  };
  for (const place of OVERVIEW) {
    const hit = root.querySelector<SVGElement>(`[data-place="${place.id}"]`)!;
    hit.addEventListener('click', () => choose(place));
    // Formen im Bild sind keine echten Knöpfe, die Tastatur braucht deshalb eine eigene Antwort.
    hit.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      choose(place);
    });
  }
  root.querySelector('[data-home]')!.addEventListener('click', () => go('base'));

  // Das Gemälde ersetzt hier die 3D-Welt.
  game.world.stage.rest();
  // Auf schmalen Bildschirmen ist das Bild breiter als das Fenster: dort anfangen, wo deine Figur steht.
  requestAnimationFrame(() => {
    const pane = root.querySelector('.pane')!;
    pane.scrollLeft = (here[0] / WIDTH) * pane.scrollWidth - pane.clientWidth / 2;
  });
  return root;
}
