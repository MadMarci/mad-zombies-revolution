import type { UnitId } from '../game/units';

/**
 * PLATZHALTER-FIGUREN. Einzige Stelle, an der ein Zombie sein Aussehen bekommt.
 * Für den endgültigen Stil nur diese Datei ersetzen, z. B. durch <img>.
 * Vereinbarung: Blick nach rechts, Füße am unteren Rand, Seitenverhältnis 10:11.
 */
const figure = (body: string) => `<svg viewBox="0 0 200 220" aria-hidden="true">${body}</svg>`;

const eyes = (x1: number, x2: number, y: number, color: string, r = 5) => `
  <g class="glow" fill="${color}">
    <circle cx="${x1}" cy="${y}" r="${r * 2.4}" opacity=".22"/><circle cx="${x2}" cy="${y}" r="${r * 2.2}" opacity=".22"/>
    <circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r * 0.8}"/>
  </g>`;

const FIGURES: Record<UnitId, string> = {
  siffer: figure(`
    <path d="M70 216l6-62 48 0 10 62h-22l-10-40-10 40z" fill="#20281c"/>
    <path d="M62 168q-10-62 34-74 44 6 38 74-34 16-72 0z" fill="#4a5a34"/>
    <ellipse cx="102" cy="142" rx="26" ry="24" fill="#93b13c"/><ellipse cx="108" cy="136" rx="12" ry="10" fill="#c5dc62"/>
    <path d="M66 112q-34 20-30 62l12-2q0-32 26-44zm64 0q36 10 42 44l-12 6q-10-28-34-32z" fill="#5d7040"/>
    <path d="M66 74q0-44 42-44t44 38q0 30-40 34-46 0-46-28z" fill="#6c8149"/>
    <path d="M112 78q26-8 42 2-2 26-22 24-18-4-20-26z" fill="#1c0f12"/>
    <path d="M124 100q2 26 0 34t-6 0q2-18 0-34zm16-2q4 14 2 24t-6 0z" fill="#b8d94a"/>
    <path d="M68 62q4-34 42-32 20 0 32 14-44-8-74 18z" fill="#8ea164" opacity=".6"/>
    ${eyes(114, 136, 62, '#d8f25a')}`),
  schlammwanst: figure(`
    <path d="M52 216l4-46 90 0 8 46h-36l-14-24-16 24z" fill="#1f1c18"/>
    <path d="M22 150q-6-84 74-92 84 4 84 92-6 48-80 48t-78-48z" fill="#4d4636"/>
    <path d="M52 148q4-50 58-50 52 4 52 52-8 34-54 34-50-2-56-36z" fill="#6f6448"/>
    <path d="M26 130q-4-58 58-72-40 40-34 118-20-16-24-46z" fill="#2f2b22"/>
    <path d="M28 104q-26 30-16 72 14 14 28 2-6-34 6-58zm146 0q26 28 18 70-12 16-28 4 4-32-6-56z" fill="#5b523c"/>
    <path d="M74 54q2-32 34-32t34 32q-2 26-34 26t-34-26z" fill="#7b7050"/>
    <path d="M92 64q18-8 38 0-4 12-20 12t-18-12z" fill="#170d0d"/><path d="M98 63l4 7 4-8m12 0l4 8 3-7" fill="#d9cfa6"/>
    <path d="M60 176q-4 20 2 30t6-6l2-22zm76 4q-2 14 4 24t4-6l2-20z" fill="#3a3425"/>
    ${eyes(104, 126, 48, '#ffb347')}`),
  rohrkriecher: figure(`
    <path d="M30 216q8-50 50-54l50 6 28 48h-24l-24-28-44 28z" fill="#20272b"/>
    <path d="M38 176q0-58 60-66 42 4 44 42-36 40-104 24z" fill="#3b4b50"/>
    <path d="M44 150q20-34 60-38m-54 54q24-30 72-40" stroke="#223035" stroke-width="5" fill="none"/>
    <path d="M118 132q42 6 48 46l20 14-8 4 6 10-12-4-2 12-10-12q-14-32-46-44z" fill="#54696e"/>
    <path d="M60 156q-34 10-38 46l-12 10 12 0-2 6 12-4q6-28 34-38z" fill="#46595e"/>
    <path d="M92 98q4-40 46-38 36 6 36 34-4 28-40 30-38 0-42-26z" fill="#5f777c"/>
    <path d="M124 104q22 2 48-10 0 22-26 26-20 0-22-16z" fill="#140b10"/>
    <path d="M130 105l5 9 5-10m8-2l5 9 5-12" fill="#dfe8df"/>
    <path d="M94 86q10-28 48-26-32 8-48 26z" fill="#8fa9ad" opacity=".7"/>
    ${eyes(138, 158, 84, '#7fe9ff')}`),
  grabenbrecher: figure(`
    <path d="M66 216l4-60 62 0 10 60h-26l-14-40-12 40z" fill="#1d1c18"/>
    <path d="M54 166q-6-66 46-72 52 6 48 72-46 14-94 0z" fill="#4b4a35"/>
    <path d="M60 116l82 44m-20-58l-56 64" stroke="#2a281d" stroke-width="8"/>
    <path d="M58 110q-30 20-24 64l16 0q0-34 20-48z" fill="#5a5840"/>
    <path d="M140 108q30 14 28 50l-16 2q-2-28-20-36z" fill="#66634a"/>
    <path d="M158 60l8 150" stroke="#54402b" stroke-width="7"/><path d="M144 18h30l4 34q-16 20-32 2z" fill="#7f8584"/><path d="M168 18h6l4 34-8 8z" fill="#bfc7c4"/>
    <path d="M72 74q0-34 32-34t32 34q-4 24-32 24t-32-24z" fill="#7d7a5a"/>
    <path d="M60 62q4-40 44-40t46 38q-44 12-90 2z" fill="#3a3f33"/><path d="M66 50q12-26 40-26-22 8-28 30z" fill="#6d745f" opacity=".7"/>
    <path d="M96 84q16-6 32 0-4 10-16 10t-16-10z" fill="#180c0c"/>
    ${eyes(104, 124, 72, '#ff6a3d')}`),
  knochenschuetze: figure(`
    <path d="M74 216l8-68 36 0 12 68h-18l-12-46-10 46z" fill="#1b1a20"/>
    <path d="M66 164q-4-64 34-72 38 4 36 72-34 12-70 0z" fill="#383645"/>
    <path d="M82 116h40m-42 14h44m-42 14h40" stroke="#b9ae90" stroke-width="5" stroke-linecap="round"/>
    <path d="M70 108l-10 34 48 4m24-36l12 26-26 8" stroke="#a99e82" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M62 142l126-22" stroke="#4a3a2a" stroke-width="10"/><path d="M110 132l84-15" stroke="#8d8f96" stroke-width="5"/><path d="M116 122l24-5" stroke="#c9ccd4" stroke-width="7"/>
    <path d="M76 68q0-34 32-34t32 32q-2 18-16 22l-2 12h-28l-2-12q-16-6-16-20z" fill="#b5aa8b"/>
    <path d="M58 52q40-16 96-2l-10-10q-4-26-36-26t-36 24z" fill="#25232d"/>
    <path d="M100 92v8m8-8v8m8-8v8" stroke="#2a2320" stroke-width="3"/>
    <circle cx="106" cy="68" r="10" fill="#1a1216"/><circle cx="128" cy="68" r="9" fill="#1a1216"/>
    ${eyes(106, 128, 68, '#ff4b4b', 4)}`),
  blindgaenger: figure(`
    <path d="M64 216l4-54 68 0 8 54h-28l-12-32-14 32z" fill="#1e1917"/>
    <path d="M46 160q-6-70 56-76 60 6 54 76-50 18-110 0z" fill="#574036"/>
    <path d="M60 104q-32 18-30 60l14 4q2-32 24-46zm86 0q30 18 28 58l-14 4q-2-30-22-44z" fill="#6b5042"/>
    <g><rect x="68" y="106" width="18" height="48" rx="5" fill="#8d2f22"/><rect x="90" y="108" width="18" height="48" rx="5" fill="#a83a28"/><rect x="112" y="106" width="18" height="48" rx="5" fill="#8d2f22"/><path d="M62 124h76v9H62z" fill="#221a16"/></g>
    <path d="M100 108q-4-20 14-22" stroke="#c9b27a" stroke-width="4" fill="none"/>
    <path d="M66 60q2-36 38-36t38 36q-2 28-38 28T66 60z" fill="#8a6a55"/>
    <path d="M104 24q-2-16 14-18" stroke="#c9b27a" stroke-width="4" fill="none"/>
    <g class="glow" fill="#ffcf5a"><circle cx="119" cy="6" r="5"/><circle cx="119" cy="6" r="11" opacity=".25"/></g>
    <path d="M92 70q18-6 38-2-4 14-20 14t-18-12z" fill="#1a0b0a"/><path d="M98 69l4 7 4-8m10 0l4 7 4-7" fill="#e6d7b0"/>
    <path d="M70 48l16 8m-14 2l10-12" stroke="#3a2620" stroke-width="4"/>
    ${eyes(104, 126, 54, '#ffcf5a')}`),
};

export const figureOf = (unit: UnitId): string => FIGURES[unit];
