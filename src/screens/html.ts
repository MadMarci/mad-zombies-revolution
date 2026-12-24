/** Baut ein Element aus festem HTML. Nicht für Eingaben von Spielern verwenden. */
export function html(markup: string): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild as HTMLElement;
}

/** Für Eingaben von Spielern, die in ein `html` hineinsollen. */
export const escapeText = (text: string): string => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);
