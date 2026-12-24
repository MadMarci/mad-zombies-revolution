import { clockOf, readyCount, settle } from '../game/buildings';
import { countSpecialists, DECK_SIZE, MAX_COPIES, maxCopies, setCopies } from '../game/deck';
import { LEVELS } from '../game/levels';
import { HAND_SIZE, RULES } from '../game/battle/sim';
import { addUnit, newSave, storeSave } from '../game/save';
import { COMBOS, UNITS, type UnitId } from '../game/units';
import { isTrainable, PATHS, powerOf } from '../game/upgrades';
import type { Game } from '../main';
import { html } from './html';
import { pips } from './icons';

/** Fenster über dem Spiel. Verschwindet beim Schließen wieder aus der Seite. */
export function openDialog(title: string, body: string): HTMLDialogElement {
  const dialog = html(`
    <dialog class="panel" aria-label="${title}">
      <header><h2>${title}</h2><button class="button close" type="button">Schließen</button></header>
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

export const face = (game: Game, id: UnitId, known = true) =>
  `<img class="face${known ? '' : ' unknown'}" src="${game.world.portrait(id)}" alt="" />`;

export function openDeck(game: Game, changed: () => void): void {
  const dialog = openDialog('Dein Deck', '');
  const body = dialog.querySelector('.panel-body')!;

  const render = () => {
    const { collection, deck } = game.save;
    const used = countSpecialists(deck);
    const ids = Object.keys(UNITS) as UnitId[];
    body.innerHTML = `
      <p>${DECK_SIZE} Zombies ziehen mit in den Kampf, jede Sorte höchstens ${MAX_COPIES} Mal, Special-Zombies nur einmal. Die liegen dafür immer auf deiner Starthand. Freie Plätze füllen Schlurfer auf.</p>
      <ul class="cards">${ids
        .map((id) => {
          const upgrade = game.save.upgrades[id];
          const { data: unit, stage } = powerOf(id, upgrade);
          if (!collection.includes(id)) {
            if (unit.sidequest) {
              return `<li class="card locked">${face(game, id, false)}<div><b>${unit.role}</b><p>Wartet in der Sidequest „${unit.sidequest}“. Die gibt es noch nicht, zum Ausprobieren kannst du ihn dir schon holen.</p><button class="button" type="button" data-try="${id}">Zum Testen freischalten</button></div></li>`;
            }
            const level = LEVELS.find((l) => l.reward === id);
            return `<li class="card locked">${face(game, id, false)}<div><b>Unbekannt</b><p>Wartet hier: ${level?.name}. Mit Glück liegt er auch in einem Sarg.</p></div></li>`;
          }
          const count = id === 'schlurfer' ? DECK_SIZE - used : (deck[id] ?? 0);
          return `<li class="card">${face(game, id)}
            <div><b>${unit.name}</b> <span>${unit.role}</span> ${isTrainable(id) ? pips(stage) : ''}
              <p>${unit.text}</p>
              ${unit.special ? `<p><b>${unit.special.name}:</b> ${unit.special.text}</p>` : ''}
              ${upgrade && isTrainable(id) ? `<p><b>Weg ${PATHS[id][upgrade.path].name}:</b> ${PATHS[id][upgrade.path].stages[upgrade.stage].text}</p>` : ''}
              <p class="stats">${unit.hp} Leben, ${unit.damage.toLocaleString('de')} Schaden, ${unit.cooldown} s Nachschub</p>
              ${id === 'schlurfer' ? '' : `<p class="stats">${game.save.copies[id] ?? 0} Exemplare, ${readyCount(game.save, id, clockOf(game.save))} von ${maxCopies(id)} bereit</p>`}
            </div>
            <div class="count">${
              id === 'schlurfer'
                ? `<b>${count}×</b>`
                : `<button class="button" type="button" data-change="${id}:1" aria-label="${unit.name} mehr" ${count >= maxCopies(id) || used >= DECK_SIZE ? 'disabled' : ''}>+</button>
                   <b>${count}×</b>
                   <button class="button" type="button" data-change="${id}:-1" aria-label="${unit.name} weniger" ${count ? '' : 'disabled'}>−</button>`
            }</div></li>`;
        })
        .join('')}</ul>
      <h3>Kombos</h3>
      <ul class="combos">${COMBOS.map((combo) =>
        combo.units.every((id) => collection.includes(id))
          ? `<li><b>${combo.name}</b> (${combo.units.map((id) => UNITS[id].name).join(' + ')}): ${combo.text}</li>`
          : `<li>Noch unentdeckt. Dafür fehlt dir ein Zombie.</li>`,
      ).join('')}</ul>
      <button class="link" type="button" data-reset>Neu anfangen</button>`;
    for (const button of body.querySelectorAll<HTMLButtonElement>('[data-change]')) {
      button.addEventListener('click', () => {
        const [id, step] = button.dataset.change!.split(':') as [UnitId, string];
        game.save.deck = setCopies(game.save.deck, id, (game.save.deck[id] ?? 0) + Number(step));
        storeSave(game.storage, game.save);
        render();
        body.querySelector<HTMLElement>(`[data-change="${id}:${step}"]`)?.focus();
      });
    }
    for (const button of body.querySelectorAll<HTMLButtonElement>('[data-try]')) {
      button.addEventListener('click', () => {
        addUnit(game.save, button.dataset.try as UnitId);
        storeSave(game.storage, game.save);
        changed();
        render();
      });
    }
    const reset = body.querySelector<HTMLButtonElement>('[data-reset]')!;
    reset.addEventListener('click', () => {
      if (!reset.dataset.sure) {
        reset.dataset.sure = 'ja';
        reset.textContent = 'Wirklich alles löschen? Nochmal klicken';
        return;
      }
      Object.assign(game.save, newSave());
      settle(game.save, clockOf(game.save));
      game.level = 0;
      game.view = null;
      storeSave(game.storage, game.save);
      changed();
      render();
    });
  };
  render();
}

export function openRules(): void {
  openDialog(
    'So wird gekämpft',
    `<ul class="rules">
      <li><b>Aufstellen:</b> Zieh Karten von unten auf ein Feld deiner Hälfte, oder klick erst die Karte und dann das Feld an. Du hast ${RULES.setupSeconds} Sekunden. Klick einen gesetzten Zombie an, um ihn zurückzunehmen, oder zieh ihn auf ein anderes Feld. Noch ein Klick auf eine gewählte Karte legt sie wieder weg.</li>
      <li><b>Kämpfen:</b> Alle laufen und kämpfen von selbst. Der gelbe Balken lädt den Special Move auf, der dann automatisch auslöst.</li>
      <li><b>Nachsetzen:</b> Unten rücken Zombies nach, höchstens ${HAND_SIZE} auf einmal. Setz sie jederzeit auf ein freies Feld.</li>
      <li><b>Verloren:</b> Wer ${RULES.emptySeconds} Sekunden lang niemanden auf dem Feld hat, verliert. Solange dein Feld leer ist, kommt kein Nachschub. Heb dir also eine Karte auf.</li>
      <li><b>Danach:</b> Wer überlebt, ist sofort wieder bereit. Gefallene wachsen in ihrer Kaserne nach, solange springen Schlurfer ein.</li>
      <li><b>Tank:</b> Wer direkt hinter Schlammwanst steht, kann nicht einzeln angegriffen werden.</li>
      <li><b>Gift (grüner Balkenrand):</b> schadet über Zeit und springt beim Tod auf Nachbarn über.</li>
      <li><b>Glühender Boden:</b> Nach Schlots Ausbruch verbrennen Gegner, die darauf stehen. Wer Schlot im Nahkampf schlägt, verbrennt sich auch.</li>
      <li><b>Markiert (roter Balkenrand):</b> der nächste Treffer macht 50 % mehr Schaden.</li>
      <li><b>Seuchennebel:</b> schadet nach ${RULES.fogSeconds / 60} Minuten allen, jede Sekunde stärker.</li>
    </ul>`,
  );
}
