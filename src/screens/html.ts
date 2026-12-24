/** Baut ein Element aus festem HTML. Nicht für Eingaben von Spielern verwenden. */
export function html(markup: string): HTMLElement {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild as HTMLElement;
}
