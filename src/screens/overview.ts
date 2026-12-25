import picture from '../art/aschfurt.webp';
import outlines from '../art/umrisse-aschfurt.json';
import { LEVELS, levelsOf, OVERVIEW, REGION_LEVELS, type RegionId, type Spot } from '../game/levels';
import { isCleared, isOpen } from '../game/save';
import type { Game, ScreenName } from '../main';
import { html } from './html';
import { openLevel, openRegion } from './level-sheet';
import {
  besideStone, bindPane, bindPlaces, cornersView, flameView, fogView, heroView, houseView, lampView, paintingView, smooth, stoneView, trailView,
  type Canvas, type House, type Point,
} from './painting';

const CANVAS: Canvas = { picture, width: 2560, height: 1440 };

/** Die drei Tutorial-Level liegen als Steinplatten auf dem Weg. */
const STONES: Record<string, Point> = {
  massengrab: [215, 790],
  schuetzengraben: [391, 655],
  abwasserkanal: [711, 795],
};

/** `hero`: Hier steht deine Figur, wenn du zuletzt in diesem Gebiet warst. */
const HOUSES: Record<RegionId, Omit<House, 'outline'> & { hero: Point }> = {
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

/** Die gemalte Übersicht von Aschfurt: links das Tutorial, dahinter die fünf Gebiete. Jedes Bauwerk ist selbst die Klickfläche. */
export function overviewScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { save } = game;
  const current = LEVELS[game.level];
  const here = current.region ? HOUSES[current.region].hero : besideStone(STONES[current.id]);
  const fresh = game.justCleared;
  game.justCleared = null;

  const gate = (place: Spot) => {
    const id = place.region!.id;
    const open = isOpen(save, place);
    const done = levelsOf(id).filter((level) => isCleared(save, level.id)).length;
    return houseView(CANVAS, place, { ...HOUSES[id], outline: outlines[id] }, open, open ? `${done} von ${REGION_LEVELS}` : 'Gesperrt');
  };
  const root = html(`
    <section class="overview">
      <h2>Aschfurt</h2>
      ${paintingView(CANVAS, [
        ...TRAILS.map(({ line, ...trail }) => trailView(save, { ...trail, line: smooth(line).flat(), stones: Object.values(STONES), fresh })),
        ...FLAMES.map((spot, i) => flameView(spot, i)),
        ...LAMPS.map(lampView),
        ...OVERVIEW.filter(({ region }) => region).map(gate),
        ...OVERVIEW.filter(({ level }) => level).map((place) => stoneView(save, place, STONES[place.id], CANVAS)),
        ...([[700, 560], [1900, 860]] as const).map(fogView),
        heroView(here),
      ].join(''))}
      ${cornersView(save, 'Dorf', 'Zur Basis')}
    </section>`);

  bindPlaces(root, OVERVIEW, (place) => {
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
  });
  root.querySelector('[data-back]')!.addEventListener('click', () => go('base'));
  bindPane(root, here[0], CANVAS.width);
  // Das Gemälde ersetzt hier die 3D-Welt.
  game.world.stage.rest();
  return root;
}
