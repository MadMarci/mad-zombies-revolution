import type { ScreenName } from '../main';
import { html } from './html';
import type { Screen } from './screen-manager';

const zombie = `
<svg viewBox="0 0 220 240" aria-hidden="true">
  <path d="M48 240v-32q0-34 34-34h56q34 0 34 34v32z" fill="#4b5a78"/>
  <path d="m92 174 18 24 18-24z" fill="#74963f"/>
  <path d="m62 240 8-28 10 28m58 0 8-22 10 22" fill="#12160f"/>
  <rect x="42" y="28" width="136" height="154" rx="46" fill="#8fbf4d"/>
  <path d="M132 28q46 2 46 46v60q-22-40-46-106z" fill="#a8d662" opacity=".55"/>
  <path d="M44 70q0-46 44-46h46q40 0 44 44l-22-18-14 14-18-20-20 18-18-16-16 20z" fill="#2c2433"/>
  <path d="M34 98q-14 0-12 18t20 16zm152 0q14 0 12 18t-20 16z" fill="#74963f"/>
  <g class="eyes">
    <circle cx="84" cy="104" r="25" fill="#fff6d8"/><circle cx="90" cy="106" r="8" fill="#12160f"/>
    <circle cx="142" cy="106" r="17" fill="#fff6d8"/><circle cx="142" cy="108" r="5" fill="#12160f"/>
  </g>
  <path d="M74 146q36-14 72 2-6 24-38 22-30-2-34-24z" fill="#3a1620"/>
  <path d="m84 143 6 12 7-14zm36-2 6 13 8-10z" fill="#fff6d8"/>
  <path d="m148 60 18 20m-20-4 14-12" stroke="#3f5523" stroke-width="5" stroke-linecap="round"/>
</svg>`;

export const titleScreen: Screen<ScreenName> = (go) => {
  const screen = html(`
    <section class="screen">
      <h1><span>Mad</span> <span>Zombies</span> <span>Revolution</span></h1>
      <button class="zombie" type="button" aria-label="Zombie antippen">${zombie}</button>
      <button class="play" type="button">Spielen</button>
      <p class="build">Version ${__BUILD__}</p>
    </section>`);

  const zombieButton = screen.querySelector<HTMLButtonElement>('.zombie')!;
  zombieButton.addEventListener('click', () => {
    zombieButton.classList.remove('hit');
    void zombieButton.offsetWidth; // startet die Animation bei jedem Tippen neu
    zombieButton.classList.add('hit');
  });
  screen.querySelector('.play')!.addEventListener('click', () => go('comingSoon'));
  return screen;
};
