import { HAND_SIZE, RULES } from '../game/battle/sim';
import type { UnitId } from '../game/units';
import type { Game } from '../main';
import { html } from './html';

/** Fenster über dem Spiel. Verschwindet beim Schließen wieder aus der Seite. */
export function openDialog(title: string, body: string, look = ''): HTMLDialogElement {
  const dialog = html(`
    <dialog class="panel ${look}" aria-label="${title}">
      <header><h2>${title}</h2><button class="icon-button close" type="button" aria-label="Schließen">✕</button></header>
      <div class="panel-body">${body}</div>
    </dialog>`) as HTMLDialogElement;
  dialog.querySelector('.close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.querySelector('#app')!.append(dialog);
  dialog.showModal();
  return dialog;
}

/** Erster Klick fragt nach, erst der zweite gilt. */
export function ask(button: HTMLElement, question: string): boolean {
  if (button.dataset.sure) return true;
  button.dataset.sure = 'ja';
  button.textContent = question;
  return false;
}

export const face = (game: Game, id: UnitId, known = true) =>
  `<img class="face${known ? '' : ' unknown'}" src="${game.world.portrait(id)}" alt="" />`;

export function openRules(): void {
  openDialog(
    'So wird gekämpft',
    `<ul class="rules">
      <li><b>Aufstellen:</b> Zieh Karten von unten auf ein Feld deiner Hälfte, oder klick erst die Karte und dann das Feld an. Du beginnst mit ${RULES.startHand} Zombies und hast ${RULES.setupSeconds} Sekunden. Klick einen gesetzten Zombie an, um ihn zurückzunehmen, oder zieh ihn auf ein anderes Feld. Noch ein Klick auf eine gewählte Karte legt sie wieder weg.</li>
      <li><b>Kämpfen:</b> Alle laufen und kämpfen von selbst. Der gelbe Balken lädt den Special Move auf, der dann automatisch auslöst.</li>
      <li><b>Nachsetzen:</b> Unten rücken Zombies nach, höchstens ${HAND_SIZE} auf einmal. Setz sie jederzeit auf ein freies Feld. Halten deine Tanks lange durch, wird deine Armee immer größer.</li>
      <li><b>Verloren:</b> Sobald eine Seite keinen Zombie mehr auf dem Feld hat, ist der Kampf sofort vorbei. Setz also nach, bevor dein letzter fällt.</li>
      <li><b>Danach:</b> Wer überlebt, ist sofort wieder bereit. Gefallene wachsen in ihrer Kaserne nach, solange springen Schlurfer ein.</li>
      <li><b>Tank:</b> Wer direkt hinter einem Tank wie Schlammwanst steht, kann nicht einzeln angegriffen werden.</li>
      <li><b>Gift (grüner Balkenrand):</b> schadet über Zeit und springt beim Tod auf Nachbarn über.</li>
      <li><b>Glühender Boden:</b> Nach Schlots Ausbruch verbrennen Gegner, die darauf stehen. Wer Schlot im Nahkampf schlägt, verbrennt sich auch.</li>
      <li><b>Markiert (roter Balkenrand):</b> der nächste Treffer macht 50 % mehr Schaden.</li>
      <li><b>Blutung (roter Tropfen):</b> Jeder eigene Angriff kostet den Getroffenen etwas Leben, bis die Wunde zu ist.</li>
      <li><b>Schild (blaue Blase):</b> fängt Treffer ab, bis er aufgebraucht ist. Gift und Blutung gehen hindurch.</li>
      <li><b>Seuchennebel:</b> schadet nach ${RULES.fogSeconds / 60} Minuten allen, jede Sekunde stärker.</li>
    </ul>`,
  );
}
