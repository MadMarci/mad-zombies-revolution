# Mad Zombies Revolution

Zombies sammeln, Deck bauen, aufstellen: Im Kampf laufen und schlagen alle von selbst, du setzt nach. Zuerst für PC im Querformat. Jede Ansicht muss auch im Handy-Querformat funktionieren.

**Spielen:** https://madmarci.github.io/mad-zombies-revolution/

## Entwickeln

Braucht Node.js 22.

```sh
npm install
npm run dev        # lokal starten
npm test           # Logik-Tests
npm run build      # fertige Seite nach dist/ bauen
npm run test:e2e   # Tests im Browser (PC und Handy), vorher bauen
```

## Aufbau

- `src/game/`: Spielregeln ohne Zugriff auf Seite oder Grafik, einzeln testbar.
  - `units.ts`, `deck.ts`, `levels.ts`, `save.ts`: Zombies, Deck, Level und Spielstand.
  - `rewards.ts`: Zeitstufen, Särge und Gammelfleisch. `levels.ts` enthält auch die Wege der Karte (`after`) und die fünf Gebiete: Tutorial, danach je Boss 5 Etappen zu 10 Leveln (`STAGES`, `STAGE_LEVELS`). Neue Level kommen einfach unten an die `route` ihres Gebiets, der Rest erscheint als "Kommt bald".
  - `buildings.ts`: die Basis mit Kasernen, Nachzucht, Fleischgrube und Testhilfe. `upgrades.ts`: Stufen und Wege der Zombies, ihre Wirkung im Kampf steht in `battle/sim.ts`.
  - `battle/sim.ts`: der Kampf in festen Zeitschritten. Gleicher Startwert und gleiche Eingaben ergeben denselben Kampf, damit später Online-Duelle möglich sind. Was über den Sieg entscheidet, steht nur in `finish()`.
  - `battle/opponent.ts`: der Computergegner.
- `src/world/`: die 3D-Welt mit three.js. `stage.ts` hält Kamera und Uhr, `figure.ts` legt fest, was jede Figur können muss. Liegt in `models/` eine GLB-Datei für den Zombie, wird sie benutzt (Format: `models/README.md`), sonst der Platzhalter aus `placeholders.ts` und `moves.ts`. `attacks.ts` und `effects.ts` machen Angriffe und Specials sichtbar. `trail-map.ts` ist die Grundlage der Etappenkarten (Kreise, Punkte, Ziehen). Darauf baut `region-map.ts` (eine Etappe eines Gebiets, legt Weg und Deko selbst an; was dort steht, sagt `THEMES` in `region-themes.ts`, jedes spielbare Gebiet braucht einen Eintrag) auf. Die Übersicht ist dagegen ein Gemälde: `src/screens/overview.ts` legt Steinplatten, Wegpunkte und Klickflächen in Bildpunkten darüber, die Umrisse der Bauwerke stehen in `src/art/umrisse-aschfurt.json`. Gemalte Gebiete zeigt `src/screens/panorama.ts`: Bild und Koordinaten in `PANORAMAS` eintragen, dann ersetzt es die 3D-Etappenkarte. Die gemeinsamen Bausteine liegen in `painting.ts`. `base.ts` ist die Basis, ihre Gebäude je Stufe stehen in `buildings.ts`. Wahrzeichen stehen in `landmarks.ts`, Wege, Wald und Bodenfarben in `story-map-decor.ts`, der Deko-Baukasten in `decor.ts` und `decor-fair.ts`.
- `src/screens/`: Bedienung über der 3D-Welt.
- `tests/`: Tests im echten Browser mit PC- und Handy-Größe.
- `docs/`: [Projektwissen](docs/README.md) mit Spielregeln, Art-Style, Erkenntnissen, offenen Punkten und freigegebenen Vorlagen.

Jeder Pull Request wird getestet. Jeder Merge auf `main` wird getestet und danach automatisch veröffentlicht (`.github/workflows/pages.yml`).
