import { DECKS, type Deck } from './game/decks';

/** Was zwischen zwei Ansichten weitergegeben wird. */
export const session: { playerDeck: Deck; enemyDeck: Deck } = {
  playerDeck: DECKS[0],
  enemyDeck: DECKS[1],
};
