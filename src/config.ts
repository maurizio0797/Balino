// Alle Konstanten und Typen (SPEC §4 / §11)

// SPEC_V2 §8: Menü/Shop/Missionen + Startfahrt
export type GameState = 'MENU' | 'SHOP' | 'MISSIONS' | 'STARTING' | 'PLAYING' | 'PAUSED' | 'REVIVE' | 'GAME_OVER';
export type Action = 'left' | 'right' | 'up' | 'down';
// Bali: idle…caught, Bösewicht: lurk/chase/catch (SPEC_V2 §5)
export type RigState =
  | 'idle'
  | 'ready' // Menü: sprungbereit im Startblock (nur Optik)
  | 'run'
  | 'jump'
  | 'roll'
  | 'stumble'
  | 'boost'
  | 'caught'
  | 'lurk'
  | 'chase'
  | 'catch';

const GRAVITY = 42;
const JUMP_H = 2.1;

export const CFG = {
  LANE_W: 2.2,
  ROAD_W: 7.4,
  CHUNK_LEN: 30,
  CHUNK_COUNT: 7,

  BASE_SPEED: 13,
  MAX_SPEED: 30,
  SPEED_DIST: 6000,
  SPEED_K: 800, // größer = sanfterer Anstieg am Anfang (Anfänger bekommen Zeit)

  LANE_TIME: 0.11,
  JUMP_H,
  GRAVITY,
  JUMP_V: Math.sqrt(2 * GRAVITY * JUMP_H), // = 13.28
  FASTFALL_V: -24,
  FASTFALL_G: 3.0,
  ROLL_TIME: 0.65,

  SWIPE_PX: 30,
  SWIPE_REARM_PX: 22,
  BUFFER_T: 0.18,

  /** Hitbox B×H×T (Modell ≈ 0.9 × 1.1 × 1.2) */
  PLAYER_BOX: { w: 0.7, h: 0.9, d: 0.9 },
  PLAYER_ROLL_H: 0.45,

  BARRIER: {
    vis: { w: 2.0, h: 0.8, d: 0.4 },
    hit: { w: 1.7, h: 0.65, d: 0.3 },
  },
  GATE: {
    visBottom: 0.7,
    hitMinY: 0.75,
    w: 1.7,
    d: 0.3,
    top: 3.0,
  },
  TRAIN: {
    vis: { w: 2.0, h: 3.0, d: 12 },
    hit: { w: 1.75, h: 3.0, d: 11.6 },
  },
  // Späte Hindernisse (ab LATE_DIST): Sperrgitter = nur seitlich vorbei, Störfeld = langer Sprung
  PYLON: {
    vis: { w: 1.95, h: 3.0, d: 0.5 },
    hit: { w: 1.7, h: 3.0, d: 0.8 },
  },
  FIELD: {
    vis: { w: 1.95, h: 0.35, d: 4.0 },
    hit: { w: 1.7, h: 0.4, d: 3.6 },
  },
  LATE_DIST: 6000,
  LATE_RAMP: 1200, // über diese Strecke werden die späten Muster häufiger
  TRAIN_ONCOMING_V: 6,
  // Zugdach & Rampe (SPEC_V2 §6.5)
  ROOF_H: 3.0,
  RAMP_LEN: 6.0,
  STEP_MAX: 0.45,
  /** Entgegenkommender Zug faehrt erst los, wenn seine Front naeher als dies ist (m). */
  TRAIN_ONCOMING_ACT: 45,

  // Spawner (SPEC §10)
  SPAWN_AHEAD: 150, // Muster werden so weit voraus gesetzt (im Fog)
  REACT_BUFFER: 10, // Reaktionspuffer nach SAFE_START (m)
  ROW_GAP_MIN: 9,
  ROW_GAP_K: 0.55,
  PATTERN_GAP_MIN: 14,
  PATTERN_GAP_K: 0.9,
  WARMUP_DIST: 500, // bis hier sind die Lücken zwischen Mustern größer ...
  WARMUP_GAP: 1.7, // ... am Start um diesen Faktor, dann gleichmäßig weniger
  LAND_TRAP_K: 0.75, // Regel 4: nach B frühestens speed·K das nächste B/G
  // Ruhephase: nach schweren Stellen 3–5 s freie Strecke mit Blitzen
  REST_LOAD: 9, // Konto: leicht 1, mittel 1,5, schwer/spät 3
  REST_T_MAX: 5, // Sekunden bei Starttempo
  REST_T_MIN: 3, // Sekunden bei Höchsttempo
  REST_COINS: 10,

  SAFE_START_T: 2.75,
  DANGER_T: 6.0,
  HITSTOP_T: 0.05,
  SHAKE_STUMBLE: 0.25,
  SHAKE_CRASH: 0.6,
  SHAKE_DECAY_T: 0.35,
  BOOST_T: 5.0,
  BOOST_MULT: 1.6,

  COIN_GAP: 1.6,
  // Münz-Budget (Task 11): Ziel 60–90 s Run ≈ 80–150 Blitze (SPEC_V2 §3).
  // Bot-Messung (5 Runs, sammelt fast alles): ~100 nach 60 s, ~165 nach 90 s.
  COIN_PATH_P: 0.17, // Anteil der Muster mit Münzpfad (Linie/Bogen/Diagonale/Dach)
  COIN_FILL_P: 0.1, // Füller-Gerade in der Lücke vor einem Muster
  COIN_FILL_MAX: 8, // höchstens so viele Füller-Münzen
  COIN_R: 0.9,
  COIN_Y: 0.4, // Mitte einer Boden-Münze (Oberkante 0.72 < Tor-Hitbox 0.75)
  COIN_POOL: 160,
  POWERUP_EVERY: 350, // frühestens alle 350 m (SPEC §10)
  POWERUP_Y: 0.95,
  POWERUP_R: 1.1, // Einsammel-Radius Power-Up
  BOOST_IN: 0.35, // weiches Hochfahren des Tempofaktors (s)
  BOOST_OUT: 0.6, // weiches Abklingen (s)
  BOOST_GRACE_T: 1.0, // Schonzeit nach Boost-Ende (Abweichung, siehe Task-5-Bericht)
  SHAKE_SMASH: 0.12,

  // Hauptkamera: näher und etwas steiler -> Bali füllt rund ein Fünftel der Bildhöhe, Füße bei ~83 %,
  // und direkt vor ihm bleibt mehr Straße sichtbar als mit der alten, flacheren Kamera.
  CAM_POS: { x: 0, y: 2.75, z: 4.1 },
  CAM_LOOK: { x: 0, y: 0, z: -8 },
  CAM_X_FOLLOW: 0.65,
  CAM_Y_FOLLOW: 0.25,
  CAM_GROUND_FOLLOW: 0.7, // Anteil Bodenhöhe (Rampe/Zugdach), Task 8
  CAM_DAMP: 10,
  FOV_BASE: 60,
  FOV_MAX: 67,
  FOV_BOOST: 6,
  // Kamera-States (SPEC_V2 §8, Task 10)
  CAM_MENU_POS: { x: 1.2, y: 0.5, z: -3.35 }, // tiefe Hero-Perspektive
  CAM_MENU_LOOK: { x: -0.42, y: 0.62, z: 0.5 },
  CAM_MENU_FOV: 50,
  MENU_YAW: 0.1, // Bali steht 3/4 schräg zur Kamera
  CAM_START_T: 0.65, // Menü -> Run, Cubic-Ease-In-Out
  CAM_SHOP_R: 5.6, // weit weg + lange Brennweite: natürliche Proportionen
  CAM_SHOP_H: 0.95,
  CAM_SHOP_YAW: 0.5, // Blickwinkel schräg von vorn (rad)
  CAM_SHOP_IN: 0.4,
  CAM_SHOP_DRAG: 0.008, // rad/px
  CAM_SHOP_DAMP: 8,
  CAM_OVER_T: 0.5,
  CAM_OVER_NEAR: 0.15, // Game Over: 15 % näher
  CHASER_LURK_Z: 5.6, // Bösewicht im Menü: weiter hinten, seitlich versetzt
  CHASER_LURK_X: -1.35, // neben Bali im Menübild sichtbar
  MENU_FOG_NEAR: 14, // Menü blickt nach +z: Straßenende im Dunst verstecken
  MENU_FOG_FAR: 38,

  // Horizont-Krümmung, nur Optik (SPEC_V2 §6.2)
  BEND_Y: 0.0009,
  BEND_X: 0.0006,
  BEND_EVERY_MIN: 25,
  BEND_EVERY_MAX: 35,
  BEND_BLEND_T: 4,
  // Zonen (SPEC_V2 §6.3)
  ZONE_LEN: 450,
  ZONE_BLEND: 40,

  DT_MAX: 0.05,
  DPR_MAX: 2,
  FOG_NEAR: 40,
  FOG_FAR: 170,

  COLORS: {
    skyTop: 0x3a789c,
    skyHorizon: 0xf3d3a2,
    asphalt: 0x343f49,
    laneBlue: 0x35bdb6,
    laneOrange: 0xee8a3a,
    rail: 0xc8c2b4,
    towerLight: 0xe9dcc2,
    glass: 0x7fbdb6,
    green1: 0x5b8f3e,
    green2: 0x3c6b33,
    baliFur: 0xc98a4b,
    baliSuit: 0xd7261e,
    baliGold: 0xffc93c,
    gold: 0xffc93c,
    baliCape: 0xe2331f,
    furMid: 0xc97838, // Pudel-Locken (SPEC_V2 §5)
    furDark: 0xa85922,
    furLight: 0xdf9753,
    nose: 0x111111,
    villain: 0x161922,
    villainEdge: 0x3a4250,
    villainEyes: 0xff1e2d,
    villainCloak: 0x12141b,
    outline: 0x0b0b10,
    metal: 0x2b3140,
    trainWhite: 0xf4f6f8,
    warnRed: 0xff3b30,
    headlight: 0xfff3b0,
    desktopBg: 0x14121f,
    hoverBlue: 0x35bdb6,
  },
} as const;

/** Zonen-Paletten (SPEC_V2 §6.3) + Lichtstimmung je Zone. */
export interface ZoneDef {
  name: string;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fog: number;
  building: readonly [number, number];
  accent: readonly [number, number];
  hemiSky: number;
  hemiGround: number;
  sun: number;
  sunI: number;
}

export const ZONES: readonly ZoneDef[] = [
  {
    name: 'PROMENADE',
    skyTop: 0x4d8fc4, // ruhiges Blau
    skyMid: 0x9ccbe2,
    skyHorizon: 0xf2e6cc, // warmer Dunst am Horizont
    fog: 0xe9dfc8,
    building: [0xe8d3ad, 0xc47d57], // Sandstein, Terrakotta
    accent: [0x70d8d0, 0xf4c45d], // Energiecyan, Energiegold
    hemiSky: 0xa9cfe0,
    hemiGround: 0xe6cfa6,
    sun: 0xffe9c4,
    sunI: 1.9,
  },
  {
    name: 'STADTBOULEVARD',
    skyTop: 0x3f86bd,
    skyMid: 0x94c6dc,
    skyHorizon: 0xeee6d0,
    fog: 0xe3ddcc,
    building: [0xe6dcc6, 0x397f7a], // heller Putz, Petrol
    accent: [0x70d8d0, 0xf4c45d],
    hemiSky: 0xa6cbdc,
    hemiGround: 0xdccfae,
    sun: 0xfff0d2,
    sunI: 1.9,
  },
  {
    name: 'GARTENQUARTIER',
    skyTop: 0x5a93c0,
    skyMid: 0xa8d0dc,
    skyHorizon: 0xf4e2bc, // etwas spätere, wärmere Sonne
    fog: 0xecdcb8,
    building: [0xf0e4c8, 0xc9cfae], // Creme, Salbei
    accent: [0x70d8d0, 0xf4c45d],
    hemiSky: 0xb0d0d4,
    hemiGround: 0xdcd6a0,
    sun: 0xffe2b4,
    sunI: 1.9,
  },
];
