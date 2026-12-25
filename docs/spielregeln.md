# Spielregeln und Entscheidungen

"Festgelegt" ist entschieden. "Vorschlag" ist teils schon gebaut, aber noch nicht bestätigt und darf sich ändern.

## Grundidee (festgelegt)
- Du bist halb Mensch, halb Zombie, sammelst Zombies und führst sie als Horde. Keine Bandenwahl am Anfang.
- Zuerst PC im Querformat. Alles so bauen, dass es später ohne großen Umbau aufs Handy passt.
- Alte Spiele sind nur Inspiration. Keine Namen, Grafiken oder Figuren kopieren.

## Kampf (festgelegt)
- Es gibt nur einen Kampfmodus: aufstellen, dann kämpfen alle von selbst, und du setzt aus der Hand nach.
- Je Seite 5 Felder breit und 4 tief. Beim Ziehen zeigt das Feld, wo die Figur landet.
- Beide Seiten starten mit 3 Zombies, weitere Karten kommen nach Abklingzeit. Die Armee wächst, wenn die ersten lange stehen, zum Beispiel Tanks.
- Story: Wer keinen Zombie mehr auf dem Feld hat, verliert sofort. Kein König, die eigene Figur steht nur im Hintergrund.
- Keine Türme.
- Kämpfe sollen übersichtlich bleiben, deshalb eher wenig Schaden.
- Tote fallen um und lösen sich auf.

Vorschlag: nur Abklingzeit statt Energie, höchstens 5 Karten auf der Hand, 30 Sekunden Aufstellzeit, Giftnebel nach 3 Minuten. Abklingzeiten: Schlurfer 5, Soldaten 8, Starke 10, Schlot 14 Sekunden.

## Deck (festgelegt)
- 20 Karten. Mit König sind es 1 König und 19 Zombies.
- Ein Deck gilt für Story, Online und privat. Mehrere Decks sind speicherbar, gewählt wird vor dem Kampf.
- Banden haben gemischte Rollen. Eine komplette Bande ist ein gutes Einsteigerdeck, die stärksten Kombos entstehen durch Mischen.
- Special-Zombies haben eigene Specials und kommen aus Nebenquests.

Vorschlag: je Soldat höchstens 5-mal, Schlurfer füllen auf, Special-Zombies einmal im Deck.

## Bosse und Ranked (festgelegt, noch nicht gebaut)
- Der erste Boss schaltet Ranked frei. Bosse sind auch in der Story einsetzbar, ihre Zahl pro Deck ist begrenzt.
- In Ranked ist der König Pflicht, sein Tod entscheidet. Er nimmt halben Schaden, solange jemand vor ihm steht.
- Später: Ranked mit passenden Gegnern, Duelle mit Freunden, Bilanzen und Statistiken.

## Story (festgelegt)
- 3 Tutorial-Level, danach 5 Bosse mit je 50 Leveln: 5 Etappen zu 10 Leveln, der Boss ganz am Ende.
- Karte aus Kreisen und Punkten mit Abzweigungen. Keine Sterne: Schneller fertig heißt bessere Kiste, das Level zeigt die Zeiten vorher an.
- Level sind beliebig wiederholbar und werden passend schwerer.

Gebaut: 54 Level (Tutorial, Etappe 1 in allen fünf Gebieten, Nebenquest "Die alte Gießerei").

| Gebiet (Vorschlag) | Boss (Vorschlag) |
| --- | --- |
| Die Kanäle | Mutter Morast |
| Das Sperrgebiet | Oberst Rost |
| Der Totenzirkus | Direktor Makaber |
| Station 13 | Professor Naht |
| Das Blutschloss | Gräfin Karmesin |

## Basis
Festgelegt:
- Das Dorf ist immer der Hauptbildschirm und hat vier Orte: **Kaserne** (alle Truppen), **Labor** (Verbesserungen), **Fleischgrube** (sammelt offline), **Stadttor** (Story).
- Überlebende sind sofort wieder einsetzbar. Gefallene brauchen auf Stufe 1 zehn Minuten Nachzucht.
- Erst die Kaserne ausbauen, dann dürfen ihre Zombies auf dieselbe Stufe.
- Einmal freigeschaltet heißt einsetzbar. Zum Aufwerten braucht man weitere Exemplare aus den Kisten.
- Aufwerten ist die Wahl eines Wegs, nicht nur mehr Stärke. Zurücksetzen geht, kostet aber spürbar. Kein endloses Sammeln bis zur höchsten Stufe.

Auf `main` stehen noch Hauptgruft und vier Kasernen. Der Umbau auf vier Orte liegt in PR 25.

Vorschlag:
- Währung Gammelfleisch. Grube 30/60/100 pro Stunde je Stufe, voll nach 8 Stunden.
- Särge als Kisten: Holz bei jedem Sieg, Eisen, Blut für die schnellste Zeit.
- Nachzucht 10/8/6 Minuten je Kasernenstufe. Schlurfer sind unbegrenzt.
- Exemplare für Stufe 2/3: 10/30, seltene 5/15. Mit allen 50 Leveln je Gebiet auf 40/120 und 15/45 anheben.
- Jede Stufe gibt 15 % Leben und Schaden. Zurücksetzen erstattet zwei Drittel der Exemplare.

## Zombies
Namen, Werte und Fähigkeiten sind Vorschläge. Genaue Werte: `src/game/units.ts`, Wege: `src/game/upgrades.ts`.

| Herkunft | Zombies |
| --- | --- |
| Grundstock | Schlurfer, Grabenbrecher, Schlammwanst, Siffer, Knochenschütze, Rohrkriecher, Blindgänger |
| Nebenquest | Schlot, ein Lava-Koloss |
| Totenzirkus | Eisenkarl wirft Verbündete nach hinten, Messerjule wirft Messerfächer, Tränenclown lässt Gefallene noch einmal aufstehen |
| Station 13 | Sägeschwester lässt bluten, Flickenmann überlebt den ersten tödlichen Treffer, Schocker lädt Specials auf |
| Blutschloss | Aderlasser heilt sich am Schaden, Grufthüter schützt sich und Nachbarn, Klagefrau leert die Ladung der Gegner |

## Menüs (festgelegt)
- Wenig Text, wenige Knöpfe, kein Einheitsbrei.
- Gebäude sind selbst anklickbar, höchstens mit einem Schild, ohne Knopf.
