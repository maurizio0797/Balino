// Bootstrap, Renderer, Game-Loop, State-Machine (Task 1/2/4), Münzen/Boost/Score/Tempo (Task 5),
// Toon/Krümmung, Zonen-Licht, Speedlines, Dach-Kamera (Task 8),
// Power-Ups, Gadgets, Anzug-Vorteile, Score-Multiplikator, Missions-Tracking (Task 9),
// 3D-Menü, Startfahrt, Shop-Kamera + Drehen, Comic-UI-Anbindung (Task 10),
// Ton, Auto-Pause, DEV-Messhelfer (Task 11)
import './style.css';
import * as THREE from 'three';
import { CFG, type GameState, type Action } from './config';
import {
  initWorld,
  updateWorld,
  resetWorld,
  collectCoins,
  collectPowerup,
  smashObstacle,
  setBend,
  zoneAt,
  devSpawn,
  obstacles,
  clearAhead,
  tutPlace,
  tutFinish,
  setPowerupEvery,
  devPowerup,
  devForcePower,
  devCoins,
  devCoinCount,
  devClearCoins,
  powerGaps,
  devNoPower,
  devCoinList,
  devCoinsSpawned,
  devStats,
  setStartWorld,
} from './world';
import {
  initCamera,
  updateCamera,
  shake,
  hitstop,
  stepHitstop,
  popup,
  resetFx,
  updateSpeedlines,
  toast,
  clearToasts,
  setCamAspect,
  setCamMode,
  camBlend,
} from './fx';
import { initInput, clearInput, isUiTarget, takeBuffered, pushAction, type MetaKey } from './input';
import { proceduralFactory, toonify, createPowerFx } from './rigs';
import { setComicDpr } from './visuals/comicMaterial';
import { initTextures } from './visuals/textures';
import { createPost } from './visuals/post';
import { createGroundShadow } from './visuals/groundShadow';
import { GROUND_SHADOW } from './visuals/comicMaterial';
import { burst, debris, initBursts, resetBursts, updateBursts } from './visuals/burst';
import { createPlayer, updatePlayer, resetPlayer, stumblePlayer } from './player';
import {
  checkCollision,
  updateChaser,
  initChaser,
  resetChaser,
  startChase,
  triggerDanger,
  isDanger,
  catchPlayer,
  endDanger,
  smashedObstacle,
  trackPasses,
  passes,
  takeDangerSurvived,
  lurkChaser,
  lungeChaser,
  releaseChaser,
} from './collision';
import {
  initUI,
  setHud,
  setRecord,
  setHint,
  loadBest,
  setPowers,
  setGadgets,
  setHeadstart,
  showScreen,
  showGameOver,
  wipe,
  wiping,
  modalOpen,
  showRevive,
  setReviveBar,
} from './ui';
import { getSave, type SuitId, type UpgradeId, type GadgetId } from './save';
import {
  createPowers,
  resetPowers,
  activatePower,
  activateEmergency,
  tickPowers,
  isActive,
  power01,
  absorbHit,
  coinValue,
  smashBonusFor,
  scoreMult,
  calcScore,
  headstartAvailable,
  createHeadstart,
  startHeadstart,
  stepHeadstart,
  HEADSTART_V,
  HEADSTART_CLEAR,
  HEADSTART_INV_T,
  type PowerId,
} from './powerups';
import * as economy from './economy';
import * as missions from './missions';
import { buzz } from './haptics';
import { initAudio, sfx, hum, music, suspendAudio, resumeAudio, devAudio, devRender, devRenderMusic, type SfxId, type MusicMode } from './audio';

const frame = document.getElementById('frame') as HTMLDivElement;
initAudio(getSave().data.settings.mute); // Kontext entsteht erst beim ersten Tap/Tastendruck

// ---- Touch-Lock (SPEC §5); UI-Elemente (data-ui) behalten Klick und Scrollen ----
const block = (e: Event): void => {
  if (e.cancelable && !isUiTarget(e.target)) e.preventDefault();
};
const nonPassive: AddEventListenerOptions = { passive: false };
document.addEventListener('touchstart', block, nonPassive);
document.addEventListener('touchmove', block, nonPassive);
document.addEventListener('gesturestart', block, nonPassive);
document.addEventListener('dblclick', block, nonPassive);
document.addEventListener(
  'wheel',
  (e: WheelEvent) => {
    if (e.ctrlKey) e.preventDefault();
  },
  nonPassive,
);
document.addEventListener('contextmenu', block);

// ---- Renderer ----
// Grafik-Stufe (Selbstheilung): Verliert das Gerät den Grafik-Kontext oder kommt beim Start kein Bild,
// startet das Spiel automatisch eine Stufe sparsamer neu, bis es läuft.
// 0 = alles · 1 = wie 0, Nachbearbeitung ohne Kantenglättung · 2 = wie 1, keine Schatten
// 3 = Schatten, keine Nachbearbeitung · 4 = weder noch · 5 = zusätzlich ohne Kantenglättung, DPR 1
// (Schatten laufen über eine eigene Silhouetten-Textur statt Shadow-Maps: deren Tiefen-Texturen
// lassen manche Mobil-Treiber abstürzen, z. B. Pixel 10 Pro.)
const GFX_KEY = 'balirun.gfx5';
const GFX_MAX = 5;
const GFX_BOOT = 'balirun.gfx5.boot';
const lsGet = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const lsSet = (k: string, v: string): void => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ohne Speicher: keine Selbstheilung, kein Fehler */
  }
};
// Stufe aus dem Speicher oder (falls der gesperrt ist, z. B. eingebettet) aus der Adresse: #gfx=N
const hashGfx = parseInt(/gfx=(\d)/.exec(location.hash)?.[1] ?? '0', 10) || 0;
let gfx = Math.max(0, Math.min(GFX_MAX, Math.max(hashGfx, parseInt(lsGet(GFX_KEY) ?? '0', 10) || 0)));
if (lsGet(GFX_BOOT) === 'pending' && gfx < GFX_MAX) gfx++; // letzter Start kam nie bis zum Bild
lsSet(GFX_KEY, String(gfx));
lsSet(GFX_BOOT, 'pending');
const GFX_POST = gfx <= 2;
const GFX_SHADOW = gfx <= 1 || gfx === 3;
// Schärfe: auf der obersten Stufe volle Geräte-Auflösung bis 3; ist das Gerät zu langsam,
// fällt sie von selbst auf CFG.DPR_MAX (2) zurück (siehe post.onSlow).
let DPR_CAP = gfx >= GFX_MAX ? 1 : gfx === 0 ? 3 : CFG.DPR_MAX;

const renderer = new THREE.WebGLRenderer({ antialias: gfx < GFX_MAX, alpha: true, powerPreference: 'high-performance' });
renderer.domElement.addEventListener('webglcontextlost', () => {
  if (gfx >= GFX_MAX || document.hidden) return; // im Hintergrund darf Android den Kontext nehmen: kein Fehler
  lsSet(GFX_KEY, String(gfx + 1));
  lsSet(GFX_BOOT, 'ok');
  location.hash = 'gfx=' + (gfx + 1);
  location.reload();
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
renderer.setClearColor(0x000000, 0);
setComicDpr(renderer.getPixelRatio());
initTextures(renderer.capabilities.getMaxAnisotropy());
frame.prepend(renderer.domElement);
const post = createPost(renderer, GFX_POST, gfx === 0);
// Diagnose-Zeile (klein, unten links): Grafik-Stufe + Grafik-Chip. Im normalen Spiel verborgen;
// zum Einblenden #debug an die Adresse hängen.
if (/debug/.test(location.hash)) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const chip = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const el = document.createElement('div');
  el.textContent = `GFX ${gfx} · ${chip}`;
  el.style.cssText = 'position:absolute;left:4px;bottom:2px;font:9px/1 monospace;color:#fff;opacity:.45;pointer-events:none;z-index:50;text-shadow:0 0 2px #000;max-width:96%;white-space:nowrap;overflow:hidden';
  frame.appendChild(el);
}

// ---- Szene ----
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(CFG.COLORS.skyHorizon, CFG.FOG_NEAR, CFG.FOG_FAR);

// Licht: warme Sonne schräg von vorn-oben (Schlüssellicht + Schatten), Himmel-Cyan/Boden-Bounce als
// Aufhellung; das dritte Licht (Kontur von hinten) macht der Rim-Shader der Figuren.
const hemi = new THREE.HemisphereLight(0x87e0ff, 0xffe2b8, 1.45);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
const SUN_DIR = new THREE.Vector3(5, 10, -3).normalize();
sun.target.position.set(0, 0, -15);
sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 32);
scene.add(sun, sun.target);
const camera = initCamera(9 / 16);
initWorld(scene, proceduralFactory, { hemi, sun });

// ---- Bali ----
const bali = proceduralFactory.bali();
scene.add(bali.root);
const player = createPlayer(bali);
const powerFx = createPowerFx(bali.root); // Kuppel, Schockwelle, Magnet-Feld (vor toonify -> Krümmung)
// Aktiver Anzug aus dem Save; Wechsel (Shop/Konsole) und Shop-Vorschau werden pro Frame übernommen
let suit = getSave().data.suits.active;
let preview: SuitId | null = null; // Shop: Anzug nur am Modell (auch ungekauft)
bali.setSuit(suit);

// ---- Verfolger ----
const chaser = proceduralFactory.chaser();
scene.add(chaser.root);
initChaser(chaser);

// ---- Rekord-Marke: Zielband quer über die Straße an der weitesten Strecke ----
const recordMark = ((): THREE.Group => {
  const g = new THREE.Group();
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 96;
  const c2 = cv.getContext('2d');
  if (c2) {
    c2.fillStyle = '#ffc93c';
    c2.fillRect(0, 0, 512, 96);
    c2.fillStyle = '#253139';
    for (let i = 0; i < 16; i++) {
      c2.fillRect(i * 32, i % 2 ? 0 : 84, 32, 12);
      c2.fillRect(i * 32, i % 2 ? 84 : 0, 0, 0);
    }
    c2.font = '900 58px system-ui, sans-serif';
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillText('DEIN REKORD', 256, 50);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const band = new THREE.Mesh(new THREE.PlaneGeometry(CFG.ROAD_W, 1.3), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  band.position.y = 4.4;
  const poleM = new THREE.MeshToonMaterial({ color: 0x253139 });
  const poleG = new THREE.CylinderGeometry(0.09, 0.09, 5.05, 8);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(poleG, poleM);
    p.position.set((sx * CFG.ROAD_W) / 2, 2.52, 0);
    g.add(p);
  }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(CFG.ROAD_W, 0.5), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.85 }));
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.02;
  g.add(band, line);
  g.visible = false;
  scene.add(g);
  return g;
})();
/** Marke an die Rekord-Strecke setzen (nur sichtbar, wenn sie voraus im Bild liegt). */
function placeRecordMark(): void {
  const z = dist - runBestDist; // < 0 = voraus
  recordMark.visible = runBestDist >= 150 && z < 6 && z > -CFG.FOG_FAR;
  if (recordMark.visible) recordMark.position.z = z;
}

// Gradient-Map + Horizont-Krümmung auf alles in der Szene (Partikel krümmen sich selbst)
toonify(scene);
const groundShadow = GFX_SHADOW ? createGroundShadow(renderer, scene, sun) : null; // nach dem Aufbau: sammelt alle Werfer
initBursts(scene); // Funken/Tempo-Streifen (nah an der Kamera, ohne Krümmung)
const FX_COL = { coin: 0xffd23c, smash: 0xffb020, shield: 0x5ad1ff, power: 0x8cf5ff };
// Treffer-Funken je Stadtabschnitt: Orangen (Markt), Papier/Creme (Boulevard), Blütenblätter (Garten)
const HIT_ZONE = [0xf08a2a, 0xf3e6cc, 0xe59aa8];
/** Obst, Papier oder Blütenblätter fliegen vom getroffenen Stadt-Hindernis weg (nicht bei der Stadtbahn). */
function flyDebris(): void {
  const o = smashedObstacle();
  if (!o || o.type === 'train') return;
  debris(o.lane * CFG.LANE_W, o.type === 'gate' ? 1.2 : 0.5, -0.8, zoneAt(o.s));
}

// ---- State-Machine (SPEC §6) ----
let state: GameState = 'MENU';
let dist = 0;
let coins = 0;
let score = 0;
const pw = createPowers(); // Timer Boost/Magnet/Schild/2x + Schutz nach Schild
let boostEnv = 0; // 0..1 weicher Tempofaktor-Verlauf
let boostGraceT = 0; // Schonzeit nach Boost-Ende
let best = 0;
let newBest = false;
let overT = 0; // Zeit seit Game Over (Tap-Sperre, Nachlauf-Animation)
let swallowT = 0; // kurz nach Start/Resume: Eingaben verwerfen (Start-Tap löst keine Aktion aus)
let roofPopT = 0; // Sperre für WHOOSH! beim Erreichen eines Dachs
let runOpen = false; // ein Lauf läuft und ist noch nicht abgerechnet
let banked = 0; // davon schon gesicherte Blitze (App im Hintergrund)
let bankedPay = 0; // ... und was dafür ausgezahlt wurde
let dieT = 0; // Tod: kurze Zeitlupe, bevor das Ergebnis kommt
const DIE_T = 0.4; // Dauer (s), höchstens 0,5
const DIE_SLOW = 0.25; // Zeitfaktor in der Zeitlupe
let wasAir = false; // Landung erkennen (Ton + kurzer Stoß)
let god = false; // nur DEV: unverwundbar
let frozen = false; // nur DEV: Standbild ohne Overlay
let godHits = 0; // nur DEV: im God-Mode verschluckte Treffer-Frames (Bot-Messung)
// Task 9: Score-Multiplikator, Anzug, Gadgets, Missions-Ereignisse
let mult = 1;
let missionMult = 1;
let smashBonus = 0;
let runT = 0; // Spielzeit des Runs (Headstart-Fenster)
let suitFx = economy.suitEffects(suit);
const hs = createHeadstart();
let hsUsed = false;
let hsEnv = 0; // 1 = Turbo-Tempo, klingt nach dem Headstart in HS_OUT ab
let hsInvT = 0; // Schutz nach dem Headstart
let hsFrom = 0; // Distanz beim Zünden (DEV-Messung)
let lastPayout = 0;
// gesammelte Missions-Ereignisse, gebündelt alle EV_T s gemeldet
let evCoin = 0;
let evPowerup = 0;
let evSmash = 0;
let evZone = 0;
let evT = 0;
let lastDistEv = 0;
let lastScoreEv = 0;
const EV_T = 0.25;
const NEAR_BONUS = 40; // Score je Knapp-vorbei (× Multiplikator)
let runBest = 0; // Highscore zu Run-Beginn (Rekord-Zeile, REKORD!-Moment)
let runBestDist = 0; // Rekord-Marke auf der Straße
let recordHit = false;
const REVIVE_T = 5; // Bedenkzeit (s)
const REVIVE_INV_T = 2.5; // Schutz nach dem Weiterlaufen
let lateWarned = false; // Hinweis auf die Sperrzone (späte Hindernisse) kam schon
let reviveUsed = false;
let reviveT = 0;
// Einführung im allerersten Run: Strecke bleibt frei, bis links/rechts, Sprung und Rolle einmal geklappt haben
let tutStep = -1; // -1 = aus, 0 Spur, 1 Sprung, 2 Rolle, 3 Lob
let tutT = 0;
const TUT_DONE_T = 1.8;
const TUT_SPEED = 10; // langsames Tempo in der Einführung
const TUT_AHEAD = [34, 26, 26]; // Abstand des Lern-Hindernisses beim Setzen (m)
const TUT_HAND = [28, 10, 10]; // ab hier zeigt die Hand die Bewegung
const TUT_SHOW = [14, 4, 4]; // ab hier wird die Zeit langsamer ...
const TUT_STOP = [7, 2.5, 2]; // ... und hier steht sie, bis die Bewegung kommt
const TUT_WANT = ['left', 'up', 'down'] as const;
let tutPlaced = false;
let tutDone = false;
let tutQueued = false;
let tutS = 0; // Streckenposition des Lern-Hindernisses
let tutLen = 0;
let tutLane = 0;
let tutScale = 1; // Zeitlupe vor dem Lern-Hindernis
let tutV = 0; // 1 = Einführungs-Tempo, 0 = normales Tempo
let tutHint = -1;

function tutSpawn(): void {
  tutS = dist + TUT_AHEAD[tutStep];
  tutLane = player.lane;
  tutLen = tutPlace(tutStep, tutS, tutLane, dist);
  tutPlaced = true;
  tutDone = false;
  tutQueued = false;
}

/** Einführung vor dem Spieler-Update: Hindernis setzen, Eingaben filtern, Zeitlupe bestimmen. */
function tutPre(rdt: number): void {
  if (tutStep < 0 || tutStep > 2) {
    tutScale = 1;
    tutV = Math.max(0, tutV - rdt / 1.5);
    tutHint = tutStep;
    return;
  }
  tutV = 1;
  if (!tutPlaced) tutSpawn();
  const st = tutStep;
  const gap = tutS - dist;
  const want = TUT_WANT[st];
  if (st === 0) {
    if (player.lane !== tutLane) tutDone = true;
    // nach dem Ausweichen nicht zurück in den Zug wischen
    const a = takeBuffered();
    if (a !== null && !(tutDone && ((a === 'left' && player.lane - 1 === tutLane) || (a === 'right' && player.lane + 1 === tutLane)))) pushAction(a);
  } else if (!tutDone) {
    if (gap <= TUT_HAND[st]) {
      const a = takeBuffered();
      if (a === want) tutQueued = true; // zu früh gewischt: zählt, wird im richtigen Moment ausgeführt
      else if (a === 'left' || a === 'right') pushAction(a);
      if (tutQueued && gap <= TUT_SHOW[st]) pushAction(want);
    }
  } else {
    // erledigt: nichts zulassen, was die Bewegung wieder abbricht
    const a = takeBuffered();
    if (a !== null && !((st === 1 && a === 'down') || (st === 2 && a === 'up'))) pushAction(a);
  }
  let target = 1;
  if (!tutDone) {
    const k = (gap - TUT_STOP[st]) / (TUT_SHOW[st] - TUT_STOP[st]);
    target = k >= 1 ? 1 : Math.max(0.002, k);
  }
  tutScale = target < tutScale ? target : Math.min(1, tutScale + rdt * 6);
  tutHint = !tutDone && gap <= TUT_HAND[st] ? st : -1;
}

/** Einführung nach dem Spieler-Update: Bewegung erkannt? Hindernis vorbei? */
function tutPost(dt: number): void {
  if (tutStep < 0) return;
  if (tutStep === 3) {
    tutT += dt;
    if (tutT >= TUT_DONE_T) tutStep = -1;
    return;
  }
  const a = player.act;
  if (!tutDone && (tutStep === 0 ? a === 'left' || a === 'right' : a === TUT_WANT[tutStep])) {
    tutDone = true;
    sfx('pickup');
    buzz('pickup');
  }
  if (tutDone && dist > tutS + tutLen + 2) {
    tutStep++;
    tutPlaced = false;
    if (tutStep === 3) {
      tutFinish(dist);
      getSave().data.tutorialDone = true;
      getSave().save();
    }
  }
}
let nearSeen = 0;
let nearRun = 0; // Knapp-vorbei in diesem Run (Game-Over-Anzeige)
// Task 11: Ton je Spieler-Aktion, Zonenwechsel
const ACT_SFX: Record<Action, SfxId> = { left: 'swipe', right: 'swipe', up: 'jump', down: 'slide' };
let zoneSnd = 0;
const HS_OUT = 0.5;
const HS_FOV = 10;
const RESTART_LOCK_T = 0.5;
const SWALLOW_T = 0.12;
const OVER_ANIM_T = 1.5;
// Task 10: Startfahrt, Shop-Drehen
let startT = 0;
let baliYaw = 0; // Drehung im Shop (gedämpft)
let yawTarget = 0;
let dragId = -1;
let dragX = 0;
const YAW_BACK_DAMP = 6;
let musicX = 0; // Dichte der Musik: Lauftempo 0..1 (im Boost voll)
let timeScale = 1; // nur DEV: Zeitlupe für Standbilder der Startfahrt

const ui = document.getElementById('ui') as HTMLDivElement;
initUI(ui, {
  play: () => onMeta('start'),
  shop: () => openShop(),
  missions: () => {
    if (state !== 'MENU' || wiping()) return;
    setCamMode('shop', CFG.CAM_SHOP_IN); // Bali rückt nach oben über das Panel
    setState('MISSIONS');
  },
  back: () => onMeta('back'),
  pause: () => {
    if (state === 'PLAYING') onMeta('pause'); // der Knopf pausiert nur; ein Doppel-Tipp setzt nicht gleich wieder fort
  },
  resume: () => {
    if (state === 'PAUSED') resume();
  },
  restart: () => {
    if (state === 'PAUSED' || state === 'GAME_OVER') restart();
  },
  menu: () => toMenu(),
  shield: () => tryEmergencyShield(),
  headstart: () => tryHeadstart(),
  revive: () => doRevive(),
  giveUp: () => {
    if (state === 'REVIVE') gameOver(true);
  },
  again: () => {
    // Zweite Chance ablehnen und sofort neu starten (1 Tipp)
    if (state !== 'REVIVE') return;
    gameOver(true);
    restart();
  },
  preview: (id) => {
    preview = id;
  },
  world: (id) => {
    // Start-Welt gewechselt: Szene im Hintergrund sofort neu aufbauen
    setStartWorld(id);
    resetWorld();
  },
});
best = loadBest();

// Nur DEV: Save/Economy/Missionen für die Konsole
if (import.meta.env.DEV) {
  (window as unknown as { __bali: unknown }).__bali = {
    get save() {
      return getSave();
    },
    economy,
    missions,
    /** Anzug nur optisch setzen (ohne Kauf), z. B. __bali.suit('nova') */
    suit: (id: SuitId) => bali.setSuit(id),
    get calls() {
      return renderer.info.render.calls;
    },
    // Sicht-/Logik-Tests (Task 8)
    get dist() {
      return dist;
    },
    get state() {
      return state;
    },
    get player() {
      return player;
    },
    get zone() {
      return zoneAt(dist);
    },
    obstacles,
    scene,
    renderer,
    camera,
    /** Distanz setzen (Welt neu aufbauen), z. B. __bali.warp(440) */
    warp: (d: number) => {
      dist = d;
      resetWorld(d);
      resetPlayer(player);
    },
    /** Seitenkurve erzwingen: -1 / 0 / +1 */
    curve: (dir: number) => setBend(dir),
    /** Muster an Abstand `ahead` (m) spawnen, Strecke davor leeren */
    spawn: (name: string, ahead = 30, mirror = 1) => devSpawn(name, dist, ahead, mirror),
    /** Unverwundbar (Kollisionen ignorieren) */
    god: (on = true) => {
      god = on;
    },
    /** Spiel einfrieren/fortsetzen (für Standbilder) */
    boost: () => startBoost(CFG.BOOST_T),
    burst,
    debris,
    gs: GROUND_SHADOW,
    post,
    freeze: (on = true) => {
      frozen = on;
    },
    // ---- Task 9 ----
    /** Pickup `kind` bei dist + ahead setzen, z. B. __bali.pickup('magnet', 12, 0) */
    pickup: (kind: PowerId, ahead = 12, lane = player.lane) => devPowerup(kind, dist, ahead, lane),
    /** nächstes regulär gespawntes Pickup erzwingen */
    forcePower: (kind: PowerId | null) => devForcePower(kind),
    /** Münzreihe auf Spur `lane` von a bis b m voraus (Höhe y) */
    coins: (lane: number, a: number, b: number, y?: number) => devCoins(dist, lane, a, b, y),
    get coinCount() {
      return devCoinCount();
    },
    clearCoins: () => devClearCoins(),
    powerGaps,
    give: (n: number) => {
      getSave().data.blitz += n;
      getSave().save();
    },
    gadget: (id: GadgetId, n: number) => {
      getSave().data.gadgets[id] = n;
      getSave().save();
    },
    level: (id: UpgradeId, lvl: number) => {
      getSave().data.upgrades[id] = lvl;
      getSave().save();
    },
    /** Anzug besitzen + anlegen */
    wear: (id: SuitId) => {
      const d = getSave().data;
      if (!d.suits.owned.includes(id)) d.suits.owned.push(id);
      d.suits.active = id;
      getSave().save();
    },
    get powers() {
      return pw;
    },
    get hs() {
      return { active: hs.active, left: hs.left, used: hsUsed, env: hsEnv, invT: hsInvT, from: hsFrom };
    },
    get score() {
      return score;
    },
    get runCoins() {
      return coins;
    },
    get mult() {
      return mult;
    },
    get runT() {
      return runT;
    },
    get smashBonus() {
      return smashBonus;
    },
    get lastPayout() {
      return lastPayout;
    },
    get danger() {
      return isDanger();
    },
    get suitFx() {
      return suitFx;
    },
    meta: (k: MetaKey) => onMeta(k),
    // ---- Task 10 ----
    chaser: chaser.root,
    bali: bali.root,
    get startT() {
      return startT;
    },
    get yaw() {
      return baliYaw;
    },
    get preview() {
      return preview;
    },
    /** am Modell sichtbarer Anzug */
    get shownSuit() {
      return suit;
    },
    /** Zeitlupe (z. B. 0.1) für Bildfolgen */
    slow: (f: number) => {
      timeScale = f;
    },
    // ---- Task 11 ----
    /** Ton-Zustand: Kontext, Master-Gain, lebende Nodes, Auslöse-Zähler je Sound */
    get audio() {
      return devAudio();
    },
    /** Sound offline rendern: { peak, tail, rms } */
    render: (id: SfxId, arg = 0) => devRender(id, arg),
    sfx: (id: SfxId) => sfx(id),
    renderMusic: (mode: MusicMode, x: number) => devRenderMusic(mode, x),
    /** Power-Ups im Spawner aus (Balancing ohne Power-Up-Glück) */
    noPower: (on = true) => devNoPower(on),
    /** aktive Münzen (Bot) + Zahl gespawnter Münzen */
    get coinList() {
      return devCoinList();
    },
    /** CFG zur Laufzeit (Balancing-Versuche) */
    cfg: CFG,
    get godHits() {
      return godHits;
    },
    devStats,
    get coinsSpawned() {
      return devCoinsSpawned();
    },
    get info() {
      const i = renderer.info;
      let objs = 0;
      scene.traverse(() => {
        objs++;
      });
      return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, objs };
    },
  };
}

// Tempo-Kurve (SPEC §4): log, gedeckelt bei MAX_SPEED ab SPEED_DIST
const SPEED_LN_MAX = Math.log(1 + CFG.SPEED_DIST / CFG.SPEED_K);
function speedAt(d: number): number {
  const f = Math.min(1, Math.log(1 + d / CFG.SPEED_K) / SPEED_LN_MAX);
  return CFG.BASE_SPEED + (CFG.MAX_SPEED - CFG.BASE_SPEED) * f;
}

function startBoost(dur: number): void {
  activatePower(pw, 'boost', dur);
  boostGraceT = 0;
  endDanger(); // Verfolger fällt zurück
  popup('BOOST!');
}

/** Pickup eingesammelt: Dauer aus dem Upgrade-Level im Save, Timer (neu) setzen. */
function onPickup(k: PowerId): void {
  const dur = economy.upgradeValue(k, getSave().data.upgrades[k]);
  sfx('pickup');
  buzz('pickup');
  if (k === 'boost') startBoost(dur); // Brummen folgt aus dem Boost-Timer
  else {
    activatePower(pw, k, dur);
    popup(k === 'magnet' ? 'MAGNET!' : k === 'double' ? '2X!' : 'SHIELD!');
    sfx(k === 'magnet' ? 'magnet' : k === 'double' ? 'double' : 'shieldOn');
  }
  evPowerup++;
}

/** Notfall-Schild (Doppel-Tap / E / Shift): nur mit Bestand und ohne aktives Schild. */
function tryEmergencyShield(): void {
  if (state !== 'PLAYING' || dieT > 0 || isActive(pw, 'shield')) return;
  if (!economy.useGadget('emergencyShield')) return;
  activateEmergency(pw);
  sfx('shieldOn');
  evPowerup++;
}

/** Turbo-Headstart (Button / Q): nur in den ersten 3.5 s, einmal pro Run. */
function tryHeadstart(): void {
  if (state !== 'PLAYING' || dieT > 0) return;
  if (!headstartAvailable(runT, getSave().data.gadgets.headstart, hsUsed)) return;
  if (!economy.useGadget('headstart')) return;
  hsUsed = true;
  hsFrom = dist;
  startHeadstart(hs);
  hsEnv = 1;
  endDanger();
  evPowerup++;
  sfx('start');
  shake(CFG.SHAKE_SMASH * 2);
  popup('BOOST!');
}

/** Missions-Ereignisse melden (gebündelt), Abschlüsse als Toast; Set-Wechsel hebt den Multiplikator. */
function reportMissions(force: boolean): void {
  if (evCoin > 0) {
    showDone(missions.missionEvent('coin', evCoin));
    showDone(missions.missionEvent('coinRun', coins));
  }
  evCoin = 0;
  if (passes.near > 0) showDone(missions.missionEvent('near', passes.near));
  if (evZone > 0) showDone(missions.missionEvent('zone', evZone));
  evZone = 0;
  if (passes.dodge > 0) showDone(missions.missionEvent('dodge', passes.dodge));
  if (passes.barrierJump > 0) showDone(missions.missionEvent('barrierJump', passes.barrierJump));
  if (passes.gateRoll > 0) showDone(missions.missionEvent('gateRoll', passes.gateRoll));
  passes.dodge = passes.barrierJump = passes.gateRoll = passes.near = 0;
  nearSeen = 0;
  const ds = takeDangerSurvived();
  if (ds > 0) showDone(missions.missionEvent('dangerSurvived', ds));
  if (evPowerup > 0) showDone(missions.missionEvent('powerup', evPowerup));
  evPowerup = 0;
  if (evSmash > 0) showDone(missions.missionEvent('smash', evSmash));
  evSmash = 0;
  // laufende Werte sparsam: Distanz alle 10 m, Score ab +50
  const d = force ? Math.floor(dist) : Math.floor(dist / 10) * 10;
  if (d > lastDistEv) {
    lastDistEv = d;
    showDone(missions.missionEvent('distance', d));
  }
  if (score - lastScoreEv >= 50 || (force && score > lastScoreEv)) {
    lastScoreEv = score;
    showDone(missions.missionEvent('score', score));
  }
}

function showDone(done: missions.CompletedMission[]): void {
  if (done.length === 0) return;
  sfx('mission');
  buzz('reward');
  for (let i = 0; i < done.length; i++) {
    if (done[i].daily) toast('TAGESAUFGABE!', done[i].text, '+' + done[i].reward, '#8fd3ff');
    else toast('MISSION!', done[i].text, '+' + done[i].reward);
  }
  const m = missions.missionMultiplier();
  if (m !== missionMult) {
    missionMult = m;
    mult = scoreMult(missionMult, suitFx.multBonus);
    toast('SET KOMPLETT!', 'Multiplikator x' + mult, '', '#86efac');
  }
}

function setState(s: GameState): void {
  state = s;
  showScreen(s);
}

// ---- Menü-Szene & Übergänge (Task 10) ----
const fog = scene.fog as THREE.Fog;

/** Szene ins Menü-Bild: Bali steht auf der Mittelspur, Bösewicht lauert dahinter, Welt steht. */
function menuScene(menuFog: boolean): void {
  resetWorld();
  resetPlayer(player);
  resetChaser();
  lurkChaser(CFG.CHASER_LURK_Z, CFG.CHASER_LURK_X);
  resetFx();
  resetPowers(pw);
  powerFx.reset();
  resetBursts();
  clearToasts();
  clearInput();
  updateSpeedlines(0, false);
  recordMark.visible = false;
  baliYaw = yawTarget = CFG.MENU_YAW;
  bali.root.rotation.y = baliYaw;
  dist = 0;
  fog.near = menuFog ? CFG.MENU_FOG_NEAR : CFG.FOG_NEAR;
  fog.far = menuFog ? CFG.MENU_FOG_FAR : CFG.FOG_FAR;
}

/** Game Over / Pause -> Menü (Wipe deckt den Szenenwechsel ab). */
function toMenu(): void {
  if ((state !== 'PAUSED' && state !== 'GAME_OVER') || wiping()) return;
  quitRun();
  wipe(() => {
    menuScene(true);
    setCamMode('menu', 0);
    setState('MENU');
  });
}

function openShop(): void {
  if (wiping()) return;
  if (state === 'MENU') {
    setCamMode('shop', CFG.CAM_SHOP_IN);
    setState('SHOP');
  } else if (state === 'GAME_OVER') {
    wipe(() => {
      menuScene(true);
      setCamMode('shop', 0);
      setState('SHOP');
    });
  }
}

/** Shop/Missionen -> Menü */
function backToMenu(): void {
  if (wiping()) return;
  yawTarget = 0;
  setCamMode('menu', CFG.CAM_SHOP_IN);
  setState('MENU');
}

/** Sofort-Neustart (Game Over / Pause): Wipe, dann direkt in die Startfahrt (ohne Menü). */
function restart(): void {
  if (wiping()) return;
  quitRun();
  wipe(() => {
    menuScene(false);
    beginStart();
  });
}

function resume(): void {
  clearInput();
  swallowT = SWALLOW_T;
  setState('PLAYING');
}

/** Lauf aus der Pause abgebrochen: abrechnen wie ein Lauf-Ende (Blitze, Rekord, Missionen), nur ohne Ergebnis-Bild. */
function quitRun(): void {
  if (!runOpen) return;
  runOpen = false;
  reportMissions(true);
  economy.creditRun(coins - banked, score, dist);
  missions.missionsEndRun();
}

/** App geht in den Hintergrund: gesammelte Blitze und Missions-Fortschritt sofort sichern. */
function bankRun(): void {
  if (!runOpen) return;
  reportMissions(true);
  if (coins > banked) {
    bankedPay += economy.bankBlitz(coins - banked);
    banked = coins;
  }
  getSave().save();
}

/** Startfahrt (SPEC_V2 §8 START): Kamera 0.65 s hinter Bali, Bösewicht hechtet vor, Bali sprintet los. */
function beginStart(): void {
  resetRun();
  sfx('start');
  startT = 0;
  lungeChaser(CFG.CAM_START_T);
  setCamMode('run', CFG.CAM_START_T);
  setState('STARTING');
}

/** Eigentlicher Run nach der Startfahrt: Start-Jagd, Headstart-Fenster ab hier. */
function startRun(): void {
  runT = 0;
  swallowT = SWALLOW_T;
  clearInput();
  fog.near = CFG.FOG_NEAR;
  fog.far = CFG.FOG_FAR;
  startChase();
  setState('PLAYING');
}

/** Run-Zustände zurücksetzen (Szene steht bereits im Startbild, nichts neu erzeugen). */
function resetRun(): void {
  missions.ensureDailyMission(); // neuer Tag -> neue Tages-Mission
  // Anzug-Vorteile (SPEC_V2 §3.2) gelten ab Run-Start
  suitFx = economy.suitEffects(getSave().data.suits.active);
  player.laneTime = CFG.LANE_TIME * suitFx.laneTimeMult;
  setPowerupEvery(CFG.POWERUP_EVERY * suitFx.powerupSpawnMult);
  missionMult = missions.missionMultiplier();
  mult = scoreMult(missionMult, suitFx.multBonus);
  preview = null;
  resetFx();
  clearInput();
  dist = 0;
  coins = 0;
  score = 0;
  resetPowers(pw);
  powerFx.reset();
  resetBursts();
  clearToasts();
  boostEnv = 0;
  boostGraceT = 0;
  smashBonus = 0;
  runT = 0;
  hs.active = false;
  hsUsed = false;
  hsEnv = 0;
  hsInvT = 0;
  evCoin = evPowerup = evSmash = evZone = 0;
  evT = 0;
  lastDistEv = lastScoreEv = 0;
  zoneSnd = 0;
  passes.dodge = passes.barrierJump = passes.gateRoll = passes.near = 0;
  nearSeen = nearRun = 0;
  takeDangerSurvived();
  newBest = false;
  overT = 0;
  runBest = getSave().data.best;
  runBestDist = getSave().data.bestDist;
  recordHit = false;
  reviveUsed = false;
  lateWarned = false;
  tutStep = getSave().data.tutorialDone ? -1 : 0;
  tutT = 0;
  tutScale = 1;
  tutV = 0;
  tutHint = -1;
  tutPlaced = false;
  dieT = 0;
  wasAir = false;
  runOpen = true;
  banked = 0;
  bankedPay = 0;
  if (tutStep === 0) tutSpawn(); // Lern-Hindernis steht schon in der Startfahrt (kein Aufploppen)
  setHint(-1);
}

let lastGround = 0;

/** Crash: Ton, Stoß, Wackeln sofort; 0,4 s Zeitlupe, dann erst das Ergebnis. */
function crashed(): void {
  sfx('crash');
  buzz('crash');
  hum(false);
  shake(CFG.SHAKE_CRASH);
  catchPlayer();
  clearInput();
  dieT = DIE_T;
}

/** Nach der Zeitlupe: Zweite Chance anbieten (einmal pro Run, nur wenn bezahlbar), sonst Game Over. */
function crashEnd(): void {
  if (!economy.canRevive(reviveUsed, dist)) return gameOver(true);
  reviveT = REVIVE_T;
  overT = 0;
  clearInput();
  showRevive(economy.REVIVE_COST, runBest <= 0 ? -1 : Math.max(0, runBest - score), score, dist);
  setState('REVIVE');
}

/** Zweite Chance angenommen: bezahlen, Strecke frei, Verfolger fällt zurück, kurz geschützt. */
function doRevive(): void {
  if (state !== 'REVIVE' || !economy.buyRevive().ok) return;
  reviveUsed = true;
  clearAhead(dist, 45, 25);
  releaseChaser();
  hsInvT = REVIVE_INV_T;
  player.state = 'run';
  clearInput();
  swallowT = SWALLOW_T;
  sfx('shieldOn');
  buzz('pickup');
  popup('WHOOSH!');
  powerFx.shock();
  setState('PLAYING');
}

/** `quiet`: Crash-Ton und Fang liefen schon (aus der Zweiten Chance heraus). */
function gameOver(quiet = false): void {
  if (!quiet) {
    sfx('crash');
    buzz('crash');
    shake(CFG.SHAKE_CRASH);
    catchPlayer();
  }
  hum(false);
  // letzte Missions-Ereignisse, dann Münzen als Blitze gutschreiben (Solar ×1.2), run-Missionen zurücksetzen
  reportMissions(true);
  showDone(missions.missionEvent('run', 1));
  runOpen = false;
  const res = economy.creditRun(coins - banked, score, dist);
  newBest = res.newBest;
  lastPayout = res.payout + bankedPay;
  missions.missionsEndRun();
  const chest = economy.rollChest(dist);
  if (chest) sfx('reward');
  best = loadBest();
  overT = 0;
  setCamMode('over', CFG.CAM_OVER_T);
  showGameOver({ score, dist, coins, payout: lastPayout, newBest, best, prevBest: res.prevBest, near: nearRun, chest });
  setState('GAME_OVER');
}

function onMeta(k: MetaKey): void {
  if (wiping() || modalOpen()) return;
  if (k === 'shield') return tryEmergencyShield();
  if (k === 'headstart') return tryHeadstart();
  switch (state) {
    case 'MENU':
      if (k === 'start') beginStart(); // Tap auf die 3D-Fläche startet nicht (nur SPIELEN/Space/Enter)
      break;
    case 'SHOP':
    case 'MISSIONS':
      if (k === 'back') backToMenu();
      break;
    case 'PLAYING':
      if (k === 'pause' || k === 'back') {
        clearInput();
        setState('PAUSED');
      }
      break;
    case 'PAUSED':
      if (k === 'pause' || k === 'back' || k === 'start') resume();
      break;
    case 'REVIVE':
      if (k === 'back') gameOver(true);
      break;
    case 'GAME_OVER':
      if ((k === 'restart' || k === 'start' || k === 'tap') && overT >= RESTART_LOCK_T) restart();
      else if (k === 'back') toMenu();
      break;
  }
}

initInput(frame, onMeta);
// Maus-Klick (Desktop) auf die 3D-Fläche zählt wie ein Tap; Shop: Ziehen dreht Bali (Maus + Touch)
frame.addEventListener('pointerdown', (e: PointerEvent) => {
  if (isUiTarget(e.target)) return;
  if (state === 'SHOP' && dragId === -1) {
    dragId = e.pointerId;
    dragX = e.clientX;
  }
  if (e.pointerType === 'mouse') onMeta('tap');
});
window.addEventListener('pointermove', (e: PointerEvent) => {
  if (e.pointerId !== dragId) return;
  if (state === 'SHOP') yawTarget += (e.clientX - dragX) * CFG.CAM_SHOP_DRAG;
  dragX = e.clientX;
});
const endDrag = (e: PointerEvent): void => {
  if (e.pointerId === dragId) dragId = -1;
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
/** Auto-Pause (Tab weg, Fenster ohne Fokus, App im Hintergrund): Spiel und Ton anhalten. */
function autoPause(): void {
  if (state === 'STARTING') {
    // Startfahrt abschließen, damit der Run beim Zurückkommen nicht ungesehen losläuft
    bali.root.rotation.y = 0;
    startRun();
  }
  if (state === 'PLAYING') {
    clearInput();
    setState('PAUSED');
  }
  if (state === 'REVIVE') gameOver(true); // Angebot läuft nicht ungesehen ab
  if (state === 'PAUSED') bankRun(); // wird die App jetzt beendet, ist nichts verloren
  hum(false);
  suspendAudio();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPause();
  else resumeAudio(); // Spiel bleibt in PAUSED, bis der Spieler fortsetzt
});
window.addEventListener('blur', autoPause);
window.addEventListener('pagehide', autoPause);
window.addEventListener('focus', () => {
  if (!document.hidden) resumeAudio();
});
setStartWorld(getSave().data.worlds.active);
menuScene(true);
setCamMode('menu', 0);
setState('MENU');

// ---- Resize aus #frame ----
let bootFrames = 0;
post.onSlow = () => {
  if (DPR_CAP <= CFG.DPR_MAX) return false;
  DPR_CAP = CFG.DPR_MAX;
  resize();
  return true;
};
document.addEventListener('visibilitychange', () => {
  // App früh verlassen, Bild lief aber schon: nicht als Fehlstart werten
  if (document.hidden && bootFrames >= 10 && !renderer.getContext().isContextLost()) lsSet(GFX_BOOT, 'ok');
});
function resize(): void {
  const w = Math.max(1, frame.clientWidth);
  const h = Math.max(1, frame.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  setComicDpr(renderer.getPixelRatio());
  renderer.setSize(w, h, false);
  post.setSize(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  camera.aspect = w / h;
  setCamAspect(w / h);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(frame);
resize();

// ---- Loop ----
let last = performance.now();

function loop(now: number): void {
  const rdt = Math.min((now - last) / 1000, CFG.DT_MAX) * timeScale;
  last = now;

  const su = preview ?? getSave().data.suits.active;
  if (su !== suit) {
    suit = su;
    bali.setSuit(su);
  }

  if (state === 'MENU' || state === 'SHOP' || state === 'MISSIONS') {
    // Lebendiges Menü: Bali idle, Bösewicht lauert, Welt steht; im Shop dreht Bali per Drag
    if (state !== 'SHOP') {
      // kürzester Weg zurück nach vorn
      yawTarget = Math.atan2(Math.sin(yawTarget), Math.cos(yawTarget));
      baliYaw = Math.atan2(Math.sin(baliYaw), Math.cos(baliYaw));
      yawTarget = CFG.MENU_YAW; // Cover-Pose: 3/4 schräg nach vorn
    }
    const kd = state === 'SHOP' ? CFG.CAM_SHOP_DAMP : YAW_BACK_DAMP;
    baliYaw += (yawTarget - baliYaw) * (1 - Math.exp(-kd * rdt));
    bali.root.rotation.y = baliYaw;
    bali.update(rdt, 'ready', 0); // überall dieselbe Helden-Pose (Hände in den Hüften)
    updateChaser(rdt, player);
    if (state !== 'MENU') chaser.root.visible = false; // Shop/Missionen: nur Bali in der Vorschau
    updateCamera(rdt, 0, 0, 0, false);
  } else if (state === 'STARTING') {
    // Startfahrt: Tempo zieht weich an (Bali sprintet los), Kamera schwenkt, Dunst lichtet sich
    clearInput();
    startT += rdt;
    const f = Math.min(1, startT / CFG.CAM_START_T);
    const speed = CFG.BASE_SPEED * f * f;
    const dz = speed * rdt;
    dist += dz;
    updateWorld(rdt, speed, dist);
    collectCoins(player, dist, dz, false, rdt); // Münzen im Weg verschwinden wie im Run
    baliYaw += (0 - baliYaw) * (1 - Math.exp(-12 * rdt));
    bali.root.rotation.y = baliYaw;
    bali.update(rdt, 'run', 0);
    updateChaser(rdt, player);
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    const e = camBlend();
    fog.near += (CFG.FOG_NEAR - fog.near) * e;
    fog.far += (CFG.FOG_FAR - fog.far) * e;
    if (startT >= CFG.CAM_START_T) {
      bali.root.rotation.y = 0;
      startRun();
    }
  } else if (state === 'PLAYING' && dieT > 0) {
    // Tod: Welt steht, Fang und Trümmer laufen kurz in Zeitlupe, die Kamera wackelt
    clearInput();
    dieT -= rdt;
    const sdt = rdt * DIE_SLOW;
    updateChaser(sdt, player);
    bali.update(sdt, 'caught', 0);
    updateBursts(sdt, 0, 0);
    updateSpeedlines(0, false);
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    if (dieT <= 0) {
      dieT = 0;
      crashEnd();
    }
  } else if (state === 'PLAYING' && !frozen) {
    if (swallowT > 0) {
      swallowT -= rdt;
      clearInput();
    }
    tutPre(rdt);
    const dt = stepHitstop(rdt) * tutScale; // Hitstop: dt = 0; Einführung: Zeitlupe
    const baseSpeed = speedAt(dist) + (TUT_SPEED - speedAt(dist)) * tutV;
    const speed01 = Math.max(0, (baseSpeed - CFG.BASE_SPEED) / (CFG.MAX_SPEED - CFG.BASE_SPEED));
    if (dt > 0) {
      runT += dt;
      // Power-Up-Timer; nach Boost-Ende kurze Schonzeit
      const wasBoost = pw.t.boost > 0;
      tickPowers(pw, dt);
      if (wasBoost && pw.t.boost <= 0) boostGraceT = CFG.BOOST_GRACE_T;
      else if (boostGraceT > 0) boostGraceT -= dt;
      const boosting = pw.t.boost > 0;
      if (boosting) boostEnv = Math.min(1, boostEnv + dt / CFG.BOOST_IN);
      else boostEnv = Math.max(0, boostEnv - dt / CFG.BOOST_OUT);
      const e = boostEnv * boostEnv * (3 - 2 * boostEnv);
      let speed = baseSpeed * (1 + (CFG.BOOST_MULT - 1) * e);

      // Turbo-Headstart: exakt 350 m mit 70 m/s, danach weicher Auslauf
      const hsWas = hs.active;
      let dz: number;
      if (hs.active) {
        dz = stepHeadstart(hs, dt);
        speed = dz / dt;
      } else {
        if (hsEnv > 0) hsEnv = Math.max(0, hsEnv - dt / HS_OUT);
        const he = hsEnv * hsEnv * (3 - 2 * hsEnv);
        speed += (HEADSTART_V - speed) * he;
        dz = speed * dt;
      }
      if (hsInvT > 0) hsInvT -= dt;

      dist += dz;
      updateWorld(dt, speed, dist);
      if (hsWas) {
        // Hindernisse im Weg entfernen; am Ende 40 m frei (+ Auslaufweg, Gegenzüge mit Reserve)
        if (hs.active) clearAhead(dist, 12);
        else {
          clearAhead(dist, HEADSTART_CLEAR + (HEADSTART_V + baseSpeed) * HS_OUT * 0.5, 25);
          hsInvT = HEADSTART_INV_T + HS_OUT;
        }
      }
      updatePlayer(player, dt);
      if (player.act !== null) sfx(ACT_SFX[player.act]);
      const air = player.state === 'jump';
      if (wasAir && !air) {
        sfx('land');
        buzz('land');
      }
      wasAir = air;
      tutPost(dt);

      const turbo = hs.active || hsEnv > 0;
      const shielded = pw.invulnT > 0 || turbo || hsInvT > 0;
      let hit = checkCollision(player, boosting || boostGraceT > 0 || shielded, isDanger());
      if (tutStep >= 0 && tutStep < 3 && hit !== 'smash') hit = 'none'; // Einführung: kein Tod
      if (import.meta.env.DEV && god && hit !== 'smash') {
        if (hit !== 'none') godHits++;
        hit = 'none';
      }
      if (hit === 'smash' || hit === 'stumble' || hit === 'crash') flyDebris();
      if (hit === 'smash') {
        const o = smashedObstacle();
        if (o) smashObstacle(o);
        sfx('smash');
        buzz('smash');
        burst(player.x, player.y + 0.7, -0.9, HIT_ZONE[zoneAt(dist) % 3], 'smash');
        shake(CFG.SHAKE_SMASH);
        popup('ZAP!');
        // Bonus nur für echtes Boost-Sprengen (inkl. Nachlauf), nicht für Schild-/Turbo-Schutz
        if (boosting || boostGraceT > 0) {
          smashBonus += smashBonusFor(getSave().data.upgrades.boost);
          evSmash++;
        }
      } else if ((hit === 'stumble' || hit === 'crash') && absorbHit(pw)) {
        // Schild schluckt den Treffer: Schockwelle, Hindernis weg, 1.2 s Schutz
        const o = smashedObstacle();
        if (o) smashObstacle(o);
        powerFx.shock();
        burst(player.x, player.y + 0.7, -0.7, FX_COL.shield, 'smash');
        sfx('shieldBreak');
        buzz('stumble');
        hitstop(CFG.HITSTOP_T);
        shake(CFG.SHAKE_STUMBLE);
        popup('SHIELD!');
      } else if (hit === 'stumble') {
        stumblePlayer(player);
        burst(player.x, player.y + 0.6, -0.6, HIT_ZONE[zoneAt(dist) % 3], 'hit');
        sfx('stumble');
        buzz('stumble');
        triggerDanger(suitFx.dangerT);
        hitstop(CFG.HITSTOP_T);
        shake(CFG.SHAKE_STUMBLE);
        popup('CRASH!');
      } else if (hit === 'crash') {
        player.state = 'stumble';
        burst(player.x, player.y + 0.6, -0.6, HIT_ZONE[zoneAt(dist) % 3], 'hit');
        crashed();
      }

      if (state === 'PLAYING') {
        trackPasses(player, speed);
        if (passes.near > nearSeen) {
          // Knapp vorbei: Mut wird belohnt
          const k = passes.near - nearSeen;
          nearSeen = passes.near;
          nearRun += k;
          smashBonus += NEAR_BONUS * mult * k;
          popup('KNAPP!');
          sfx('near');
          buzz('near');
        }
        const n = collectCoins(player, dist, dz, pw.t.magnet > 0, dt);
        if (n > 0) {
          burst(player.x, player.y + 0.55, -0.35, FX_COL.coin, 'coin');
          sfx('coin'); // Combo-Tonhöhe + Drosselung in audio.ts
          buzz('coin');
          const v = n * coinValue(pw); // 2x: doppelt (Blitze + Münz-Score)
          coins += v;
          evCoin += v;
        }
        const k = collectPowerup(player, dist, dz);
        if (k) {
          burst(player.x, player.y + 0.6, -0.4, FX_COL.power, 'power');
          onPickup(k);
        }
        score = calcScore(dist, coins, mult, smashBonus);
        if (!recordHit && runBest > 0 && score > runBest) {
          // Rekord im Lauf gebrochen: der große Moment
          recordHit = true;
          popup('REKORD!');
          sfx('record');
          buzz('reward');
        }
        if (!lateWarned && dist >= CFG.LATE_DIST - 100) {
          // ab hier stellt Graf Finster Sperrgitter und Störfelder auf
          lateWarned = true;
          toast('ACHTUNG!', 'Graf Finsters Sperrzone', '', '#ff8a80');
          sfx('zone');
          buzz('near');
        }
        const zn = zoneAt(dist);
        if (zn !== zoneSnd) {
          if (dist > 1) {
            sfx('zone');
            evZone++;
          }
          zoneSnd = zn;
        }
        evT += dt;
        if (evT >= EV_T) {
          evT = 0;
          reportMissions(false);
        }
      }

      // Aufs Dach gelaufen: WHOOSH!
      if (roofPopT > 0) roofPopT -= dt;
      if (player.groundY >= CFG.ROOF_H && player.y >= CFG.ROOF_H - 0.01 && roofPopT <= 0 && player.state !== 'jump') {
        if (lastGround < CFG.ROOF_H - 0.01) popup('WHOOSH!');
        roofPopT = 2.5;
      }
      lastGround = player.groundY;

      placeRecordMark();
      updateChaser(dt, player);
      const fast = boosting || turbo;
      bali.update(dt, fast && player.state === 'run' ? 'boost' : player.state, turbo ? 1 : speed01);
      const sh = pw.t.shield > 0 ? (pw.emergency ? 2 : 1) : 0;
      powerFx.update(dt, sh, pw.t.shield > 0 && pw.t.shield < 2, pw.t.magnet > 0);
    }
    const turbo = hs.active || hsEnv > 0;
    const he = hs.active ? 1 : hsEnv * hsEnv * (3 - 2 * hsEnv);
    setHud(score, dist, coins, mult);
    setRecord(runBestDist <= 0 ? -1 : Math.max(0, runBestDist - dist));
    setHint(swallowT > 0 ? -1 : tutHint);
    setPowers(power01(pw, 'boost'), power01(pw, 'magnet'), power01(pw, 'shield'), power01(pw, 'double'), pw.emergency);
    const gd = getSave().data.gadgets;
    setGadgets(gd.emergencyShield, pw.t.shield > 0);
    setHeadstart(state === 'PLAYING' && headstartAvailable(runT, gd.headstart, hsUsed) ? gd.headstart : 0);
    updateSpeedlines(speed01, pw.t.boost > 0 || turbo, hs.active);
    musicX = pw.t.boost > 0 || turbo ? 1 : speed01;
    const fastFx = pw.t.boost > 0 || turbo;
    updateBursts(dt, (CFG.BASE_SPEED + (CFG.MAX_SPEED - CFG.BASE_SPEED) * speed01) * (fastFx ? 1.6 : 1), fastFx ? 1 : Math.max(0, speed01 - 0.25) * 0.9);
    updateCamera(dt, player.x, player.y, speed01, pw.t.boost > 0 || turbo, player.groundY, HS_FOV * he);
  } else if (state === 'REVIVE') {
    // Zweite Chance: Welt steht, Verfolger packt zu, Bedenkzeit läuft
    reviveT -= rdt;
    overT += rdt;
    setReviveBar(reviveT / REVIVE_T);
    if (overT < OVER_ANIM_T) {
      updateChaser(rdt, player);
      bali.update(rdt, 'caught', 0);
    }
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    updateSpeedlines(0, false);
    updateBursts(rdt, 0, 0);
    if (reviveT <= 0) gameOver(true);
  } else if (state === 'GAME_OVER') {
    // Nachlauf: Shake klingt ab, Verfolger packt zu, Bali erstarrt vor Schreck
    overT += rdt;
    if (overT < OVER_ANIM_T) {
      updateChaser(rdt, player);
      bali.update(rdt, 'caught', 0);
    }
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    updateSpeedlines(0, false);
    updateBursts(rdt, 0, 0);
    powerFx.update(rdt, 0, false, false);
  }

  // Boost-/Turbo-Brummen nur im laufenden Run (Pause, Game Over, Menü: Fade-out)
  hum(state === 'PLAYING' && !frozen && dieT <= 0 && (pw.t.boost > 0 || hs.active || hsEnv > 0));

  // Musik: Menü ruhig, Run treibend; Pause und Game Over still
  music(
    state === 'PLAYING' && !frozen && dieT <= 0 ? 'run' : state === 'STARTING' ? 'run' : state === 'MENU' || state === 'SHOP' || state === 'MISSIONS' ? 'menu' : 'off',
    state === 'PLAYING' ? musicX : 0,
  );

  if (bootFrames < 150 && ++bootFrames === 150) lsSet(GFX_BOOT, 'ok'); // Bild steht stabil
  groundShadow?.update();
  post.render(scene, camera, rdt, state === 'PLAYING' && (pw.t.boost > 0 || hs.active) ? 1 : 0);
  requestAnimationFrame(loop);
}
requestAnimationFrame((t) => {
  last = t;
  loop(t);
});
