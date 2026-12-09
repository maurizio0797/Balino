// Bali – „Schnell wie der Blitz": Lichtbögen am Körper (weiß-heißer Kern, goldenes Leuchten, ständig neu verästelt),
// Aufblitzen, Funken und Staub genau beim Fußaufsatz, fließende Tempo-Schweife hinter Schuhen, Fäusten und Schultern,
// dazu die Boost-Effekte. Alles wird mit dem Tempo kräftiger. Keine Allocations im Update.
import * as THREE from 'three';
import type { RigState } from '../config';
import { ParticlePool, organic, shared } from '../rigkit';
import { applyCurve } from '../visuals/comicMaterial';
import { glowTexture, streakTexture } from '../visuals/textures';
import type { BaliMats } from './materials';
import { DIM, type Skeleton } from './skeleton';

const TAU = Math.PI * 2;
const _w = new THREE.Vector3();
const _c = new THREE.Color();
const _white = new THREE.Color(0xffffff);

/** Tempo-Schweif: Band aus den letzten Positionen eines Punkts; die Welt zieht es nach hinten (+z). */
class Ribbon {
  static readonly N = 12;
  readonly mesh: THREE.Mesh;
  private readonly p = new Float32Array(Ribbon.N * 3);
  private readonly age = new Float32Array(Ribbon.N).fill(9);
  private readonly pos: THREE.BufferAttribute;
  private readonly col: THREE.BufferAttribute;
  private acc = 0;

  constructor(mat: THREE.Material) {
    const N = Ribbon.N;
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3);
    this.col = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.col.setUsage(THREE.DynamicDrawUsage);
    const uv = new Float32Array(N * 4 * 2);
    const idx: number[] = [];
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 4; k++) {
        uv[(i * 4 + k) * 2] = k % 2;
        uv[(i * 4 + k) * 2 + 1] = i / (N - 1);
      }
      if (i < N - 1) {
        for (const o of [0, 2]) {
          const a = i * 4 + o;
          idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
        }
      }
    }
    g.setAttribute('position', this.pos);
    g.setAttribute('color', this.col);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  reset(): void {
    this.age.fill(9);
    this.mesh.visible = false;
  }

  /** @param b Helligkeit 0..1 (0 = Schweif läuft aus), @param life Lebensdauer eines Punkts (s) */
  update(dt: number, x: number, y: number, z: number, drift: number, life: number, width: number, b: number, color: THREE.Color): void {
    const N = Ribbon.N;
    const p = this.p;
    const age = this.age;
    for (let i = 1; i < N; i++) {
      p[i * 3 + 2] += drift * dt;
      age[i] += dt;
    }
    // neuer Stützpunkt in festen Zeitabständen (unabhängig von der Bildrate)
    this.acc += dt;
    const every = life / (N - 2);
    if (this.acc >= every) {
      this.acc = Math.min(this.acc - every, every);
      p.copyWithin(3, 0, (N - 1) * 3);
      age.copyWithin(1, 0, N - 1);
    }
    p[0] = x;
    p[1] = y;
    p[2] = z;
    age[0] = b > 0.01 ? 0 : 9;
    let any = false;
    const pa = this.pos.array as Float32Array;
    const ca = this.col.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const a = Math.min(1, age[i] / life);
      const f = (1 - a) * (1 - a);
      const wv = width * (0.35 + 0.65 * (1 - a));
      const o = i * 12;
      const px = p[i * 3];
      const py = p[i * 3 + 1];
      const pz = p[i * 3 + 2];
      // liegendes Band + stehendes Band (aus jedem Blickwinkel sichtbar)
      pa[o] = px - wv;
      pa[o + 1] = py;
      pa[o + 2] = pz;
      pa[o + 3] = px + wv;
      pa[o + 4] = py;
      pa[o + 5] = pz;
      pa[o + 6] = px;
      pa[o + 7] = py - wv;
      pa[o + 8] = pz;
      pa[o + 9] = px;
      pa[o + 10] = py + wv;
      pa[o + 11] = pz;
      const k = a >= 1 ? 0 : f * b * (i === 0 ? 0.6 : 1);
      if (k > 0.004) any = true;
      // Kopf des Schweifs weiß-heiß, dahinter in die Anzugfarbe
      _c.copy(color).lerp(_white, 0.55 * f).multiplyScalar(k);
      for (let q = 0; q < 4; q++) {
        ca[o + q * 3] = _c.r;
        ca[o + q * 3 + 1] = _c.g;
        ca[o + q * 3 + 2] = _c.b;
      }
    }
    this.mesh.visible = any;
    this.pos.needsUpdate = true;
    this.col.needsUpdate = true;
  }
}

export interface Vfx {
  update(dt: number, state: RigState, s01: number): void;
  /** Fuß `side` (0 links, 1 rechts) setzt gerade auf */
  footstrike(side: number, s01: number, boost: boolean): void;
  /** Landung nach einem Sprung */
  land(): void;
  setColor(trailHex: number): void;
}

export function createVfx(sk: Skeleton, M: BaliMats): Vfx {
  const root = sk.root;
  const sh = shared();
  const org = organic();
  const color = new THREE.Color(0xffc93c);
  const glowOpts = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false } as const;

  // ---- Lichtbögen: gezackte Bänder mit Nebenast, je farbiger Schein + weißer Kern ----
  const mkArc = (v: number): THREE.Mesh => {
    const m = new THREE.Mesh(org.arcs[v % org.arcs.length], M.arc);
    m.add(new THREE.Mesh(org.arcCores[v % org.arcCores.length], M.arcCore));
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    return m;
  };
  const arcs: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) arcs.push(mkArc(i));
  const groundArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) groundArcs.push(mkArc(i + 2));
  // Ankerpunkte am Körper: Schultern, Fäuste, Brust, Hüfte, Knie, Schwanz
  const anchors: [THREE.Object3D, number][] = [
    [sk.pauldrons[0], 0.02],
    [sk.pauldrons[1], 0.02],
    [sk.elbows[0], -0.12],
    [sk.elbows[1], -0.12],
    [sk.chest, 0.14],
    [sk.hips, 0],
    [sk.knees[0], 0],
    [sk.knees[1], 0],
    [sk.tail[1], 0.03],
    [sk.ankles[0], 0],
    [sk.ankles[1], 0],
  ];
  const halo = new THREE.Sprite(M.halo);
  halo.position.set(0, 0.66, 0.12);
  halo.scale.set(1.5, 1.9, 1);
  root.add(halo);

  // ---- Fußaufsatz: Lichtpunkt, Funken, Staub ----
  const flashes: THREE.Sprite[] = [];
  const flashT = new Float32Array(2);
  const flashMats: THREE.SpriteMaterial[] = [];
  for (let i = 0; i < 2; i++) {
    const fm = M.flash.clone();
    const s = new THREE.Sprite(fm);
    s.visible = false;
    flashes.push(s);
    flashMats.push(fm);
  }
  // Funke: schmales Kreuz-Blatt (Länge 1 entlang z)
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0.5, 0, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, -0.5, 0, 0, 0, 0, -0.5, 0, 0.012, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.012, 0], 3));
  const sparks = new ParticlePool(sparkGeo, M.spark, 64, false);
  const dust = new ParticlePool(sh.curl, M.dust, 24, true);

  // ---- Tempo-Schweife: Schuhe, Fäuste, Schultern ----
  const trailMat = M.trail;
  applyCurve(trailMat);
  const ribbons: Ribbon[] = [];
  // [Knochen, lokaler Versatz y/z, Breite, Helligkeit, Länge]
  const emit: [THREE.Object3D, number, number, number, number, number][] = [
    [sk.ankles[0], -0.04, 0.02, 0.026, 0.8, 1],
    [sk.ankles[1], -0.04, 0.02, 0.026, 0.8, 1],
    [sk.elbows[0], -DIM.FOREARM - 0.04, 0, 0.02, 0.55, 0.75],
    [sk.elbows[1], -DIM.FOREARM - 0.04, 0, 0.02, 0.55, 0.75],
    [sk.pauldrons[0], 0.02, 0.02, 0.022, 0.35, 0.6],
    [sk.pauldrons[1], 0.02, 0.02, 0.022, 0.35, 0.6],
  ];
  for (let i = 0; i < emit.length; i++) ribbons.push(new Ribbon(trailMat));
  let attached = false;

  // ---- Boost: Energie-Kegel, Aura, Bugflamme, Schockringe, Funkenstreifen ----
  const streakA = streakTexture();
  const streakB = streakA.clone();
  streakA.repeat.set(3, 1);
  streakB.repeat.set(2, 0.7);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, side: THREE.DoubleSide, map: streakA, ...glowOpts });
  const coneMat2 = new THREE.MeshBasicMaterial({ color: 0xffc93c, side: THREE.DoubleSide, map: streakB, ...glowOpts });
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, ...glowOpts });
  const coneGeo = new THREE.ConeGeometry(0.5, 1.5, 20, 1, true).rotateX(-Math.PI / 2);
  const boostCone = new THREE.Mesh(coneGeo, coneMat);
  boostCone.position.set(0, 0.7, -0.3);
  const boostCone2 = new THREE.Mesh(coneGeo, coneMat2);
  boostCone2.position.set(0, 0.7, 0.05);
  const aura = new THREE.Mesh(sh.sphere, auraMat);
  aura.position.set(0, 0.66, 0);
  const flareMat = new THREE.SpriteMaterial({ color: 0xfff3c4, map: glowTexture(), ...glowOpts });
  const flare = new THREE.Sprite(flareMat);
  flare.position.set(0, 0.76, -0.7);
  for (const o of [boostCone, boostCone2, aura, flare]) {
    o.visible = false;
    root.add(o);
  }
  const ringGeo = new THREE.TorusGeometry(1, 0.03, 5, 30);
  const rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false;
    root.add(m);
    rings.push(m);
  }
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const streaks = new ParticlePool(sparkGeo, streakMat, 48, false);

  let t = 0;
  let arcT = 0;
  let boostV = 0;
  let wasBoost = false;
  let streakT = 0;
  let idleT = 0;
  let energyV = 0; // geglättete Blitz-Stärke
  let crackle = 0; // kurzer Schub (Landung, Start)

  const groundY = (): number => (root.userData.groundY as number | undefined) ?? 0;

  function attach(): boolean {
    const p = root.parent;
    if (!p) return false;
    if (!attached || ribbons[0].mesh.parent !== p) {
      for (const r of ribbons) p.add(r.mesh);
      for (const f of flashes) p.add(f);
      attached = true;
    }
    return sparks.attach(root) && dust.attach(root) && streaks.attach(root);
  }

  function footstrike(side: number, s01: number, boost: boolean): void {
    if (!attach()) return;
    const gy = groundY();
    if (root.position.y - gy > 0.05) return; // in der Luft: kein Bodenkontakt
    sk.ankles[side].getWorldPosition(_w);
    const power = 0.45 + 0.55 * s01 + (boost ? 0.4 : 0);
    const drift = 7 + 9 * s01 + (boost ? 8 : 0);
    const x = _w.x;
    const z = _w.z - 0.03;
    // elektrischer Aufblitz-Punkt genau unter dem Fußballen
    const f = flashes[side];
    f.position.set(x, gy + 0.045, z);
    f.visible = true;
    flashT[side] = 0.11;
    f.userData.power = power;
    // goldene Funken: spritzen flach nach hinten und zur Seite
    const n = 3 + Math.round(4 * power);
    for (let k = 0; k < n; k++) {
      const a = (Math.random() - 0.5) * 2.4;
      const v = 1.2 + Math.random() * 2.2 * power;
      sparks.emit(x + (Math.random() - 0.5) * 0.05, gy + 0.03, z + 0.04, Math.sin(a) * v, 0.9 + Math.random() * 1.9 * power, drift * 0.5 + Math.cos(a) * v, 0.2 + Math.random() * 0.14, 0.008 + Math.random() * 0.007, 0.08 + Math.random() * 0.09, 9);
    }
    // feiner Staub, verweht schnell
    for (let k = 0; k < 2; k++) dust.emit(x + (Math.random() - 0.5) * 0.08, gy + 0.045, z + 0.1 + k * 0.06, (Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.45, drift * 0.42, 0.24 + Math.random() * 0.1, 0.06 + 0.05 * power, 0);
    // kleiner Lichtbogen über den Asphalt
    const m = groundArcs[side];
    m.visible = true;
    m.userData.life = 0.07;
    root.worldToLocal(_w.set(x, gy + 0.03, z));
    m.position.copy(_w);
    m.rotation.set(0, (Math.random() - 0.5) * 1.6, 0);
    m.scale.set(0.55, 0.25, 0.3 + 0.4 * power);
  }

  function land(): void {
    crackle = 1;
    if (!attach()) return;
    const gy = groundY();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + Math.random() * 0.4;
      sparks.emit(root.position.x + Math.cos(a) * 0.12, gy + 0.04, Math.sin(a) * 0.12, Math.cos(a) * 2.6, 1.2 + Math.random() * 1.6, 5 + Math.sin(a) * 2.6, 0.26, 0.02, 0.12, 9);
    }
    for (let k = 0; k < 4; k++) dust.emit(root.position.x + (Math.random() - 0.5) * 0.3, gy + 0.05, 0.1 + Math.random() * 0.15, (Math.random() - 0.5) * 1.2, 0.4 + Math.random() * 0.3, 4, 0.32, 0.1, 0);
  }

  function update(dt: number, state: RigState, s01: number): void {
    t += dt;
    const boost = state === 'boost';
    const run = state === 'run' || boost;
    const moving = run || state === 'jump' || state === 'roll';
    const ok = attach();
    const drift = 7 + 9 * s01 + (boost ? 8 : 0);
    const kMid = 1 - Math.exp(-10 * dt);
    crackle = Math.max(0, crackle - dt * 3);

    // ---- Lichtbögen: Stärke wächst mit dem Tempo; alle ~60 ms neu gewürfelt (Lage, Größe, Verästelung) ----
    const energy = boost ? 0.95 : run ? 0.2 + 0.5 * s01 : state === 'jump' ? 0.3 + 0.3 * s01 : state === 'roll' ? 0.5 : state === 'stumble' ? 0.25 : state === 'ready' ? 0.1 : state === 'caught' ? 0 : 0.07;
    energyV += (Math.min(1, energy + crackle * 0.6) - energyV) * kMid;
    arcT -= dt;
    if (arcT <= 0) {
      arcT = 0.045 + Math.random() * 0.03;
      const calm = !moving;
      for (let i = 0; i < arcs.length; i++) {
        const m = arcs[i];
        // jeder Bogen hat seine eigene Schwelle: bei wenig Energie zucken nur einzelne
        m.visible = Math.random() < energyV * (calm ? 0.5 : 0.85);
        if (!m.visible) continue;
        const an = anchors[(Math.random() * anchors.length) | 0];
        an[0].getWorldPosition(_w);
        _w.y += an[1];
        root.worldToLocal(_w);
        const sc = calm ? 0.12 + Math.random() * 0.12 : 0.2 + Math.random() * 0.26 + 0.14 * s01 + (boost ? 0.2 : 0);
        m.position.set(_w.x + (Math.random() - 0.5) * 0.08, _w.y + (Math.random() - 0.5) * 0.08, _w.z + (calm ? -sc * 0.5 : -0.05));
        // im Lauf ziehen die Bögen nach hinten, im Stand knistern sie in alle Richtungen
        if (calm) m.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
        else m.rotation.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, Math.random() * TAU);
        m.scale.set(sc * (0.7 + Math.random() * 0.6), sc, sc * (calm ? 1 : 1.3 + 0.7 * s01));
      }
      const gh = root.position.y - groundY();
      for (let i = 2; i < groundArcs.length; i++) {
        const m = groundArcs[i];
        m.visible = (boost || (run && s01 > 0.5)) && gh < 0.05 && Math.random() < (boost ? 0.5 : 0.18 * s01);
        if (!m.visible) continue;
        const sc = 0.5 + Math.random() * 0.5;
        m.position.set((Math.random() - 0.5) * 0.7, 0.035 - gh, 0.3 + Math.random() * 0.4);
        m.rotation.set(0, (Math.random() - 0.5) * 0.9, 0);
        m.scale.set(0.8, 0.3, sc);
      }
    }
    for (let i = 0; i < 2; i++) {
      const m = groundArcs[i];
      if (!m.visible) continue;
      m.userData.life = (m.userData.life as number) - dt;
      if ((m.userData.life as number) <= 0) m.visible = false;
    }
    M.arc.opacity = 0.5 + 0.25 * Math.sin(t * 61) * Math.sin(t * 37); // Knistern
    M.halo.opacity += ((boost ? 0.26 : run ? 0.1 + 0.1 * s01 : state === 'ready' ? 0.05 : 0.03) + crackle * 0.1 - M.halo.opacity) * kMid;

    // Stand: ab und zu steigt ein Funke am Anzug auf (bereit zum Losstürmen)
    if (ok && (state === 'ready' || state === 'idle')) {
      idleT -= dt;
      if (idleT <= 0) {
        idleT = state === 'ready' ? 0.22 + Math.random() * 0.25 : 0.6 + Math.random() * 0.6;
        const an = anchors[(Math.random() * 9) | 0];
        an[0].getWorldPosition(_w);
        sparks.emit(_w.x + (Math.random() - 0.5) * 0.12, _w.y + an[1], _w.z + (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.3, 0.5, 0.012, 0.05, -0.4);
      }
    }

    // ---- Fußaufsatz-Lichtpunkte ausblenden ----
    for (let i = 0; i < 2; i++) {
      if (flashT[i] <= 0) continue;
      flashT[i] -= dt;
      const f = flashes[i];
      const k = Math.max(0, flashT[i] / 0.11);
      const pw = (f.userData.power as number) ?? 1;
      flashMats[i].opacity = 0.85 * k * Math.min(1, pw);
      f.scale.setScalar((0.16 + 0.22 * pw) * (1.25 - 0.5 * k));
      f.position.z += drift * 0.35 * dt;
      f.visible = flashT[i] > 0;
    }

    // ---- Tempo-Schweife ----
    if (ok) {
      const on = moving ? (boost ? 1.15 : run ? 0.22 + 0.78 * s01 : 0.5 + 0.4 * s01) : 0;
      const len = 0.45 + 0.75 * s01 + (boost ? 0.7 : 0);
      for (let i = 0; i < ribbons.length; i++) {
        const e = emit[i];
        e[0].getWorldPosition(_w);
        // Versatz grob im Knochen-Raum (y nach unten am Glied, z nach hinten)
        _w.y += e[1] * (i < 2 ? 1 : 0.6);
        _w.z += e[2];
        ribbons[i].update(dt, _w.x, Math.max(groundY() + 0.02, _w.y), _w.z, drift, (len * e[5]) / drift, e[3] * (0.8 + 0.5 * s01), on * e[4], color);
      }
      // Rolle: Funken sprühen unter der Kugel
      if (state === 'roll' && Math.random() < dt * 30) {
        const a = Math.random() * TAU;
        sparks.emit(root.position.x + Math.cos(a) * 0.2, groundY() + 0.06, 0.12, Math.cos(a) * 2.4, 1.6 + Math.random() * 2.2, drift * 0.6, 0.3, 0.018, 0.14, 12);
      }
    }

    // ---- Boost ----
    boostV += ((boost ? 1 : 0) - boostV) * (1 - Math.exp(-8 * dt));
    const bv = boostV > 0.01;
    boostCone.visible = boostCone2.visible = aura.visible = flare.visible = bv;
    if (bv) {
      const pulse = 1 + Math.sin(t * 22) * 0.06;
      coneMat.opacity = 0.3 * boostV;
      coneMat2.opacity = 0.14 * boostV;
      auraMat.opacity = 0.04 * boostV;
      streakA.offset.y = (t * 2.6) % 1;
      streakB.offset.y = (t * 1.7) % 1;
      boostCone.scale.set(pulse, pulse, 1 + Math.sin(t * 15) * 0.08);
      boostCone.rotation.z = t * 5;
      boostCone2.scale.set(1.3 * pulse, 1.3 * pulse, 1.4);
      boostCone2.rotation.z = -t * 3;
      aura.scale.set(0.5 * pulse, 0.78 * pulse, 0.56 * pulse);
      const fl = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 17);
      flareMat.opacity = 0.4 * boostV * fl;
      flare.scale.setScalar(0.6 + 0.2 * fl);
    }
    for (let i = 0; i < rings.length; i++) {
      const m = rings[i];
      m.visible = bv;
      if (!bv) continue;
      const p = (t * 1.5 + i / rings.length) % 1;
      const sc = 0.3 + p * 0.85;
      m.position.set(0, 0.66, 0.15 + p * 2.4);
      m.scale.set(sc, sc, 1);
      m.material.color.copy(color).multiplyScalar((1 - p) * (1 - p) * 0.4 * boostV);
    }
    if (ok && boost) {
      sk.pivot.getWorldPosition(_w);
      if (!wasBoost) {
        // Zündung: Funkenkranz nach außen
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU;
          streaks.emit(_w.x + Math.cos(a) * 0.25, Math.max(0.06, _w.y + Math.sin(a) * 0.25), _w.z, Math.cos(a) * 5, Math.sin(a) * 5, 5, 0.32, 0.05, 0.55);
        }
      }
      streakT -= dt;
      while (streakT <= 0) {
        streakT += 0.022;
        const a = Math.random() * TAU;
        const r = 0.4 + Math.random() * 0.55;
        streaks.emit(_w.x + Math.cos(a) * r, Math.max(0.06, _w.y + 0.05 + Math.sin(a) * r * 0.8), _w.z - 1.4 - Math.random() * 1.4, 0, 0, 15 + Math.random() * 9, 0.26, 0.025 + Math.random() * 0.025, 0.9 + Math.random() * 0.9);
      }
    }
    wasBoost = boost;
    if (ok) {
      sparks.flicker = state === 'stumble' ? 0.6 : 0;
      sparks.update(dt);
      dust.update(dt);
      streaks.update(dt);
    }
  }

  function setColor(hex: number): void {
    color.setHex(hex);
    M.arc.color.setHex(hex);
    M.halo.color.setHex(hex);
    M.spark.color.setHex(hex).lerp(_white, 0.35);
    coneMat.color.setHex(hex);
    coneMat2.color.setHex(hex);
    auraMat.color.setHex(hex);
    streakMat.color.setHex(hex).lerp(_white, 0.45).multiplyScalar(0.8);
    flareMat.color.setHex(hex).lerp(_white, 0.6);
    for (const fm of flashMats) fm.color.setHex(hex).lerp(_white, 0.6);
  }

  return { update, footstrike, land, setColor };
}
