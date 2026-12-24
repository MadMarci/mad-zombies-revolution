# Technik und Erkenntnisse

Aufbau des Codes: [README](../README.md). Format der 3D-Modelle: [models/README](../src/world/models/README.md).

## Ablauf
- Jeder Pull Request wird getestet, ein Merge auf `main` geht automatisch online. Der Commit-Hash unten auf der Titelseite zeigt, welche Fassung live ist.
- **Sichtbare Änderungen:** erst einen kleinen Ausschnitt im Spiel bauen, Screenshot neben die gemalte Vorlage legen, Freigabe abwarten, dann den Rest bauen und mergen.
- Fehler, Tempo und Zahlen gehen direkt online, wenn die Tests laufen.

## Leistung
- Hänger beim ersten Setzen und bei Explosionen kamen daher, dass Figuren und Effekte erst dann auf die Grafikkarte geladen wurden. Neue Effekte deshalb immer in `samples` (`src/world/effects.ts`) eintragen und nie mitten im Kampf Lichter hinzufügen.
- Unscharfe Figuren lagen vor allem an der automatischen Auflösung, die auf 60 % fiel und dort blieb. Die Regelung steht jetzt in `src/world/sharpness.ts`.

## Figuren
- Texturen mit 1024 x 1024 reichen. Wichtiger sind große Köpfe mit Blick nach oben, kräftige Striche und satte Farben.
- Gemalte Texturen werden bewusst nicht vom Licht abgedunkelt (`model-figure.ts`).
- Gang höchstens anderthalbmal so schnell und kein Loslaufen bei kurzen Remplern, sonst zucken die Figuren.
- Neuer Zombie: Einträge in `units.ts`, `upgrades.ts` (`PATHS`), `buildings.ts`, `opponent.ts` (`ROWS_FOR`), `placeholders.ts`, `moves.ts` und `attacks.ts`.

## Schwierigkeit und Zeiten
- Eingestellt per Simulation: Ein einfacher Autospieler gewinnt Level 1 zu rund 90 % und Level 10 zu rund 50 bis 65 %. Level 5 ist ein Zwischenhöhepunkt.
- Blutsarg ist etwa das schnellste Viertel der Siege, Eisensarg etwa 60 %.
- Wer Kampftempo oder Kampfregeln ändert, muss Zeiten und `enemyHealth` in `src/game/levels.ts` neu einstellen.

## Handy
- Kampffelder sind dort nur rund 35 Pixel groß, deshalb eher ziehen als tippen.
- Ohne Maus gibt es kein Drüberfahren. Namen der Gebäude müssen dort dauerhaft sichtbar sein.

## Vor einer echten Veröffentlichung
Die Testhilfe hinter dem eigenen Gesicht oben links (Zeit vorspulen, Gammelfleisch, Exemplare) muss raus.
