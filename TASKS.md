# BALI RUN – TASKS

Regeln: immer nur ein Task. Werte aus `SPEC.md` (Tasks 1–5) und `SPEC_V2.md` (Tasks 6–11). Vor Abschluss: `npx tsc --noEmit` und `npm run build` fehlerfrei. Dann abhaken und stoppen.

## [x] Task 1 – Setup, Viewport, Kamera, Fahrbahn
**Ziel:** Lauffähiges Projekt mit 9:16-Frame, Touch-Lock und endlos scrollender 3-Spur-Fahrbahn unter dynamischer Kamera.
**Dateien:** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/style.css`, `src/main.ts`, `src/config.ts`, `src/world.ts`, `src/fx.ts`
**Anforderungen:**
- Vite + TS strict + Three.js, `base: './'`, Scripts laut SPEC §1.
- `config.ts`: komplette `CFG`-Tabelle und Typen aus SPEC §4/§11.
- 9:16-Frame zentriert vor dunklem Comic-Hintergrund; Touch-Lock komplett laut SPEC §5.
- Renderer: DPR-Deckel, ResizeObserver, Himmel-Verlauf, Fog, Hemisphere + Richtungslicht.
- `world.ts`: 7 gepoolte Chunks (Asphalt, 2 leuchtende Spurlinien blau, Randlinien orange, Leitplanken), Recycling ohne Lücke, `initWorld/updateWorld/resetWorld`. Keine Allocations im Update.
- `fx.ts`: `initCamera`, `updateCamera` (X-Follow 65 %, Y-Follow 25 %, Damping framerate-unabhängig, FOV nach Tempo), `shake`.
- `main.ts`: Loop mit dt-Clamp, Welt läuft mit `BASE_SPEED`. TEMP-Demo (klar markiert, fliegt in Task 2 raus): Kamera-Ziel pendelt langsam zwischen den Spuren.
**10-Sekunden-Test:** Seite öffnen → 9:16-Bild mittig, Fahrbahn läuft endlos ohne Lücken oder Ruckeln, Kamera schwenkt weich; am Handy lässt sich nichts scrollen oder zoomen.

## [x] Task 2 – Bali-Controller & Steuerung
**Ziel:** Bali läuft, wechselt Spur, springt, rollt und fällt schnell – sofort und gepuffert.
**Dateien:** `src/input.ts`, `src/player.ts`, `src/rigs.ts`, `src/main.ts`
**Anforderungen:**
- `input.ts` laut SPEC §7: Swipe in `touchmove` ab 30 px, eine Aktion pro Swipe, Re-Arm bei Umkehr; Pfeile/WASD/Space; Buffer 180 ms mit `consume(can)`.
- `player.ts`: Spurwechsel 0.11 s (ease-out), Sprung, Rolle 0.65 s, Fast-Fall → Rolle, Hitbox-Update (`PLAYER_BOX`, `PLAYER_ROLL_H`), `bank` für Banking.
- `rigs.ts`: `VisualRig`, `AssetFactory`, prozeduraler Bali (Pudel, Anzug, Cape) mit Zuständen `run|jump|roll|stumble|boost`, Banking, Squash & Stretch.
- TEMP-Demo aus Task 1 entfernen; Kamera folgt Bali.
**10-Sekunden-Test:** Wischen/Tasten: Bali reagiert ohne Verzögerung; Hoch + sofort Runter = schneller Fall in Rolle; zwei schnelle Links-Wischer führen sicher zwei Spuren weit.

## [x] Task 3 – Muster-Spawner & Hindernisse
**Ziel:** Kuratierte, garantiert lösbare Hindernis-Muster erscheinen gepoolt auf der Strecke.
**Dateien:** `src/world.ts`, `src/rigs.ts`, `src/config.ts`
**Anforderungen:**
- 8–10 Muster laut SPEC §10, Zellen `. B G T O`.
- `validatePattern()` mit Regeln 1–5; DEV wirft bei Fehler.
- Abstände tempo-skaliert; `SAFE_START_T` hindernisfrei.
- Pools: Barriere, Tor, Zug (stehend/entgegenkommend). `obstacles[]` mit Typ, Spur, z, Hitbox.
- Prozedurale Modelle über `AssetFactory`.
**10-Sekunden-Test:** 60 s laufen (noch ohne Kollision): alle 3 Typen kommen, nie drei Züge nebeneinander, immer ein sichtbarer Weg.

## [x] Task 4 – Kollision, Stumble, Verfolger, States
**Ziel:** Faire Treffer mit Streifschuss vs. Crash, Bösewicht und kompletter State-Machine.
**Dateien:** `src/collision.ts`, `src/rigs.ts`, `src/fx.ts`, `src/main.ts`
**Anforderungen:**
- `checkCollision` laut SPEC §8 (Side-Clip, Frontal, Schonzeit).
- Stumble: Rückfedern, Hitstop 50 ms, Shake, Danger 6 s.
- Verfolger-Rig (schwarze Rüstung, rote Augen, Umhang) + `gap`-Logik laut SPEC §9, Start-Jagd.
- States `MENU → PLAYING ⇄ PAUSED → GAME_OVER`, `R`/Tap = Restart ohne Reload (Pools reset).
**10-Sekunden-Test:** Seitlich in Zug wischen → Bali federt zurück, Bösewicht erscheint 6 s; nochmal streifen oder frontal treffen → Game Over; `R` startet sofort neu.

## [x] Task 5 – Münzen, Boost, Score, Tempo
**Ziel:** Sammeln, Power-Up und Fortschritt machen den Run belohnend.
**Dateien:** `src/world.ts`, `src/collision.ts`, `src/main.ts`, `src/ui.ts`, `src/rigs.ts`
**Anforderungen:**
- Münzlinien (Gerade, Sprungbogen, Diagonale) gepoolt, nie in Hitboxen.
- Hyper-Speed-Boost 5 s: Tempo ×1.6, unverwundbar, Hindernisse sprengen (`smash`).
- Score, Distanz, Münzen; Tempo-Kurve (log, gedeckelt).
- Highscore in `localStorage` (try/catch). Minimal-HUD als Text.
**10-Sekunden-Test:** Münzen zählen hoch, Power-Up sprengt einen Zug, Tempo steigt spürbar, Highscore bleibt nach Neuladen.

## [x] Task 6 – SaveSystem, Economy, Missionen (Logik-Schicht)
**Ziel:** Speicherstand v2, Shop-Datenmodell und Missions-Engine stehen als reine, getestete Logik.
**Dateien:** `src/save.ts`, `src/economy.ts`, `src/missions.ts`, `src/*.test.ts`, `src/ui.ts`, `src/main.ts`, `package.json`
**Anforderungen:**
- `save.ts` laut SPEC_V2 §2: Schema `SaveV2`, Key `bali_run_save_v2`, Migration von `bali-run-best`, Reparatur Feld für Feld, defekte Daten sichern und neu starten, RAM-Fallback ohne `localStorage`.
- `economy.ts` laut SPEC_V2 §3: Kataloge für 4 Upgrades, 4 Anzüge, 2 Gadgets; Kostenkurve `100/220/400/650`; Kauf-API mit `ok/reason`; `suitEffects`; `upgradeValue`; `creditRun` (Auszahlung, Highscore, Statistik).
- `missions.ts` laut SPEC_V2 §4: 9 Missionstypen, 3 Slots, Sets mit Skalierung, `+50` Blitze je Mission, Multiplikator `+1` je Set (max 10), `run`-Missionen fallen am Run-Ende auf 0.
- Kein Three.js und kein DOM in diesen drei Dateien.
- Tests (`npm test`): Migration, defekter Save, Reparatur, alle Käufe (ok / zu wenig / max / schon gekauft), Auszahlung mit Solar-Bonus, Missions-Abschluss, Set-Wechsel, Multiplikator-Deckel.
- Minimale Anbindung: Highscore in `ui.ts` läuft über den Save; am Run-Ende schreibt `creditRun` die Münzen als Blitze gut. Noch kein Shop-UI.
- Nur in DEV: `window.__bali` gibt Save, Economy und Missionen für die Konsole frei.
**10-Sekunden-Test:** Alter Highscore ist nach dem Laden noch da; ein Run mit Münzen erhöht `blitz` im Speicher (`localStorage` → `bali_run_save_v2`); `npm test` ist grün.

## [x] Task 7 – Comic-Charaktere (Bali & Bösewicht)
**Ziel:** Bali und der Bösewicht sind detaillierte, lebendige Comic-Figuren mit allen Zuständen.
**Dateien:** `src/rigs.ts`, `src/config.ts`, `src/player.ts`, `src/collision.ts`, `src/main.ts`
**Anforderungen:**
- `VisualRig` laut SPEC_V2 §5: `update(dt, state, speedRatio)`, `setSuit(suitId)`; `RigState` erweitert.
- Bali: Locken-Cluster-Kopf in 3 Fell-Tönen, Schnauze, Nase, Augen mit Glanzpunkt, Brustkrause.
- Schlappohren und Schwanz mit Feder-Dämpfer (wippen bei Galopp, Spurwechsel, Sprung).
- Anzug mit Pfoten-Blitz-Emblem, 4 angelenkte Beine, Sneaker, Fell-Bündchen.
- Cape aus ≥ 4 verketteten Segmenten: flattert mit Tempo, weht im Sprung hoch, liegt in der Rolle an.
- Zustände `idle, run, jump, roll, stumble, boost, caught` laut Tabelle.
- `setSuit` färbt Anzug, Emblem, Cape und Trails für alle 4 Anzüge; aktiver Anzug kommt aus dem Save.
- Gepoolte Blitz-Trails an Pfoten und Körper.
- Bösewicht: Helm, rote Augen, segmentierte Rüstung mit grauen Highlights, Schulterpanzer, 4-Segment-Umhang, gepoolte Rauch-Aura; Zustände `lurk, chase, catch`.
- Keine Allocations in `update()`.
**10-Sekunden-Test:** Bali hat erkennbare Locken, Ohren und Cape wippen beim Spurwechsel nach; `__bali` Anzug wechseln färbt ihn sofort um; der Bösewicht ist trotz Schwarz klar lesbar.

## [x] Task 8 – Solarpunk-Welt, Krümmung, Zonen, Zug-Rampen
**Ziel:** Die Strecke sieht aus wie ein Comic, krümmt sich am Horizont, wechselt Zonen und hat begehbare Zugdächer.
**Dateien:** `src/world.ts`, `src/rigs.ts`, `src/fx.ts`, `src/collision.ts`, `src/player.ts`, `src/config.ts`, `src/style.css`
**Anforderungen:**
- Geteilte 4-Stufen-Gradient-Map, Inverted-Hull-Outlines laut SPEC_V2 §6.1.
- `applyCurve(material)` mit geteiltem Uniform laut §6.2; Kurvenwechsel alle 25–35 s; Logik bleibt gerade.
- 3 Zonen laut §6.3 mit eigener gepoolter Deko, Übergang über 40 m, Comic-Banner beim Wechsel.
- Veredelte Hindernisse laut §6.4 (Zug, Laser-Barriere, Ranken-Tor).
- Rampen-Zug (`R`), `getGroundHeight(lane, z)`, Dach-Lauf, Dach-zu-Dach-Sprung, weiches Herunterfallen laut §6.5.
- `validatePattern()` kennt `R` und Dächer; mindestens 3 neue Muster mit Rampe.
- Leitplanken mit Pflanzenkästen, Solar-Laternen, ferne Skyline, Comic-Wolken (alles gepoolt).
- Popups `ZAP! WHOOSH! BOOST! SHIELD! CRASH!` und Speedlines laut §6.6.
**10-Sekunden-Test:** Die Straße biegt sich sichtbar und schwenkt; nach 450 m kommt ein Banner und neue Kulisse; über eine Rampe aufs Zugdach laufen, zum nächsten Dach springen, am Ende weich landen – ohne falschen Crash.

## [x] Task 9 – Power-Ups, Gadgets, Anzug-Vorteile, Missions-Tracking
**Ziel:** Alle Systeme aus Task 6 wirken im laufenden Spiel.
**Dateien:** `src/world.ts`, `src/collision.ts`, `src/player.ts`, `src/input.ts`, `src/main.ts`, `src/fx.ts`, `src/rigs.ts`, `src/ui.ts`
**Anforderungen:**
- 4 Pickups (Boost, Magnet, Schild, 2x) mit eigenen Modellen; Dauer aus `upgradeValue`; Timer unabhängig.
- Boost-Bonus `+25 × Level` je gesprengtem Hindernis.
- Magnet zieht Münzen aller Spuren an; Schild schluckt 1 Treffer mit Schockwelle + 1.2 s Schutz; 2x verdoppelt.
- Notfall-Schild: Doppel-Tap laut SPEC_V2 §7 oder `E`/`Shift`; verbraucht 1 Stück; blaue Kuppel 10 s.
- Turbo-Headstart: in den ersten 3.5 s per Button/`Q`; 350 m unverwundbar, sicherer Auslauf.
- Anzug-Vorteile aus `suitEffects` (Auszahlung, Danger-Timer, Spurwechsel, Spawnchance, Multiplikator).
- Score mit Multiplikator laut §3.
- Alle 9 Missions-Ereignisse feuern; Abschluss zeigt Toast und schreibt `+50` gut.
- Einfache Timer-Anzeige im HUD (finales HUD kommt in Task 10).
**10-Sekunden-Test:** Magnet zieht Münzen von den Nachbarspuren; ein Schild rettet einen Frontal-Crash; Doppel-Tap zündet das Notfall-Schild und der Bestand sinkt; eine Mission meldet sich als erledigt.

## [x] Task 10 – 3D-Hauptmenü, Shop-Kamera, Comic-UI
**Ziel:** Vom Start bis Game Over ein durchgehendes Comic-Erlebnis mit Shop und Missionen.
**Dateien:** `src/ui.ts`, `src/style.css`, `src/main.ts`, `src/fx.ts`, `src/input.ts`, `src/config.ts`, `index.html`
**Anforderungen:**
- Kamera-States laut SPEC_V2 §8; `GameState` erweitert.
- Menü: Bali `idle` in der Welt, Bösewicht `lurk` dahinter.
- `SPIELEN`/`Space`: 0.65 s Kamerafahrt (Cubic-Ease), Bösewicht hechtet vor, Bali sprintet los – ohne Schnitt.
- Shop: Kamera fährt heran, Bali per Drag 360° drehbar; Klick auf Anzug zeigt ihn sofort am Modell (auch ungekauft, mit „Kaufen“); Verlassen ohne Kauf stellt den aktiven Anzug wieder her.
- Shop-Tabs: Upgrades (5-Stufen-Balken, Preis), Anzüge, Gadgets (Bestand). Käufe über `economy.ts`.
- Missions-Ansicht: 3 Slots mit Fortschritt, aktueller Multiplikator.
- HUD, Pause, Game Over laut §9. Sofort-Neustart `R`/Tap, direkter Shop-Button.
- Comic-Stil laut §9, gut lesbar auf 9:16.
**10-Sekunden-Test:** Start zeigt Bali von vorn; `SPIELEN` fährt weich in den Run; im Shop Bali drehen, Anzug antippen, kaufen – er trägt ihn im nächsten Run; Game Over zeigt verdiente Blitze.

## [x] Task 11 – Audio, Balancing, Mobile-Feinschliff
**Ziel:** Fertiges Spiel mit Ton, stimmiger Economy und stabilen 60 FPS am Handy.
**Dateien:** `src/audio.ts`, `src/main.ts`, `src/ui.ts`, `src/config.ts`, `src/world.ts`
**Anforderungen:**
- Web Audio laut SPEC_V2 §10: alle Sounds prozedural, Entsperren beim ersten Tap, Mute im Save.
- Münz-Combo mit steigender Tonhöhe; Boost-Brummen startet und stoppt sauber.
- Balancing: 60–90 s Run ≈ 80–150 Blitze (Münzdichte messen und einstellen); Tempo-Kurve und Musterabstände prüfen.
- Auto-Pause bei `visibilitychange`; Audio pausiert mit.
- Performance: keine Allocations im Update, Draw-Calls < 150, DPR ≤ 2, Pools geprüft.
**10-Sekunden-Test:** Kompletter Run mit Ton; Mute bleibt nach Neuladen; Tab wechseln pausiert Spiel und Ton; ein normaler Run bringt rund 100 Blitze; am Handy flüssig.

## Visual-Upgrade (nach Task 11)
- Bali: neuer Zwergpudel-Körperbau (ruhige Fellvolumen, Hängeohren, Schnauze, Pompon-Rute), Anzug in mattem Rot mit Leder und Satin-Gold. Das Cape entfällt, Rücken trägt ein Blitz-Emblem.
- Stadt: drei Abschnitte Promenade, Stadtboulevard, Gartenquartier. Hausbaukasten (Eckhaus rund, Stadthaus, Ladenhaus, Arkadenhaus, Terrassenhaus, öffentliches Gebäude), Fenster mit Tiefe, drei Baumtypen, Bordstein, Rinne, Gehweg.
- Fahrbahn: Asphalt `#343F49`, zwei dünne Cyan-Einlagen mit Bernstein-Stücken, matte Randlinien.
- Sammelobjekt: Blitz mit Dicke statt Scheibe. Verfolger: Graphit, Rot nur an Augen und Kern.
- HUD: keine Tasten-Hinweise auf Touch-Geräten, Menü-Ton-Knopf mindestens 44 px.
