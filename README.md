# Mad Zombies Revolution

Rundenbasiertes Zombie-Game für den Browser, zuerst für PC im Querformat. Jede Ansicht muss auch im Handy-Querformat funktionieren.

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

- `src/screens/`: eine Datei pro Ansicht. Neue Ansichten in `src/main.ts` eintragen.
- `src/game/`: Spielregeln ohne Zugriff auf die Seite, einzeln testbar und später für Online-Duelle nutzbar.
  - `units.ts` (Zombies mit Werten und Moves) und `decks.ts` gelten für alle Kampfmodi.
  - `turn-battle/`: Spielmodus 1, rundenbasiert, mit Regeln (`engine.ts`) und Computergegner (`ai.ts`). Ein weiterer Modus bekommt einen eigenen Ordner daneben.
- `src/art/`: Platzhalter-Grafiken. Für den endgültigen Stil nur diese Dateien ersetzen.
- `tests/`: Tests im echten Browser mit PC- und Handy-Größe.

Jeder Pull Request wird getestet. Jeder Merge auf `main` wird getestet und danach automatisch veröffentlicht (`.github/workflows/pages.yml`).
