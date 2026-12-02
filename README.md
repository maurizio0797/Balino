# Balino

Ein Murmel-Puzzle fürs Handy: Glasmurmeln fallen lassen, zwei gleiche verschmelzen zur nächstgrößeren. Ziel ist die Königsmurmel.

Das ganze Spiel steckt in einer Datei: `index.html`. Zum Ausprobieren im Browser öffnen.

## Stand
- 10 Murmeln, Magnetkugel und Regenbogen-Murmel
- 4 Welten (Eichenholz, Marmor, Samt, Perlmutt) mit je 3 Sternen
- Münzen, Shop, Helfer, Tagesaufgaben, tägliche Belohnung, Erfolge
- Speichert nur im Browser (localStorage)

## Android-App
Bei jeder Änderung auf `main` baut GitHub automatisch die Test-App (Ordner `.github/workflows`).
Die fertige Datei `Balino.apk` liegt danach unter **Releases → Balino Test-App**.

- `npm run android` kopiert das Spiel in die App (`www/`) und gleicht den Android-Ordner ab.
- Der Schlüssel `android/app/balino-test.keystore` ist nur für Test-Versionen. Für den Play Store kommt ein eigener, geheimer Schlüssel.
