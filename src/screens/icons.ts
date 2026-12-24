import type { BuildingId } from '../game/buildings';
import type { RegionId } from '../game/levels';
import type { Coffin } from '../game/rewards';

/** Gezeichnete Symbole mit dunkler Kontur, passend zum Grusel-Comic. */
const INK = '#0b0709';

const LOOKS: Record<Coffin, { side: string; lid: string; light: string; trim: string }> = {
  wood: { side: '#3f2815', lid: '#8a5a2e', light: '#b98144', trim: '#5e3b1d' },
  iron: { side: '#27323d', lid: '#6b8294', light: '#a9c2d1', trim: '#3f505e' },
  blood: { side: '#3c0711', lid: '#a81c2e', light: '#ee4a4f', trim: '#e2b04a' },
};

const SHAPE = 'M21 4h22l13 20-9 51H17L8 24z';

export function coffinIcon(coffin: Coffin): string {
  const { side, lid, light, trim } = LOOKS[coffin];
  const detail = {
    wood: `<path d="M27 9l-3 62M39 9l3 62" stroke="${trim}" stroke-width="2"/><path d="M14 31l36-3M17 60l30 2" stroke="${trim}" stroke-width="5"/><g fill="${INK}"><circle cx="19" cy="31" r="1.6"/><circle cx="45" cy="29" r="1.6"/><circle cx="21" cy="60" r="1.6"/><circle cx="43" cy="62" r="1.6"/></g>`,
    iron: `<path d="M12 27h40M17 58h30" stroke="${trim}" stroke-width="7"/><g fill="${light}"><circle cx="18" cy="27" r="2"/><circle cx="32" cy="27" r="2"/><circle cx="46" cy="27" r="2"/><circle cx="22" cy="58" r="2"/><circle cx="42" cy="58" r="2"/></g><path d="M32 34v18M25 40h14" stroke="${INK}" stroke-width="8"/><path d="M32 34v18M25 40h14" stroke="${light}" stroke-width="4"/>`,
    blood: `<path d="M24 9h16l10 16-7 45H21L14 25z" fill="none" stroke="${trim}" stroke-width="2.5"/><path d="M22 34a10 10 0 1 1 20 0c0 4-2 6-4 7v5H26v-5c-2-1-4-3-4-7z" fill="#f3e2c0" stroke="${INK}" stroke-width="2"/><circle cx="28" cy="35" r="2.8" fill="${INK}"/><circle cx="36" cy="35" r="2.8" fill="${INK}"/><path d="M30 42v4M34 42v4" stroke="${INK}" stroke-width="1.5"/><path d="M32 52v12M27 56h10" stroke="${trim}" stroke-width="3"/>`,
  }[coffin];
  return `<svg class="coffin-icon" viewBox="0 0 64 80" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${SHAPE}" fill="${side}" stroke="${INK}" stroke-width="6"/>
    <path d="M23 7h18l11 18-8 47H20l-8-47z" fill="${lid}"/>
    <path d="M23 7h7L21 24l5 48h-6l-8-47z" fill="${light}" opacity=".55"/>
    ${detail}</svg>`;
}

export const meatIcon = () => `<svg class="meat-icon" viewBox="0 0 48 40" aria-label="Gammelfleisch" role="img" stroke-linejoin="round" stroke-linecap="round">
  <path d="M31 25l8 7a4 4 0 1 1 1 5 4 4 0 1 1-6-1l-7-7z" fill="#efe3c2" stroke="${INK}" stroke-width="2.5"/>
  <path d="M4 17C4 7 14 2 24 4s14 10 11 18-12 11-20 9S4 25 4 17z" fill="#a8434f" stroke="${INK}" stroke-width="3"/>
  <path d="M9 15c1-5 7-8 13-7" fill="none" stroke="#e08a8a" stroke-width="3"/>
  <path d="M20 18c3-4 10-3 10 1s-3 3-4 6-6 3-6 0-2-4 0-7z" fill="#8fce35" stroke="#3f6d12" stroke-width="1.5"/><circle cx="12" cy="23" r="2.4" fill="#8fce35"/></svg>`;

const sign = (body: string) => `<svg viewBox="0 0 40 40" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const spotIcons = {
  skull: sign(`<path d="M7 18a13 12 0 0 1 26 0c0 5-2 7-5 9v6H12v-6c-3-2-5-4-5-9z" fill="#f7ecd0" stroke="${INK}" stroke-width="2.5"/><ellipse cx="15" cy="19" rx="3.6" ry="4" fill="${INK}"/><ellipse cx="25" cy="19" rx="3.6" ry="4" fill="${INK}"/><path d="M20 23v3M17 29v4M23 29v4" stroke="${INK}" stroke-width="2"/>`),
  lock: sign(`<path d="M13 19v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#9c94ad" stroke-width="4"/><rect x="9" y="18" width="22" height="16" rx="3" fill="#9c94ad" stroke="${INK}" stroke-width="2"/><circle cx="20" cy="25" r="2.5" fill="${INK}"/><path d="M20 25v4" stroke="${INK}" stroke-width="2.5"/>`),
  crown: sign(`<path d="M6 13l7 7 7-12 7 12 7-7-3 19H9z" fill="#e2b04a" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="25" r="3" fill="#a81c2e" stroke="${INK}" stroke-width="1.5"/>`),
  side: sign(`<path d="M13 15c0-10 15-9 14 0 0 6-7 5-7 11" fill="none" stroke="${INK}" stroke-width="8"/><path d="M13 15c0-10 15-9 14 0 0 6-7 5-7 11" fill="none" stroke="#e8c9ff" stroke-width="4.5"/><circle cx="20" cy="33" r="3.2" fill="#e8c9ff" stroke="${INK}" stroke-width="1.5"/>`),
  next: sign(`<path d="M7 20h22M20 9l11 11-11 11" fill="none" stroke="${INK}" stroke-width="9"/><path d="M7 20h22M20 9l11 11-11 11" fill="none" stroke="#ffe9b8" stroke-width="5"/>`),
  done: sign(`<path d="M9 21l8 8 15-18" fill="none" stroke="${INK}" stroke-width="9"/><path d="M9 21l8 8 15-18" fill="none" stroke="#f3e9cf" stroke-width="5"/>`),
};

/** Wappen der fünf Gebiete. */
export const regionIcons: Record<RegionId, string> = {
  kanal: sign(`<path d="M20 4c7 10 12 15 12 21a12 11 0 0 1-24 0C8 19 13 14 20 4z" fill="#a6ee3f" stroke="${INK}" stroke-width="2.5"/><circle cx="15.5" cy="24" r="3" fill="${INK}"/><circle cx="24.5" cy="24" r="3" fill="${INK}"/><path d="M15 31c3-2 7-2 10 0" fill="none" stroke="${INK}" stroke-width="2"/>`),
  kompanie: sign(`<path d="M10 22h20v5c-2 2-4 3-4 7H14c0-4-2-5-4-7z" fill="#f7ecd0" stroke="${INK}" stroke-width="2.2"/><circle cx="16" cy="26" r="2.6" fill="${INK}"/><circle cx="24" cy="26" r="2.6" fill="${INK}"/><path d="M4 23c1-13 7-18 16-18s15 5 16 18c-9-3-23-3-32 0z" fill="#7d8a55" stroke="${INK}" stroke-width="2.5"/><path d="M12 12c2-2 5-3 8-3" fill="none" stroke="#b5c183" stroke-width="2.5"/>`),
  zirkus: sign(`<path d="M20 5l15 13H5z" fill="#e23b4e" stroke="${INK}" stroke-width="2.4"/><path d="M20 6l5 12H15z" fill="#f7ecd0"/><path d="M7 18h26v16H7z" fill="#f7ecd0" stroke="${INK}" stroke-width="2.4"/><path d="M9 19h5v14H9zM26 19h5v14h-5z" fill="#e23b4e"/><path d="M16 34c0-7 2-10 4-12 2 2 4 5 4 12z" fill="${INK}"/><path d="M20 5V1l6 2-6 2" fill="#e2b04a" stroke="${INK}" stroke-width="1"/>`),
  station: sign(`<path d="M15 5h10M17 5v10L8 30c-1 3 1 5 4 5h16c3 0 5-2 4-5l-9-15V5" fill="#d8f3ea" stroke="${INK}" stroke-width="2.6"/><path d="M14 23h12l4 7c1 2 0 3-2 3H12c-2 0-3-1-2-3z" fill="#4fe0a0"/><path d="M20 22l-4 6h4l-2 5 6-7h-4l2-4z" fill="#fff27a" stroke="${INK}" stroke-width="1"/>`),
  adel: sign(`<path d="M20 14c1-3 1-4 3-6l1 4c5-3 9-3 14 0-3 2-4 5-4 9-3-1-5 0-6 3-3-1-6 2-8 8-2-6-5-9-8-8-1-3-3-4-6-3 0-4-1-7-4-9 5-3 9-3 14 0l1-4c2 2 2 3 3 6z" fill="#ff5a5e" stroke="${INK}" stroke-width="2.2"/><circle cx="18" cy="17" r="1.3" fill="#fff"/><circle cx="22" cy="17" r="1.3" fill="#fff"/>`),
};

/** Zeichen auf den großen Knöpfen. */
/** Stufe als kleine Totenköpfe, gefüllt = erreicht. */
export const pips = (stage: number): string =>
  `<span class="pips" role="img" aria-label="Stufe ${stage}">${[1, 2, 3].map((i) => `<svg viewBox="0 0 16 16" class="${i <= stage ? 'on' : ''}" aria-hidden="true"><path d="M2.5 7a5.5 5 0 0 1 11 0c0 2-1 3-2.2 3.6V14H4.700v-3.400C3.5 10 2.5 9 2.5 7z" stroke="${INK}" stroke-width="1.4"/><circle cx="5.9" cy="7.3" r="1.4" fill="${INK}"/><circle cx="10.1" cy="7.3" r="1.4" fill="${INK}"/></svg>`).join('')}</span>`;

const frame = `stroke="${INK}" stroke-width="2.2"`;
export const buildingIcons: Record<Exclude<BuildingId, 'gruft'>, string> = {
  grube: sign(`<ellipse cx="20" cy="29" rx="16" ry="7" fill="#5d4a38" ${frame}/><ellipse cx="20" cy="28" rx="11" ry="4" fill="#8fce35"/><path d="M11 20c0-7 6-11 12-9s8 7 5 11-15 5-17-2z" fill="#a8434f" ${frame}/><path d="M27 13l5-5" stroke="${INK}" stroke-width="6"/><path d="M27 13l5-5" stroke="#efe3c2" stroke-width="3"/>`),
  krieger: sign(`<g ${frame}><path d="M8 33L27 14l3 3L11 36z" fill="#a5713c"/><path d="M25 6l9 9c0 6-5 8-9 6l-6-6c-2-4 0-9 6-9z" fill="#cfdde2"/><path d="M32 33L13 14l-3 3 19 19z" fill="#a5713c"/><path d="M15 6l-9 9c0 6 5 8 9 6l6-6c2-4 0-9-6-9z" fill="#cfdde2"/></g>`),
  tank: sign(`<path d="M20 4l14 5v10c0 9-6 14-14 18C12 33 6 28 6 19V9z" fill="#7d8a96" ${frame}/><path d="M20 9v23M11 17h18" stroke="#3f505e" stroke-width="3.5"/>`),
  gift: sign(`<path d="M15 5h10v9l8 15c2 4-1 7-4 7H11c-3 0-6-3-4-7l8-15z" fill="#d9e8df" ${frame}/><path d="M12 23h16l4 7c1 2-1 4-3 4H11c-2 0-4-2-3-4z" fill="#8fce35"/><circle cx="17" cy="28" r="2" fill="#e6ffb0"/><circle cx="23" cy="26" r="1.5" fill="#e6ffb0"/>`),
  spezial: sign(`<circle cx="18" cy="24" r="12" fill="#43345c" ${frame}/><path d="M25 14l4-5c2-2 5 0 5 3" fill="none" stroke="${INK}" stroke-width="5"/><path d="M25 14l4-5c2-2 5 0 5 3" fill="none" stroke="#b8a678" stroke-width="2"/><circle cx="34" cy="13" r="3" fill="#ffb03a"/><path d="M11 21a7 7 0 0 1 6-5" fill="none" stroke="#b58ae0" stroke-width="2.5"/>`),
};

export const menuIcons = {
  /** Gekreuzter Spaten und Knochen. */
  fight: sign(`<g stroke="${INK}" stroke-width="2.2"><path d="M8 30L27 11l3 3L11 33z" fill="#a5713c"/><path d="M25 5l10 10c-1 5-5 7-9 6l-7-7c-1-4 1-8 6-9z" fill="#cfdde2"/><path d="M12 9l19 19c3-2 6 1 4 3 1 3-2 5-4 3-2 2-5-1-3-4L9 12c-3 2-6-1-4-3-1-3 2-5 4-4 2-2 5 1 3 4z" fill="#f7ecd0"/></g>`),
  deck: sign(`<g stroke="${INK}" stroke-width="2.2"><rect x="6" y="8" width="17" height="25" rx="3" fill="#7a4fa0" transform="rotate(-14 14 20)"/><rect x="16" y="7" width="18" height="26" rx="3" fill="#f7ecd0" transform="rotate(9 25 20)"/></g><g transform="rotate(9 25 20)"><path d="M19 18a6 6 0 0 1 12 0c0 2.5-1 3.5-2.5 4.5V25h-7v-2.5C20 21.5 19 20.5 19 18z" fill="#6ea92c" stroke="${INK}" stroke-width="1.5"/><circle cx="22.7" cy="18.5" r="1.6" fill="${INK}"/><circle cx="27.3" cy="18.5" r="1.6" fill="${INK}"/></g>`),
  crypt: sign(`<g stroke="${INK}" stroke-width="2.4"><path d="M8 35V16a12 12 0 0 1 24 0v19z" fill="#8d86a3"/><path d="M14 35V19a6 6 0 0 1 12 0v16z" fill="#2a1f33"/><path d="M4 35h32" stroke-width="4"/></g><circle cx="18" cy="23" r="1.5" fill="#b6f53c"/><circle cx="22.5" cy="23" r="1.5" fill="#b6f53c"/>`),
  gate: sign(`<g stroke="${INK}" stroke-width="2.2"><path d="M5 10l10-4 10 4 10-4v24l-10 4-10-4-10 4z" fill="#e3cd9a"/><path d="M15 6v24M25 10v24" stroke-width="1.5"/></g><path d="M9 26c4-8 8 0 12-6s4-6 9-6" fill="none" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="3 3.5"/>`),
};

/** Kleine Zeichen vor Zahlen, damit kein Wort danebenstehen muss. */
export const statIcons = {
  hp: `<svg class="stat" viewBox="0 0 40 40" role="img" aria-label="Leben"><path d="M20 34C8 26 4 19 6 12c2-7 11-7 14 0 3-7 12-7 14 0 2 7-2 14-14 22z" fill="#d8432f" ${frame}/></svg>`,
  damage: `<svg class="stat" viewBox="0 0 40 40" role="img" aria-label="Schaden"><path d="M9 6c1 9 0 17-4 27M20 5c1 10 0 19-4 29M31 6c1 9 0 17-4 27" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M9 6c1 9 0 17-4 27M20 5c1 10 0 19-4 29M31 6c1 9 0 17-4 27" fill="none" stroke="#ff8a3a" stroke-width="4" stroke-linecap="round"/></svg>`,
  time: `<svg class="stat" viewBox="0 0 40 40" role="img" aria-label="Zeit"><path d="M10 5h20c0 9-6 10-6 15s6 6 6 15H10c0-9 6-10 6-15s-6-6-6-15z" fill="#d9e8df" ${frame}/><path d="M14 31c2-5 10-5 12 0v2H14z" fill="#8fce35"/></svg>`,
};
