import { clockOf, missingCount } from '../game/buildings';
import { LEVELS, levelsOf, REGION_LEVELS, type Level, type Region, type Spot } from '../game/levels';
import { clock, COFFIN_NAMES, coffinFor, COFFINS, contentsOf, KNOWN_BONUS, meatOf, PITY } from '../game/rewards';
import { activeDeck, isCleared, isOpen, storeSave } from '../game/save';
import { UNITS, type UnitId } from '../game/units';
import type { Game } from '../main';
import { deckFaces, deckOptions, openTroops } from './decks';
import { face, openDialog } from './dialogs';
import { coffinIcon, meatIcon, menuIcons, statIcons } from './icons';

const nameOf = (id: string) => LEVELS.find((level) => level.id === id)?.name ?? 'das Level davor';

const faces = (game: Game, ids: UnitId[], rare: boolean) =>
  ids
    .map((id) => {
      const known = game.save.collection.includes(id);
      return `<span class="find${rare ? ' rare' : ''}">${face(game, id, known)}<small>${known ? UNITS[id].name : ''}</small></span>`;
    })
    .join('');

/** Zeigt vor dem Kampf, welche Zeit welchen Sarg bringt. */
export function openLevel(game: Game, level: Level, start: (level: Level) => void): void {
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
          <div class="inside"><b>${copies}×</b><span class="rare">${Math.round(rare * 100)} %</span></div>
        </li>`;
      }).join('')}</ul>
      <div class="loot">
        ${best ? `<p>Bestzeit <b>${clock(best)}</b></p>` : ''}
        ${joins ? `<p class="joins">${known ? `Erster Sieg: +${KNOWN_BONUS} Exemplare` : 'Erster Sieg: neuer Zombie'}</p>` : ''}
        <div class="finds">${faces(game, level.loot.common, false)}${faces(game, level.loot.rare, true)}</div>
        ${save.dry >= PITY ? '<p class="rare">Im nächsten Sarg liegt sicher ein seltener!</p>' : ''}
        <p class="meat">${meatIcon()}<b>+${meatOf(level)}</b></p>
      </div>
    </div>
    <div class="lineup-box"></div>
    <div class="go">
      ${open ? `<select aria-label="Dein Deck"></select><button class="icon-button" type="button" data-edit-deck aria-label="Deck ändern" title="Deck ändern">${menuIcons.deck}</button>` : ''}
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
      ${missing ? `<p class="hint absent">${statIcons.time}${missing} ${missing === 1 ? 'wächst' : 'wachsen'} noch nach</p>` : ''}`;
  };
  select.addEventListener('change', () => {
    save.active = Number(select.value);
    storeSave(game.storage, save);
    showDeck();
  });
  dialog.querySelector('[data-edit-deck]')!.addEventListener('click', () => openTroops(game, showDeck));
  showDeck();
  button.focus({ preventScroll: true });
}

export const openNote = (title: string, text: string, hint: string) => openDialog(title, `<p>${text}</p><p class="hint">${hint}</p>`);

/** Tor zu einem Gebiet, das noch gesperrt oder noch nicht gebaut ist. */
export function openRegion(game: Game, region: Region, place: Spot): void {
  const built = levelsOf(region.id).length > 0;
  const hint = [
    isOpen(game.save, place) ? '' : `Schaff zuerst: ${place.after.map(nameOf).join(' oder ')}.`,
    built ? '' : 'Dieses Gebiet wird gerade noch gebaut.',
  ].join(' ');
  openNote(region.name, `${region.story}</p><p><b>Boss nach ${REGION_LEVELS} Leveln: ${region.boss.name}.</b> ${region.boss.story}`, hint);
}
