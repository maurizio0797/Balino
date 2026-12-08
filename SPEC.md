# BALI RUN – SPEC

3-Spuren-Endless-Runner, Mobile-First 9:16. Superhero-Comic + Solarpunk.

## 1 Stack
- Vite + TypeScript (`strict`) + Three.js. Keine weiteren Libs.
- `vite.config.ts`: `base: './'` (Build muss von relativem Pfad laufen).
- Scripts: `dev`, `build` (= `tsc --noEmit && vite build`), `preview`.
- Keine externen Assets (keine Bilder, Fonts, MP3). Alles prozedural.

## 2 Dateien (max. 12, flach)
| Datei | Inhalt |
|---|---|
| `index.html` | Canvas-Frame, UI-Wurzel, Viewport-Meta |
| `src/style.css` | 9:16-Frame, Touch-Lock, Comic-UI |
| `src/main.ts` | Bootstrap, Renderer, Game-Loop, State-Machine |
| `src/config.ts` | Alle Konstanten (`CFG`), Typen |
| `src/input.ts` | Swipe, Tastatur, Input-Buffer |
| `src/player.ts` | Bali-Controller (Logik, keine Meshes) |
| `src/rigs.ts` | `VisualRig`, `AssetFactory`, prozedurale Modelle, Toon-Material, Outlines |
| `src/world.ts` | Chunk-Pool, Fahrbahn, Kulisse, Muster-Spawner, Hindernisse, Münzen, Power-Up |
| `src/collision.ts` | AABB-Tests, Side-Clip vs. Frontal, Verfolger (Chase/Danger) |
| `src/fx.ts` | Kamera-Rig, Shake, Hitstop, Partikel, Trails, Speedlines, Popups |
| `src/audio.ts` | Web-Audio-Synth, Mute |
| `src/ui.ts` | Overlays, HUD, Highscore (`localStorage`, try/catch) |

Config-Dateien (`package.json`, `tsconfig.json`, `vite.config.ts`) zählen nicht mit.

## 3 Koordinaten
- Spieler steht bei `z = 0`. Welt bewegt sich Richtung `+z` (zur Kamera). Voraus = `-z`.
- `x = lane * LANE_W`, lane ∈ {-1, 0, +1}. Boden `y = 0`.
- Einheit: Meter. Zeit: Sekunden.

## 4 Konstanten (`CFG`)
| Name | Wert | Bedeutung |
|---|---|---|
| `LANE_W` | 2.2 | Spurbreite |
| `ROAD_W` | 7.4 | Fahrbahnbreite inkl. Rand |
| `CHUNK_LEN` | 30 | Länge eines Track-Chunks |
| `CHUNK_COUNT` | 7 | gepoolte Chunks (Sicht 180 m + 1 hinter Kamera) |
| `BASE_SPEED` | 13 | Starttempo m/s |
| `MAX_SPEED` | 30 | Deckel m/s |
| `SPEED_DIST` | 6000 | Distanz bis Max-Speed |
| `SPEED_K` | 350 | Log-Krümmung |
| `LANE_TIME` | 0.11 | Dauer Spurwechsel |
| `JUMP_H` | 2.1 | Sprunghöhe |
| `GRAVITY` | 42 | m/s² |
| `JUMP_V` | 13.28 | = √(2·GRAVITY·JUMP_H) |
| `FASTFALL_V` | -24 | Sofort-Fallgeschwindigkeit |
| `FASTFALL_G` | 3.0 | Gravitationsfaktor im Fast-Fall |
| `ROLL_TIME` | 0.65 | Dauer Rolle |
| `SWIPE_PX` | 30 | Swipe-Schwelle (touchmove) |
| `SWIPE_REARM_PX` | 22 | Gegenbewegung für neue Aktion im selben Touch |
| `BUFFER_T` | 0.18 | Input-Buffer |
| `PLAYER_BOX` | 0.70 × 0.90 × 0.90 | Hitbox B×H×T (Modell ≈ 0.9 × 1.1 × 1.2) |
| `PLAYER_ROLL_H` | 0.45 | Hitbox-Höhe in Rolle |
| `BARRIER` | sichtbar 2.0 × 0.80 × 0.40, Hitbox 1.7 × 0.65 × 0.30 | Springen |
| `GATE` | sichtbare Unterkante 0.70, Hitbox y ≥ 0.75, B 1.7, T 0.30, Höhe bis 3.0 | Rollen |
| `TRAIN` | sichtbar 2.0 × 3.0 × 12, Hitbox 1.75 × 3.0 × 11.6 | Spur zu |
| `TRAIN_ONCOMING_V` | 6 | Zusatztempo entgegenkommend |
| `SAFE_START_T` | 2.75 | hindernisfrei |
| `DANGER_T` | 6.0 | Danger-State |
| `HITSTOP_T` | 0.05 | Micro-Freeze |
| `SHAKE_STUMBLE / SHAKE_CRASH` | 0.25 / 0.6 | Amplitude m, klingt in 0.35 s ab |
| `BOOST_T` | 5.0 | Boost-Dauer |
| `BOOST_MULT` | 1.6 | Tempofaktor |
| `COIN_GAP` | 1.6 | Abstand Münzen in Linie |
| `COIN_R` | 0.9 | Einsammel-Radius (großzügig) |
| `CAM_POS` | (0, 3.4, 6.5) | Basis |
| `CAM_LOOK` | (0, 1.2, -8) | Blickziel |
| `CAM_X_FOLLOW` | 0.65 | Anteil Spieler-x |
| `CAM_Y_FOLLOW` | 0.25 | Anteil Sprunghöhe |
| `CAM_DAMP` | 10 | λ für `1 - exp(-λ·dt)` |
| `FOV_BASE / FOV_MAX / FOV_BOOST` | 62 / 72 / +8 | Grad |
| `DT_MAX` | 0.05 | Delta-Clamp |
| `DPR_MAX` | 2 | Pixel-Ratio-Deckel |
| `FOG` | near 40, far 170 | Himmelsfarbe |

Tempo: `speed = BASE + (MAX-BASE) · min(1, ln(1+d/K) / ln(1+SPEED_DIST/K))`.
Score: `floor(distanz) + münzen·10`.

### Farben
| Name | Hex |
|---|---|
| Himmel oben / Horizont | `#5ec8f2` / `#eaf7ff` |
| Asphalt | `#4a4f5a` |
| Spurlinie blau / orange (Emissive) | `#37d7ff` / `#ff9a2e` |
| Leitplanke | `#c9d2da` |
| Turm hell / Glas | `#f2ead8` / `#7fd4e8` |
| Grün | `#3fa34d`, `#2c7a3a` |
| Bali Fell / Anzug / Gold / Cape | `#c98a4b` / `#d7261e` / `#ffc93c` / `#e2331f` |
| Bösewicht / Augen | `#15161a` / `#ff2a2a` |
| Outline | `#0b0b10` |
| Desktop-Hintergrund | `#14121f` (dunkel, Comic-Raster-Punkte per CSS) |

## 5 Viewport & Touch-Lock
- `#frame`: 9:16, `height: min(100dvh, 100vw·16/9)`, zentriert. Auf Hochkant-Handy randlos.
- `html, body, #frame, canvas`: `touch-action:none; overscroll-behavior:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; overflow:hidden; position:fixed` (body).
- Viewport-Meta: `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no`.
- `touchstart/touchmove/gesturestart/wheel(ctrl)/dblclick`: `preventDefault()` mit `{passive:false}`.
- Renderer-Größe aus `#frame` (ResizeObserver). `antialias: true`, `powerPreference: 'high-performance'`.

## 6 State-Machine
```
MENU --start--> PLAYING <--pause/resume--> PAUSED
PLAYING --caught--> GAME_OVER --restart(R/Tap)--> PLAYING
visibilitychange(hidden) im PLAYING -> PAUSED
```
- Update läuft nur in `PLAYING` (Hitstop: dt = 0 für `HITSTOP_T`). Rendern immer.
- Restart ohne Reload: alle Pools zurücksetzen, nichts neu erzeugen.

## 7 Steuerung
- Aktionen: `left | right | up | down`.
- Touch: Auslösung in `touchmove`, sobald |Δ| ≥ `SWIPE_PX`; dominante Achse zählt. Danach gesperrt, bis Finger hoch oder Gegenbewegung ≥ `SWIPE_REARM_PX` (dann neuer Ursprung).
- Tastatur: Pfeile + WASD, Space = up, `P`/`Esc` = Pause, `R` = Restart (nur GAME_OVER). `repeat` ignorieren.
- Buffer: eine gepufferte Aktion mit Zeitstempel; Controller fragt jedes Frame `consume(can)`; verfällt nach `BUFFER_T`.
- up: nur am Boden. down am Boden: Rolle. down in der Luft: Fast-Fall, bei Landung direkt Rolle.
- left/right: während Spurwechsel gepuffert; Ziel außerhalb -1..1 = ignorieren (kleines Wackeln).
- Sprung bricht Rolle ab. Spurwechsel in Luft und Rolle erlaubt.

## 8 Kollision
- AABB vs. AABB, pro Frame nur Hindernisse mit |z| < 8.
- **Side-Clip:** Spieler ist im Spurwechsel UND Hindernis liegt auf der Zielspur UND im Vorframe gab es keine x-Überlappung mit diesem Hindernis → Stumble: zurück auf Ausgangsspur (weich, `LANE_TIME`·1.5), Hitstop, Shake, Popup `CRASH!`, Danger-State 6 s.
- **Frontal:** jede andere Überlappung → Game Over.
- Zweiter Side-Clip im Danger-State → Game Over.
- Boost: unverwundbar; berührte Hindernisse werden weggesprengt (zurück in Pool, Partikel, `ZAP!`).
- Nach Stumble 0.4 s keine weitere Kollision (Schonzeit).

## 9 Verfolger
- Abstand `gap` hinter Bali: Start 2.2 m (sichtbar), fällt in 2.5 s auf 9 m (aus dem Bild).
- Danger: `gap` → 1.8 m in 0.25 s, bleibt 6 s, dann zurück auf 9 m.
- Game Over: `gap` → 0.6, Fang-Pose.

## 10 Welt & Spawner
- Chunks: 7 gepoolt, Recycling wenn `z > CHUNK_LEN + 8`. Kulisse hängt am Chunk.
- Muster = Liste von Reihen `{dz, cells:[L,M,R]}`; Zelle: `.` frei, `B` Barriere, `G` Tor, `T` Zug steht, `O` Zug kommt entgegen. Optional Münzpfad.
- 8–10 Muster: Einzel-B, Einzel-G, B+G-Folge, Zug-Gasse, Doppelzug mit Lücke, Slalom, Zug + B auf freier Spur, Tor-Reihe mit Lücke, Gegenzug, Münzbogen über B.

### Solvability (hart)
1. Jede Reihe hat ≥ 1 Zelle ≠ `T`/`O`.
2. Für jede Reihe gibt es eine passierbare Spur, die von einer passierbaren Spur der Vorreihe mit ≤ 1 Spurwechsel erreichbar ist (bei 2 Wechseln: Abstand ≥ doppelt).
3. Reihenabstand ≥ `max(9, speed·0.55)`. Musterabstand ≥ `max(14, speed·0.9)`.
4. Nach `B` auf gleicher Spur frühestens nach `speed·0.75` das nächste `B`/`G` (keine Lande-Falle).
5. Züge belegen ihre Länge; Regel 2 gilt über die ganze Zuglänge. Bei `O` zählt die Länge + Weg des Zugs.
6. `validatePattern()` prüft alle Muster beim Start (nur `import.meta.env.DEV`: Fehler werfen).
- Abstände werden beim Spawnen mit aktuellem Tempo skaliert.
- Münzlinien: Gerade, Sprungbogen (folgt Sprungparabel über `B`), Diagonale zum freien Weg. Nie durch Hitboxen.
- Power-Up: frühestens alle 350 m, auf sicherer Spur.

## 11 Modul-Schnittstellen
```ts
// config.ts
export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export type Action = 'left' | 'right' | 'up' | 'down';
export type RigState = 'run' | 'jump' | 'roll' | 'stumble' | 'boost';
export const CFG: {...};

// input.ts
export function initInput(el: HTMLElement, onMeta: (k: 'pause'|'restart'|'start') => void): void;
export function consume(can: (a: Action) => boolean): Action | null;
export function clearInput(): void;

// rigs.ts
export interface VisualRig { root: THREE.Object3D; update(dt: number, state: RigState, speed01: number): void; }
export interface AssetFactory { bali(): VisualRig; chaser(): VisualRig; barrier(): THREE.Object3D; gate(): THREE.Object3D; train(): THREE.Object3D; coin(): THREE.Object3D; powerup(): THREE.Object3D; }
export const proceduralFactory: AssetFactory; // später: glbFactory mit gleichem Interface

// player.ts
export interface Player { lane: number; x: number; y: number; state: RigState; switching: boolean; fromLane: number; bank: number; box: THREE.Box3; }
export function createPlayer(rig: VisualRig): Player;
export function updatePlayer(p: Player, dt: number): void;
export function resetPlayer(p: Player): void;

// world.ts
export function initWorld(scene: THREE.Scene, f: AssetFactory): void;
export function updateWorld(dt: number, speed: number, dist: number): void;
export function resetWorld(): void;
export const obstacles: Obstacle[]; // aktive, gepoolt

// collision.ts
export type Hit = 'none' | 'stumble' | 'crash' | 'smash';
export function checkCollision(p: Player, boosting: boolean, danger: boolean): Hit;
export function updateChaser(dt: number, p: Player): void;

// fx.ts
export function initCamera(aspect: number): THREE.PerspectiveCamera;
export function updateCamera(dt: number, targetX: number, jumpY: number, speed01: number, boost: boolean): void;
export function shake(amp: number): void;
export function popup(text: string): void;

// audio.ts
export function unlockAudio(): void; export function sfx(name: 'swipe'|'coin'|'jump'|'stumble'|'boost'|'crash', combo?: number): void; export function setMute(m: boolean): void;

// ui.ts
export function initUI(root: HTMLElement): void; export function showState(s: GameState): void; export function setHud(score: number, dist: number, coins: number, boost01: number): void;
```

## 12 Performance-Regeln
- Object-Pooling: Chunks, Hindernisse, Münzen, Partikel. Alles beim Start anlegen.
- Null Allocations in `update()`: nur Modul-Scratch-Objekte (`const _v = new THREE.Vector3()`).
- Geteilte Geometrien und Materialien. Outlines (Inverted Hull, `BackSide`, skaliert ~1.04) nur für Bali, Verfolger, Hindernisse.
- Toon: `MeshToonMaterial` + 4-Stufen-`DataTexture` (`NearestFilter`). Ein Richtungslicht + Hemisphere, keine Schatten-Maps (Blob-Schatten als Kreis).
- `dt = min(dt, DT_MAX)`, `setPixelRatio(min(dpr, DPR_MAX))`.
- Audio erst nach erstem Tap/Tastendruck starten. `localStorage` immer in try/catch.
