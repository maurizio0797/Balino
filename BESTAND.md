# BESTAND – BALI RUN (Stand 10.12.2026)

Technik: HTML5 (Three.js, TypeScript, Vite), als Android-App über Capacitor. iOS fehlt.

## Ordner und Dateien
- `index.html`, `src/style.css` – Seite und Aussehen der Oberfläche
- `src/main.ts` – Spielablauf, Zustände, Schleife
- `src/config.ts` – alle Stellwerte (Tempo, Kamera, Abstände)
- `src/input.ts` – Wischen, Tippen, Tasten
- `src/player.ts` – Bewegung der Figur
- `src/world.ts` – Strecke, Hindernis-Muster, Blitze, Tageszeiten
- `src/collision.ts` – Treffer, Streifen, Knapp-vorbei
- `src/powerups.ts` – Boost, Magnet, Schild, 2x, Headstart
- `src/economy.ts` – Shop, Preise, Zweite Chance, Glückskiste
- `src/missions.ts`, `src/daily.ts` – Missionen, Tages-Bonus
- `src/save.ts` – Speicherstand mit Reparatur
- `src/audio.ts`, `src/haptics.ts` – Ton (erzeugt, ohne Dateien), Vibration
- `src/ui.ts` – HUD, Menüs, Shop, Game Over
- `src/rigs.ts`, `src/fx.ts`, `src/visuals/` – Figuren, Kamera, Effekte, Grafik
- `src/*.test.ts` – 82 Tests der Logik (alle grün)
- `android/` – Android-Projekt, `.github/workflows/` – baut Test-APK
- `SPEC.md`, `SPEC_V2.md`, `TASKS.md`, `README.md` – alte Planung
- `AUFGABEN.md`, `FORTSCHRITT.md` – dieser Plan

## Funktionen
| Funktion | Stand | Hinweis |
|---|---|---|
| Steuerung (Wischen, Sprung, Rolle, Puffer) | fertig | |
| Hindernisse (Barriere, Tor, Zug, Gitter, Störfeld) | fertig | Muster werden geprüft |
| Blitze (Münzen), 4 Power-ups | fertig | |
| Tempo-Kurve 13 → 30 | fertig | Feinschliff in Schritt 4 |
| Einführung im ersten Lauf | halb | erklärt mit Text, nicht nur mit Zeichen |
| Hauptmenü, Pause, Game Over | fertig | |
| Shop (4 Upgrades, 7 Anzüge, 2 Gadgets) | fertig | |
| Missionen, Tages-Mission | halb | nur 1 Tagesaufgabe statt 3 |
| Tages-Bonus 7 Tage | fertig | |
| Speichern | fertig | nur auf dem Gerät |
| Ton und Musik | halb | nur An/Aus, keine getrennten Regler |
| Vibration | fertig | |
| Figuren | halb | 1 Figur mit 7 Anzügen, keine 5 Figuren |
| Welten | halb | 1 Stadt mit 3 Tageszeiten, keine 3 Welten |
| Einstellungen-Menü | fehlt | nur 2 Knöpfe (Ton, Vibration) |
| Englisch | fehlt | alle Texte deutsch, im Code verteilt |
| Datenschutz-Text, Store-Material | fehlt | |
| Glückskiste | fertig | gratis, kein Echtgeld |

## Beim Start aufgefallen
1. Bis man spielt: ca. 6–8 s und 3 Tipps (hier ohne Grafikkarte gemessen).
2. Vor dem ersten Lauf kommen 2 Pflicht-Fenster: Vorgeschichte, Tages-Bonus.
3. Einführung zeigt Text „Wische nach links oder rechts“ plus Kreis.
4. Spiel sieht gut aus: klare Straße, Figur gut sichtbar.
5. Eingesammelte Blitze fliegen groß durchs Bild und verdecken kurz die Figur.
6. Knöpfe Ton/Vibration sind 38 px breit (Ziel: 48 px).
7. Kein Fehler in der Konsole, Build und Tests laufen.
8. Spiel-Datei 806 kB (228 kB gepackt), keine Bilder oder Tondateien.
9. Test-Schlüssel liegt im Projekt; für den Store braucht es einen eigenen.
10. App heißt „Balino“, Spiel heißt „BALI RUN“ – Name ist uneinheitlich.
