# BALI RUN

Ein 3D-Endless-Runner fürs Handy: drei Spuren, wischen zum Ausweichen, Münzen sammeln. Gebaut mit Three.js, Vite und TypeScript.

- `SPEC.md` beschreibt das Spiel, `TASKS.md` den Stand der Arbeit.
- Der Code liegt in `src/`.

## Starten
- `npm install`
- `npm run dev` startet das Spiel im Browser.
- `npm run build` baut das Spiel in den Ordner `www/`.

## Android-App
Bei jeder Änderung auf `main` baut GitHub automatisch die Test-App (Ordner `.github/workflows`).
Die fertige Datei `Balino.apk` liegt danach unter **Releases → Balino Test-App**.

- `npm run android` baut das Spiel nach `www/` und gleicht den Android-Ordner ab.
- Der Schlüssel `android/app/balino-test.keystore` ist nur für Test-Versionen. Für den Play Store kommt ein eigener, geheimer Schlüssel.
