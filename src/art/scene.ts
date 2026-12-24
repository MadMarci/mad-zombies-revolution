/** PLATZHALTER-KULISSE für den Kampf. Lässt sich wie die Figuren einzeln austauschen. */
export const cemeteryScene = `
<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0d14"/><stop offset=".55" stop-color="#2a2530"/><stop offset="1" stop-color="#4d2f2c"/></linearGradient>
    <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26241f"/><stop offset="1" stop-color="#0c0c0b"/></linearGradient>
    <radialGradient id="moon"><stop offset=".3" stop-color="#e9dcc0"/><stop offset=".34" stop-color="#e9dcc0" stop-opacity=".25"/><stop offset="1" stop-color="#e9dcc0" stop-opacity="0"/></radialGradient>
    <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93a08c" stop-opacity="0"/><stop offset=".5" stop-color="#93a08c" stop-opacity=".22"/><stop offset="1" stop-color="#93a08c" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="M0 0h1600v900H0z" fill="url(#sky)"/>
  <circle cx="800" cy="190" r="210" fill="url(#moon)"/>
  <path d="M0 470V330l60-20 10-90 26-50 26 50 8 100 90 10v-70l50-40 60 40v90l130 30 40-60 40 60 90 20h330l70-30 20-110 40-60 40 60 10 90 90 10 30-60 60 20 10 60 80-20 20-100 50 20 20 110 100 20v100z" fill="#15141a"/>
  <path d="M82 230h26v34H82zm160 50h22v30h-22zm930-20h20v32h-20zm290 40h18v28h-18z" fill="#8a4f2a" opacity=".7"/>
  <path d="M0 440q400-50 800-30t800 20v470H0z" fill="url(#ground)"/>
  <g fill="#191816"><path d="M90 470v-50q22-30 44 0v50zM350 452v-38h-14v-14h14v-20h14v20h14v14h-14v38zM1190 450v-44q24-28 46 0l-4 46zM1480 474l8-60 40 6-8 56zM700 440v-24q14-18 28 0v24z"/></g>
  <path d="M1400 460q-10-120 20-180-40-20-60-70 40 30 62 40 0-50 24-90-6 60 0 86 30-10 50-50-6 50-46 76-16 80-10 188z" fill="#0f0e12"/>
  <path d="M0 380h1600v170H0z" fill="url(#fog)"/>
  <g stroke="#35322a" stroke-width="3" opacity=".6"><path d="M120 640q200-30 380 4M900 720q240-34 460 6M420 820q160-20 300 6M1100 590q120-14 260 4" fill="none"/></g>
</svg>`;
