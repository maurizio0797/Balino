# BALI RUN – TASKS

Regeln: immer nur ein Task. Werte aus `SPEC.md`. Vor Abschluss: `npx tsc --noEmit` und `npm run build` fehlerfrei. Dann abhaken und stoppen.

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

## [ ] Task 6 – Solarpunk-Comic-Welt & Juice
**Ziel:** Das Spiel sieht aus wie ein Superhelden-Comic in einer grünen Zukunftsstadt.
**Dateien:** `src/world.ts`, `src/rigs.ts`, `src/fx.ts`, `src/style.css`
**Anforderungen:**
- Toon-Material mit 4-Stufen-Gradient, Inverted-Hull-Outlines auf Bali, Verfolger, Hindernissen.
- Kulisse je Chunk (gepoolt): helle Türme, Glas, Hängegärten, Bäume, Ranken, Brücken.
- Blitz-Trails (Gold), Schatten-Aura des Verfolgers, Partikel-Pool.
- Speedlines am Rand ab hohem Tempo, Comic-Popups `ZAP! WHOOSH! BOOST! CRASH!`.
- FOV-Weitung im Boost.
**10-Sekunden-Test:** Standbild wirkt wie ein Comic-Panel (schwarze Konturen, grüne Türme); Boost zeigt Speedlines + Blitze; weiter flüssig.

## [ ] Task 7 – Audio, UI, Feinschliff
**Ziel:** Fertiger Prototyp mit Sound, vollständigem Comic-UI und stabiler Mobile-Performance.
**Dateien:** `src/audio.ts`, `src/ui.ts`, `src/style.css`, `src/main.ts`, `index.html`
**Anforderungen:**
- Web Audio prozedural: Swipe-Whoosh, Münz-Combo-Pitch, Sprung, Stumble, Boost-Brummen, Crash. Entsperren beim ersten Tap, Mute-Button.
- Start-Overlay (Titel, Highscore, Tap/Space), HUD (Score, Distanz, Münzen, Boost-Balken, Mute, Pause), Pause-Overlay, Game-Over (Score, „NEW BEST“, Restart).
- Auto-Pause bei `visibilitychange`.
- Performance-Check: keine Allocations im Update, Draw-Calls prüfen, DPR-Deckel.
**10-Sekunden-Test:** Kompletter Run mit Ton vom Start bis Game Over und Restart; Tab wechseln pausiert; am Handy flüssig.
