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
  for (const s of flashes) s.visible = false;
  sAmt = 0;
  if (streaks) streaks.visible = false;
}
