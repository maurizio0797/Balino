// Welt: Chunk-Pool und Fahrbahn (Task 1), Muster-Spawner + Hindernis-Pools (Task 3),
// Münzen + Power-Up (Task 5). Kulisse folgt in Task 6.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG } from './config';
import type { AssetFactory } from './rigs';
import type { Player } from './player';

const L = CFG.CHUNK_LEN;
const HALF_ROAD = CFG.ROAD_W / 2;
const EDGE_X = 1.5 * CFG.LANE_W + 0.12; // Randlinie knapp ausserhalb der aeusseren Spur
const RECYCLE_Z = CFG.CHUNK_LEN + 8;

/** Ein Chunk deckt lokal z ∈ [-CHUNK_LEN, 0] ab; group.position.z = Vorderkante (Richtung Kamera). */
const chunks: THREE.Group[] = [];
let frontIdx = 0; // Index des am weitesten entfernten Chunks (kleinstes z)

// ---- Geteilte Geometrien (einmal gebaut, von allen Chunks genutzt) ----
function at(g: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry {
  g.translate(x, y, z);
  return g;
}

function buildAsphalt(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(CFG.ROAD_W, L);
  g.rotateX(-Math.PI / 2);
  return at(g, 0, 0, -L / 2);
}

function buildVerge(): THREE.BufferGeometry {
  // Seitenstreifen links + rechts der Fahrbahn
  const w = 14;
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(w, L);
    g.rotateX(-Math.PI / 2);
    parts.push(at(g, s * (HALF_ROAD + w / 2), -0.02, -L / 2));
  }
  return mergeGeometries(parts)!;
}

function buildBlueDashes(): THREE.BufferGeometry {
  // Gestrichelte Spurlinien zwischen den 3 Spuren; 5 Striche pro Chunk -> nahtlos periodisch
  const dash = 3.6;
  const period = L / 5;
  const parts: THREE.BufferGeometry[] = [];
  for (const x of [-CFG.LANE_W / 2, CFG.LANE_W / 2]) {
    for (let i = 0; i < 5; i++) {
      parts.push(at(new THREE.BoxGeometry(0.14, 0.02, dash), x, 0.012, -(i + 0.5) * period));
    }
  }
  return mergeGeometries(parts)!;
}

function buildOrangeEdges(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(at(new THREE.BoxGeometry(0.16, 0.025, L), s * EDGE_X, 0.013, -L / 2));
  }
  return mergeGeometries(parts)!;
}

function buildRails(): THREE.BufferGeometry {
  // Leitplanken: durchgehender Holm + Pfosten, pro Seite
  const parts: THREE.BufferGeometry[] = [];
  const postGap = L / 6;
  for (const s of [-1, 1]) {
    const x = s * (HALF_ROAD - 0.08);
    parts.push(at(new THREE.BoxGeometry(0.1, 0.22, L), x, 0.62, -L / 2));
    parts.push(at(new THREE.BoxGeometry(0.06, 0.08, L), x, 0.38, -L / 2));
    for (let i = 0; i < 6; i++) {
      parts.push(at(new THREE.BoxGeometry(0.1, 0.72, 0.1), x + s * 0.06, 0.36, -(i + 0.5) * postGap));
    }
  }
  return mergeGeometries(parts)!;
}

export function initWorld(scene: THREE.Scene, f: AssetFactory): void {
  const C = CFG.COLORS;
  const geoAsphalt = buildAsphalt();
  const geoVerge = buildVerge();
  const geoBlue = buildBlueDashes();
  const geoOrange = buildOrangeEdges();
  const geoRails = buildRails();

  const matAsphalt = new THREE.MeshLambertMaterial({ color: C.asphalt });
  const matVerge = new THREE.MeshLambertMaterial({ color: C.green2 });
  const matBlue = new THREE.MeshLambertMaterial({ color: C.laneBlue, emissive: C.laneBlue, emissiveIntensity: 0.9 });
  const matOrange = new THREE.MeshLambertMaterial({ color: C.laneOrange, emissive: C.laneOrange, emissiveIntensity: 0.9 });
  const matRail = new THREE.MeshLambertMaterial({ color: C.rail });

  for (let i = 0; i < CFG.CHUNK_COUNT; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geoVerge, matVerge));
    g.add(new THREE.Mesh(geoAsphalt, matAsphalt));
    g.add(new THREE.Mesh(geoBlue, matBlue));
    g.add(new THREE.Mesh(geoOrange, matOrange));
    g.add(new THREE.Mesh(geoRails, matRail));
    g.matrixAutoUpdate = true;
    chunks.push(g);
    scene.add(g);
  }
  validateAllPatterns();
  initObstacles(scene, f);
  initCoins(scene, f);
  resetWorld();
}

/** Bewegt die Welt Richtung +z. Keine Allocations. `dist` = gelaufene Distanz (Spawner-Bezug). */
export function updateWorld(dt: number, speed: number, dist: number): void {
  const dz = speed * dt;
  for (let i = 0; i < chunks.length; i++) chunks[i].position.z += dz;

  // Recycling: hinterster Chunk exakt an den vordersten anhaengen (keine Float-Drift-Luecke)
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (c.position.z > RECYCLE_Z) {
      c.position.z = chunks[frontIdx].position.z - L;
      frontIdx = i;
    }
  }

  updateSpawner(speed, dist);
  updateObstacles(dt, dist);
  updateCoins(dt, dist);
}

export function resetWorld(): void {
  // Chunk 0 beginnt bei z = CHUNK_LEN (hinter der Kamera), Rest lueckenlos nach -z
  for (let i = 0; i < chunks.length; i++) {
    chunks[i].position.set(0, 0, L - i * L);
  }
  frontIdx = chunks.length - 1;
  resetCoins();
  resetObstacles();
  updateCoins(0, 0);
}

// =====================================================================
// Hindernisse & Muster-Spawner (Task 3, SPEC §10)
// =====================================================================

export type ObstacleType = 'barrier' | 'gate' | 'train';

export interface Obstacle {
  type: ObstacleType;
  /** Spur -1 | 0 | +1 */
  lane: number;
  /** Welt-z der Hitbox-Mitte */
  z: number;
  /** Eigen-Tempo Richtung Spieler (+z), 0 = steht. `O`: TRAIN_ONCOMING_V (ab Aktivierung). */
  vz: number;
  oncoming: boolean;
  /** Hitbox laut CFG, jedes Frame aktualisiert */
  box: THREE.Box3;
  obj: THREE.Object3D;
  // intern
  s: number; // Streckenposition (absolute Distanz) der Hitbox-Mitte bei Spawn
  travel: number; // bisher zurückgelegter Eigen-Weg (Gegenzug)
  halfD: number;
  phase: number;
  body: THREE.Object3D | null;
  onc: THREE.Object3D | null;
}

/** Aktive Hindernisse (gepoolt). Kollision (Task 4) liest `type`, `lane`, `z`, `box`. */
export const obstacles: Obstacle[] = [];

type Cell = '.' | 'B' | 'G' | 'T' | 'O';
/** Münzpfad: Gerade auf freier Spur, Bogen über B, Diagonale zum freien Weg, Bodenlinie unter G. */
type CoinPath = 'line' | 'arc' | 'diag' | 'under';
interface PatternRow {
  /** Abstand zur Vorreihe in Einheiten des (tempo-skalierten) Reihenabstands; erste Reihe 0 */
  dz: number;
  cells: readonly [Cell, Cell, Cell]; // [L, M, R]
}
export interface Pattern {
  name: string;
  /** 0 = leicht (ab Start), 1 = mittel, 2 = schwer */
  level: 0 | 1 | 2;
  rows: PatternRow[];
  /** Münzpfad (Task 5): bestimmt Startspur + Vorlieben; Bögen über gewählte B entstehen immer. */
  coins?: CoinPath;
  need: Record<ObstacleType, number>;
  ok: boolean;
}

function row(dz: number, c: string): PatternRow {
  const v = (ch: string): Cell => {
    if (ch === '.' || ch === 'B' || ch === 'G' || ch === 'T' || ch === 'O') return ch;
    throw new Error(`world: ungültige Zelle "${ch}"`);
  };
  if (c.length !== 3) throw new Error(`world: Reihe "${c}" braucht 3 Zellen`);
  return { dz, cells: [v(c[0]), v(c[1]), v(c[2])] };
}

function pattern(name: string, level: 0 | 1 | 2, rows: PatternRow[], coins?: CoinPath): Pattern {
  const need: Record<ObstacleType, number> = { barrier: 0, gate: 0, train: 0 };
  for (const r of rows)
    for (const c of r.cells) {
      if (c === 'B') need.barrier++;
      else if (c === 'G') need.gate++;
      else if (c === 'T' || c === 'O') need.train++;
    }
  return { name, level, rows, coins, need, ok: true };
}

/** Kuratierte Muster (SPEC §10). Werden beim Spawnen zufällig gespiegelt (L↔R). */
export const PATTERNS: Pattern[] = [
  pattern('einzel-b', 0, [row(0, '.B.')], 'diag'),
  pattern('einzel-g', 0, [row(0, 'G..')], 'under'),
  pattern('b-g-folge', 0, [row(0, 'BB.'), row(1.5, '.GG')], 'line'),
  pattern('muenzbogen-b', 0, [row(0, 'BBB')], 'arc'),
  pattern('zug-gasse', 1, [row(0, 'T.T'), row(1, '.B.')], 'arc'),
  pattern('zug-plus-b', 1, [row(0, 'TT.'), row(1, '..B')], 'diag'),
  pattern('tor-reihe', 1, [row(0, 'G.G'), row(1.5, 'GG.')], 'line'),
  pattern('gegenzug', 1, [row(0, 'O..'), row(1, '..G')], 'line'),
  pattern('doppelzug-luecke', 2, [row(0, 'TT.'), row(2.5, '.TT')], 'diag'),
  pattern('slalom', 2, [row(0, 'TG.'), row(1.5, '.BT'), row(1.5, 'TG.')], 'line'),
];

const rowGap = (v: number): number => Math.max(CFG.ROW_GAP_MIN, v * CFG.ROW_GAP_K);
const patternGap = (v: number): number => Math.max(CFG.PATTERN_GAP_MIN, v * CFG.PATTERN_GAP_K);
/** Max. Eigen-Weg eines Gegenzugs bis zum Spieler (bei BASE_SPEED am größten) -> konservativ. */
const ONCOMING_TRAVEL =
  (CFG.TRAIN_ONCOMING_V * CFG.TRAIN_ONCOMING_ACT) / (CFG.BASE_SPEED + CFG.TRAIN_ONCOMING_V);
const TRAIN_LEN = CFG.TRAIN.vis.d;
const isTrain = (c: Cell): boolean => c === 'T' || c === 'O';
const isBG = (c: Cell): boolean => c === 'B' || c === 'G';

/**
 * Prüft die Solvability-Regeln 1–5 (SPEC §10) für ein Muster bei Tempo `speed`.
 * Streckenkoordinate s wächst nach voraus; Reihe 0 bei s = 0. Gibt Fehlertext oder null zurück.
 */
export function validatePattern(p: Pattern, speed: number): string | null {
  const rows = p.rows;
  if (rows.length === 0) return 'leeres Muster';
  if (rows[0].dz !== 0) return 'erste Reihe braucht dz = 0';
  const rg = rowGap(speed);

  // Regel 3: Reihenabstand ≥ max(9, speed·0.55) <=> dz ≥ 1
  const sRow: number[] = [];
  let acc = 0;
  for (let i = 0; i < rows.length; i++) {
    if (i > 0 && rows[i].dz < 1) return `Regel 3: Reihe ${i} dz ${rows[i].dz} < 1`;
    acc += rows[i].dz * rg;
    sRow.push(acc);
  }

  // Regel 1: jede Reihe hat ≥ 1 Zelle ≠ T/O
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].cells.every(isTrain)) return `Regel 1: Reihe ${i} komplett Zug`;
  }

  // Regel 5: Zuglängen als Intervalle; bei O zusätzlich der Fahrweg Richtung Spieler
  const iv: { lane: number; a: number; b: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    for (let l = 0; l < 3; l++) {
      const c = rows[i].cells[l];
      if (c === 'T') iv.push({ lane: l, a: sRow[i], b: sRow[i] + TRAIN_LEN });
      else if (c === 'O') iv.push({ lane: l, a: sRow[i] - ONCOMING_TRAVEL, b: sRow[i] + TRAIN_LEN });
    }
  }
  const covered = (l: number, s: number, m: number): boolean => {
    for (const v of iv) if (v.lane === l && s >= v.a - m && s <= v.b + m) return true;
    return false;
  };
  // B/G darf nicht in einem Zug(-Fahrweg) liegen
  for (let i = 0; i < rows.length; i++) {
    for (let l = 0; l < 3; l++) {
      if (isBG(rows[i].cells[l]) && covered(l, sRow[i], 1.0)) return `Regel 5: Reihe ${i} Spur ${l} liegt im Zug`;
    }
  }

  // Regel 2: passierbare Spur je Reihe, erreichbar mit ≤ 1 Wechsel (2 Wechsel nur bei dz ≥ 2)
  let prev: boolean[] | null = null;
  for (let i = 0; i < rows.length; i++) {
    const pass = [0, 1, 2].map((l) => !isTrain(rows[i].cells[l]) && !covered(l, sRow[i], 0));
    if (!pass.some(Boolean)) return `Regel 2/5: Reihe ${i} ohne passierbare Spur`;
    let reach = pass;
    if (prev) {
      const pv: boolean[] = prev;
      const dz = rows[i].dz;
      reach = pass.map(
        (ok, l) => ok && pv.some((r, l2) => r && (Math.abs(l - l2) <= 1 || (Math.abs(l - l2) === 2 && dz >= 2))),
      );
      if (!reach.some(Boolean)) return `Regel 2: Reihe ${i} von Reihe ${i - 1} nicht erreichbar`;
    }
    prev = reach;
  }

  // Regel 4: nach B auf gleicher Spur frühestens nach speed·0.75 das nächste B/G
  const minLand = speed * CFG.LAND_TRAP_K;
  for (let i = 0; i < rows.length; i++) {
    for (let l = 0; l < 3; l++) {
      if (rows[i].cells[l] !== 'B') continue;
      for (let j = i + 1; j < rows.length; j++) {
        if (isBG(rows[j].cells[l]) && sRow[j] - sRow[i] < minLand) {
          return `Regel 4: Lande-Falle Spur ${l} Reihe ${i}->${j} (${(sRow[j] - sRow[i]).toFixed(1)} m < ${minLand.toFixed(1)} m)`;
        }
      }
    }
  }

  // Regel 5 (fein): durchgehender Weg über die ganze Zuglänge. Abtastung 0.25 m;
  // ein Spurwechsel braucht speed·LANE_TIME + 1 m, in dem Start- und Zielspur frei sein müssen.
  if (iv.length > 0) {
    const h = 0.25;
    let s0 = sRow[0];
    let s1 = sRow[sRow.length - 1];
    for (const v of iv) {
      s0 = Math.min(s0, v.a);
      s1 = Math.max(s1, v.b);
    }
    s0 -= 2;
    s1 += 2;
    const K = Math.ceil((s1 - s0) / h) + 1;
    const margin = CFG.PLAYER_BOX.d / 2;
    const free: boolean[][] = [];
    for (let k = 0; k < K; k++) free.push([0, 1, 2].map((l) => !covered(l, s0 + k * h, margin)));
    const m = Math.ceil((speed * CFG.LANE_TIME + 1.0) / h);
    const reach: boolean[][] = [free[0].slice()];
    for (let k = 1; k < K; k++) {
      const r = [false, false, false];
      for (let l = 0; l < 3; l++) {
        if (!free[k][l]) continue;
        if (reach[k - 1][l]) {
          r[l] = true;
          continue;
        }
        const kk = k - m;
        if (kk < 0) continue;
        for (const l2 of [l - 1, l + 1]) {
          if (l2 < 0 || l2 > 2 || !reach[kk][l2]) continue;
          let clear = true;
          for (let q = kk; q <= k && clear; q++) clear = free[q][l] && free[q][l2];
          if (clear) r[l] = true;
        }
      }
      if (!r.some(Boolean)) return `Regel 5: kein Weg bei s = ${(s0 + k * h).toFixed(1)} m`;
      reach.push(r);
    }
  }
  return null;
}

/** Prüft alle Muster über das Tempo-Spektrum. DEV: wirft bei Fehler, Build: warnt + deaktiviert Muster. */
export function validateAllPatterns(): string[] {
  const speeds = [CFG.BASE_SPEED, 16, 20, 25, CFG.MAX_SPEED];
  const errors: string[] = [];
  for (const p of PATTERNS) {
    p.ok = true;
    for (const v of speeds) {
      const e = validatePattern(p, v);
      if (e) {
        errors.push(`Muster "${p.name}" @ ${v} m/s: ${e}`);
        p.ok = false;
        break;
      }
    }
  }
  if (errors.length > 0) {
    const msg = `validatePattern:\n${errors.join('\n')}`;
    if (import.meta.env.DEV) throw new Error(msg);
    console.warn(msg);
  }
  return errors;
}

// ---- Pools ----
const POOL_SIZE: Record<ObstacleType, number> = { barrier: 28, gate: 24, train: 16 };
const freeObs: Record<ObstacleType, Obstacle[]> = { barrier: [], gate: [], train: [] };
const RECYCLE_OBS_Z = 12; // hinter der Kamera (CAM z = 6.5)

let nextStart = 0; // Streckenposition, ab der das nächste Muster beginnen darf
let lastEnd = 0; // Streckenposition, an der das letzte Muster endet (Münz-Füller danach)
let lastPattern = -1;
let worldTime = 0;

function initObstacles(scene: THREE.Scene, f: AssetFactory): void {
  const types: ObstacleType[] = ['barrier', 'gate', 'train'];
  for (const type of types) {
    const halfD =
      type === 'barrier' ? CFG.BARRIER.hit.d / 2 : type === 'gate' ? CFG.GATE.d / 2 : CFG.TRAIN.hit.d / 2;
    for (let i = 0; i < POOL_SIZE[type]; i++) {
      const obj = type === 'barrier' ? f.barrier() : type === 'gate' ? f.gate() : f.train();
      obj.visible = false;
      scene.add(obj);
      freeObs[type].push({
        type,
        lane: 0,
        z: 0,
        vz: 0,
        oncoming: false,
        box: new THREE.Box3(),
        obj,
        s: 0,
        travel: 0,
        halfD,
        phase: 0,
        body: type === 'train' ? (obj.getObjectByName('body') ?? null) : null,
        onc: type === 'train' ? (obj.getObjectByName('oncoming') ?? null) : null,
      });
    }
  }
}

function releaseAt(i: number): void {
  const o = obstacles[i];
  o.obj.visible = false;
  freeObs[o.type].push(o);
  const last = obstacles.length - 1;
  if (i !== last) obstacles[i] = obstacles[last];
  obstacles.pop();
}

/** Boost: getroffenes Hindernis wegsprengen (zurück in den Pool). */
export function smashObstacle(o: Obstacle): void {
  for (let i = 0; i < obstacles.length; i++) {
    if (obstacles[i] === o) {
      releaseAt(i);
      return;
    }
  }
}

function place(type: ObstacleType, lane: number, sFront: number, oncoming: boolean): void {
  const o = freeObs[type].pop();
  if (!o) return; // vorher geprüft; fehlendes Hindernis macht das Muster nur leichter
  o.lane = lane;
  o.oncoming = oncoming;
  o.vz = oncoming ? CFG.TRAIN_ONCOMING_V : 0;
  o.travel = 0;
  o.s = type === 'train' ? sFront + TRAIN_LEN / 2 : sFront;
  o.phase = Math.random() * Math.PI * 2;
  o.obj.position.set(lane * CFG.LANE_W, 0, 0);
  o.obj.visible = true;
  if (o.onc) o.onc.visible = oncoming;
  obstacles.push(o);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function patternWeight(p: Pattern, dist: number): number {
  if (!p.ok) return 0;
  if (p.level === 0) return 1;
  if (p.level === 1) return 1.2 * clamp01((dist - 150) / 450);
  return clamp01((dist - 700) / 900);
}

function pickPattern(dist: number): number {
  let total = 0;
  for (let i = 0; i < PATTERNS.length; i++) if (i !== lastPattern) total += patternWeight(PATTERNS[i], dist);
  if (total <= 0) return lastPattern;
  let r = Math.random() * total;
  for (let i = 0; i < PATTERNS.length; i++) {
    if (i === lastPattern) continue;
    const w = patternWeight(PATTERNS[i], dist);
    if (w <= 0) continue;
    r -= w;
    if (r <= 0) return i;
  }
  return lastPattern === PATTERNS.length - 1 ? PATTERNS.length - 2 : PATTERNS.length - 1;
}

/** Setzt ein Muster ab `nextStart`. false = gerade nicht möglich (Pool erschöpft). */
function spawnPattern(speed: number, dist: number): boolean {
  const idx = pickPattern(dist);
  if (idx < 0) return false;
  const p = PATTERNS[idx];
  if (
    freeObs.barrier.length < p.need.barrier ||
    freeObs.gate.length < p.need.gate ||
    freeObs.train.length < p.need.train
  )
    return false;

  // Abstände mit aktuellem (effektivem, im Boost erhöhtem) Tempo, leicht vorgehalten
  const v = Math.min(CFG.MAX_SPEED * CFG.BOOST_MULT, speed + 1.5);
  const rg = rowGap(v);
  let acc = 0;
  let minRel = 0;
  let maxRel = 0;
  for (const r of p.rows) {
    acc += r.dz * rg;
    for (const c of r.cells) {
      if (c === 'T') maxRel = Math.max(maxRel, acc + TRAIN_LEN);
      else if (c === 'O') {
        maxRel = Math.max(maxRel, acc + TRAIN_LEN);
        minRel = Math.min(minRel, acc - ONCOMING_TRAVEL);
      } else if (c !== '.') maxRel = Math.max(maxRel, acc + 0.5);
    }
  }
  const base = nextStart - minRel;
  const mirror = Math.random() < 0.5 ? -1 : 1;
  acc = 0;
  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    acc += r.dz * rg;
    if (i < MAX_ROWS) pRowS[i] = base + acc;
    for (let c = 0; c < 3; c++) {
      const cell = r.cells[c];
      if (cell === '.') continue;
      const lane = (c - 1) * mirror;
      if (cell === 'B') place('barrier', lane, base + acc, false);
      else if (cell === 'G') place('gate', lane, base + acc, false);
      else place('train', lane, base + acc, cell === 'O');
    }
  }
  spawnPatternCoins(p, mirror, v, base);
  lastEnd = base + maxRel;
  nextStart = lastEnd + patternGap(v);
  lastPattern = idx;
  return true;
}

function updateSpawner(speed: number, dist: number): void {
  // Vorlauf mit effektivem Tempo (Boost), höchstens bis kurz vor das Ende der Chunk-Sicht
  const ahead = Math.min(CFG.CHUNK_LEN * (CFG.CHUNK_COUNT - 1) - 5, Math.max(CFG.SPAWN_AHEAD, speed * 3.2));
  for (let n = 0; n < 4 && nextStart - dist < ahead; n++) {
    if (!spawnPattern(speed, dist)) break;
  }
}

function updateObstacles(dt: number, dist: number): void {
  worldTime += dt;
  const LW = CFG.LANE_W;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    let z = dist - o.s + o.travel;
    // Gegenzug fährt los, sobald seine Front in Aktivierungsreichweite ist
    if (o.vz > 0 && z + o.halfD > -CFG.TRAIN_ONCOMING_ACT) {
      const d = o.vz * dt;
      o.travel += d;
      z += d;
    }
    o.z = z;
    if (z - o.halfD > RECYCLE_OBS_Z) {
      releaseAt(i);
      continue;
    }
    o.obj.position.z = z;
    const x = o.lane * LW;
    if (o.type === 'barrier') {
      const H = CFG.BARRIER.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
    } else if (o.type === 'gate') {
      const G = CFG.GATE;
      o.box.min.set(x - G.w / 2, G.hitMinY, z - G.d / 2);
      o.box.max.set(x + G.w / 2, G.top, z + G.d / 2);
    } else {
      const H = CFG.TRAIN.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
      // leichtes Schweben (nur Optik, Hitbox bleibt)
      if (o.body) o.body.position.y = 0.05 * Math.sin(worldTime * (o.oncoming ? 5 : 2.2) + o.phase);
    }
  }
}

function resetObstacles(): void {
  for (let i = obstacles.length - 1; i >= 0; i--) releaseAt(i);
  // SAFE_START: erstes Hindernis frühestens bei BASE_SPEED·SAFE_START_T + Reaktionspuffer
  nextStart = CFG.BASE_SPEED * CFG.SAFE_START_T + CFG.REACT_BUFFER;
  lastEnd = 6; // erste Füller-Münzen kurz vor Bali
  lastPattern = -1;
  worldTime = 0;
  updateSpawner(CFG.BASE_SPEED, 0);
  updateObstacles(0, 0);
}

// =====================================================================
// Münzen & Power-Up (Task 5, SPEC §10)
// =====================================================================

interface Coin {
  /** Instanz-Index im InstancedMesh */
  idx: number;
  /** Streckenposition (absolut) */
  s: number;
  x: number;
  y: number;
  /** > 0: gerade eingesammelt, kurze Aufskalier-Animation läuft */
  popT: number;
}

const COIN_PHYS_R = 0.32; // Körper-Radius der Münze (Modell r 0.3 + Rand)
const CLEAR_M = 0.25; // Sicherheitsabstand zu Hitboxen (Strecke + x)
const POP_T = 0.16;
const AIR_T = (2 * CFG.JUMP_V) / CFG.GRAVITY; // Flugzeit eines Sprungs
const MAX_ROWS = 8;
const LANES = [0, -1, 1] as const;

let coinMesh: THREE.InstancedMesh | null = null;
const coinsActive: Coin[] = [];
const coinsFree: Coin[] = [];
let coinDirty = false;
let lastCoinS = 0; // letzte vergebene Münz-Streckenposition (Füller schließt daran an)

// Power-Up
let pu: THREE.Object3D | null = null;
let puSpin: THREE.Object3D | null = null;
let puActive = false;
let puS = 0;
let puX = 0;
let nextPowerS: number = CFG.POWERUP_EVERY;

// Scratch (keine Allocations im Update)
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _sc = new THREE.Vector3();
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
const _yAxis = new THREE.Vector3(0, 1, 0);

// Pfad-Scratch für das aktuell gespawnte Muster
const pRowS = new Float64Array(MAX_ROWS);
const pLane = new Int8Array(MAX_ROWS);
const pArc = new Uint8Array(MAX_ROWS);
const pTrA = new Float64Array(MAX_ROWS);
const pTrB = new Float64Array(MAX_ROWS);
const pFrom = new Int8Array(MAX_ROWS);
let pRows = 0;
let pStart = 0;
let pHalfArc = 0; // halbe Sprungweite beim Spawn-Tempo
let curPat: Pattern | null = null;
let curMirror = 1;
let winA = 0;
let winB = 0;

function initCoins(scene: THREE.Scene, f: AssetFactory): void {
  // Geometrie + Material aus der Factory übernehmen -> ein InstancedMesh (1 Draw-Call)
  let geo: THREE.BufferGeometry | null = null;
  let mat: THREE.Material | THREE.Material[] | null = null;
  f.coin().traverse((o) => {
    const m = o as THREE.Mesh;
    if (!geo && m.isMesh) {
      geo = m.geometry;
      mat = m.material;
    }
  });
  if (!geo || !mat) throw new Error('world: coin() liefert kein Mesh');
  const n = CFG.COIN_POOL;
  coinMesh = new THREE.InstancedMesh(geo, mat, n);
  coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coinMesh.frustumCulled = false; // Instanzen wandern, Bounding-Sphere wäre veraltet
  for (let i = 0; i < n; i++) {
    coinMesh.setMatrixAt(i, _zero);
    coinsFree.push({ idx: i, s: 0, x: 0, y: 0, popT: 0 });
  }
  scene.add(coinMesh);

  pu = f.powerup();
  puSpin = pu.getObjectByName('spin') ?? pu;
  pu.visible = false;
  scene.add(pu);
}

function releaseCoinAt(i: number): void {
  const c = coinsActive[i];
  if (coinMesh) coinMesh.setMatrixAt(c.idx, _zero);
  coinDirty = true;
  coinsFree.push(c);
  const last = coinsActive.length - 1;
  if (i !== last) coinsActive[i] = coinsActive[last];
  coinsActive.pop();
}

function resetCoins(): void {
  for (let i = coinsActive.length - 1; i >= 0; i--) releaseCoinAt(i);
  lastCoinS = 0;
  puActive = false;
  if (pu) pu.visible = false;
  nextPowerS = CFG.POWERUP_EVERY;
}

function addCoin(s: number, x: number, y: number): void {
  const c = coinsFree.pop();
  if (!c) return;
  c.s = s;
  c.x = x;
  c.y = y;
  c.popT = 0;
  coinsActive.push(c);
  if (s > lastCoinS) lastCoinS = s;
}

/**
 * true, wenn eine Kugel (Radius r) an Streckenposition s / x / y eine Hindernis-Hitbox
 * (inkl. Fahrweg von Gegenzügen) berührt. Prüft alle aktiven Hindernisse.
 */
function blockedAt(s: number, x: number, y: number, r: number): boolean {
  const LW = CFG.LANE_W;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    let hw: number;
    let y0: number;
    let y1: number;
    let sLo = o.s - o.halfD;
    const sHi = o.s + o.halfD;
    if (o.type === 'barrier') {
      hw = CFG.BARRIER.hit.w / 2;
      y0 = 0;
      y1 = CFG.BARRIER.hit.h;
    } else if (o.type === 'gate') {
      hw = CFG.GATE.w / 2;
      y0 = CFG.GATE.hitMinY;
      y1 = CFG.GATE.top;
    } else {
      hw = CFG.TRAIN.hit.w / 2;
      y0 = 0;
      y1 = CFG.TRAIN.hit.h;
      if (o.oncoming) sLo -= ONCOMING_TRAVEL; // Fahrweg bis zum Spieler
    }
    if (s + r + CLEAR_M <= sLo || s - r - CLEAR_M >= sHi) continue;
    const ox = o.lane * LW;
    if (x + r + CLEAR_M <= ox - hw || x - r - CLEAR_M >= ox + hw) continue;
    if (y + r <= y0 || y - r >= y1) continue;
    return true;
  }
  return false;
}

function trainAt(lane: number, s: number, m: number): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (o.type !== 'train' || o.lane !== lane) continue;
    const lo = o.s - o.halfD - (o.oncoming ? ONCOMING_TRAVEL : 0);
    if (s >= lo - m && s <= o.s + o.halfD + m) return true;
  }
  return false;
}

function cellAt(i: number, lane: number): Cell {
  return curPat ? curPat.rows[i].cells[lane * curMirror + 1] : '.';
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** x des Münzpfads an Streckenposition s (Spuren mit weichen Diagonalen). */
function pathX(s: number): number {
  let lane = pStart;
  for (let i = 0; i < pRows; i++) {
    if (s < pTrA[i]) break;
    if (s < pTrB[i]) {
      const t = smooth((s - pTrA[i]) / (pTrB[i] - pTrA[i]));
      return (pFrom[i] + (pLane[i] - pFrom[i]) * t) * CFG.LANE_W;
    }
    lane = pLane[i];
  }
  return lane * CFG.LANE_W;
}

/** Sprungparabel (JUMP_V/GRAVITY) über Reihe i, Scheitel über der Barriere. */
function arcH(s: number, i: number, v: number): number {
  const t = (s - (pRowS[i] - pHalfArc)) / v;
  if (t <= 0 || t >= AIR_T) return 0;
  return CFG.JUMP_V * t - 0.5 * CFG.GRAVITY * t * t;
}

function pathY(s: number, v: number): number {
  let h = 0;
  for (let i = 0; i < pRows; i++) {
    if (pArc[i] === 0) continue;
    const a = arcH(s, i, v);
    if (a > h) h = a;
  }
  return CFG.COIN_Y + h;
}

/** Sucht ein freies Diagonal-Fenster [winA, winB] für einen Spurwechsel from -> to in [lo, hi]. */
function findWindow(from: number, to: number, lo: number, hi: number): boolean {
  const lanes = Math.abs(to - from);
  const span = hi - lo;
  if (span < CFG.COIN_GAP) {
    winA = hi - CFG.COIN_GAP;
    winB = hi;
    return false;
  }
  const lt = Math.min(span, Math.max(CFG.COIN_GAP * 2, CFG.COIN_GAP * 2.5 * lanes));
  const LW = CFG.LANE_W;
  for (let e = hi; e >= lo + lt - 1e-6; e -= 1.0) {
    let clear = true;
    for (let s = e - lt; s <= e + 1e-6 && clear; s += 0.5) {
      const x = (from + (to - from) * smooth((s - (e - lt)) / lt)) * LW;
      if (blockedAt(s, x, CFG.COIN_Y, COIN_PHYS_R)) clear = false;
    }
    if (clear) {
      winA = e - lt;
      winB = e;
      return true;
    }
  }
  winA = hi - lt;
  winB = hi;
  return false;
}

function prefScore(kind: CoinPath, c: Cell): number {
  if (kind === 'arc') return c === 'B' ? 0 : c === '.' ? 1 : 1.5;
  if (kind === 'under') return c === 'G' ? 0 : c === '.' ? 1 : 1.5;
  return c === '.' ? 0 : c === 'G' ? 1 : 1.5;
}

function chooseStart(kind: CoinPath): number {
  if (kind === 'arc' || kind === 'under') {
    const want: Cell = kind === 'arc' ? 'B' : 'G';
    for (let k = 0; k < 3; k++) if (cellAt(0, LANES[k]) === want) return LANES[k];
  } else if (kind === 'diag') {
    // Start auf einer blockierten Spur -> die Diagonale zeigt den Weg zur freien Spur
    for (let k = 0; k < 3; k++) if (cellAt(0, LANES[k]) !== '.') return LANES[k];
  } else {
    // Gerade: Spur, die im ganzen Muster frei ist
    for (let k = 0; k < 3; k++) {
      const l = LANES[k];
      let ok = true;
      for (let i = 0; i < pRows && ok; i++) if (cellAt(i, l) !== '.' || trainAt(l, pRowS[i], 0.6)) ok = false;
      if (ok) return l;
    }
  }
  for (let k = 0; k < 3; k++) if (cellAt(0, LANES[k]) === '.') return LANES[k];
  return 0;
}

/**
 * Baut den Münzpfad eines frisch platzierten Musters: Spurwahl je Reihe (≤ 1 Wechsel, 2 bei dz ≥ 2),
 * Diagonalen in freien Fenstern, Sprungbogen über gewählte B, Bodenlinie unter gewählten G.
 * Jede Münze wird zusätzlich gegen alle Hitboxen geprüft. Danach Füller-Gerade + ggf. Power-Up in der Lücke davor.
 */
function spawnPatternCoins(p: Pattern, mirror: number, v: number, base: number): void {
  const lead = CFG.COIN_GAP * 6;
  pRows = Math.min(p.rows.length, MAX_ROWS);
  curPat = p;
  curMirror = mirror;
  pHalfArc = (v * AIR_T) / 2;
  const kind: CoinPath = p.coins ?? 'line';

  pStart = chooseStart(kind);
  let prev = pStart;
  let ok = true;
  for (let i = 0; i < pRows && ok; i++) {
    const maxStep = i > 0 && p.rows[i].dz >= 2 ? 2 : i === 0 ? 2 : 1;
    let best = 99;
    let bl = prev;
    let bA = 0;
    let bB = 0;
    for (let k = 0; k < 3; k++) {
      const l = LANES[k];
      const c = cellAt(i, l);
      if (c === 'T' || c === 'O' || trainAt(l, pRowS[i], 0.6)) continue;
      const d = Math.abs(l - prev);
      if (d > maxStep) continue;
      let sc = prefScore(kind, c) + 0.6 * d;
      let a = pRowS[i] - 1;
      let b = pRowS[i] - 1;
      if (d > 0) {
        const lo = i === 0 ? pRowS[0] - lead : pRowS[i - 1] + (pArc[i - 1] ? pHalfArc + 0.3 : 1.0);
        const hi = pRowS[i] - (c === 'B' ? pHalfArc + 0.3 : 1.2);
        if (!findWindow(prev, l, lo, hi)) sc += 5;
        a = winA;
        b = winB;
      }
      if (sc < best) {
        best = sc;
        bl = l;
        bA = a;
        bB = b;
      }
    }
    if (best >= 99) {
      ok = false;
      break;
    }
    pLane[i] = bl;
    pFrom[i] = prev;
    pArc[i] = cellAt(i, bl) === 'B' ? 1 : 0;
    pTrA[i] = bA;
    pTrB[i] = bB;
    prev = bl;
  }
  if (!ok) pRows = 0;

  const startS = base - lead;
  const LW = CFG.LANE_W;

  // Lücke vor dem Muster: Power-Up (frühestens alle POWERUP_EVERY m) + Füller-Gerade auf der Startspur
  const gA = Math.max(lastEnd + 2, lastCoinS + CFG.COIN_GAP);
  const gB = startS - CFG.COIN_GAP;
  let puHere = -1e9;
  if (!puActive && gB - gA >= 4 && (gA + gB) / 2 >= nextPowerS) {
    const s = (gA + gB) / 2;
    for (let k = 0; k < 3; k++) {
      const l = k === 0 ? pStart : LANES[k] === pStart ? 0 : LANES[k];
      if (blockedAt(s, l * LW, CFG.POWERUP_Y, 0.7)) continue;
      puActive = true;
      puS = s;
      puX = l * LW;
      puHere = s;
      nextPowerS = s + CFG.POWERUP_EVERY;
      if (pu) pu.visible = true;
      break;
    }
  }
  if (gB - gA >= CFG.COIN_GAP * 3 && Math.random() < 0.65) {
    const x = pStart * LW;
    for (let s = gA; s <= gB; s += CFG.COIN_GAP) {
      if (Math.abs(s - puHere) < 2.2) continue;
      if (!blockedAt(s, x, CFG.COIN_Y, COIN_PHYS_R)) addCoin(s, x, CFG.COIN_Y);
    }
  }

  // Münzlinie durch das Muster
  if (pRows === 0) return;
  const endS = pRowS[pRows - 1] + (pArc[pRows - 1] ? pHalfArc + CFG.COIN_GAP : CFG.COIN_GAP * 3);
  for (let s = startS; s <= endS; s += CFG.COIN_GAP) {
    const x = pathX(s);
    const y = pathY(s, v);
    if (!blockedAt(s, x, y, COIN_PHYS_R)) addCoin(s, x, y);
  }
}

function updateCoins(dt: number, dist: number): void {
  const spinA = worldTime * 3.2;
  for (let i = coinsActive.length - 1; i >= 0; i--) {
    const c = coinsActive[i];
    let z = dist - c.s;
    let y = c.y;
    let sc = 1;
    if (c.popT > 0) {
      // eingesammelt: bleibt bei Bali, steigt kurz auf und skaliert hoch
      c.popT += dt;
      const k = c.popT / POP_T;
      if (k >= 1) {
        releaseCoinAt(i);
        continue;
      }
      z = 0;
      y += 0.6 * k;
      sc = 1 + 0.9 * k;
    } else if (z > RECYCLE_OBS_Z) {
      releaseCoinAt(i);
      continue;
    }
    _p.set(c.x, y, z);
    _q.setFromAxisAngle(_yAxis, spinA + c.s * 0.35);
    _sc.set(sc, sc, sc);
    _m.compose(_p, _q, _sc);
    if (coinMesh) coinMesh.setMatrixAt(c.idx, _m);
    coinDirty = true;
  }
  if (coinDirty && coinMesh) {
    coinMesh.instanceMatrix.needsUpdate = true;
    coinDirty = false;
  }

  if (puActive && pu) {
    const z = dist - puS;
    if (z > RECYCLE_OBS_Z) {
      puActive = false;
      pu.visible = false;
    } else {
      pu.position.set(puX, CFG.POWERUP_Y + 0.12 * Math.sin(worldTime * 3), z);
      if (puSpin) puSpin.rotation.y = worldTime * 2.4;
    }
  }
}

/**
 * Sammelt Münzen ein: Abstand Münze <-> Spieler-Mitte < COIN_R. In z wird über den Frame-Weg `dzFrame`
 * gefegt (kein Durchtunneln bei hohem Tempo / dt-Spitzen). Gibt die Anzahl neu eingesammelter Münzen zurück.
 */
export function collectCoins(p: Player, dist: number, dzFrame: number): number {
  const mx = p.x;
  const my = (p.box.min.y + p.box.max.y) / 2;
  const R = CFG.COIN_R;
  let n = 0;
  for (let i = 0; i < coinsActive.length; i++) {
    const c = coinsActive[i];
    if (c.popT > 0) continue;
    const z = dist - c.s;
    if (z < -R - 0.5 || z - dzFrame > R) continue;
    const zc = z < 0 ? z : z - dzFrame > 0 ? z - dzFrame : 0; // nächster Punkt des Frame-Wegs
    const dx = c.x - mx;
    const dy = c.y - my;
    if (dx * dx + dy * dy + zc * zc < R * R) {
      c.popT = 1e-4;
      c.x = mx;
      n++;
    }
  }
  return n;
}

/** true, wenn Bali das Power-Up berührt (dann ist es weg). */
export function collectPowerup(p: Player, dist: number, dzFrame: number): boolean {
  if (!puActive) return false;
  const z = dist - puS;
  const R = CFG.POWERUP_R;
  if (z < -R || z - dzFrame > R) return false;
  const zc = z < 0 ? z : z - dzFrame > 0 ? z - dzFrame : 0;
  const dx = puX - p.x;
  const dy = CFG.POWERUP_Y - (p.box.min.y + p.box.max.y) / 2;
  if (dx * dx + dy * dy + zc * zc >= R * R) return false;
  puActive = false;
  if (pu) pu.visible = false;
  return true;
}
