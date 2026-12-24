import type { ScreenName } from '../main';
import { html } from './html';
import type { Screen } from './screen-manager';

/** Platzhalter, bis es den ersten Kampf gibt. */
export const comingSoonScreen: Screen<ScreenName> = (go) => {
  const screen = html(`
    <section class="screen">
      <h2>Die Horde schläft noch</h2>
      <p>Der erste Kampf ist noch nicht gebaut. Hier geht es bald los.</p>
      <button class="play" type="button">Zurück</button>
    </section>`);
  screen.querySelector('.play')!.addEventListener('click', () => go('title'));
  return screen;
};
