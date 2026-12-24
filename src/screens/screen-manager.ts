/** Eine Spielansicht, z. B. Titel, später Karte, Deck oder Kampf. */
export type Screen<Name extends string> = (go: (name: Name) => void) => Node;

/** Zeigt immer genau eine Ansicht im Container und wechselt zwischen ihnen. */
export function createScreenManager<Name extends string>(
  container: Pick<Element, 'replaceChildren'>,
  screens: Record<Name, Screen<Name>>,
) {
  function go(name: Name): void {
    container.replaceChildren(screens[name](go));
  }
  return { go };
}
