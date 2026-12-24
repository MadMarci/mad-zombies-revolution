# Mad Zombies Revolution

Rundenbasiertes Zombie-Game für den Browser, zuerst fürs Handy.

**Spielen:** https://madmarci.github.io/mad-zombies-revolution/

## Entwickeln

Braucht Node.js 22.

```sh
npm install
npm run dev        # lokal starten
npm test           # Logik-Tests
npm run build      # fertige Seite nach dist/ bauen
npm run test:e2e   # Handy-Test im Browser, vorher bauen
```

## Aufbau

- `src/screens/`: eine Datei pro Ansicht. Neue Ansichten in `src/main.ts` eintragen.
- Spielregeln kommen später nach `src/game/`, ohne Zugriff auf die Seite. So lassen sie sich einzeln testen und später auch für Online-Duelle nutzen.
- `tests/`: Tests im echten Browser mit Handy-Größe.

Jeder Pull Request wird getestet. Jeder Merge auf `main` wird getestet und danach automatisch veröffentlicht (`.github/workflows/pages.yml`).
