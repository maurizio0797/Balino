# FORTSCHRITT

Festgelegt aus dem Bestand: Android, HTML5 (Three.js + Capacitor). Zielgruppe noch offen.

| Nr | Schritt | Stand |
|---|---|---|
| 1 | Bestand | erledigt |
| 2 | Markt | erledigt |
| 3 | Einstieg | erledigt |
| 4 | Runde und Tempo | erledigt |
| 5 | Spielgefühl | erledigt |
| 6 | Fortschritt und Belohnung | erledigt |
| 7 | Fehler: Abläufe | erledigt |
| 8 | Fehler: Sonderfälle | offen |
| 9 | Leistung | offen |
| 10 | Design: Stil | offen |
| 11 | Design: Menüs | offen |
| 12 | Design: Figuren und Welt | offen |
| 13 | Ton | offen |
| 14 | Marktreife | offen |
| 15 | Store-Material | offen |
| 16 | Endprüfung | offen |

## Schritt 1 – Bestand
- Erledigt: BESTAND.md (alle Dateien, Funktionen, 10 Auffälligkeiten). Spiel gestartet, 1 Runde gespielt.
- Geändert: nichts am Spiel. Neu: AUFGABEN.md, FORTSCHRITT.md, BESTAND.md.
- Offen: Plattform (iOS?) und Zielgruppe hat der Nutzer nicht ausgefüllt.
- Messung hier nur mit Software-Grafik (2–3 Bilder/s). Echte Werte brauchen ein Handy.

## Schritt 2 – Markt
- Erledigt: MARKT.md (5 Spiele, 3 Kritikpunkte, 3 Chancen, 1 Satz). Jede Zahl mit Quelle.
- Geändert: nichts am Spiel.
- Offen: Zahlen sind Schätzungen von Trackern. Umsatz-Zahlen nicht gefunden, nur die Art der Einnahmen.
- Folge für später: keine Pflicht-Werbung, offline spielbar, faire Preise (Schritte 6 und 14).

## Schritt 3 – Einstieg
- Erledigt: Vorgeschichte-Fenster entfernt. Tages-Bonus kommt erst nach dem ersten Lauf. 1 Tipp startet das Spiel.
- Geändert: Einführung mit 3 echten Hindernissen (Zug, Kisten, Tor) und Hand-Zeichen ohne Text. Tempo 10 statt 13. Die Zeit hält vor dem Hindernis an, bis die richtige Bewegung kommt. Kein Tod in der Einführung.
- Gemessen (3 Starts, ohne Grafikkarte): Code fertig 0,7 s, erstes Bild 0,8 s, volles Bild 3,3 s, Startfahrt 0,65 s. Also rund 4 s bis zum Spielen.
- Getestet: richtig wischen, falsch wischen, 60 s nichts tun. Kein Tod, kein Fehler. Sicherung: Tag `vor-schritt-3`.
- Offen: Zeit auf echtem Handy (mit Android-Startbild) nicht messbar von hier.

## Schritt 4 – Runde und Tempo
- Tempo: Start 13 m/s, Höchsttempo 30 m/s (ab 6000 m, ca. 4,5 min). Anstieg pro 10 s: erst +1,2, nach 60 s +0,8, nach 120 s +0,6. Vorher stieg es am Anfang um +2,0.
- Geändert: am Anfang größere Lücken (bis 500 m). Ruhephase mit 10 Blitzen nach schweren Stellen (5 s am Start, 3 s bei Höchsttempo). Kein erzwungener Doppel-Wechsel mehr zwischen zwei Mustern. Zwei Muster entschärft (Doppelzug mehr Abstand, Rampen-Blockade erst ab 700 m). Zweite Chance zeigt sofort Punkte und hat „NOCHMAL“.
- Gemessen: Hindernisse sind ab ca. 60 m zu sehen, das sind mind. 1,2 s (auch im Boost). Ergebnis nach dem Tod sofort. Tipp bis Lauf 0,7 s. Neustart-Sperre 0,5 s gegen Fehl-Tipper.
- Prüfung mit Test-Bot (kein Mensch!): Anfänger-Bot 10 Runden 6–85 s, Mitte 63 s (vorher ca. 27 s). Geübter Bot 104–150 s. Experten-Bot stirbt nie, auch nicht in der Sperrzone. Alle 10 Tode: Hindernis über 2 s sichtbar, Weg war da = fair.
- Offen: echte Spieler testen lassen, der Bot ist nur ein Modell. „Rampen-Treppe“ bleibt schwer (nur die Rampe führt durch). Sicherung: Tag `vor-schritt-4`.

## Schritt 5 – Spielgefühl
| Aktion | Ton | Bild | Vibration |
|---|---|---|---|
| Sprung | hoher Ton | Figur streckt sich | keine |
| Landung | weicher Aufsetzer (neu) | Figur staucht sich | kurz 10 ms (neu) |
| Ducken | Rutsch-Ton | Rolle | keine |
| Seitenwechsel | Wisch-Ton | Figur neigt sich | keine |
| Blitz | Ton, steigt bei Serien | Funken, Blitz wird klein | kurz 8 ms |
| Power-up | Ton je Art | Funken, Wort im Bild | kurz 25 ms |
| Beinahe-Treffer | Ton | „KNAPP!“ | kurz 18 ms |
| Tod | Krach | 0,4 s Zeitlupe, Kamera wackelt (neu) | lang |
| Rekord | Fanfare | „REKORD!“, „NEW BEST!“ im Ergebnis | lang, Muster |
| Freischaltung (Kauf, Mission) | Ton | Stempel und Aufblitzen / Hinweis | lang, Muster (Kauf neu) |
- Gemessen: Sprung und Ducken reagieren nach 17 ms, Seitenwechsel nach 33 ms. Sprung 0,12 s vor der Landung gedrückt zählt (Puffer 0,18 s).
- Geändert: eingesammelte Blitze wurden groß und verdeckten die Figur. Jetzt werden sie klein und steigen auf.
- Offen: Vibration und Ton nur per Zähler geprüft, nicht gefühlt/gehört (kein Handy hier). Wisch-Verzögerung auf echtem Touch nicht messbar. Sicherung: Tag `vor-schritt-5`.

## Schritt 6 – Fortschritt und Belohnung
- Erledigt: BALANCE.md (Einnahmen, Preise, Tage, Fair-Prüfung). Im Lauf steht „Rekord in 380 m“. Ergebnis-Bild zeigt Blitze, Rekord, 3 Tagesaufgaben und die nächste Mission.
- Geändert: 3 Tagesaufgaben (leicht 40, mittel 80, schwer 150 Blitze), jeden Tag neu. Neuer Shop-Reiter „Welten“: 3 Start-Orte (Stadtteil + Tageszeit), 2 davon kaufbar. Preise der Anzüge unverändert.
- Testlauf (Anfänger-Bot, neuer Spielstand): nach Lauf 3 (2,7 min) 470 Blitze = erster Anzug (450) am 1. Tag möglich. Kauf von Anzug und Welt im Spiel geprüft.
- Offen: „5 Figuren“ sind 7 Anzüge für Bali, „3 Welten“ sind Start-Orte der einen Stadt. Echte neue Figuren und Welten wären viel Grafik-Arbeit (Schritt 12 entscheiden). Alte Tages-Mission im Spielstand entfällt.
- Sicherung: Tag `vor-schritt-6`.

## Schritt 7 – Fehler: Abläufe
- Erledigt: FEHLER.md. 46 Prüfpunkte je 3-mal im echten Spiel durchgeklickt, am Ende 0 Fehlschläge, 0 Konsolen-Fehler.
- Behoben (3): Blitze gingen verloren bei Pause → Neustart/Menü und beim Schließen im Lauf. Doppel-Tipp auf Pause setzte sofort fort.
- Geändert: Abbruch aus der Pause zählt als Lauf. App im Hintergrund sichert sofort. 2 neue Tests (85 gesamt).
- Offen: auf echtem Handy prüfen (Zurück-Taste, App-Wechsel). Sicherung: Tag `vor-schritt-7`.

## Notizen für später (nicht jetzt beheben)
- Schritt 4: nach der Einführung stirbt, wer nichts tut, am ersten normalen Hindernis (fair, aber prüfen).
- Schritt 12: Start-Welt 2 und 3 zeigen im Menü dieselbe Kamera; prüfen, ob sie gut aussehen.
- Schritt 11: Knöpfe Ton/Vibration nur 38 px breit.
- Schritt 13: keine getrennten Regler. Schritt 14: kein Englisch, Name Balino/BALI RUN, Test-Schlüssel.
