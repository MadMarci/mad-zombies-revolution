import { figureOf } from '../art/figures';
import { DECKS, type Deck } from '../game/decks';
import { UNITS } from '../game/units';
import type { ScreenName } from '../main';
import { session } from '../session';
import { html } from './html';
import type { Screen } from './screen-manager';

const card = (deck: Deck) => `
  <button class="team" type="button" data-deck="${deck.id}">
    <span class="team-name">${deck.name}</span>
    <span class="team-motto">${deck.motto}</span>
    <span class="team-figures">${deck.units
      .map((id) => `<span>${figureOf(id)}<b>${UNITS[id].name}</b><i>${UNITS[id].role}</i></span>`)
      .join('')}</span>
    <span class="team-combo"><b>Kombo: ${deck.combo.name}</b>${deck.combo.steps
      .map((step, i) => `<span>${i + 1}. ${step}</span>`)
      .join('')}</span>
  </button>`;

export const teamSelectScreen: Screen<ScreenName> = (go) => {
  const screen = html(`
    <section class="team-select">
      <header><button class="small" type="button" data-back>Zurück</button><h2>Wähle deine Bande</h2></header>
      <div class="teams">${DECKS.map(card).join('')}</div>
    </section>`);
  screen.querySelector('[data-back]')!.addEventListener('click', () => go('title'));
  for (const deck of DECKS) {
    screen.querySelector(`[data-deck="${deck.id}"]`)!.addEventListener('click', () => {
      session.playerDeck = deck;
      session.enemyDeck = DECKS.find((other) => other !== deck)!;
      go('battle');
    });
  }
  return screen;
};
