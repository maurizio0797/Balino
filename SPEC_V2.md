# BALI RUN – SPEC V2

Ergänzt `SPEC.md` (gilt weiter für Tasks 1–5). Bei Widerspruch gewinnt V2.
Ersetzt die alten Tasks 6 und 7 durch Tasks 6–11 (`TASKS.md`).

## 1 Dateien (max. 16, flach)
Neu gegenüber `SPEC.md` §2:
| Datei | Inhalt |
|---|---|
| `src/save.ts` | `SaveSystem`: Schema v2, Laden, Migration, Reparatur, Schreiben |
| `src/economy.ts` | Kataloge (Upgrades, Anzüge, Gadgets), Preise, Käufe, Run-Auszahlung, Effektwerte |
| `src/missions.ts` | Missions-Pool, Sets, Fortschritt, Belohnung, Multiplikator |
| `src/audio.ts` | Web-Audio-Synth (Task 11) |
| `src/*.test.ts` | Tests der Logik-Schicht (zählen nicht mit) |

Regel: `save.ts`, `economy.ts`, `missions.ts` importieren **kein** Three.js und kein DOM außer `localStorage`. Sie sind in Node testbar.

## 2 SaveSystem
- Key: `bali_run_save_v2`. Alter Key aus Task 5: `bali-run-best` (nur Zahl).
- Speicher-Zugriff über ein kleines Interface (`getItem/setItem/removeItem`), damit Tests einen Fake nutzen. Fehlt `localStorage` oder wirft es: Speicher im RAM, Spiel läuft weiter.

```ts
type UpgradeId = 'boost' | 'magnet' | 'shield' | 'double';
type SuitId    = 'classic' | 'solar' | 'shadow' | 'nova';
type GadgetId  = 'emergencyShield' | 'headstart';

interface SaveV2 {
  v: 2;
  best: number;                         // Highscore
  blitz: number;                        // Konto Energie-Blitze
  upgrades: Record<UpgradeId, number>;  // Level 1..5
  suits: { owned: SuitId[]; active: SuitId };
  gadgets: Record<GadgetId, number>;    // Bestand 0..99
  missions: {
    setIndex: number;                   // 0, 1, 2 ...
    slots: { id: string; progress: number; done: boolean }[]; // immer 3
    multiplier: number;                 // 1..10
  };
  settings: { mute: boolean };
  stats: { runs: number; totalDist: number; totalBlitz: number };
}
```

### Laden (in dieser Reihenfolge)
1. `bali_run_save_v2` lesen und parsen. Gültig → **reparieren** (Schritt 4) und nutzen.
2. Kein v2 vorhanden → Standard-Save. Liegt `bali-run-best` als Zahl ≥ 0 vor: nach `best` übernehmen. Danach v2 schreiben, alten Key löschen.
3. v2 defekt (kein JSON, kein Objekt, falsches `v`) → Rohtext unter `bali_run_save_v2_corrupt` sichern, dann wie Schritt 2.
4. Reparatur Feld für Feld, nie werfen: Zahlen endlich, ganzzahlig, in Grenzen (`blitz ≥ 0`, Level 1..5, Bestand 0..99, Multiplikator 1..10). `owned` enthält immer `classic`, nur bekannte IDs, keine Doppelten. `active` muss in `owned` sein, sonst `classic`. `slots` ungültig → Set zu `setIndex` neu erzeugen.

### Schreiben
- `save()` nach jeder Änderung (Kauf, Run-Ende, Mission fertig, Mute). Nie im Frame-Update.
- Standard-Save: `best 0`, `blitz 0`, alle Upgrades Level 1, nur `classic`, Gadgets 0, Set 0, Multiplikator 1, `mute false`.

## 3 Economy
- 1 eingesammelte Münze = 1 Energie-Blitz (im 2x-Power-Up: 2).
- Ziel: 60–90 s Run ≈ 80–150 Blitze. Feinjustierung der Münzdichte in Task 11 (`CFG.COIN_*`).
- Auszahlung am Run-Ende: `payout = ceil(runBlitz × suitBonus)`, `suitBonus = 1.2` mit Solar Leaf, sonst `1.0`. Missions-Belohnungen werden sofort gutgeschrieben, nicht hier.
- Score: `floor((distanz + münzen·10) × mult) + smashBonus`. `mult = missions.multiplier + (nova ? 1 : 0)`.

### 3.1 Power-Up-Upgrades (Level 1–5)
Kosten für alle vier gleich: 1→2 `100`, 2→3 `220`, 3→4 `400`, 4→5 `650` (Summe 1370).

| ID | Name | Lvl 1 | 2 | 3 | 4 | 5 | Zusatz |
|---|---|---|---|---|---|---|---|
| `boost` | Hyper-Speed-Boost | 5 s | 6 | 7 | 8 | 9 | `+25 × Level` Score pro gesprengtem Hindernis |
| `magnet` | Blitz-Magnet | 6 s | 7.5 | 9 | 10.5 | 12 | zieht Münzen aller 3 Spuren an |
| `shield` | Energie-Schild | 8 s | 10 | 11.5 | 13 | 15 | fängt 1 Crash/Stumble, danach 1.2 s unverwundbar |
| `double` | 2x-Blitze | 6 s | 7.5 | 9 | 10.5 | 12 | Münzen zählen doppelt |

### 3.2 Anzüge
| ID | Name | Preis | Haupt / Akzent | Trail | Vorteil |
|---|---|---|---|---|---|
| `classic` | British Speedster | frei | `#22324F` / `#23794B` | Gold | keiner |
| `solar` | Solar Leaf Suit | 450 | `#10B981` / `#FACC15` | Grün-Gold, Blatt-Emblem | `payout × 1.2` |
| `shadow` | Shadow Volt Suit | 900 | `#1E293B` / `#06B6D4` | Cyan-Plasma | Danger-Timer `6.0 → 4.0 s`, `LANE_TIME × 0.85` |
| `nova` | Hyper Nova Suit | 1600 | `#F8FAFC` / `#F59E0B` | Gold-Aura | Power-Up-Abstand `÷ 1.25`, `mult + 1` |

Effekte als eine Funktion: `suitEffects(id) → { payoutMult, dangerT, laneTimeMult, powerupSpawnMult, multBonus }`.

### 3.3 Gadgets (Verbrauch)
| ID | Name | Preis | Max | Wirkung |
|---|---|---|---|---|
| `emergencyShield` | Notfall-Schild | 80 | 99 | Doppel-Tap / `E` / `Shift`: 10 s blaue Kuppel, fängt 1 Crash |
| `headstart` | Turbo-Headstart | 120 | 99 | in den ersten 3.5 s: Button / `Q`: 350 m unverwundbar nach vorn |

### 3.4 Kauf-API (`economy.ts`)
Alle Käufe geben `{ ok: true } | { ok: false; reason: 'funds' | 'max' | 'owned' | 'locked' }` zurück und ändern den Save nur bei `ok`.
`upgradeCost(level)`, `buyUpgrade(id)`, `buySuit(id)`, `equipSuit(id)`, `buyGadget(id)`, `useGadget(id)`, `upgradeValue(id, level)`, `creditRun(runBlitz, score, dist)`.

## 4 Missionen
- Immer 3 aktive Slots. Fertig → sofort `+50` Blitze, Toast. Alle 3 fertig → `multiplier + 1` (max 10), `setIndex + 1`, neues Set.
- Bei Multiplikator 10 laufen Sets weiter (nur noch Blitz-Belohnung).
- Set `n` nimmt aus dem Pool die Einträge `3n, 3n+1, 3n+2` (modulo 9). Ziel = `round(basis × (1 + 0.25 × floor(n / 3)))`.
- `run` = muss in einem Run geschafft werden, Fortschritt fällt am Run-Ende auf 0. `total` = sammelt sich über Runs.

| # | ID | Text | Basis | Art | Ereignis |
|---|---|---|---|---|---|
| 0 | `collect` | Sammle {n} Blitze | 120 | total | `coin` |
| 1 | `dodge` | Weiche {n} Hindernissen aus | 20 | total | `dodge` |
| 2 | `powerups` | Nutze {n} Power-Ups | 2 | total | `powerup` |
| 3 | `danger` | Überlebe {n}x den Danger-State | 1 | total | `dangerSurvived` |
| 4 | `jumps` | Springe {n}x über Barrieren | 15 | total | `barrierJump` |
| 5 | `distance` | Laufe {n} m in einem Run | 500 | run | `distance` |
| 6 | `rolls` | Rolle {n}x unter Toren durch | 10 | total | `gateRoll` |
| 7 | `smash` | Sprenge {n} Hindernisse im Boost | 5 | total | `smash` |
| 8 | `score` | Erreiche {n} Punkte in einem Run | 1500 | run | `score` |

API (`missions.ts`): `missionEvent(type, amount = 1) → CompletedMission[]`, `missionsEndRun()`, `activeMissions() → { id, text, progress, target, done }[]`.
`distance` und `score` setzen den Fortschritt auf den Höchstwert (`max`), alle anderen addieren.

## 5 Charakter-Rigs
Interface bleibt die Naht für spätere `.glb`-Modelle:
```ts
type RigState = 'idle' | 'ready' | 'run' | 'jump' | 'roll' | 'stumble' | 'boost' | 'caught'   // Bali
              | 'lurk' | 'chase' | 'catch';                                          // Bösewicht
interface VisualRig {
  root: THREE.Object3D;
  update(dt: number, state: RigState, speedRatio: number): void;
  setSuit(suitId: SuitId): void;   // Bösewicht: leer
}
```

### Bali – Teile
Aufrecht laufender Zwergpudel in rot-goldener Rüstung (zwei Beine, zwei Arme). Nur Optik; Hitbox und Steuerung bleiben in `player.ts`.

| Teil | Aufbau |
|---|---|
| Kopf | Schädel + krauses Pudelhaar (dunkler Kern, darauf Büschel aus je vier gekräuselten Strähnen mit Verlauf vom Ansatz zur Spitze) in Apricot-/Karamell-/Goldtönen, Schopf als eigene Gruppe, Stirn frei |
| Gesicht | kurzes Fell aus vielen einzelnen Büscheln (dunkler Ansatz, helle Spitze, von der Nase weg gekämmt), Schnauze aus Nasenrücken, zwei Polstern und Kinn, Nase aus Leder mit Noppen, Flügeln, Nasenlöchern und Rinne, Mundlinie als Lächeln, Schnurrhaare, große Augen mit Iris-Textur und zwei Glanzpunkten, Lider zum Blinzeln |
| Ohren | 2 lockige Hängeohren in je drei Gliedern (Ansatz, Mitte, Spitze) mit langen Korkenzieher-Strähnen; Ansatz mit Feder-Dämpfer (`k ≈ 90`, `d ≈ 9`), Mitte und Spitze weicher -> schwingen nach |
| Körper | Becken + Brustkorb (drehen gegeneinander), Brust-Emblem Pfote + Blitz |
| Arme | Schulter → Ellenbogen, Schulterschützer, Unterarmschiene, Fell-Pfote mit vier Zehen und Ballen |
| Beine | Hüfte → Knie → Knöchel, Winkel aus 2-Gelenk-IK (Fußziel am Boden), rot-goldene Stiefel, Fell-Bündchen |
| Schwanz | Stiel + Locken-Pompon, nach hinten geneigt, gleicher Feder-Dämpfer |
| Rüstung | gefaste Platten mit Goldrand und Nieten, Gürtel mit Gliedern und Schnalle |
| Trails | gepoolte Blitz-Streifen an Stiefeln und Körper, Farbe vom Anzug |

`setSuit` tauscht nur Farben geteilter Materialien (Haupt, Akzent, Emblem, Trail). Keine neuen Meshes.

Detailstufen: Locken liegen je Knochen in einem `THREE.LOD`. Unter 5 m Kamera-Abstand (Menü, Shop) volle Stufe, darüber (Lauf) sparsame Stufe. Ganze Figur: rund 392.000 bzw. 205.000 Dreiecke.

### Bali – Zustände
| State | Bewegung |
|---|---|
| `idle` | Atmen, Gewicht verlagern, Blinzeln, alle ~5 s Kopf neigen |
| `ready` | Heldenpose im Menü: breiter Stand, Pfoten in den Hüften |
| `run` | Zweibein-Lauf: Aufsetzen → Abfedern → Abstoßen → Flugphase; Arme gegengleich; Frequenz und Schrittlänge `∝ speedRatio`; Antritt über ~0,5 s |
| `jump` | Steigen: Knie hoch, Gegenarm vor; Fallen: Beine strecken, Arme stabilisieren; Landung federt ab |
| `roll` | Knie an die Brust, schnelle Vorwärtsrolle, Funken |
| `stumble` | Oberkörper zurück, Arme rudern, Kopfschütteln, Trails flackern |
| `boost` | Sprint mit starker Vorneigung, Blitz-Kegel, Aura, starke Trails |
| `caught` | Schreck-Pose, Pfoten hoch |

### Bösewicht
- Kantiger Helm mit spitzen Masken-Kanten, Augen `#FF1E2D` (emissive), Rüstung `#15171C` in Segmenten, Kanten-Highlights `#3A3F4B`, breite Schulterpanzer, 4-Segment-Umhang mit Zacken.
- Gepoolte Rauch-Partikel (dunkel, halbtransparent).
- States: `lurk` (Menü, geduckt, langsames Wiegen), `chase` (Sprint), `catch` (Griff nach vorn).

## 6 Welt
### 6.1 Toon & Outlines
- Eine geteilte Gradient-Map: `DataTexture` 4×1, `NearestFilter`, Stufen `0.35 / 0.6 / 0.85 / 1.0`.
- Outline: Inverted Hull, `BackSide`, `#111111`, Skalierung ~1.04. Nur Bali, Bösewicht, Hindernisse, Power-Ups, Rampen. Kulisse ohne Outline.

### 6.2 Horizont-Krümmung (nur Optik)
- Ein geteiltes Uniform-Objekt `CURVE = { uBend: { value: Vector2 } }`.
- `applyCurve(material)` hängt per `onBeforeCompile` hinter `#include <project_vertex>`:
```glsl
float cz = min(0.0, mvPosition.z);
mvPosition.y -= uBend.y * cz * cz;
mvPosition.x += uBend.x * cz * cz;
gl_Position = projectionMatrix * mvPosition;
```
- `uBend.y = 0.0009` fest. `uBend.x` wechselt alle 25–35 s zwischen `-0.0006`, `0`, `+0.0006`, Übergang 4 s weich.
- Gilt für Welt, Hindernisse, Deko, Münzen, Charaktere. Betroffene Meshes: `frustumCulled = false` oder vergrößerte Bounding-Sphere.
- Logik, Hitboxen, Kollision bleiben gerade. Kein Code außerhalb des Shaders kennt die Krümmung.

### 6.3 Zonen (Wechsel alle 450 m, Reihenfolge 1 → 2 → 3 → 1)
Übergang über 40 m: Himmel, Fog, Lichtfarbe linear mischen. Beim Wechsel Comic-Banner mit Zonen-Name.
| Zone | Himmel oben / Horizont | Fog | Gebäude | Akzente | Deko |
|---|---|---|---|---|---|
| 1 Sunspire Boulevard | `#5EC8F2` / `#EAF7FF` | `#EAF7FF` | `#F4EFE6`, `#D9C5A0` | Leitstreifen `#38BDF8`, `#FB923C` | Hängegärten, Bäume mit Stufen-Kronen |
| 2 Canopy Overpass | `#4FB8D9` / `#D8F5E4` | `#D8F5E4` | `#E8F1EC`, Glas `#7FD4E8` | Grün `#22C55E`, `#15803D` | Glas-Skybridges, Lianen, Solar-Bögen, Reklame, Drohnen |
| 3 Bio-Neon Core | `#3B2F6B` / `#FDBA74` | `#F0A878` | `#C9B8E8`, `#5B4B8A` | Neon `#22D3EE`, `#F472B6` | Kuppeln, Energietürme mit Licht-Fällen, Hochbahnen |

### 6.4 Hindernisse
- Hover-Zug: Scheinwerfer (emissive), abgesetzte Fenster, blauer Hover-Boden `#38BDF8`.
- Barriere: pulsierendes Laser-Gitter. Tor: Blatt-Cluster + gelb-schwarze Warnstreifen.
- Neue Musterzelle `R` = stehender Zug mit Rampe davor.

### 6.5 Zugdach & Rampe
| Wert | Zahl |
|---|---|
| `ROOF_H` | 3.0 (= Zughöhe) |
| `RAMP_LEN` | 6.0 m, linear von 0 auf `ROOF_H` |
| `STEP_MAX` | 0.45 m (höhere Kante von vorn = Crash) |

- `getGroundHeight(lane, z) → number`: 0 auf der Straße, Rampen-Höhe linear, `ROOF_H` auf Zugdächern (stehende Züge und `R`).
- Spieler: Boden = `getGroundHeight(lane, 0)`. Steigt der Boden, folgt `y` sofort. Fällt er weg, fällt Bali mit normaler Schwerkraft (kein Stumble). Sprung startet von der aktuellen Bodenhöhe.
- Spurwechsel auf dem Dach: Zielspur höher als `y + STEP_MAX` → Side-Clip wie bisher. Zielspur tiefer → Bali fällt.
- Frontal in einen Zug ohne Rampe: Crash wie bisher. Entgegenkommende Züge (`O`) sind nie begehbar.
- Solvability: `R` und Dächer zählen als passierbar. Regel 2 gilt auch für den Weg vom Dach herunter (Zugende ist immer frei für `speed·0.75`). Auf Dächern keine `B`/`G`. Münzen dürfen auf Rampe und Dach liegen.

### 6.6 VFX
- Popups gepoolt: `ZAP! WHOOSH! BOOST! SHIELD! CRASH!`.
- Speedlines am Rand: Stärke `= clamp((speed01 − 0.5) × 2, 0, 1)`, im Boost immer 1.

## 7 Power-Ups & Gadgets im Run
- Vier Pickup-Typen, gleiche Spawn-Regel wie bisher (frühestens alle 350 m, Nova: 280 m), Typ zufällig gleichverteilt.
- Timer je Typ unabhängig; erneutes Einsammeln setzt den Timer neu.
- Magnet: Münzen mit `|z| < 14` bewegen sich mit `lerp` zu Bali, Einsammeln beim Radius `COIN_R`.
- Schild (Power-Up und Notfall-Schild): nächster Crash oder Stumble wird geschluckt → Schockwelle, Hindernis weg, `SHIELD!`, 1.2 s unverwundbar, Schild endet.
- Doppel-Tap: zwei Taps (je < 180 ms, Bewegung < 12 px) im Abstand < 280 ms. Ein Swipe ist nie ein Tap.
- Headstart: 350 m mit 70 m/s (5 s), unverwundbar, Hindernisse im Weg werden entfernt; danach 40 m hindernisfrei und 1.5 s unverwundbar.

## 8 Kamera-States
| State | Position / Ziel | Übergang |
|---|---|---|
| `MENU` | Pos `(1.4, 0.95, -3.4)`, Blick `(0, 0.75, 0)`; Bösewicht bei `z = +4.5` im Bild | – |
| `START` | von `MENU` nach `RUN` | 0.65 s, Cubic-Ease-In-Out |
| `RUN` | `CAM_POS` / `CAM_LOOK` wie `SPEC.md` | Damping wie bisher |
| `SHOP` | Orbit um Bali: Radius 2.6, Höhe 0.9, Yaw per Drag (`0.008 rad/px`), Nachlauf gedämpft | 0.4 s |
| `GAME_OVER` | `RUN`, 15 % näher | 0.5 s |

`GameState` wird erweitert: `'MENU' | 'SHOP' | 'MISSIONS' | 'STARTING' | 'PLAYING' | 'PAUSED' | 'GAME_OVER'`.

## 9 UI
- Stil: Rahmen `3px solid #111`, Schatten `4px 4px 0 #111`, Panels um `-2°` geschert, System-Font fett (kein externer Font).
- Menü: Top-Bar (Blitze, `x1..x10`, Highscore, Mute), `SPIELEN`, `SHOP`, `MISSIONEN`.
- Shop: 3 Tabs (Upgrades mit 5-Stufen-Balken, Anzüge mit Live-Vorschau, Gadgets mit Bestand).
- HUD: Score + Multiplikator, Distanz, Blitze, Timer-Balken je aktivem Power-Up, Notfall-Schild-Button mit Bestand, Headstart-Button (erste 3.5 s), Pause, Mute.
- Game Over: Score, Distanz, Blitze inkl. Anzug-Bonus, `NEW BEST`, Missions-Stand, Neustart (`R`/Tap), Shop.

## 10 Audio (Task 11)
Web Audio, keine Dateien. Entsperren beim ersten Tap. Mute liegt im Save.
`swipe, jump, slide, coin(combo), stumble, shieldBreak, magnet, boostHum(start/stop), crash, buy, mission`.

## 11 Performance (in jedem Task prüfen)
- Pools für Chunks, Hindernisse, Deko, Münzen, Power-Ups, Partikel, Popups, Trails.
- Keine Allocations in `update()`.
- `dt = min(dt, 0.05)`, DPR ≤ 2, Auto-Pause bei `visibilitychange`.
- Ziel: 60 FPS auf Mittelklasse-Handy, Draw-Calls < 150.
