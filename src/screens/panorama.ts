import kanaele from '../art/kanaele.webp';
import { LEVELS, REGIONS, STAGE_LEVELS, STAGES, stageSpots, type RegionId, type Spot } from '../game/levels';
import { isOpen } from '../game/save';
import type { Game, ScreenName } from '../main';
import { html } from './html';
import { openLevel, openNote } from './level-sheet';
import {
  besideStone, bindPane, bindPlaces, cornersView, flameView, fogView, heroView, houseView, paintingView, progressOf, shortName, smooth, stoneView, trailView,
  type Canvas, type House, type Point,
} from './painting';

interface Panorama extends Canvas {
  /** Mitte der zehn Steinplatten, zuletzt das Wegende vor dem Tor. */
  path: Point[];
  /** Das Tor zur nächsten Etappe, in der letzten der Boss. */
  gate: House;
  /** Nebenquests, die als Bauwerk im Bild stehen, mit dem Stichweg dorthin. */
  sides: Record<string, House & { line: Point[] }>;
  /** Gemalte Feuer, mit Größe. */
  flames: [Point, number][];
  /** Tümpel, aus denen Blasen steigen. */
  ponds: Point[];
}

/** Gemalte Gebiete. Ein Bild gilt für alle fünf Etappen. Fehlt ein Gebiet hier, zeigt `map.ts` seine 3D-Karte. */
export const PANORAMAS: Partial<Record<RegionId, Panorama>> = {
  kanal: {
    picture: kanaele,
    width: 3840,
    height: 1440,
    path: [[290, 935], [625, 890], [945, 676], [1265, 602], [1585, 790], [1935, 966], [2265, 880], [2600, 648], [2940, 614], [3255, 825], [3600, 965]],
    gate: {
      outline:
        '3552.5,650 3560,645 3810,655 3812.5,712.5 3805,716 3805,880 3750,895 3695,910 3610,892.5 3559,882.5 3560,710 3552.5,705',
      board: [3664, 1010],
      label: [3680, 635],
    },
    sides: {
      giesserei: {
        outline:
          '3100,635 3122.5,362.5 3104,356 3105,345 3162.5,312.5 3162.5,225 3157.5,222.5 3161,191 3237.5,192.5 3243,222.5 3239,230 3241,280 3320,214 3385,220 3410,235 3412.5,220 3407.5,215 3410,181 3490,180 3494,217.5 3489,222.5 3491,297.5 3571,350 3567.5,361 3560,365 3560,595 3540,630 3500,650 3430,652.5 3310,647.5 3245,650 3175,645',
        board: [3345, 690],
        label: [3345, 345],
        line: [[3255, 825], [3305, 765], [3345, 680]],
      },
    },
    flames: [[[3370, 580], 150], [[3180, 465], 46], [[2515, 490], 90], [[2605, 438], 34], [[2425, 450], 30]],
    ponds: [[430, 1160], [560, 1210], [760, 1170], [1370, 1190], [1540, 1210], [1650, 1160], [2540, 1160], [2720, 1130], [3010, 1190]],
  },
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/** Eine Etappe als Gemälde: Steinplatten sind Level, am Ende wartet das Tor. */
export function panoramaScreen(game: Game, { region: id, part }: NonNullable<Game['view']>, painted: Panorama, go: (name: ScreenName) => void): Node {
  const { save } = game;
  const region = REGIONS.find((r) => r.id === id)!;
  const places = stageSpots(id, part);
  const [stones, exit] = [places.slice(0, STAGE_LEVELS), places[STAGE_LEVELS]];
  // Ein Bauwerk braucht einen gemalten Platz.
  const sides = places.filter((place) => place.kind === 'side' && painted.sides[place.id]);
  const current = LEVELS[game.level].id;
  // In fremden Etappen steht deine Figur am Anfang.
  const index = Math.max(0, stones.findIndex((place) => place.id === current));
  const side = painted.sides[current];
  const here = side && sides.some((place) => place.id === current) ? side.line[side.line.length - 1] : besideStone(painted.path[index]);
  const fresh = game.justCleared;
  game.justCleared = null;
  const show = (view: Game['view']) => {
    game.view = view;
    go('map');
  };

  const pieces = smooth(painted.path);
  const spots = painted.path.slice(0, STAGE_LEVELS);
  const exitState = !isOpen(save, exit) ? 'Gesperrt' : exit.kind === 'next' ? 'Weg frei' : 'Kommt bald';
  const root = html(`
    <section class="overview panorama">
      <h2>${region.name}</h2>
      ${paintingView(painted, [
        ...pieces.map((line, i) => trailView(save, { from: places[i].id, to: [places[i + 1].id], line, stones: spots, fresh })),
        ...sides.map((place) => trailView(save, { from: place.after[0], to: [place.id], line: smooth(painted.sides[place.id].line).flat(), stones: spots, fresh })),
        ...painted.ponds.map(([x, y], i) => `<circle class="bubble" cx="${x}" cy="${y}" r="${9 + (i % 3) * 3}" style="animation-delay:${-i * 1.3}s" />`),
        houseView(painted, exit, painted.gate, isOpen(save, exit), exitState),
        ...sides.map((place) => houseView(painted, place, painted.sides[place.id], isOpen(save, place), progressOf(save, place))),
        ...painted.flames.map(([spot, size], i) => flameView(spot, i, size)),
        ...stones.map((place, i) => stoneView(save, place, painted.path[i], { number: (part - 1) * STAGE_LEVELS + i + 1, width: painted.width })),
        ...([[900, 560], [2900, 900]] as const).map(fogView),
        heroView(here),
      ].join(''))}
      ${cornersView(save, 'Karte', 'Übersicht')}
      <nav class="stages" aria-label="Etappen">${ROMAN.slice(0, STAGES)
        .map((numeral, i) => `<button type="button" data-part="${i + 1}" aria-label="Etappe ${i + 1}" ${i + 1 === part ? 'aria-current="true"' : ''}>${numeral}</button>`)
        .join('')}</nav>
    </section>`);

  bindPlaces(root, [...stones, exit, ...sides], (place: Spot) => {
    const { level, kind } = place;
    if (level) {
      openLevel(game, level, () => {
        game.level = LEVELS.indexOf(level);
        go('battle');
      });
    } else if (kind === 'next') show({ region: id, part: part + 1 });
    else openNote(shortName(place.name), place.story ?? 'Hier wartet später ein weiterer Kampf auf dich.', 'Dieser Ort wird gerade noch gebaut.');
  });
  root.querySelector('[data-back]')!.addEventListener('click', () => show(null));
  for (const button of root.querySelectorAll<HTMLElement>('[data-part]')) button.addEventListener('click', () => show({ region: id, part: Number(button.dataset.part) }));
  bindPane(root, here[0] + 400, painted.width);
  // Das Gemälde ersetzt hier die 3D-Welt.
  game.world.stage.rest();
  return root;
}
