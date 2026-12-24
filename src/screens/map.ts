import { Vector3 } from 'three';
import { clockOf, missingCount } from '../game/buildings';
import { LEVELS, levelsOf, OVERVIEW, REGION_LEVELS, REGIONS, STAGES, stageSpots, type Level, type Region, type Spot } from '../game/levels';
import { clock, COFFIN_NAMES, coffinFor, COFFINS, contentsOf, KNOWN_BONUS, meatOf, PITY } from '../game/rewards';
import { activeDeck, isCleared, isOpen, storeSave } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game, ScreenName } from '../main';
import { deckFaces, deckOptions, openDecks } from './decks';
import { face, openDialog } from './dialogs';
import { html } from './html';
import { coffinIcon, meatIcon, regionIcons, spotIcons } from './icons';

const nameOf = (id: string) => LEVELS.find((level) => level.id === id)?.name ?? 'das Level davor';

/** Die Story-Karte: Kreise sind Level, Punkte der Weg dazwischen. Entweder die Übersicht oder eine Etappe eines Gebiets. */
export function mapScreen(game: Game, go: (name: ScreenName) => void): Node {
  const { world, save, view: where } = game;
  const { stage } = world;
  const region = where && REGIONS.find(({ id }) => id === where.region)!;
  const map = where ? world.regionMap(where.region, where.part) : world.storyMap;
  const places = where ? stageSpots(where.region, where.part) : OVERVIEW;
  const root = html(`
    <section class="map">
      <div class="spots"></div>
      <header>
        ${region ? '<button class="button" type="button" data-overview>Übersicht</button>' : '<button class="button" type="button" data-home>Zur Basis</button>'}
        <h2>${region ? region.name : 'Aschfurt'}</h2>
        <p class="meat" title="Gammelfleisch">${meatIcon()}<b>${save.meat}</b></p>
        <button class="button" type="button" data-deck>Decks</button>
      </header>
      <button class="button pan" type="button" data-pan="-1" aria-label="Karte nach links">‹</button>
      <button class="button pan" type="button" data-pan="1" aria-label="Karte nach rechts">›</button>
      ${
        where
          ? `<nav class="parts" aria-label="Etappen">${Array.from(
              { length: STAGES },
              (_, i) => `<button type="button" data-part="${i + 1}" ${i + 1 === where.part ? 'aria-current="true"' : ''}>Etappe ${i + 1}</button>`,
            ).join('')}</nav>`
          : ''
      }
    </section>`);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const show = (next: Game['view']) => {
    game.view = next;
    go('map');
  };

  const spots = places.map((place) => {
    const view = html(`<button class="spot" type="button" data-spot="${place.id}">${spotFace(place)}</button>`);
    view.addEventListener('click', () => choose(place));
    view.addEventListener('focus', () => {
      // Mit der Tabulatortaste wandert die Karte mit.
      if (view.matches(':focus-visible')) glide(map.spots[place.id][0]);
    });
    find('.spots').append(view);
    const [x, z] = map.spots[place.id];
    return { view, at: new Vector3(x, 0, z) };
  });

  function spotFace(place: Spot): string {
    const { level } = place;
    const circle = (look: string, icon: string, state: string) =>
      `<i class="circle ${look}">${icon}${level?.region && !level.side ? `<em>${level.number}</em>` : ''}</i><b>${place.name}</b><small>${state}</small>`;
    const open = isOpen(save, place);
    if (place.region) {
      const { id } = place.region;
      const built = levelsOf(id);
      const done = built.filter((l) => isCleared(save, l.id)).length;
      const state = !built.length ? 'Kommt bald' : open ? `${done} von ${REGION_LEVELS}` : 'Gesperrt';
      return circle(`gate ${id}${open && built.length ? ' ready' : ''}`, regionIcons[id], state);
    }
    if (place.kind === 'soon') return circle('closed', `<strong>${place.name.replace(/\D/g, '')}</strong>`, 'Kommt bald');
    if (place.kind === 'next') return circle('next', spotIcons.next, open ? 'Weg frei' : 'Gesperrt');
    if (!level) return circle(place.kind, spotIcons.crown, 'Kommt bald');
    if (!open) return circle('closed', spotIcons.lock, 'Gesperrt');
    if (!isCleared(save, level.id)) return level.side ? circle('open side', spotIcons.side, 'Nebenquest') : circle('open', spotIcons.skull, 'Neu');
    const best = save.records[level.id];
    if (!best) return circle('done', spotIcons.done, 'Geschafft');
    const coffin = coffinFor(level, best);
    return circle(coffin, coffinIcon(coffin), `Bestzeit ${clock(best)}`);
  }

  function choose(place: Spot): void {
    if (place.level) openLevel(game, place.level, enter);
    else if (place.region) {
      const { id } = place.region;
      if (isOpen(save, place) && levelsOf(id).length) show({ region: id, part: 1 });
      else openRegion(game, place.region, place);
    } else if (place.kind === 'next') show({ region: where!.region, part: where!.part + 1 });
    else openNote(place.name, place.story ?? 'Hier wartet später ein weiterer Kampf auf dich.', 'Dieser Ort wird gerade noch gebaut.');
  }

  function enter(level: Level): void {
    game.level = LEVELS.indexOf(level);
    go('battle');
  }

  // --- Karte verschieben: ziehen, Mausrad oder Pfeile ---

  let glideTo: number | null = null;
  const glide = (x: number) => (glideTo = x);
  let drag: { x: number; from: number; moved: boolean } | null = null;
  root.addEventListener('pointerdown', (event) => {
    if ((event.target as Element).closest('header, .pan, .parts')) return;
    drag = { x: event.clientX, from: map.target.x, moved: false };
    glideTo = null;
  });
  root.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) > 8) {
      drag.moved = true;
      root.setPointerCapture(event.pointerId);
    }
    if (drag.moved) map.center(drag.from - (event.clientX - drag.x) * map.unitsPerPixel);
  });
  const drop = () => (drag = null);
  root.addEventListener('pointerup', drop);
  root.addEventListener('pointercancel', drop);
  root.addEventListener(
    'wheel',
    (event) => {
      glideTo = null;
      map.center(map.target.x + (event.deltaY + event.deltaX) * 0.012);
    },
    { passive: true },
  );
  for (const button of root.querySelectorAll<HTMLElement>('[data-pan]')) {
    button.addEventListener('click', () => glide((glideTo ?? map.target.x) + Number(button.dataset.pan) * 8));
  }

  root.querySelector('[data-home]')?.addEventListener('click', () => go('base'));
  root.querySelector('[data-overview]')?.addEventListener('click', () => show(null));
  for (const button of root.querySelectorAll<HTMLElement>('[data-part]')) {
    button.addEventListener('click', () => show({ region: where!.region, part: Number(button.dataset.part) }));
  }
  find('[data-deck]').addEventListener('click', () => openDecks(game, () => {}));

  // --- Wege einfärben, frisch geöffnete wachsen Punkt für Punkt ---

  const current = LEVELS[game.level];
  // Auf der Übersicht steht deine Figur am Tor des Gebiets, in fremden Etappen am Anfang.
  const here = [current.id, where ? '' : (current.region ?? '')].find((id) => id in map.spots) ?? places[0].id;
  const fresh = game.justCleared;
  game.justCleared = null;
  stage.speed = 1;
  stage.show(map, () => {
    if (glideTo !== null) {
      const before = map.target.x;
      map.center(before + (glideTo - before) * 0.14);
      if (Math.abs(map.target.x - before) < 0.004) glideTo = null;
    }
    for (const { at, view } of spots) {
      const { x, y } = stage.project(at);
      view.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  });
  for (const place of places) {
    const passed = place.region ? levelsOf(place.region.id).some((l) => isCleared(save, l.id)) : isCleared(save, place.id);
    for (const from of place.after) {
      map.look(from, place.id, !isCleared(save, from) ? 'closed' : passed ? 'walked' : 'open');
      if (from === fresh) map.reveal(from, place.id);
    }
  }
  map.placeHero(here);
  map.center(map.spots[here][0] + 3);
  return root;
}

const faces = (game: Game, ids: UnitId[], rare: boolean) =>
  ids
    .map((id) => {
      const known = game.save.collection.includes(id);
      return `<span class="find${rare ? ' rare' : ''}">${face(game, id, known)}<small>${known ? UNITS[id].name : 'Unbekannt'}</small></span>`;
    })
    .join('');

/** Zeigt vor dem Kampf, welche Zeit welchen Sarg bringt. */
function openLevel(game: Game, level: Level, start: (level: Level) => void): void {
  const { save } = game;
  const open = isOpen(save, level);
  const cleared = isCleared(save, level.id);
  const best = save.records[level.id];
  const bestCoffin = best ? coffinFor(level, best) : null;
  const joins = !cleared && level.reward;
  const known = level.reward && save.collection.includes(level.reward);
  const times = { blood: `unter ${clock(level.blood)}`, iron: `unter ${clock(level.iron)}`, wood: 'jeder Sieg' };
  const dialog = openDialog(
    level.name,
    `<p>${level.story}</p>
    <div class="level-sheet">
      <ul class="coffins">${COFFINS.map((coffin) => {
        const { copies, rare } = contentsOf(level, coffin);
        return `<li class="${coffin}${coffin === bestCoffin ? ' reached' : ''}">
          ${coffinIcon(coffin)}
          <div><b>${COFFIN_NAMES[coffin]}</b><strong>${times[coffin]}</strong></div>
          <div class="inside"><span>${copies} Exemplare</span><span>je ${Math.round(rare * 100)} % selten</span></div>
        </li>`;
      }).join('')}</ul>
      <div class="loot">
        ${best ? `<p>Deine Bestzeit: <b>${clock(best)}</b></p>` : cleared ? '<p>Geschafft, aber noch ohne Zeit.</p>' : ''}
        ${joins ? `<p class="joins">${known ? `Erster Sieg: ${KNOWN_BONUS} Exemplare extra` : 'Erster Sieg: ein neuer Zombie für dich'}</p>` : ''}
        <p>Kann im Sarg liegen:</p>
        <div class="finds">${faces(game, level.loot.common, false)}${faces(game, level.loot.rare, true)}</div>
        <p class="hint">Lila umrandet = selten. ${save.dry >= PITY ? 'Im nächsten Sarg liegt sicher einer!' : `Nach ${PITY} Särgen ohne Seltenen liegt im nächsten sicher einer.`}</p>
        <p class="meat">${meatIcon()}<b>+${meatOf(level)}</b> Gammelfleisch je Sieg</p>
      </div>
    </div>
    <div class="lineup-box"></div>
    <div class="go">
      ${open ? '<label>Dein Deck <select></select></label><button class="button" type="button" data-edit-deck>Ändern</button>' : ''}
      <button class="button big wide" type="button" data-start-level ${open ? '' : 'disabled'}>${open ? 'In den Kampf' : `Schaff zuerst: ${level.after.map(nameOf).join(' oder ')}`}</button>
    </div>`,
  );
  const button = dialog.querySelector<HTMLButtonElement>('[data-start-level]')!;
  button.addEventListener('click', () => {
    dialog.close();
    start(level);
  });
  if (!open) return;
  const select = dialog.querySelector('select')!;
  const showDeck = () => {
    const missing = missingCount(save, clockOf(save));
    select.innerHTML = deckOptions(save);
    dialog.querySelector('.lineup-box')!.innerHTML = `${deckFaces(game, activeDeck(save).cards)}
      ${missing ? `<p class="hint absent">${missing === 1 ? 'Ein Zombie aus deinem Deck wächst' : `${missing} Zombies aus deinem Deck wachsen`} noch nach. Solange ${missing === 1 ? 'springt ein Schlurfer' : 'springen Schlurfer'} ein.</p>` : ''}`;
  };
  select.addEventListener('change', () => {
    save.active = Number(select.value);
    storeSave(game.storage, save);
    showDeck();
  });
  dialog.querySelector('[data-edit-deck]')!.addEventListener('click', () => openDecks(game, showDeck));
  showDeck();
  button.focus({ preventScroll: true });
}

const openNote = (title: string, text: string, hint: string) => openDialog(title, `<p>${text}</p><p class="hint">${hint}</p>`);

/** Tor zu einem Gebiet, das noch gesperrt oder noch nicht gebaut ist. */
function openRegion(game: Game, region: Region, place: Spot): void {
  const built = levelsOf(region.id).length > 0;
  const hint = [
    isOpen(game.save, place) ? '' : `Schaff zuerst: ${place.after.map(nameOf).join(' oder ')}.`,
    built ? '' : 'Dieses Gebiet wird gerade noch gebaut.',
  ].join(' ');
  openNote(region.name, `${region.story}</p><p><b>Boss nach ${REGION_LEVELS} Leveln: ${region.boss.name}.</b> ${region.boss.story}`, hint);
}
