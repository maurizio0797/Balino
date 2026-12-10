# FEHLER – BALI RUN (Stand 10.12.2026)

## Schritt 7 – Abläufe
| Nr | Gefunden | Ursache | Behoben |
|---|---|---|---|
| 1 | Pause → „Neustart“ oder „Menü“: die im Lauf gesammelten Blitze waren weg. | Abgerechnet wurde nur beim Tod. Der Abbruch aus der Pause hat den Lauf einfach verworfen. | ja – der Abbruch rechnet jetzt ab wie ein Lauf-Ende (Blitze, Rekord, Missionen). |
| 2 | App im Lauf geschlossen: gesammelte Blitze und Missions-Fortschritt waren weg. | Gespeichert wurde erst am Lauf-Ende. | ja – geht die App in den Hintergrund, wird sofort gesichert. Beim Tod kommt nur noch der Rest dazu (geprüft: genau 1x gutgeschrieben). |
| 3 | Doppel-Tipp auf den Pause-Knopf: Spiel pausiert und läuft sofort weiter. | Der Knopf hat umgeschaltet statt nur zu pausieren. | ja – der Knopf pausiert nur noch. Tasten P/Esc schalten weiter um. |

## Geprüft, ohne Fehler (je 3-mal, im echten Spiel durchgeklickt)
Start (auch Doppel-Tipp), Seitenwechsel, Sprung, Rolle, Pause und Weiter (Knopf und Taste), Tod, Ergebnis, Neustart (Doppel-Tipp = 1 Lauf), Zweite Chance (Doppel-Tipp kostet 1x), Tages-Bonus (Doppel-Tipp zählt 1x), Menü, Missionen, Shop mit 4 Reitern, Kauf von Upgrade, Gadget, Figur und Welt, Kauf ohne genug Blitze, Figur und Welt wechseln, Ton und Vibration an/aus, Speichern, App schließen und wieder öffnen. Keine Fehlermeldung in der Konsole.

## Code gelesen
- Käufe prüfen Besitz, Höchststufe und Kontostand vor dem Abziehen. Das Konto kann nicht unter 0 fallen.
- Der Spielstand wird beim Laden Feld für Feld repariert. Kaputter Stand wird gesichert und neu angelegt.
- Speicher, Ton, Vibration und Teilen fangen Fehler ab. Ist der Speicher gesperrt, läuft das Spiel im Arbeitsspeicher weiter.
- Blenden und Zustands-Prüfungen sperren doppelte Tipps bei Start, Neustart und Menü-Wechsel.

## Nicht hier prüfbar
- Echtes Android-Gerät: Zurück-Taste, App-Wechsel, Anruf. Das ist Schritt 8.
