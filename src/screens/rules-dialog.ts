import type { Deck } from '../game/decks';
import { RULES } from '../game/turn-battle/engine';
import { describeMove, UNITS } from '../game/units';
import { html } from './html';

const deckInfo = (deck: Deck, title: string) => `
  <h3>${title}: ${deck.name}</h3>
  <p><b>Kombo „${deck.combo.name}“</b></p>
  <ol>${deck.combo.steps.map((step) => `<li>${step}</li>`).join('')}</ol>
  <dl>${deck.units
    .map((id) => {
      const { name, role, hp, basic, special } = UNITS[id];
      return `<dt>${name} (${role}, ${hp} Leben)</dt>
        <dd>${basic.name}: ${describeMove(basic)}</dd>
        <dd>${special.name} (${special.cost} Ladungen): ${describeMove(special)}</dd>`;
    })
    .join('')}</dl>`;

export function rulesDialog(own: Deck, enemy: Deck): HTMLDialogElement {
  const dialog = html(`
    <dialog class="rules" aria-label="Regeln und Zombies">
      <form method="dialog"><button class="small">Schließen</button></form>
      <h2>So geht’s</h2>
      <ul>
        <li>Ihr seid abwechselnd dran, immer mit einem Zombie. War jeder einmal dran, beginnt eine neue Runde.</li>
        <li>Basisangriffe bringen 1 Ladung. Mit Ladungen zündest du den Special Move.</li>
        <li>Nahkämpfer greifen nur von vorne an und treffen hinten erst, wenn vorne niemand mehr steht.</li>
        <li><b>Gift:</b> am Rundenende ${RULES.poisonDamage} Schaden je Gift, danach 1 Gift weniger. Höchstens ${RULES.maxPoison}.</li>
        <li><b>Markiert:</b> der nächste Treffer macht 50 % mehr Schaden.</li>
        <li><b>Sonnenaufgang:</b> ab dem Ende von Runde ${RULES.sunriseRound} verbrennt die Sonne alle, jede Runde stärker.</li>
      </ul>
      ${deckInfo(own, 'Dein Team')}
      ${deckInfo(enemy, 'Gegner')}
    </dialog>`) as HTMLDialogElement;
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return dialog;
}
