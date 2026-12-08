// Bootstrap, Renderer, Game-Loop, State-Machine (Task 1/2/4), Münzen/Boost/Score/Tempo (Task 5),
// Toon/Krümmung, Zonen-Licht, Speedlines, Dach-Kamera (Task 8),
// Power-Ups, Gadgets, Anzug-Vorteile, Score-Multiplikator, Missions-Tracking (Task 9)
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
  clearAhead,
  setPowerupEvery,
  devPowerup,
  devForcePower,
  devCoins,
  devCoinCount,
  devClearCoins,
  powerGaps,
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
} from './fx';
import { initInput, clearInput, type MetaKey } from './input';
import { proceduralFactory, toonify, createPowerFx } from './rigs';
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
} from './collision';
import { initUI, setHud, setHudVisible, loadBest, setPowers, setGadgets, setHeadstart } from './ui';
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
const powerFx = createPowerFx(bali.root); // Kuppel, Schockwelle, Magnet-Feld (vor toonify -> Krümmung)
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
const pw = createPowers(); // Timer Boost/Magnet/Schild/2x + Schutz nach Schild
let boostEnv = 0; // 0..1 weicher Tempofaktor-Verlauf
let boostGraceT = 0; // Schonzeit nach Boost-Ende
let best = 0;
let newBest = false;
let overT = 0; // Zeit seit Game Over (Tap-Sperre, Nachlauf-Animation)
let swallowT = 0; // kurz nach Start/Resume: Eingaben verwerfen (Start-Tap löst keine Aktion aus)
let roofPopT = 0; // Sperre für WHOOSH! beim Erreichen eines Dachs
let god = false; // nur DEV: unverwundbar
let frozen = false; // nur DEV: Standbild ohne Overlay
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
let evT = 0;
let lastDistEv = 0;
let lastScoreEv = 0;
const EV_T = 0.25;
const HS_OUT = 0.5;
const HS_FOV = 10;
const RESTART_LOCK_T = 0.5;
const SWALLOW_T = 0.12;
const OVER_ANIM_T = 1.5;

// TEMP(Task 7): minimales Text-Overlay, das volle Comic-UI kommt in ui.ts
const ui = document.getElementById('ui') as HTMLDivElement;
initUI(ui, () => tryHeadstart());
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
          ? 'GAME OVER\nSCORE ' + score + '\n+' + lastPayout + ' BLITZE\n' + (newBest ? 'NEW BEST!' : 'BEST ' + best) + '\nTAP / R'
          : '';
  setHudVisible(s !== 'MENU');
  if (s !== 'PLAYING') setHeadstart(0);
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
  if (k === 'boost') startBoost(dur);
  else {
    activatePower(pw, k, dur);
    popup(k === 'magnet' ? 'MAGNET!' : k === 'double' ? '2X!' : 'SHIELD!');
  }
  evPowerup++;
}

/** Notfall-Schild (Doppel-Tap / E / Shift): nur mit Bestand und ohne aktives Schild. */
function tryEmergencyShield(): void {
  if (state !== 'PLAYING' || isActive(pw, 'shield')) return;
  if (!economy.useGadget('emergencyShield')) return;
  activateEmergency(pw);
  evPowerup++;
}

/** Turbo-Headstart (Button / Q): nur in den ersten 3.5 s, einmal pro Run. */
function tryHeadstart(): void {
  if (state !== 'PLAYING') return;
  if (!headstartAvailable(runT, getSave().data.gadgets.headstart, hsUsed)) return;
  if (!economy.useGadget('headstart')) return;
  hsUsed = true;
  hsFrom = dist;
  startHeadstart(hs);
  hsEnv = 1;
  endDanger();
  evPowerup++;
  shake(CFG.SHAKE_SMASH * 2);
  popup('BOOST!');
}

/** Missions-Ereignisse melden (gebündelt), Abschlüsse als Toast; Set-Wechsel hebt den Multiplikator. */
function reportMissions(force: boolean): void {
  if (evCoin > 0) showDone(missions.missionEvent('coin', evCoin));
  evCoin = 0;
  if (passes.dodge > 0) showDone(missions.missionEvent('dodge', passes.dodge));
  if (passes.barrierJump > 0) showDone(missions.missionEvent('barrierJump', passes.barrierJump));
  if (passes.gateRoll > 0) showDone(missions.missionEvent('gateRoll', passes.gateRoll));
  passes.dodge = passes.barrierJump = passes.gateRoll = 0;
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
  for (let i = 0; i < done.length; i++) toast('MISSION!', done[i].text, '+' + done[i].reward);
  const m = missions.missionMultiplier();
  if (m !== missionMult) {
    missionMult = m;
    mult = scoreMult(missionMult, suitFx.multBonus);
    toast('SET KOMPLETT!', 'Multiplikator x' + mult, '', '#86efac');
  }
}

function setState(s: GameState): void {
  state = s;
  showOverlay(s);
}

/** Neuer Run ohne Reload: Pools/Zustände zurücksetzen, nichts neu erzeugen. */
function startRun(): void {
  // Anzug-Vorteile (SPEC_V2 §3.2) gelten ab Run-Start
  suitFx = economy.suitEffects(getSave().data.suits.active);
  player.laneTime = CFG.LANE_TIME * suitFx.laneTimeMult;
  setPowerupEvery(CFG.POWERUP_EVERY * suitFx.powerupSpawnMult);
  missionMult = missions.missionMultiplier();
  mult = scoreMult(missionMult, suitFx.multBonus);
  resetWorld();
  resetPlayer(player);
  resetChaser();
  resetFx();
  clearInput();
  dist = 0;
  coins = 0;
  score = 0;
  resetPowers(pw);
  powerFx.reset();
  clearToasts();
  boostEnv = 0;
  boostGraceT = 0;
  smashBonus = 0;
  runT = 0;
  hs.active = false;
  hsUsed = false;
  hsEnv = 0;
  hsInvT = 0;
  evCoin = evPowerup = evSmash = 0;
  evT = 0;
  lastDistEv = lastScoreEv = 0;
  passes.dodge = passes.barrierJump = passes.gateRoll = 0;
  takeDangerSurvived();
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
  // letzte Missions-Ereignisse, dann Münzen als Blitze gutschreiben (Solar ×1.2), run-Missionen zurücksetzen
  reportMissions(true);
  const res = economy.creditRun(coins, score, dist);
  newBest = res.newBest;
  lastPayout = res.payout;
  missions.missionsEndRun();
  best = loadBest();
  overT = 0;
  setState('GAME_OVER');
}

function onMeta(k: MetaKey): void {
  if (k === 'shield') return tryEmergencyShield();
  if (k === 'headstart') return tryHeadstart();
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

      const turbo = hs.active || hsEnv > 0;
      const shielded = pw.invulnT > 0 || turbo || hsInvT > 0;
      let hit = checkCollision(player, boosting || boostGraceT > 0 || shielded, isDanger());
      if (import.meta.env.DEV && god && hit !== 'smash') hit = 'none';
      if (hit === 'smash') {
        const o = smashedObstacle();
        if (o) smashObstacle(o);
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
        hitstop(CFG.HITSTOP_T);
        shake(CFG.SHAKE_STUMBLE);
        popup('SHIELD!');
      } else if (hit === 'stumble') {
        stumblePlayer(player);
        triggerDanger(suitFx.dangerT);
        hitstop(CFG.HITSTOP_T);
        shake(CFG.SHAKE_STUMBLE);
        popup('CRASH!');
      } else if (hit === 'crash') {
        player.state = 'stumble';
        gameOver();
      }

      if (state === 'PLAYING') {
        trackPasses(player);
        const n = collectCoins(player, dist, dz, pw.t.magnet > 0, dt);
        if (n > 0) {
          const v = n * coinValue(pw); // 2x: doppelt (Blitze + Münz-Score)
          coins += v;
          evCoin += v;
        }
        const k = collectPowerup(player, dist, dz);
        if (k) onPickup(k);
        score = calcScore(dist, coins, mult, smashBonus);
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

      updateChaser(dt, player);
      const fast = boosting || turbo;
      bali.update(dt, fast && player.state === 'run' ? 'boost' : player.state, turbo ? 1 : speed01);
      const sh = pw.t.shield > 0 ? (pw.emergency ? 2 : 1) : 0;
      powerFx.update(dt, sh, pw.t.shield > 0 && pw.t.shield < 2, pw.t.magnet > 0);
    }
    const turbo = hs.active || hsEnv > 0;
    const he = hs.active ? 1 : hsEnv * hsEnv * (3 - 2 * hsEnv);
    setHud(score, dist, coins, mult);
    setPowers(power01(pw, 'boost'), power01(pw, 'magnet'), power01(pw, 'shield'), power01(pw, 'double'), pw.emergency);
    const gd = getSave().data.gadgets;
    setGadgets(gd.emergencyShield);
    setHeadstart(state === 'PLAYING' && headstartAvailable(runT, gd.headstart, hsUsed) ? gd.headstart : 0);
    updateSpeedlines(speed01, pw.t.boost > 0 || turbo, hs.active);
    updateCamera(dt, player.x, player.y, speed01, pw.t.boost > 0 || turbo, player.groundY, HS_FOV * he);
  } else if (state === 'GAME_OVER') {
    // Nachlauf: Shake klingt ab, Verfolger packt zu, Bali erstarrt vor Schreck
    overT += rdt;
    if (overT < OVER_ANIM_T) {
      updateChaser(rdt, player);
      bali.update(rdt, 'caught', 0);
    }
    updateCamera(rdt, player.x, player.y, 0, false, player.groundY);
    updateSpeedlines(0, false);
    powerFx.update(rdt, 0, false, false);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame((t) => {
  last = t;
  loop(t);
});
