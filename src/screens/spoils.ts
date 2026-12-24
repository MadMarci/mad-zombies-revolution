import { clock, COFFIN_NAMES, type Spoils } from '../game/rewards';
import { UNITS } from '../game/units';
import type { Game } from '../main';
import { html } from './html';
import { coffinIcon, meatIcon } from './icons';

/** Beute nach dem Sieg: erst der Sarg, nach dem Klick sein Inhalt. Verbucht ist da schon alles. */
export function spoilsView(game: Game, spoils: Spoils): HTMLElement {
  const { coffin, joined, drops } = spoils;
  const name = COFFIN_NAMES[coffin];
  const portrait = (id: keyof typeof UNITS) => `<img class="face" src="${game.world.portrait(id)}" alt="" />`;
  const view = html(`
    <div class="spoils">
      <p class="time">Zeit <b>${clock(spoils.seconds)}</b>${spoils.record ? ' <em>Bestzeit!</em>' : ''} <span class="meat">${meatIcon()}<b>+${spoils.meat}</b></span></p>
      <button class="coffin ${coffin}" type="button" data-open>${coffinIcon(coffin)}<span>${name} öffnen</span></button>
      <div class="loot-list" hidden>
        ${joined ? `<p class="joined">${portrait(joined)}<span><b>${UNITS[joined].name}</b> schließt sich dir an und steckt schon in deinem Deck.</span></p>` : ''}
        <p class="source">Aus dem ${name}:</p>
        <ul>${drops
          .map(
            ({ unit, copies, rare, fresh }, i) => `<li class="find${rare ? ' rare' : ''}" style="--i:${i}">${portrait(unit)}<b>${copies}×</b><small>${UNITS[unit].name}${fresh ? '<em>Neu im Deck!</em>' : ''}</small></li>`,
          )
          .join('')}</ul>
      </div>
    </div>`);
  const button = view.querySelector<HTMLButtonElement>('[data-open]')!;
  button.addEventListener('click', () => {
    button.disabled = true;
    button.classList.add('opening');
    setTimeout(() => {
      button.hidden = true;
      view.querySelector<HTMLElement>('.loot-list')!.hidden = false;
      view.dispatchEvent(new Event('opened'));
    }, 650);
  });
  return view;
}
