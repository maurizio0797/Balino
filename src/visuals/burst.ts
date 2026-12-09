// Treffer-/Sammel-Effekte + 3D-Tempo-Streifen (Visual-5). Alles gepoolt, keine Allocations im Update.
import * as THREE from 'three';
import { glowTexture } from './textures';

const N = 160; // Funken
const FLASHES = 5;
const STREAKS = 36;

let points: THREE.Points | null = null;
let pPos: Float32Array;
let pCol: Float32Array;
const vel = new Float32Array(N * 3);
const life = new Float32Array(N);
const max = new Float32Array(N).fill(1);
const grav = new Float32Array(N);
const base = new Float32Array(N * 3);
let head = 0;
let live = 0;

const flashes: THREE.Sprite[] = [];
const fLife = new Float32Array(FLASHES);
const fSize = new Float32Array(FLASHES);
let fHead = 0;

let streaks: THREE.InstancedMesh | null = null;
const sPos = new Float32Array(STREAKS * 3);
const sLen = new Float32Array(STREAKS);
let sAmt = 0;

const _c = new THREE.Color();
const _m = new THREE.Matrix4();

// ---- Fliegende Teile beim Treffer: Obst (Markt), Papier (Boulevard), Blütenblätter (Garten) ----
const D = 28; // je Form
const D_COL = [
  [0xf08a2a, 0xf4c45d, 0xc9483a], // Orangen, Zitronen, Äpfel
  [0xf3e6cc, 0xffffff, 0xc9a36b], // Papier, Servietten, Karton
  [0xe59aa8, 0xc9483a, 0xf3e6cc, 0x6b9148], // Blütenblätter + Blätter
];
let dRound: THREE.InstancedMesh | null = null;
let dFlat: THREE.InstancedMesh | null = null;
const dPos = new Float32Array(D * 2 * 3);
const dVel = new Float32Array(D * 2 * 3);
const dRot = new Float32Array(D * 2 * 3); // Winkel x, z + Drehtempo
const dLife = new Float32Array(D * 2);
const dSize = new Float32Array(D * 2);
const dHead = [0, 0];
let dLive = false;
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);

function initDebris(scene: THREE.Scene): void {
  const mk = (geo: THREE.BufferGeometry, side: THREE.Side): THREE.InstancedMesh => {
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, side });
    mat.userData.curved = true;
    const m = new THREE.InstancedMesh(geo, mat, D);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    for (let i = 0; i < D; i++) {
      m.setMatrixAt(i, _zero);
      m.setColorAt(i, _c.set(0xffffff));
    }
    m.visible = false;
    scene.add(m);
    return m;
  };
  dRound = mk(new THREE.SphereGeometry(1, 10, 7), THREE.FrontSide);
  dFlat = mk(new THREE.CircleGeometry(1, 7).scale(0.62, 1, 1), THREE.DoubleSide);
}

/** Treffer an einem Stadt-Hindernis: Teile fliegen weg. `zone` 0 Markt, 1 Boulevard, 2 Garten. */
export function debris(x: number, y: number, z: number, zone: number): void {
  if (!dRound || !dFlat) return;
  const zi = ((zone % 3) + 3) % 3;
  const cols = D_COL[zi];
  const flat = zi !== 0;
  const mesh = flat ? dFlat : dRound;
  const off = flat ? D : 0;
  const n = flat ? 22 : 14;
  for (let k = 0; k < n; k++) {
    const h = dHead[flat ? 1 : 0];
    dHead[flat ? 1 : 0] = (h + 1) % D;
    const i = off + h;
    const j = i * 3;
    const a = Math.random() * Math.PI * 2;
    const v = (flat ? 2.2 : 3.4) * (0.5 + Math.random() * 0.8);
    dPos[j] = x + (Math.random() - 0.5) * 1.2;
    dPos[j + 1] = y + Math.random() * 0.4;
    dPos[j + 2] = z + (Math.random() - 0.5) * 0.3;
    dVel[j] = Math.cos(a) * v;
    dVel[j + 1] = (flat ? 2.2 : 3.6) + Math.random() * 2.6;
    dVel[j + 2] = Math.sin(a) * v * 0.5 - 4; // kurz nach vorn, dann holt die Welt sie ein
    dRot[j] = Math.random() * 6.28;
    dRot[j + 1] = Math.random() * 6.28;
    dRot[j + 2] = (Math.random() - 0.5) * 16;
    dLife[i] = flat ? 1.5 + Math.random() * 0.6 : 1.2 + Math.random() * 0.4;
    dSize[i] = flat ? (zi === 1 ? 0.13 : 0.085) * (0.8 + Math.random() * 0.5) : 0.085 + Math.random() * 0.02;
    mesh.setColorAt(h, _c.set(cols[k % cols.length]));
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.visible = true;
  dLive = true;
}

function updateDebris(dt: number, speed: number): void {
  if (!dLive || !dRound || !dFlat) return;
  let any = false;
  for (let i = 0; i < D * 2; i++) {
    if (dLife[i] <= 0) continue;
    const flat = i >= D;
    const mesh = flat ? dFlat : dRound;
    const h = flat ? i - D : i;
    const j = i * 3;
    dLife[i] -= dt;
    if (dLife[i] <= 0) {
      mesh.setMatrixAt(h, _zero);
      continue;
    }
    any = true;
    // Obst fällt und hüpft; Papier und Blütenblätter segeln und schaukeln
    dVel[j + 1] -= (flat ? 5 : 13) * dt;
    if (flat) {
      if (dVel[j + 1] < -1.1) dVel[j + 1] = -1.1;
      dVel[j] += Math.sin(dLife[i] * 7 + i) * 3 * dt;
      dVel[j] *= 1 - Math.min(1, dt * 1.2);
    }
    dPos[j] += dVel[j] * dt;
    dPos[j + 1] += dVel[j + 1] * dt;
    dPos[j + 2] += (dVel[j + 2] + speed * 0.4) * dt;
    const floor = flat ? 0.03 : dSize[i];
    if (dPos[j + 1] < floor) {
      dPos[j + 1] = floor;
      dVel[j + 1] = flat ? 0 : Math.abs(dVel[j + 1]) * 0.45;
      dVel[j] *= 0.7;
      if (flat) dRot[j + 2] = 0;
    }
    dRot[j] += dRot[j + 2] * dt;
    dRot[j + 1] += dRot[j + 2] * 0.7 * dt;
    const f = Math.min(1, dLife[i] * 5); // am Ende kurz schrumpfen
    const sc = dSize[i] * f;
    _q.setFromEuler(_e.set(dRot[j], 0, dRot[j + 1]));
    _m.compose(_p.set(dPos[j], dPos[j + 1], dPos[j + 2]), _q, _s.set(sc, sc, sc));
    mesh.setMatrixAt(h, _m);
  }
  dRound.instanceMatrix.needsUpdate = true;
  dFlat.instanceMatrix.needsUpdate = true;
  if (!any) {
    dLive = false;
    dRound.visible = dFlat.visible = false;
  }
}

export type BurstKind = 'coin' | 'power' | 'smash' | 'hit';

export function initBursts(scene: THREE.Scene): void {
  const geo = new THREE.BufferGeometry();
  pPos = new Float32Array(N * 3);
  pCol = new Float32Array(N * 3);
  const pa = new THREE.BufferAttribute(pPos, 3);
  const ca = new THREE.BufferAttribute(pCol, 3);
  pa.setUsage(THREE.DynamicDrawUsage);
  ca.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pa);
  geo.setAttribute('color', ca);
  const mat = new THREE.PointsMaterial({
    size: 0.5,
    map: glowTexture(),
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  });
  mat.userData.curved = true; // nah an der Kamera: keine Horizont-Krümmung nötig
  points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  scene.add(points);
  initDebris(scene);

  for (let i = 0; i < FLASHES; i++) {
    const sm = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    sm.userData.curved = true;
    const s = new THREE.Sprite(sm);
    s.visible = false;
    s.renderOrder = 3;
    scene.add(s);
    flashes.push(s);
  }

  // Tempo-Streifen: dünne leuchtende Striche, fließen mit der Welt an der Kamera vorbei
  const sg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const sm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  sm.userData.curved = true;
  streaks = new THREE.InstancedMesh(sg, sm, STREAKS);
  streaks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  streaks.frustumCulled = false;
  streaks.renderOrder = 2;
  streaks.visible = false;
  for (let i = 0; i < STREAKS; i++) respawn(i, true);
  scene.add(streaks);
}

function respawn(i: number, anywhere: boolean): void {
  const j = i * 3;
  const side = Math.random() < 0.5 ? -1 : 1;
  const high = Math.random() < 0.45;
  // seitlich neben der Bahn oder über Kopf, nie mitten im Blickfeld
  sPos[j] = high ? (Math.random() - 0.5) * 7 : side * (2.6 + Math.random() * 2.2);
  sPos[j + 1] = high ? 2.6 + Math.random() * 1.6 : 0.25 + Math.random() * 2.2;
  sPos[j + 2] = anywhere ? -40 + Math.random() * 46 : -40 - Math.random() * 8;
  sLen[i] = 1.6 + Math.random() * 2.6;
}

/** Funken-Stoß an Weltposition. */
export function burst(x: number, y: number, z: number, color: number, kind: BurstKind): void {
  if (!points) return;
  const n = kind === 'coin' ? 6 : kind === 'power' ? 22 : kind === 'smash' ? 34 : 26;
  const sp = kind === 'coin' ? 1.8 : kind === 'power' ? 3.4 : 4.6;
  const lf = kind === 'coin' ? 0.36 : 0.6;
  _c.set(color);
  for (let k = 0; k < n; k++) {
    const i = head;
    head = (head + 1) % N;
    const j = i * 3;
    const a = Math.random() * Math.PI * 2;
    const up = Math.random() * 0.9 + 0.1;
    const v = sp * (0.45 + Math.random() * 0.75);
    pPos[j] = x + (Math.random() - 0.5) * 0.2;
    pPos[j + 1] = y + (Math.random() - 0.5) * 0.2;
    pPos[j + 2] = z + (Math.random() - 0.5) * 0.2;
    vel[j] = Math.cos(a) * v * (1 - up * 0.4);
    vel[j + 1] = up * v;
    vel[j + 2] = Math.sin(a) * v * 0.6 + (kind === 'coin' ? 1 : 2.5); // Welt fließt nach +z
    life[i] = max[i] = lf * (0.6 + Math.random() * 0.6);
    grav[i] = kind === 'coin' ? 3 : 11;
    const w = Math.random() < 0.3 ? 0.6 : 0; // einige Funken weiß-heiß
    base[j] = _c.r + (1 - _c.r) * w;
    base[j + 1] = _c.g + (1 - _c.g) * w;
    base[j + 2] = _c.b + (1 - _c.b) * w;
  }
  live = N;
  if (kind !== 'coin') {
    const fi = fHead;
    const f = flashes[fi];
    fHead = (fHead + 1) % FLASHES;
    f.position.set(x, y, z);
    (f.material as THREE.SpriteMaterial).color.set(color);
    fLife[fi] = 1;
    fSize[fi] = kind === 'power' ? 2.2 : 3.4;
    f.visible = true;
  }
}

/** @param speed Welt-Tempo in m/s, @param amount 0..1 Stärke der Tempo-Streifen */
export function updateBursts(dt: number, speed: number, amount: number): void {
  if (!points) return;
  updateDebris(dt, speed);
  if (live > 0) {
    let any = false;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      const j = i * 3;
      if (life[i] <= 0) {
        pCol[j] = pCol[j + 1] = pCol[j + 2] = 0;
        continue;
      }
      any = true;
      vel[j + 1] -= grav[i] * dt;
      pPos[j] += vel[j] * dt;
      pPos[j + 1] += vel[j + 1] * dt;
      pPos[j + 2] += vel[j + 2] * dt;
      const f = life[i] / max[i];
      pCol[j] = base[j] * f;
      pCol[j + 1] = base[j + 1] * f;
      pCol[j + 2] = base[j + 2] * f;
    }
    if (!any) live = 0;
    points.geometry.attributes.position.needsUpdate = true;
    points.geometry.attributes.color.needsUpdate = true;
  }
  for (let i = 0; i < FLASHES; i++) {
    if (fLife[i] <= 0) continue;
    fLife[i] -= dt * 4;
    const s = flashes[i];
    if (fLife[i] <= 0) {
      s.visible = false;
      continue;
    }
    const g = fSize[i] * (1.15 - fLife[i] * 0.75);
    s.scale.set(g, g, 1);
    s.position.z += speed * dt * 0.5;
    (s.material as THREE.SpriteMaterial).opacity = fLife[i] * 0.85;
  }
  if (!streaks) return;
  sAmt += (amount - sAmt) * Math.min(1, dt * 5);
  const on = sAmt > 0.03 && speed > 1;
  streaks.visible = on;
  if (!on) return;
  (streaks.material as THREE.MeshBasicMaterial).opacity = 0.34 * sAmt;
  const v = speed * 1.5;
  for (let i = 0; i < STREAKS; i++) {
    const j = i * 3;
    sPos[j + 2] += v * dt;
    if (sPos[j + 2] > 7) respawn(i, false);
    _m.makeScale(0.022, 1, sLen[i] * (0.6 + sAmt));
    _m.setPosition(sPos[j], sPos[j + 1], sPos[j + 2]);
    streaks.setMatrixAt(i, _m);
  }
  streaks.instanceMatrix.needsUpdate = true;
}

export function resetBursts(): void {
  if (!points) return;
  life.fill(0);
  pCol.fill(0);
  points.geometry.attributes.color.needsUpdate = true;
  live = 0;
  fLife.fill(0);
  dLife.fill(0);
  dLive = false;
  for (const m of [dRound, dFlat]) {
    if (!m) continue;
    for (let i = 0; i < D; i++) m.setMatrixAt(i, _zero);
    m.instanceMatrix.needsUpdate = true;
    m.visible = false;
  }
  for (const s of flashes) s.visible = false;
  sAmt = 0;
  if (streaks) streaks.visible = false;
}
