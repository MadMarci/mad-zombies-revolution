# 3D-Modelle der Zombies

Eine Datei je Zombie, Name wie die `UnitId` in `src/game/units.ts`, zum Beispiel `siffer.glb`. Das Spiel findet sie beim Bauen von selbst. Ohne Datei zeigt es den Platzhalter aus `placeholders.ts`.

- **Maße:** Füße bei y = 0, Blick nach +z, etwa 1,6 hoch.
- **Animationen:** `idle`, `walk`, `attack`, `special`, `death`. `idle` und `walk` laufen in Schleife auf der Stelle, `walk` passt zu 0,8 Einheiten pro Sekunde, das Spiel gleicht das Tempo an. Abweichendes Tempo und die Größe im Spiel stehen unter `BUILD` in `figure.ts`. `attack` und `special` treffen nach etwa 0,2 Sekunden. Fehlt eine, geht es ohne sie weiter. Nach `death` löst das Spiel die Figur auf (`dissolve.ts`), die Animation endet also einfach am Boden.
- **Material:** gemalte Farbe als Basisfarbe, 1024 × 1024 Pixel. Mehr bringt im Kampf nichts: Selbst im Vollbild kommen auf einen Bildpunkt schon rund 1,3 bis 2 Texturpunkte. Wichtiger sind kräftige, große Striche, satte Farben und Platz für das Gesicht; feine Schraffur unter 3 Texturpunkten verschwindet. Leuchtendes (Augen, Gift) als Emissive-Textur. Comic-Licht und Außenlinie macht das Spiel.
- **Größe:** möglichst unter 8.000 Dreiecke, es stehen bis zu 40 Figuren auf dem Feld. Keine Draco- oder Meshopt-Komprimierung.
