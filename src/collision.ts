// Kollision (SPEC §8) + Verfolger-Logik Chase/Danger (SPEC §9). Keine Allocations im Update.
import { CFG } from './config';
import type { Player } from './player';
import type { VisualRig } from './rigs';
import { obstacles, OBS_TOUCHED, OBS_PASSED, OBS_INLANE, OBS_AIR, OBS_ROLL, OBS_LEFT, OBS_NEAR, OBS_NEARED, type Obstacle } from './world';

export type Hit = 'none' | 'stumble' | 'crash' | 'smash';

const CHECK_Z = 8; // nur Hindernisse mit |z| < 8
const GRACE_T = 0.4; // Schonzeit nach Stumble

// Spieler-x-Ausdehnung im Vorframe (Hindernisse bewegen sich nicht in x -> reicht für "Vorframe-Überlappung")
let prevMinX = 0;
let prevMaxX = 0;
let graceT = 0;
let smashed: Obstacle | null = null;

/** Das zuletzt getroffene Hindernis (smash/stumble/crash); main gibt es per `smashObstacle` an den Pool zurück. */
export function smashedObstacle(): Obstacle | null {
  return smashed;
}

/** Prüft Bali gegen aktive Hindernisse. `boosting` -> unverwundbar, Berührung = 'smash'. */
export function checkCollision(p: Player, boosting: boolean, danger: boolean): Hit {
  const b = p.box;
  let hit: Hit = 'none';
  smashed = null;

  if (graceT <= 0) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      const ob = o.box;
      if (ob.max.z < -CHECK_Z || ob.min.z > CHECK_Z) continue;
      // Begehbarer Zug (T/R, nicht O): wer auf/über dem Dach ist, kollidiert nicht (SPEC_V2 §6.5)
      const walk = o.type === 'train' && !o.oncoming;
      if (walk && b.min.y >= ob.max.y - CFG.STEP_MAX) continue;
      // Rampe (ohne Hitbox): seitliches Einscheren unterhalb der Rampenfläche = Side-Clip
      if (walk && o.ramp && rampClip(o, p)) {
        hit = danger ? 'crash' : 'stumble';
        smashed = o;
        break;
      }
      if (
        b.max.x <= ob.min.x ||
        b.min.x >= ob.max.x ||
        b.max.y <= ob.min.y ||
        b.min.y >= ob.max.y ||
        b.max.z <= ob.min.z ||
        b.min.z >= ob.max.z
      )
        continue;

      if (boosting) {
        hit = 'smash';
        smashed = o;
        break;
      }
      const prevOverlapX = prevMaxX > ob.min.x && prevMinX < ob.max.x;
      if (p.switching && o.lane === p.lane && !prevOverlapX) {
        hit = danger ? 'crash' : 'stumble';
      } else {
        hit = 'crash';
      }
      smashed = o;
      break;
    }
  }

  if (smashed && hit !== 'smash') smashed.flags |= OBS_TOUCHED;
  if (hit === 'stumble') graceT = GRACE_T;
  prevMinX = b.min.x;
  prevMaxX = b.max.x;
  return hit;
}

// ---- Passieren (Missions-Ereignisse dodge / barrierJump / gateRoll) ----
/** Zähler seit dem letzten `takePasses` (vorbelegt, keine Allocations). */
export const passes = { dodge: 0, barrierJump: 0, gateRoll: 0, near: 0 };
/** Knapp vorbei: Spur erst verlassen, als das Hindernis weniger als so viele Sekunden entfernt war. */
export const NEAR_T = 0.3;
const WATCH_Z = 15; // ab hier zählt "war in Balis Spur" als Ausweichen

/**
 * Nach `checkCollision` aufrufen: merkt sich je Hindernis, ob es in Balis Spur lag und ob Bali es
 * in der Luft / in der Rolle überquert hat; zählt beim Passieren (Hinterkante hinter Bali) unbeschadete.
 * `speed` (m/s) > 0 schaltet den Knapp-vorbei-Bonus ein: Spur erst im letzten Moment verlassen.
 */
export function trackPasses(p: Player, speed = 0): void {
  const b = p.box;
  const air = p.state === 'jump';
  const roll = p.state === 'roll';
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (o.flags & OBS_PASSED) continue;
    const ob = o.box;
    if (ob.max.z < -WATCH_Z) continue;
    if (o.lane === p.lane) o.flags |= OBS_INLANE;
    else if (o.flags & OBS_INLANE && !(o.flags & OBS_LEFT)) {
      o.flags |= OBS_LEFT;
      const gap = -ob.max.z; // Abstand der Vorderkante
      if (speed > 0 && gap > 0 && gap < (speed + o.vz) * NEAR_T) o.flags |= OBS_NEAR;
    }
    // Knapp vorbei: zählt, sobald die Vorderkante Bali erreicht (Bali ist dann schon sicher daneben)
    if ((o.flags & (OBS_NEAR | OBS_NEARED | OBS_TOUCHED)) === OBS_NEAR && ob.max.z > b.min.z) {
      o.flags |= OBS_NEARED;
      if (o.lane !== p.lane) passes.near++;
    }
    // Überlappung in x und z: Luft/Rolle merken
    if (b.max.x > ob.min.x && b.min.x < ob.max.x && b.max.z > ob.min.z && b.min.z < ob.max.z) {
      if (air) o.flags |= OBS_AIR;
      if (roll) o.flags |= OBS_ROLL;
    }
    if (ob.min.z > b.max.z) {
      o.flags |= OBS_PASSED;
      if (o.flags & OBS_TOUCHED) continue;
      if (o.flags & OBS_INLANE) passes.dodge++;
      if ((o.type === 'barrier' || o.type === 'field') && o.flags & OBS_AIR) passes.barrierJump++;
      else if (o.type === 'gate' && o.flags & OBS_ROLL) passes.gateRoll++;
    }
  }
}

/** Spieler wechselt in die Rampenspur und steckt mehr als STEP_MAX unter der Rampenfläche. */
function rampClip(o: Obstacle, p: Player): boolean {
  if (!p.switching || o.lane !== p.lane) return false;
  const b = p.box;
  const hw = CFG.TRAIN.hit.w / 2;
  const x = o.lane * CFG.LANE_W;
  if (b.max.x <= x - hw || b.min.x >= x + hw) return false;
  if (prevMaxX > x - hw && prevMinX < x + hw) return false; // war schon drin (kein Einscheren)
  // Rampenhöhe unter Balis Mitte (z = 0), wie getGroundHeight
  const front = o.box.max.z;
  if (front >= 0 || front + CFG.RAMP_LEN <= 0) return false;
  const h = CFG.ROOF_H * (1 + front / CFG.RAMP_LEN);
  return b.min.y < h - CFG.STEP_MAX;
}

// =====================================================================
// Verfolger (SPEC §9)
// =====================================================================
const GAP_START = 1.15;
const GAP_AWAY = 9;
const GAP_DANGER = 0.95;
const GAP_CATCH = 0.6;
const START_DUR = 2.5;
const DANGER_IN = 0.25;
const DANGER_OUT = 1.0;
const CATCH_DUR = 0.3;
const VISIBLE_GAP = 3.6; // weiter weg = hinter der Kamera (z 4.1) -> ausblenden
// Seitlicher Versatz, damit der 2.1-m-Verfolger Bali im Kamerabild nicht verdeckt
const SIDE_OFFSET = 1.3;
const SIDE_OFFSET_CATCH = 0.55;
const X_DAMP = 6;
// Etwas kleiner als gebaut (rund 1,75 m): bleibt bedrohlich, nimmt aber neben der nahen Kamera weniger Bild ein. Nur Optik.
const CHASER_SCALE = 0.82;

type ChaseMode = 'idle' | 'lurk' | 'chase' | 'danger' | 'caught';

let rig: VisualRig | null = null;
let mode: ChaseMode = 'idle';
let gap = GAP_AWAY;
let gapFrom = GAP_AWAY;
let gapTo = GAP_AWAY;
let gapT = 1;
let gapDur = 1;
let dangerT = 0;
let cx = 0;
let side = 1;
let speed01 = 0;
let survived = 0;
let lurkX = 0;
let lunge = false; // Startfahrt: x läuft mit dem Abstand vom Lauer-Platz zur Seite

function tweenGap(to: number, dur: number): void {
  gapFrom = gap;
  gapTo = to;
  gapT = 0;
  gapDur = dur;
}

/** Verfolger-Rig registrieren (einmal beim Start). */
export function initChaser(r: VisualRig): void {
  rig = r;
  r.root.scale.setScalar(CHASER_SCALE);
  resetChaser();
}

/** Zurück in Ruhe: unsichtbar, keine Gefahr, keine Schonzeit. */
export function resetChaser(): void {
  mode = 'idle';
  lunge = false;
  gap = gapFrom = gapTo = GAP_AWAY;
  gapT = 1;
  dangerT = 0;
  graceT = 0;
  survived = 0;
  smashed = null;
  cx = 0;
  side = 1;
  prevMinX = -CFG.PLAYER_BOX.w / 2;
  prevMaxX = CFG.PLAYER_BOX.w / 2;
  if (rig) {
    rig.root.visible = false;
    rig.root.position.set(0, 0, GAP_AWAY);
  }
}

/** Menü (Task 10): lauert sichtbar bei `(x, z = gap)` hinter Bali (Rig-State 'lurk'). */
export function lurkChaser(gapZ: number, x: number): void {
  mode = 'lurk';
  gap = gapFrom = gapTo = gapZ;
  gapT = 1;
  dangerT = 0;
  side = -1; // hechtet auf die Seite, die der Kameraschwenk (über +x) nicht kreuzt
  cx = lurkX = x;
}

/** Startfahrt (Task 10): hechtet in `dur` s aus dem Lauern auf Start-Abstand vor. */
export function lungeChaser(dur: number): void {
  mode = 'chase';
  lunge = true;
  tweenGap(GAP_START, dur);
}

/** Start-Jagd: sichtbar bei 2.2 m, fällt in 2.5 s auf 9 m zurück. */
export function startChase(): void {
  mode = 'chase';
  lunge = false;
  gap = GAP_START; // nach lungeChaser bereits erreicht -> kein Sprung
  tweenGap(GAP_AWAY, START_DUR);
}

/** Danger-State nach Stumble: ran auf 1.8 m, bleibt `t` (Anzug Shadow: 4.0 s). */
export function triggerDanger(t: number = CFG.DANGER_T): void {
  if (mode === 'caught') return;
  mode = 'danger';
  dangerT = t;
  tweenGap(GAP_DANGER, DANGER_IN);
}

/** Boost: Danger-State sofort beenden, Verfolger fällt zurück (zählt als überlebt). */
export function endDanger(): void {
  if (mode !== 'danger') return;
  dangerT = 0;
  mode = 'chase';
  survived++;
  tweenGap(GAP_AWAY, DANGER_OUT);
}

/** Danger-States, die seit dem letzten Aufruf ohne Fang zu Ende gingen (Missions-Ereignis). */
export function takeDangerSurvived(): number {
  const n = survived;
  survived = 0;
  return n;
}

export function isDanger(): boolean {
  return mode === 'danger';
}

/** Game Over: Verfolger fängt Bali (gap -> 0.6, Fang-Pose). */
export function catchPlayer(): void {
  mode = 'caught';
  dangerT = 0;
  tweenGap(GAP_CATCH, CATCH_DUR);
}

/** Zweite Chance: Bali reißt sich los, der Verfolger fällt wieder zurück. */
export function releaseChaser(): void {
  mode = 'chase';
  dangerT = 0;
  graceT = 0;
  smashed = null;
  tweenGap(GAP_AWAY, DANGER_OUT);
}

/** Optional: Tempo für die Laufanimation (0..1). */
export function setChaserSpeed01(s: number): void {
  speed01 = s;
}

/** Bewegt den Verfolger hinter Bali (z = +gap) und zählt Danger/Schonzeit herunter. */
export function updateChaser(dt: number, p: Player): void {
  if (graceT > 0) graceT -= dt;

  if (mode === 'danger') {
    dangerT -= dt;
    if (dangerT <= 0) {
      dangerT = 0;
      mode = 'chase';
      survived++;
      tweenGap(GAP_AWAY, DANGER_OUT);
    }
  }

  if (gapT < 1) {
    gapT = Math.min(1, gapT + dt / gapDur);
    const e = gapT * gapT * (3 - 2 * gapT);
    gap = gapFrom + (gapTo - gapFrom) * e;
  }

  if (!rig) return;
  const r = rig.root;
  r.visible = mode === 'lurk' || (mode !== 'idle' && gap < VISIBLE_GAP); // im Menü lauert er weiter hinten, bleibt aber sichtbar

  // Seite wählen: Richtung Fahrbahnmitte (Spur +1 -> links, sonst rechts)
  if (mode === 'lurk') side = -1;
  else if (p.lane > 0) side = -1;
  else if (p.lane < 0) side = 1;
  const off = mode === 'caught' ? SIDE_OFFSET_CATCH : SIDE_OFFSET;
  const tx = mode === 'lurk' ? lurkX : p.x + side * off;
  if (lunge) {
    const e = gapT * gapT * (3 - 2 * gapT);
    cx = lurkX + (tx - lurkX) * e;
    if (gapT >= 1) lunge = false;
  } else cx += (tx - cx) * (1 - Math.exp(-X_DAMP * dt));
  r.position.set(cx, 0, gap);
  // leicht zu Bali hindrehen
  r.rotation.y = mode === 'caught' ? side * 0.35 : side * 0.12;

  if (r.visible || mode === 'caught') rig.update(dt, mode === 'caught' ? 'catch' : mode === 'lurk' ? 'lurk' : 'chase', speed01);
}
