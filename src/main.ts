// Bootstrap, Renderer, Game-Loop, State-Machine (Task 1/2/4), Münzen/Boost/Score/Tempo (Task 5),
// Toon/Krümmung, Zonen-Licht, Speedlines, Dach-Kamera (Task 8)
import './style.css';
import * as THREE from 'three';
import { CFG, type GameState } from './config';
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
} from './world';
import { initCamera, updateCamera, shake, hitstop, stepHitstop, popup, resetFx, updateSpeedlines } from './fx';
import { initInput, clearInput } from './input';
import { proceduralFactory, toonify } from './rigs';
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
} from './collision';
import { initUI, setHud, setHudVisible, loadBest } from './ui';
import { getSave, type SuitId } from './save';
import * as economy from './economy';
import * as missions from './missions';

const frame = document.getElementById('frame') as HTMLDivElement;

// ---- Touch-Lock (SPEC §5) ----
const block = (e: Event): void => {
  if (e.cancelable) e.preventDefault();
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
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CFG.DPR_MAX));
renderer.setClearColor(0x000000, 0); // transparent -> CSS-Himmelverlauf scheint durch
frame.prepend(renderer.domElement);

// ---- Szene ----
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(CFG.COLORS.skyHorizon, CFG.FOG_NEAR, CFG.FOG_FAR);

const hemi = new THREE.HemisphereLight(CFG.COLORS.skyTop, CFG.COLORS.green2, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(4, 10, 6);
scene.add(sun);

const camera = initCamera(9 / 16);
initWorld(scene, proceduralFactory, { hemi, sun, frame });

// ---- Bali ----
const bali = proceduralFactory.bali();
scene.add(bali.root);
const player = createPlayer(bali);
// Aktiver Anzug aus dem Save; Wechsel (Shop/Konsole) wird pro Frame übernommen
let suit = getSave().data.suits.active;
bali.setSuit(suit);

// ---- Verfolger ----
const chaser = proceduralFactory.chaser();
scene.add(chaser.root);
initChaser(chaser);

// Gradient-Map + Horizont-Krümmung auf alles in der Szene (Partikel krümmen sich selbst)
toonify(scene);

// ---- State-Machine (SPEC §6) ----
let state: GameState = 'MENU';
let dist = 0;
let coins = 0;
let score = 0;
let boostT = 0; // Rest-Boostzeit (> 0 = unverwundbar)
let boostEnv = 0; // 0..1 weicher Tempofaktor-Verlauf
let boostGraceT = 0; // Schonzeit nach Boost-Ende
let best = 0;
let newBest = false;
let overT = 0; // Zeit seit Game Over (Tap-Sperre, Nachlauf-Animation)
let swallowT = 0; // kurz nach Start/Resume: Eingaben verwerfen (Start-Tap löst keine Aktion aus)
let roofPopT = 0; // Sperre für WHOOSH! beim Erreichen eines Dachs
let god = false; // nur DEV: unverwundbar
let frozen = false; // nur DEV: Standbild ohne Overlay
const RESTART_LOCK_T = 0.5;
const SWALLOW_T = 0.12;
const OVER_ANIM_T = 1.5;

// TEMP(Task 7): minimales Text-Overlay, das volle Comic-UI kommt in ui.ts
const ui = document.getElementById('ui') as HTMLDivElement;
initUI(ui);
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
    boost: () => startBoost(),
    freeze: (on = true) => {
      frozen = on;
    },
  };
}
const overlay = document.createElement('div');
overlay.style.cssText =
  'position:absolute;left:0;right:0;bottom:18%;text-align:center;white-space:pre-line;' +
  'font:900 30px/1.25 system-ui,sans-serif;color:#fff;text-shadow:2px 2px 0 #0b0b10;pointer-events:none';
ui.appendChild(overlay);
function showOverlay(s: GameState): void {
  overlay.textContent =
    s === 'MENU'
      ? 'BALI RUN\nBEST ' + best + '\nTAP / SPACE'
      : s === 'PAUSED'
        ? 'PAUSE\nTAP / P'
        : s === 'GAME_OVER'
          ? 'GAME OVER\nSCORE ' + score + '\n' + (newBest ? 'NEW BEST!' : 'BEST ' + best) + '\nTAP / R'
          : '';
  setHudVisible(s !== 'MENU');
}

// Tempo-Kurve (SPEC §4): log, gedeckelt bei MAX_SPEED ab SPEED_DIST
const SPEED_LN_MAX = Math.log(1 + CFG.SPEED_DIST / CFG.SPEED_K);
function speedAt(d: number): number {
  const f = Math.min(1, Math.log(1 + d / CFG.SPEED_K) / SPEED_LN_MAX);
  return CFG.BASE_SPEED + (CFG.MAX_SPEED - CFG.BASE_SPEED) * f;
}

function startBoost(): void {
  boostT = CFG.BOOST_T;
  boostGraceT = 0;
  endDanger(); // Verfolger fällt zurück
  popup('BOOST!');
}

function setState(s: GameState): void {
  state = s;
  showOverlay(s);
}

/** Neuer Run ohne Reload: Pools/Zustände zurücksetzen, nichts neu erzeugen. */
function startRun(): void {
  resetWorld();
  resetPlayer(player);
  resetChaser();
  resetFx();
  clearInput();
  dist = 0;
  coins = 0;
  score = 0;
  boostT = 0;
  boostEnv = 0;
  boostGraceT = 0;
  newBest = false;
  overT = 0;
  swallowT = SWALLOW_T;
  startChase();
  setState('PLAYING');
}

let lastGround = 0;

function gameOver(): void {
  shake(CFG.SHAKE_CRASH);
  catchPlayer();
  // Münzen als Blitze gutschreiben, Highscore/Statistik, run-Missionen zurücksetzen
  newBest = economy.creditRun(coins, score, dist).newBest;
  missions.missionsEndRun();
  best = loadBest();
  overT = 0;
  setState('GAME_OVER');
}

function onMeta(k: 'pause' | 'restart' | 'start'): void {
  switch (state) {
    case 'MENU':
      if (k === 'start') startRun();
      break;
    case 'PLAYING':
      if (k === 'pause') {
        clearInput();
        setState('PAUSED');
      }
      break;
    case 'PAUSED':
      if (k === 'pause' || k === 'start') {
        clearInput();
        swallowT = SWALLOW_T;
        setState('PLAYING');
      }
      break;
    case 'GAME_OVER':
      if ((k === 'restart' || k === 'start') && overT >= RESTART_LOCK_T) startRun();
      break;
  }
}

initInput(frame, onMeta);
// Maus-Klick (Desktop) zählt wie ein Tap
frame.addEventListener('pointerdown', (e: PointerEvent) => {
  if (e.pointerType === 'mouse') onMeta('start');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'PLAYING') {
    clearInput();
    setState('PAUSED');
  }
});
showOverlay(state);

// ---- Resize aus #frame ----
function resize(): void {
  const w = Math.max(1, frame.clientWidth);
  const h = Math.max(1, frame.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CFG.DPR_MAX));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(frame);
resize();

// ---- Loop ----
let last = performance.now();

function loop(now: number): void {
  const rdt = Math.min((now - last) / 1000, CFG.DT_MAX);
  last = now;

  const su = getSave().data.suits.active;
  if (su !== suit) {
    suit = su;
    bali.setSuit(su);
  }

  if (state === 'MENU') {
    bali.update(rdt, 'idle', 0);
  } else if (state === 'PLAYING' && !frozen) {
    if (swallowT > 0) {
      swallowT -= rdt;
      clearInput();
    }
    const dt = stepHitstop(rdt); // Hitstop: dt = 0
    const baseSpeed = speedAt(dist);
    const speed01 = (baseSpeed - CFG.BASE_SPEED) / (CFG.MAX_SPEED - CFG.BASE_SPEED);
    if (dt > 0) {
      // Boost: Restzeit, weicher Tempofaktor, danach kurze Schonzeit
      if (boostT > 0) {
        boostT -= dt;
        if (boostT <= 0) {
          boostT = 0;
          boostGraceT = CFG.BOOST_GRACE_T;
        }
      } else if (boostGraceT > 0) boostGraceT -= dt;
      if (boostT > 0) boostEnv = Math.min(1, boostEnv + dt / CFG.BOOST_IN);
      else boostEnv = Math.max(0, boostEnv - dt / CFG.BOOST_OUT);
      const e = boostEnv * boostEnv * (3 - 2 * boostEnv);
      const speed = baseSpeed * (1 + (CFG.BOOST_MULT - 1) * e);
      const dz = speed * dt;

      dist += dz;
      updateWorld(dt, speed, dist);
      updatePlayer(player, dt);

      let hit = checkCollision(player, boostT > 0 || boostGraceT > 0, isDanger());
      if (import.meta.env.DEV && god && hit !== 'smash') hit = 'none';
      if (hit === 'smash') {
        const o = smashedObstacle();
        if (o) smashObstacle(o);
        shake(CFG.SHAKE_SMASH);
        popup('ZAP!');
      } else if (hit === 'stumble') {
        stumblePlayer(player);
        triggerDanger();
        hitstop(CFG.HITSTOP_T);
        shake(CFG.SHAKE_STUMBLE);
        popup('CRASH!');
      } else if (hit === 'crash') {
        player.state = 'stumble';
        gameOver();
      }

      if (state === 'PLAYING') {
        coins += collectCoins(player, dist, dz);
        if (collectPowerup(player, dist, dz)) startBoost();
        score = Math.floor(dist) + coins * 10;
      }

      // Aufs Dach gelaufen: WHOOSH!
      if (roofPopT > 0) roofPopT -= dt;
      if (player.groundY >= CFG.ROOF_H && player.y >= CFG.ROOF_H - 0.01 && roofPopT <= 0 && player.state !== 'jump') {
        if (lastGround < CFG.ROOF_H - 0.01) popup('WHOOSH!');
        roofPopT = 2.5;
      }
      lastGround = player.groundY;

      updateChaser(dt, player);
      bali.update(dt, boostT > 0 && player.state === 'run' ? 'boost' : player.state, speed01);
    }
    setHud(score, dist, coins, boostT / CFG.BOOST_T);
    updateSpeedlines(speed01, boostT > 0);
    updateCamera(dt, player.x, player.y, speed01, boostT > 0, player.groundY);
  } else if (state === 'GAME_OVER') {
    // Nachlauf: Shake klingt ab, Verfolger packt zu, Bali erstarrt vor Schreck
    overT += rdt;
    if (overT < OVER_ANIM_T) {
      updateChaser(rdt, player);
      bali.update(rdt, 'caught', 0);
    }
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    updateSpeedlines(0, false);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame((t) => {
  last = t;
  loop(t);
});
