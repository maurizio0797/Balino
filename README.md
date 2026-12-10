# BALI RUN

Ein 3D-Endless-Runner fürs Handy: drei Spuren, wischen zum Ausweichen, Münzen sammeln. Gebaut mit Three.js, Vite und TypeScript.

- `SPEC.md` und `SPEC_V2.md` beschreiben das Spiel, `TASKS.md` den Stand der Arbeit (Tasks 1–11 fertig).
- Der Code liegt in `src/`.

## Starten
- `npm install`
- `npm run dev` startet das Spiel im Browser.
- `npm run build` baut das Spiel in den Ordner `www/`.

## Stand
- Shop mit Upgrades, Anzügen und Gadgets, Missionen, Speicherstand.
- Ton kommt ohne Dateien aus (Web Audio). Der Mute-Knopf merkt sich die Wahl.
- Tab-Wechsel oder App im Hintergrund pausiert Spiel und Ton.
- Ein normaler Run (60–90 s) bringt rund 100 Blitze. Stellschrauben: `COIN_PATH_P` und `COIN_FILL_P` in `src/config.ts`.
- `npm test` prüft die Spiel-Logik.
- Die Diagnose-Zeile (Grafik-Stufe, Grafik-Chip) ist im Spiel verborgen. Mit `#debug` an der Adresse erscheint sie.
- Kamera-Werte stehen in `src/config.ts` (`CAM_POS`, `CAM_LOOK`, `FOV_*`). Farben der Oberfläche stehen als Variablen bei `#frame` in `src/style.css`.

## Bindung (neu)
- **Knapp vorbei:** spät ausweichen gibt Punkte (`NEAR_T` in `src/collision.ts`, `NEAR_BONUS` in `src/main.ts`).
- **Vibration:** `src/haptics.ts`, Knopf im Menü.
- **Rekord:** Zeile im HUD, Zielband auf der Straße, Ansporn und nächstes Kaufziel im Game Over.
- **Tages-Bonus:** `src/daily.ts`, 7 Stufen, verpasste Tage kosten nichts.
- **Musik:** `music()` in `src/audio.ts`, wird im Lauf schneller.
- **Zweite Chance:** einmal pro Run für 100 Blitze (`REVIVE_COST` in `src/economy.ts`).
- **Einführung:** erster Run zeigt 3 Lern-Hindernisse mit Hand-Zeichen (`tutPre`/`tutPost` in `src/main.ts`).
- **Missionen:** 13 Arten, dazu jeden Tag eine Tages-Mission (150 Blitze).
- **Shop:** 7 Anzüge. **Glückskiste** am Run-Ende (`rollChest`).
- **Tageszeit:** alle 900 m Tag → Abend → blaue Stunde (`MOODS` in `src/world.ts`).
- **Sperrzone ab 6000 m:** Sperrgitter (`W`, nur seitlich vorbei) und Störfeld (`F`, langer Sprung). Werte: `PYLON`, `FIELD`, `LATE_DIST` in `src/config.ts`, Muster mit Stufe 3 in `src/world.ts`.

## Android-App
Bei jeder Änderung auf `main` baut GitHub automatisch die Test-App (Ordner `.github/workflows`).
Die fertige Datei `Balino.apk` liegt danach unter **Releases → Balino Test-App**.

- `npm run android` baut das Spiel nach `www/` und gleicht den Android-Ordner ab.
- Der Schlüssel `android/app/balino-test.keystore` ist nur für Test-Versionen. Für den Play Store kommt ein eigener, geheimer Schlüssel.
