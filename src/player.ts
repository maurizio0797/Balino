// Bali-Controller: reine Logik (SPEC §7, §11). Positioniert nur rig.root.
import * as THREE from 'three';
import { CFG, type Action, type RigState } from './config';
import { consume } from './input';
import type { VisualRig } from './rigs';
import { getGroundHeight, groundIsRamp } from './world';

export interface Player {
  lane: number;
  x: number;
  y: number;
  state: RigState;
  switching: boolean;
  fromLane: number;
  bank: number;
  /** Bodenhöhe unter Bali (0 Straße, Rampe, ROOF_H auf Zugdach), SPEC_V2 §6.5 */
  groundY: number;
  /** Dauer eines Spurwechsels (Anzug Shadow: LANE_TIME × 0.85) */
  laneTime: number;
  /** In diesem Frame ausgeführte Aktion (Ton, Task 11), sonst null */
  act: Action | null;
  box: THREE.Box3;
}

interface PlayerInternal extends Player {
  rig: VisualRig;
  vy: number;
  grounded: boolean;
  fastFall: boolean;
  rolling: boolean;
  rollT: number;
  laneT: number; // 0..1 Fortschritt Spurwechsel
  laneDur: number;
  laneDir: number;
  fromX: number;
  wobbleT: number;
  wobbleDir: number;
  sq: number; // Squash(-)/Stretch(+)
  sqV: number;
  stumbleT: number; // Rig-State 'stumble' aktiv
}

const WOBBLE_T = 0.2;
const WOBBLE_AMP = 0.12;
const BANK_MAX = 0.32;
const STUMBLE_T = 0.35;

let cur: PlayerInternal; // für das allocation-freie `can`

function canDo(a: Action): boolean {
  const p = cur;
  switch (a) {
    case 'left':
    case 'right':
      return !p.switching;
    case 'up':
      return p.grounded;
    case 'down':
      return p.grounded || !p.fastFall;
  }
}

export function createPlayer(rig: VisualRig): Player {
  const p: PlayerInternal = {
    lane: 0,
    x: 0,
    y: 0,
    state: 'run',
    switching: false,
    fromLane: 0,
    bank: 0,
    groundY: 0,
    laneTime: CFG.LANE_TIME,
    act: null,
    box: new THREE.Box3(),
    rig,
    vy: 0,
    grounded: true,
    fastFall: false,
    rolling: false,
    rollT: 0,
    laneT: 0,
    laneDur: CFG.LANE_TIME,
    laneDir: 0,
    fromX: 0,
    wobbleT: 0,
    wobbleDir: 0,
    sq: 0,
    sqV: 0,
    stumbleT: 0,
  };
  resetPlayer(p);
  return p;
}

export function resetPlayer(pp: Player): void {
  const p = pp as PlayerInternal;
  p.lane = 0;
  p.fromLane = 0;
  p.x = 0;
  p.y = 0;
  p.state = 'run';
  p.switching = false;
  p.bank = 0;
  p.groundY = 0;
  p.vy = 0;
  p.grounded = true;
  p.fastFall = false;
  p.rolling = false;
  p.rollT = 0;
  p.laneT = 0;
  p.laneDir = 0;
  p.fromX = 0;
  p.wobbleT = 0;
  p.sq = 0;
  p.sqV = 0;
  p.stumbleT = 0;
  p.act = null;
  applyBox(p);
  applyRoot(p);
}

/** Side-Clip: weich zurück auf die Ausgangsspur (LANE_TIME·1.5), kurz Rig-State 'stumble'. */
export function stumblePlayer(pp: Player): void {
  const p = pp as PlayerInternal;
  const back = p.fromLane;
  p.fromLane = p.lane;
  p.fromX = p.x;
  p.laneDir = back < p.lane ? -1 : back > p.lane ? 1 : -p.laneDir;
  p.lane = back;
  p.laneT = 0;
  p.laneDur = p.laneTime * 1.5;
  p.switching = true;
  p.stumbleT = STUMBLE_T;
  p.state = 'stumble';
}

function startRoll(p: PlayerInternal): void {
  p.rolling = true;
  p.rollT = CFG.ROLL_TIME;
}

function land(p: PlayerInternal, y: number): void {
  p.y = y;
  p.vy = 0;
  p.grounded = true;
  p.sq = -0.3; // Squash bei Landung
  p.sqV = 0;
  if (p.fastFall) startRoll(p); // nahtlos in die Rolle
  p.fastFall = false;
}

function doAction(p: PlayerInternal, a: Action): void {
  if (a === 'left' || a === 'right') {
    const dir = a === 'left' ? -1 : 1;
    const target = p.lane + dir;
    if (target < -1 || target > 1) {
      p.wobbleT = WOBBLE_T;
      p.wobbleDir = dir;
      return;
    }
    p.fromLane = p.lane;
    p.fromX = p.x;
    p.lane = target;
    p.laneDir = dir;
    p.laneT = 0;
    p.laneDur = p.laneTime;
    p.switching = true;
  } else if (a === 'up') {
    p.rolling = false; // Sprung bricht Rolle ab
    p.grounded = false;
    p.fastFall = false;
    p.vy = CFG.JUMP_V;
    p.sq = 0.28; // Stretch beim Absprung
    p.sqV = 0;
  } else {
    if (p.grounded) {
      startRoll(p);
    } else {
      p.fastFall = true;
      if (p.vy > CFG.FASTFALL_V) p.vy = CFG.FASTFALL_V;
    }
  }
}

function applyBox(p: PlayerInternal): void {
  const B = CFG.PLAYER_BOX;
  const h = p.rolling ? CFG.PLAYER_ROLL_H : B.h;
  p.box.min.set(p.x - B.w / 2, p.y, -B.d / 2);
  p.box.max.set(p.x + B.w / 2, p.y + h, B.d / 2);
}

function applyRoot(p: PlayerInternal): void {
  const r = p.rig.root;
  let wob = 0;
  if (p.wobbleT > 0) {
    const f = 1 - p.wobbleT / WOBBLE_T;
    wob = p.wobbleDir * WOBBLE_AMP * Math.sin(f * Math.PI * 2) * (1 - f);
  }
  r.position.set(p.x + wob, p.y, 0);
  r.userData.groundY = p.groundY; // Blob-Schatten liegt auf Rampe/Dach
  r.rotation.set(0, -p.bank * 0.5, -p.bank - wob * 1.5);
  const s = p.sq;
  r.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
}

export function updatePlayer(pp: Player, dt: number): void {
  const p = pp as PlayerInternal;

  // 1) Spurwechsel voranbringen (vor dem Buffer, damit Folge-Wischer im selben Frame greifen)
  if (p.switching) {
    p.laneT += dt / p.laneDur;
    if (p.laneT >= 1) {
      p.laneT = 1;
      p.switching = false;
    }
    const t = p.laneT;
    // ease-out cubic; Rückfedern nach Stumble weicher (smoothstep)
    const e = p.stumbleT > 0 ? t * t * (3 - 2 * t) : 1 - (1 - t) * (1 - t) * (1 - t);
    const toX = p.lane * CFG.LANE_W;
    p.x = p.fromX + (toX - p.fromX) * e;
  }

  // 2) Gepufferte Aktion
  cur = p;
  const a = consume(canDo);
  p.act = a;
  if (a !== null) doAction(p, a);

  // 3) Vertikal: Boden = getGroundHeight(Zielspur, 0). Steigt er (Rampe / Stufe ≤ STEP_MAX), folgt y sofort;
  // eine höhere Kante bleibt eine Wand (Kollision entscheidet). Fällt er weg, fällt Bali mit normaler Schwerkraft.
  const gh = getGroundHeight(p.lane, 0);
  const ramp = groundIsRamp() && !p.switching; // Steigung in der eigenen Spur: nie eine Kante
  if (p.grounded) {
    if (gh > p.y) {
      if (gh - p.y <= CFG.STEP_MAX || ramp) p.y = gh;
    } else if (gh < p.y - 1e-4) {
      p.grounded = false; // Dachende / Spurwechsel nach unten: weich fallen, kein Stumble
      p.vy = 0;
      p.fastFall = false;
    }
  }
  if (!p.grounded) {
    const yPrev = p.y;
    const g = CFG.GRAVITY * (p.fastFall ? CFG.FASTFALL_G : 1);
    p.vy -= g * dt;
    p.y += p.vy * dt;
    // Landen nur, wenn Bali im Vorframe über der Fläche war (sonst Wand -> Kollision)
    if (p.vy <= 0 && p.y <= gh && (yPrev >= gh - CFG.STEP_MAX || ramp)) land(p, gh);
    else if (p.y <= 0) land(p, 0); // Straße trägt immer (z. B. nach Boost durch eine Zugwand)
    else if (p.vy > 0 && ramp && p.y < gh) p.y = gh; // steile Rampe holt Bali im Steigflug ein
  }
  if (p.grounded) p.groundY = p.y;
  else p.groundY = gh <= p.y ? gh : p.groundY;

  // 4) Rolle
  if (p.rolling) {
    p.rollT -= dt;
    if (p.rollT <= 0) p.rolling = false;
  }

  // 5) Zustand
  if (p.stumbleT > 0) p.stumbleT -= dt;
  p.state = p.stumbleT > 0 ? 'stumble' : !p.grounded ? 'jump' : p.rolling ? 'roll' : 'run';

  // 6) Banking (gedämpft), Wackeln, Squash-Feder
  const bankTarget = p.switching ? p.laneDir * BANK_MAX : 0;
  p.bank += (bankTarget - p.bank) * (1 - Math.exp(-22 * dt));
  if (p.wobbleT > 0) p.wobbleT = Math.max(0, p.wobbleT - dt);
  p.sqV += (-320 * p.sq - 16 * p.sqV) * dt;
  p.sq += p.sqV * dt;

  applyBox(p);
  applyRoot(p);
}
