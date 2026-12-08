// VisualRig + AssetFactory, prozedurale Modelle (SPEC §11, SPEC_V2 §5), Toon-Gradient + Horizont-Krümmung (Task 8).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CFG, type RigState } from './config';
import type { SuitId } from './save';
import { SUITS } from './economy';
import type { PowerId } from './powerups';
import { CURVE, RIM, applyComic, applyCurve, comicGradient } from './visuals/comicMaterial';
import { glowTexture, shadowTexture } from './visuals/textures';

export { CURVE, applyCurve };

/** Naht für spätere .glb-Modelle (SPEC_V2 §5). */
export interface VisualRig {
  root: THREE.Object3D;
  update(dt: number, state: RigState, speedRatio: number): void;
  setSuit(suitId: SuitId): void; // Bösewicht: leer
}

export interface AssetFactory {
  bali(): VisualRig;
  chaser(): VisualRig;
  barrier(): THREE.Object3D;
  gate(): THREE.Object3D;
  train(): THREE.Object3D;
  coin(): THREE.Object3D;
  /** Pickup-Modell je Typ (Kind 'spin' dreht sich) */
  powerup(kind: PowerId): THREE.Object3D;
}

// ---- Geteilte Geometrien (lazy, einmalig) ----
interface Shared {
  sphere: THREE.SphereGeometry;
  cyl: THREE.CylinderGeometry;
  box: THREE.BoxGeometry;
  bolt: THREE.ExtrudeGeometry;
  belt: THREE.TorusGeometry;
  shadow: THREE.CircleGeometry;
  shadowPlane: THREE.PlaneGeometry; // Kontakt-Schatten unter Hindernissen
  shadowBoxMat: THREE.MeshBasicMaterial;
  glowMat: THREE.SpriteMaterial; // roter Augen-Halo (additiv)
  curl: THREE.IcosahedronGeometry; // Locke (Detail 1)
  cone: THREE.ConeGeometry;
  dodeca: THREE.DodecahedronGeometry;
  octa: THREE.OctahedronGeometry;
  disc: THREE.CylinderGeometry; // flache Scheibe (Fläche in XZ)
  shadowMat: THREE.MeshBasicMaterial;
  outline: THREE.MeshBasicMaterial;
}
let S: Shared | null = null;

function shared(): Shared {
  if (S) return S;

  // Blitz (Fläche in XY, Extrusion +z)
  const s = new THREE.Shape();
  s.moveTo(0.05, 0.12);
  s.lineTo(-0.045, -0.005);
  s.lineTo(0.008, -0.005);
  s.lineTo(-0.05, -0.12);
  s.lineTo(0.05, 0.025);
  s.lineTo(-0.002, 0.025);
  s.lineTo(0.05, 0.12);
  const bolt = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false });

  const shadow = new THREE.CircleGeometry(0.5, 24);
  shadow.rotateX(-Math.PI / 2);

  S = {
    sphere: new THREE.SphereGeometry(1, 12, 9),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
    box: new THREE.BoxGeometry(1, 1, 1),
    bolt,
    belt: new THREE.TorusGeometry(0.235, 0.028, 6, 22),
    shadow,
    curl: new THREE.IcosahedronGeometry(1, 1),
    cone: new THREE.ConeGeometry(1, 1, 7),
    dodeca: new THREE.DodecahedronGeometry(1, 0),
    octa: new THREE.OctahedronGeometry(1, 0),
    disc: new THREE.CylinderGeometry(1, 1, 1, 18),
    shadowPlane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    // Weiche Kontakt-Schatten (Textur mit Alpha-Verlauf statt harter Scheibe)
    shadowMat: new THREE.MeshBasicMaterial({ color: 0x05070d, map: shadowTexture('round'), transparent: true, opacity: 0.55, depthWrite: false }),
    shadowBoxMat: new THREE.MeshBasicMaterial({ color: 0x05070d, map: shadowTexture('box'), transparent: true, opacity: 0.5, depthWrite: false }),
    glowMat: new THREE.SpriteMaterial({
      color: CFG.COLORS.villainEyes,
      map: glowTexture(),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    // Inverted Hull: Rückseiten einer leicht vergrößerten Kopie (SPEC_V2 §6.1)
    outline: new THREE.MeshBasicMaterial({ color: CFG.COLORS.nose, side: THREE.BackSide }),
  };
  return S;
}

/** 4-Stufen-Gradient (jetzt in visuals/comicMaterial.ts). */
export const toonGradient = comicGradient;

/** Gradient-Map auf Toon-Materialien, Krümmung auf alle Materialien, Frustum-Culling aus (Krümmung verschiebt Vertices). */
export function toonify(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const t = mat as THREE.MeshToonMaterial;
      if (t.isMeshToonMaterial && !t.userData.comic) applyComic(t); // Cel-Stufen + Halftone
      applyCurve(mat);
    }
  });
}

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const damp = (cur: number, target: number, k: number): number => cur + (target - cur) * k;

function group(parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// ---- Charakter-Builder: pro Knochen eine Geometrie je Material + eine Outline-Hülle ----
// Nur beim Bau benutzt (Allocations erlaubt); im update() wird nichts erzeugt.
const _bm = new THREE.Matrix4();
const _bq = new THREE.Quaternion();
const _be = new THREE.Euler();
const _bp = new THREE.Vector3();
const _bs = new THREE.Vector3();
const _bc = new THREE.Color();
const halfCache = new Map<THREE.BufferGeometry, THREE.Vector3>();

/** Halbe Ausdehnung einer Einheits-Geometrie -> Outline-Dicke unabhängig von der Skalierung. */
function halfOf(geo: THREE.BufferGeometry): THREE.Vector3 {
  let h = halfCache.get(geo);
  if (!h) {
    geo.computeBoundingBox();
    const b = geo.boundingBox as THREE.Box3;
    h = new THREE.Vector3().subVectors(b.max, b.min).multiplyScalar(0.5);
    halfCache.set(geo, h);
  }
  return h;
}

interface Xf {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rx: number;
  ry: number;
  rz: number;
}
const xf: Xf = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 };

class CharBuilder {
  private readonly lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly hull: THREE.BufferGeometry[] = [];
  constructor(private readonly ow: number) {}

  private place(geo: THREE.BufferGeometry, grow: number): THREE.BufferGeometry {
    const h = halfOf(geo);
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _be.set(xf.rx, xf.ry, xf.rz);
    _bq.setFromEuler(_be);
    _bp.set(xf.x, xf.y, xf.z);
    _bs.set(xf.sx + grow / h.x, xf.sy + grow / h.y, xf.sz + grow / h.z);
    g.applyMatrix4(_bm.compose(_bp, _bq, _bs));
    return g;
  }

  /** Teil hinzufügen; `tint` = Vertex-Farbe (nur für Vertex-Color-Materialien). */
  add(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
    outline = true,
    tint = -1,
  ): this {
    xf.x = x;
    xf.y = y;
    xf.z = z;
    xf.sx = sx;
    xf.sy = sy;
    xf.sz = sz;
    xf.rx = rx;
    xf.ry = ry;
    xf.rz = rz;
    const g = this.place(geo, 0);
    if (tint >= 0) {
      _bc.set(tint);
      const n = g.getAttribute('position').count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        arr[i * 3] = _bc.r;
        arr[i * 3 + 1] = _bc.g;
        arr[i * 3 + 2] = _bc.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    let list = this.lists.get(mat);
    if (!list) {
      list = [];
      this.lists.set(mat, list);
    }
    list.push(g);
    if (outline) {
      const hg = this.place(geo, this.ow);
      hg.deleteAttribute('uv');
      this.hull.push(hg);
    }
    return this;
  }

  /** Alles zu wenigen Meshes verschmelzen und an `parent` hängen. */
  build(parent: THREE.Object3D): void {
    this.lists.forEach((list, mat) => {
      const geo = mergeGeometries(list);
      if (!geo) throw new Error('rigs: Charakter-Merge fehlgeschlagen');
      for (const g of list) g.dispose();
      parent.add(new THREE.Mesh(geo, mat));
    });
    if (this.hull.length) {
      const geo = mergeGeometries(this.hull);
      if (!geo) throw new Error('rigs: Outline-Merge fehlgeschlagen');
      for (const g of this.hull) g.dispose();
      parent.add(new THREE.Mesh(geo, shared().outline));
    }
    this.lists.clear();
    this.hull.length = 0;
  }
}

// ---- Partikel-Pool (InstancedMesh, Weltkoordinaten, Helligkeit = Fade) ----
const _pm = new THREE.Matrix4();
const _pc = new THREE.Color();

class ParticlePool {
  readonly mesh: THREE.InstancedMesh;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly max: Float32Array;
  private readonly w: Float32Array;
  private readonly len: Float32Array;
  private readonly grav: Float32Array;
  private head = 0;
  flicker = 0; // 0..1: zufälliges Ausblenden (Stumble)

  constructor(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    readonly n: number,
    private readonly puff: boolean, // true: wächst und schrumpft (Rauch), sonst schrumpft (Trail)
  ) {
    applyCurve(mat); // Partikel/Trails krümmen mit (hängen erst später in der Szene)
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n).fill(1);
    this.w = new Float32Array(n);
    this.len = new Float32Array(n);
    this.grav = new Float32Array(n);
    _pm.makeScale(0, 0, 0);
    _pc.setRGB(1, 1, 1);
    for (let i = 0; i < n; i++) {
      this.mesh.setMatrixAt(i, _pm);
      this.mesh.setColorAt(i, _pc);
    }
  }

  /** Hängt den Pool in die Welt (Eltern des Rigs), sobald es eine gibt. */
  attach(root: THREE.Object3D): boolean {
    const p = root.parent;
    if (!p) return false;
    if (this.mesh.parent !== p) p.add(this.mesh);
    return true;
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, w: number, len: number, g = 0): void {
    const i = this.head;
    this.head = (i + 1) % this.n;
    const j = i * 3;
    this.pos[j] = x;
    this.pos[j + 1] = y;
    this.pos[j + 2] = z;
    this.vel[j] = vx;
    this.vel[j + 1] = vy;
    this.vel[j + 2] = vz;
    this.life[i] = life;
    this.max[i] = life;
    this.w[i] = w;
    this.len[i] = len;
    this.grav[i] = g;
  }

  update(dt: number): void {
    const m = this.mesh;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      if (this.life[i] <= 0) {
        _pm.makeScale(0, 0, 0);
        m.setMatrixAt(i, _pm);
        continue;
      }
      this.vel[j + 1] -= this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      const f = this.life[i] / this.max[i]; // 1 -> 0
      const sc = this.puff ? Math.sin(Math.PI * Math.sqrt(1 - f)) * (0.6 + 0.6 * (1 - f)) : 0.35 + 0.65 * f;
      const w = this.w[i] * sc;
      _pm.makeScale(w, this.puff ? w : 1, this.puff ? w : this.len[i] * (0.5 + 0.5 * f));
      _pm.setPosition(this.pos[j], this.pos[j + 1], this.pos[j + 2]);
      m.setMatrixAt(i, _pm);
      const b = this.puff ? 1 : f * (this.flicker > 0 && Math.random() < this.flicker ? 0.1 : 1);
      _pc.setRGB(b, b, b);
      m.setColorAt(i, _pc);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}

// ---- Feder-Dämpfer auf Winkeln (Ohren, Schwanz, Cape) ----
const SPRING_K = 90;
const SPRING_D = 9;

// ---- Anzug-Optik (Haupt/Akzent aus economy.SUITS, Rest hier) ----
const SUIT_LOOK: Record<SuitId, { cape: number; trail: number; emblem: number }> = {
  classic: { cape: 0xb3161c, trail: 0xffc93c, emblem: 0xffd166 },
  solar: { cape: 0x0b7a55, trail: 0xa3e635, emblem: 0xfacc15 },
  shadow: { cape: 0x155e75, trail: 0x22d3ee, emblem: 0x06b6d4 },
  nova: { cape: 0xf59e0b, trail: 0xffa31a, emblem: 0xfbbf24 },
};

// ---- Bali: Zwergpudel im Superhelden-Anzug (Blick nach -z, Füße bei y = 0) ----
function buildBali(): VisualRig {
  const sh = shared();
  const C = CFG.COLORS;
  const F1 = C.furMid;
  const F2 = C.furDark;
  const F3 = C.furLight;
  const OW = 0.012;

  // Materialien: Anzug-Materialien werden von setSuit umgefärbt (eine Bali-Instanz)
  const rim = { rim: RIM.bali, rimStrength: 0.5 }; // warmes Konturlicht
  const fur = applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), rim);
  const main = applyComic(new THREE.MeshToonMaterial({ color: 0xd62828 }), rim);
  const accent = applyComic(new THREE.MeshToonMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 0.2 }), rim);
  const cape = applyComic(new THREE.MeshToonMaterial({ color: 0xb3161c, side: THREE.DoubleSide }));
  const emblem = new THREE.MeshBasicMaterial({ color: 0xffd166 }); // leuchtend
  const white = applyComic(new THREE.MeshToonMaterial({ color: 0xf6f7fb }), rim);
  const black = new THREE.MeshPhongMaterial({ color: C.nose, specular: 0xffffff, shininess: 80 }); // glänzend
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glowOpts = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false };
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, side: THREE.DoubleSide, ...glowOpts });
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, ...glowOpts });

  const root = new THREE.Group();
  root.name = 'bali';

  // Blob-Schatten (bleibt per Kompensation am Boden)
  const shadowMesh = new THREE.Mesh(sh.shadow, sh.shadowMat);
  shadowMesh.renderOrder = -1;
  root.add(shadowMesh);

  // Pivot in Körpermitte (für Rolle), body darunter in Root-Koordinaten
  const PIVOT_Y = 0.5;
  const pivot = group(root, 0, PIVOT_Y, 0);
  const body = group(pivot, 0, -PIVOT_Y, 0);
  const b = new CharBuilder(OW);

  /** Emblem Pfote + Blitz auf schwarzer Plakette; liegt in der lokalen XZ-Ebene (Normale +y). */
  const badge = (cb: CharBuilder, x: number, y: number, z: number, r: number, rx: number, fv: number): void => {
    // Punkte in der Plakettenebene -> mit rx um X gedreht; fv = -1 spiegelt (Zehen oben)
    const cs = Math.cos(rx);
    const sn = Math.sin(rx);
    const at = (u: number, v: number, h: number): [number, number, number] => {
      v *= fv;
      return [x + u, y + h * cs - v * sn, z + h * sn + v * cs];
    };
    let p = at(0, 0, 0);
    cb.add(sh.disc, black, p[0], p[1], p[2], r, 0.02, r, rx);
    p = at(0, r * 0.18, 0.012);
    cb.add(sh.sphere, emblem, p[0], p[1], p[2], r * 0.42, 0.012, r * 0.36, rx, 0, 0, false); // Ballen
    for (let k = 0; k < 4; k++) {
      const a = -0.95 + k * 0.63;
      p = at(Math.sin(a) * r * 0.62, -Math.cos(a) * r * 0.52 + r * 0.05, 0.012);
      cb.add(sh.sphere, emblem, p[0], p[1], p[2], r * 0.17, 0.012, r * 0.2, rx, 0, 0, false); // Zehen
    }
    // Blitz quer über den Ballen (Bolt-Fläche XY -> in die Plakettenebene gelegt)
    p = at(0.004, r * 0.2, 0.02);
    cb.add(sh.bolt, glint, p[0], p[1], p[2], r * 4.2, r * 2.6, 1, rx - Math.PI / 2, 0, 0.35, false);
  };

  // Rumpf im Anzug
  b.add(sh.sphere, main, 0, 0.56, 0.04, 0.24, 0.22, 0.38);
  b.add(sh.sphere, main, 0, 0.62, -0.2, 0.23);
  // Gürtel (Akzent) + leuchtende Blitze an den Flanken
  b.add(sh.belt, accent, 0, 0.56, 0.04, 1.06, 0.98, 0.7);
  for (const sx of [-1, 1]) {
    b.add(sh.bolt, emblem, sx * 0.236, 0.6, -0.1, 1.2, 1.2, 1, 0, sx * Math.PI * 0.5, 0, false);
    b.add(sh.sphere, accent, sx * 0.2, 0.79, -0.23, 0.042); // Cape-Schließen
  }
  // Brust-Emblem (nach vorn)
  badge(b, 0, 0.56, -0.415, 0.1, -Math.PI / 2 + 0.25, -1);
  // Brustkrause + Nackenlocken
  b.add(sh.curl, fur, 0, 0.71, -0.37, 0.085, 0.085, 0.085, 0, 0, 0, true, F3);
  b.add(sh.curl, fur, -0.09, 0.67, -0.38, 0.07, 0.07, 0.07, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0.09, 0.67, -0.38, 0.07, 0.07, 0.07, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0, 0.64, -0.43, 0.06, 0.06, 0.06, 0, 0, 0, true, F3);
  b.add(sh.curl, fur, 0, 0.84, -0.27, 0.09, 0.09, 0.09, 0, 0, 0, true, F2);
  b.build(body);

  // Beine: Pivot an Hüfte/Schulter, Länge 0.40, Fell-Bündchen + Sneaker
  const HIP_Y = 0.4;
  const legs: THREE.Group[] = [];
  const feet: THREE.Object3D[] = [];
  const legDefs = [
    [-0.13, -0.26],
    [0.13, -0.26],
    [-0.13, 0.27],
    [0.13, 0.27],
  ];
  for (const [lx, lz] of legDefs) {
    const leg = group(body, lx, HIP_Y, lz);
    b.add(sh.cyl, main, 0, -0.11, 0, 0.058, 0.24, 0.058);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      b.add(sh.curl, fur, Math.cos(a) * 0.045, -0.235 + (k % 2) * 0.012, Math.sin(a) * 0.045, 0.042, 0.042, 0.042, 0, 0, 0, true, k % 2 ? F1 : F3);
    }
    b.add(sh.sphere, accent, 0, -0.325, -0.03, 0.074, 0.062, 0.115); // Sneaker
    b.add(sh.box, white, 0, -0.38, -0.035, 0.15, 0.035, 0.23); // Sohle
    b.add(sh.sphere, white, 0, -0.34, -0.125, 0.052, 0.04, 0.04); // Kappe
    b.add(sh.box, white, 0, -0.29, -0.06, 0.1, 0.018, 0.03, 0.5, 0, 0, false); // Schnürung
    b.build(leg);
    feet.push(group(leg, 0, -0.37, 0));
    legs.push(leg);
  }

  // Kopf: Locken-Cluster auf Schädel und Wangen, Schnauze, Nase, Augen
  const head = group(body, 0, 0.88, -0.38);
  b.add(sh.sphere, fur, 0, 0, 0, 0.15, 0.15, 0.15, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0, 0.15, 0.01, 0.095, 0.095, 0.095, 0, 0, 0, true, F3); // Haarknoten
  b.add(sh.curl, fur, -0.075, 0.12, 0.05, 0.075, 0.075, 0.075, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0.075, 0.12, 0.05, 0.075, 0.075, 0.075, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0, 0.12, -0.075, 0.07, 0.07, 0.07, 0, 0, 0, true, F3);
  b.add(sh.curl, fur, 0, 0.1, 0.11, 0.075, 0.075, 0.075, 0, 0, 0, true, F2);
  b.add(sh.curl, fur, -0.085, 0.02, 0.1, 0.08, 0.08, 0.08, 0, 0, 0, true, F2); // Hinterkopf
  b.add(sh.curl, fur, 0.085, 0.02, 0.1, 0.08, 0.08, 0.08, 0, 0, 0, true, F2);
  b.add(sh.curl, fur, -0.1, -0.06, -0.07, 0.072, 0.072, 0.072, 0, 0, 0, true, F1); // Wangen
  b.add(sh.curl, fur, 0.1, -0.06, -0.07, 0.072, 0.072, 0.072, 0, 0, 0, true, F1);
  b.add(sh.sphere, fur, 0, -0.055, -0.17, 0.07, 0.06, 0.115, 0, 0, 0, true, F3); // Schnauze
  b.add(sh.sphere, fur, 0, -0.1, -0.13, 0.055, 0.035, 0.065, 0, 0, 0, true, F1); // Kinn
  b.add(sh.sphere, black, 0, -0.03, -0.278, 0.038, 0.03, 0.03); // Nase
  b.add(sh.sphere, glint, 0.012, -0.016, -0.302, 0.009, 0.009, 0.009, 0, 0, 0, false);
  for (const sx of [-1, 1]) {
    b.add(sh.sphere, black, sx * 0.066, 0.03, -0.126, 0.036, 0.042, 0.026); // große dunkle Augen
    b.add(sh.sphere, glint, sx * 0.066 + 0.012, 0.047, -0.149, 0.012, 0.012, 0.008, 0, 0, 0, false);
    b.add(sh.sphere, glint, sx * 0.066 - 0.01, 0.017, -0.151, 0.006, 0.006, 0.005, 0, 0, 0, false);
  }
  b.build(head);

  // Schlappohren an seitlichen Pivots, je 3 Locken
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const ear = group(head, sx * 0.16, 0.06, 0.02);
    b.add(sh.curl, fur, sx * 0.03, -0.05, 0, 0.075, 0.075, 0.075, 0, 0, 0, true, F2);
    b.add(sh.curl, fur, sx * 0.05, -0.15, 0.01, 0.09, 0.09, 0.09, 0, 0, 0, true, F2);
    b.add(sh.curl, fur, sx * 0.045, -0.255, 0, 0.085, 0.085, 0.085, 0, 0, 0, true, F1);
    b.build(ear);
    ears.push(ear);
  }

  // Schwanz: Stiel + Locken-Pompon
  const tail = group(body, 0, 0.66, 0.4);
  b.add(sh.cyl, fur, 0, 0.08, 0, 0.026, 0.17, 0.026, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0, 0.2, 0, 0.065, 0.065, 0.065, 0, 0, 0, true, F3);
  b.add(sh.curl, fur, -0.045, 0.18, 0.02, 0.05, 0.05, 0.05, 0, 0, 0, true, F1);
  b.add(sh.curl, fur, 0.045, 0.18, 0.02, 0.05, 0.05, 0.05, 0, 0, 0, true, F2);
  b.add(sh.curl, fur, 0, 0.25, 0.03, 0.045, 0.045, 0.045, 0, 0, 0, true, F1);
  b.build(tail);

  // Cape: 4 verkettete Segmente ab den Schultern, weht nach +z
  const capeSegs: THREE.Group[] = [];
  const SEG_N = 4;
  const SEG_L = 0.17;
  let capeParent: THREE.Object3D = group(body, 0, 0.8, -0.22);
  for (let i = 0; i < SEG_N; i++) {
    const seg = group(capeParent, 0, 0, i === 0 ? 0 : SEG_L);
    const w = 0.46 + i * 0.06;
    b.add(sh.box, cape, 0, 0, SEG_L / 2, w, 0.016, SEG_L + 0.012);
    if (i === SEG_N - 1) {
      // Saum mit drei Zipfeln
      for (let k = -1; k <= 1; k++) b.add(sh.cone, cape, k * w * 0.33, 0, SEG_L + 0.04, 0.07, 0.09, 0.008, Math.PI / 2, 0, 0);
    }
    if (i === 1) badge(b, 0, 0.012, SEG_L * 0.65, 0.095, 0, 1);
    b.build(seg);
    capeSegs.push(seg);
    capeParent = seg;
  }

  // Boost: Blitz-Kegel + Aura (Root-Kinder, nur im Boost sichtbar)
  const coneGeo = new THREE.ConeGeometry(0.62, 1.5, 14, 1, true).rotateX(-Math.PI / 2);
  const boostCone = new THREE.Mesh(coneGeo, coneMat);
  boostCone.position.set(0, 0.58, -0.35);
  boostCone.visible = false;
  root.add(boostCone);
  const aura = new THREE.Mesh(sh.sphere, auraMat);
  aura.position.set(0, 0.6, 0);
  aura.scale.set(0.55, 0.55, 0.75);
  aura.visible = false;
  root.add(aura);

  // Blitz-Trails: flach liegender Zickzack-Streifen (Länge 1 entlang +z)
  const trailGeo = sh.bolt.clone();
  trailGeo.center();
  trailGeo.scale(1 / 0.1, 1 / 0.24, 1);
  trailGeo.rotateX(-Math.PI / 2);
  const trails = new ParticlePool(trailGeo, trailMat, 72, false);

  // ---- Animation (nur Instanz-Scratch, keine Allocations) ----
  let phase = 0;
  let spin = 0;
  let pitchCur = 0;
  let t = 0;
  let lastX = 0;
  let lastY = 0;
  let emitT = 0;
  let pawI = 0;
  let boostV = 0;
  // Federn: 0/1 Ohr x, 2/3 Ohr z, 4/5 Schwanz x/z, 6 Cape-Gier
  const sp = new Float32Array(7);
  const sv = new Float32Array(7);
  const _w = new THREE.Vector3();
  const spring = (i: number, target: number, dt: number): number => {
    sv[i] += (SPRING_K * (target - sp[i]) - SPRING_D * sv[i]) * dt;
    sp[i] += sv[i] * dt;
    return sp[i];
  };

  function emitTrails(dt: number, state: RigState, s01: number): void {
    if (!trails.attach(root)) return;
    const boost = state === 'boost';
    const run = state === 'run' || boost;
    trails.flicker = state === 'stumble' ? 0.6 : 0;
    const drift = 7 + 9 * s01 + (boost ? 8 : 0); // Welt fließt nach +z
    emitT -= dt;
    if (emitT <= 0 && state !== 'idle' && state !== 'caught') {
      if (state === 'roll') {
        // Funken unter der Kugel
        emitT = 0.018;
        pivot.getWorldPosition(_w);
        const a = Math.random() * TAU;
        trails.emit(_w.x + Math.cos(a) * 0.2, 0.08, _w.z + 0.15, Math.cos(a) * 2.5, 2 + Math.random() * 2.5, drift * 0.6, 0.32, 0.16, 0.25, 14);
      } else {
        emitT = boost ? 0.016 : run ? 0.04 : 0.07;
        // Pfote (abwechselnd) + Körper-Streifen
        feet[pawI].getWorldPosition(_w);
        pawI = (pawI + 1) % 4;
        const sc = boost ? 1.5 : 1;
        trails.emit(_w.x, _w.y + 0.03, _w.z + 0.18, 0, 0, drift, boost ? 0.32 : 0.22, 0.16 * sc, 0.55 * sc);
        if (run || state === 'jump' || state === 'stumble') {
          pivot.getWorldPosition(_w);
          const off = (Math.random() - 0.5) * 0.3;
          trails.emit(_w.x + off, _w.y + 0.05 + off * 0.5, _w.z + 0.45, 0, 0, drift, boost ? 0.3 : 0.18, 0.22 * sc, 0.8 * sc);
        }
      }
    }
    trails.update(dt);
  }

  function update(dt: number, state: RigState, speedRatio: number): void {
    if (dt <= 0) return;
    t += dt;
    const s01 = clamp(speedRatio, 0, 1);
    const boost = state === 'boost';
    const run = state === 'run' || boost;

    // Root-Geschwindigkeit (Spurwechsel/Sprung) -> Nachwippen der Federn
    const px = root.position.x;
    const py = root.position.y;
    let vx = (px - lastX) / dt;
    let vy = (py - lastY) / dt;
    if (Math.abs(px - lastX) > 1.5 || Math.abs(py - lastY) > 1.5) vx = vy = 0; // Reset-Sprung
    lastX = px;
    lastY = py;

    const hz = run ? 2.6 + 1.6 * s01 + (boost ? 1.2 : 0) : 0;
    phase += dt * TAU * hz;
    if (phase > TAU * 1000) phase -= TAU * 1000;
    const wind = state === 'idle' || state === 'caught' ? 0.4 : 1.2 + s01 + (boost ? 1 : 0);

    const kFast = 1 - Math.exp(-30 * dt);
    const kMid = 1 - Math.exp(-14 * dt);

    // Zielwerte
    let pivotY = PIVOT_Y;
    let pivotScale = 1;
    let breathe = 0;
    let pitch = 0;
    let headX = 0;
    let headZ = 0;
    let earX = -0.35;
    let earZ = 0.2;
    let tailX = 0.55;
    let tailWag = 0;
    let capeBase = -0.08; // erstes Segment
    let capeChain = 0.1; // Folgesegmente relativ (positiv = hängt durch)
    let capeAmp = 0.12 + 0.06 * wind;
    let rollZ = 0;
    let fl = 0;
    let fr = 0;
    let bl = 0;
    let br = 0;

    if (run) {
      // Galopp: vorne/hinten gegenphasig, rechts leicht versetzt
      const a = boost ? 0.35 : 0.85;
      fl = Math.sin(phase) * a + (boost ? 0.9 : 0);
      fr = Math.sin(phase + 0.45) * a + (boost ? 0.8 : 0);
      bl = Math.sin(phase + Math.PI) * a - (boost ? 0.9 : 0);
      br = Math.sin(phase + Math.PI + 0.45) * a - (boost ? 0.8 : 0);
      pivotY = PIVOT_Y + Math.abs(Math.sin(phase)) * (boost ? 0.03 : 0.06) + (boost ? 0.08 : 0);
      pitch = Math.sin(phase) * 0.08 + (boost ? -0.12 : 0);
      headX = -Math.sin(phase) * 0.06 + (boost ? 0.12 : 0);
      earX = (boost ? -1.15 : -0.45 - 0.3 * s01) - 0.25 * Math.sin(phase * 2 + 0.6);
      earZ = 0.25 + 0.12 * Math.sin(phase * 2 + 1.2);
      tailWag = Math.sin(phase * 2) * 0.35;
      tailX = 0.75 + 0.2 * Math.sin(phase * 2 + 0.8);
      rollZ = clamp(-vx * 0.012, -0.2, 0.2); // Banking in die Kurve
      capeBase = boost ? -0.12 : -0.02;
      capeChain = boost ? 0 : 0.08;
      capeAmp = boost ? 0.1 : 0.06 + 0.03 * wind;
    } else if (state === 'idle') {
      // Federn, Atmen, alle ~4 s Kopf neigen
      pivotY = PIVOT_Y + Math.sin(t * 3.1) * 0.012;
      breathe = Math.sin(t * 2.2) * 0.025;
      const ht = t % 4;
      headZ = ht < 1 ? Math.sin((ht / 1) * Math.PI) * 0.35 : 0;
      headX = -0.08 + Math.sin(t * 0.9) * 0.04;
      fl = fr = 0.05;
      bl = br = -0.05;
      earX = -0.1;
      earZ = 0.25 + headZ * 0.6;
      tailWag = Math.sin(t * 6) * 0.3;
      capeBase = 0.55;
      capeChain = 0.22;
      capeAmp = 0.05;
    } else if (state === 'jump') {
      // gestreckte Flugpose, Ohren nach hinten, Cape weht hoch
      fl = 1.05;
      fr = 0.95;
      bl = -1.1;
      br = -1.0;
      pitch = -0.12 + clamp(-vy * 0.015, -0.15, 0.2);
      headX = 0.1;
      earX = -1.3 - 0.15 * Math.sin(t * 18);
      earZ = 0.45;
      tailX = 1.1;
      capeBase = -0.25 - clamp(-vy * 0.03, 0, 0.3);
      capeChain = -0.06;
    } else if (state === 'roll') {
      fl = -1.4; // eingerollt
      fr = -1.4;
      bl = 1.4;
      br = 1.4;
      pivotY = 0.3;
      pivotScale = 0.66;
      headX = 0.6;
      earX = -0.2;
      earZ = 0.1;
      tailX = 1.3;
      capeBase = 0.25; // liegt am Rücken an
      capeChain = 0.45;
      capeAmp = 0.02;
    } else if (state === 'caught') {
      // Schreck-Pose: aufgerichtet, Pfoten hoch, Ohren abstehend, zittert
      fl = 1.3;
      fr = 1.1;
      bl = -0.35;
      br = -0.25;
      pitch = 0.42;
      rollZ = Math.sin(t * 45) * 0.03;
      headX = -0.35;
      earX = -0.5;
      earZ = 1.15;
      tailX = -0.1;
      capeBase = 0.7;
      capeChain = 0.25;
      capeAmp = 0.03;
    } else {
      // stumble: zurückgeworfen, strampelnd, Kopfschütteln
      fl = Math.sin(t * 28) * 1.1;
      fr = Math.sin(t * 28 + 1.5) * 1.1;
      bl = Math.sin(t * 28 + 3) * 0.8;
      br = Math.sin(t * 28 + 4.5) * 0.8;
      pitch = 0.3;
      rollZ = Math.sin(t * 30) * 0.2;
      headX = -0.2;
      headZ = Math.sin(t * 34) * 0.35;
      earX = -1.1;
      earZ = 0.6 + 0.2 * Math.sin(t * 30);
      tailWag = Math.sin(t * 34) * 0.5;
      capeBase = 0.2;
      capeChain = 0.15;
    }

    // Rolle: Drehung nach vorn; danach auf nächstes Vielfaches von 2π zurück
    if (state === 'roll') {
      spin -= dt * TAU * 2.4;
    } else {
      spin -= Math.round(spin / TAU) * TAU;
      spin = damp(spin, 0, kMid);
    }

    pivot.position.y = damp(pivot.position.y, pivotY, kMid);
    const ps = damp(pivot.scale.x, pivotScale, kMid);
    pivot.scale.set(ps, ps * (1 + breathe), ps);
    pitchCur = damp(pitchCur, pitch, kFast);
    pivot.rotation.x = spin + pitchCur;
    pivot.rotation.z = damp(pivot.rotation.z, rollZ, kFast);
    head.rotation.x = damp(head.rotation.x, headX, kFast);
    head.rotation.z = damp(head.rotation.z, headZ, kMid);

    legs[0].rotation.x = damp(legs[0].rotation.x, fl, kFast);
    legs[1].rotation.x = damp(legs[1].rotation.x, fr, kFast);
    legs[2].rotation.x = damp(legs[2].rotation.x, bl, kFast);
    legs[3].rotation.x = damp(legs[3].rotation.x, br, kFast);

    // Ohren/Schwanz: Feder-Dämpfer, Spurwechsel und Sprung wirken als Fahrtwind
    const lat = clamp(vx * 0.035, -0.75, 0.75);
    const lift = clamp(-vy * 0.04, -0.25, 0.5);
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      const e = ears[i];
      e.rotation.x = spring(i, earX + 0.06 * Math.sin(t * 11 + i), dt);
      e.rotation.z = spring(2 + i, sx * (earZ + lift) - lat, dt);
    }
    tail.rotation.x = spring(4, tailX + clamp(vy * 0.04, -0.5, 0.5), dt);
    tail.rotation.z = spring(5, tailWag + lat * 0.8, dt);

    // Cape: Segmentkette, jedes folgt dem Vorgänger verzögert (Wanderwelle + Feder-Gier)
    const yaw = spring(6, -lat * 0.8, dt);
    for (let i = 0; i < capeSegs.length; i++) {
      const flutter = Math.sin(t * (7 + 3 * wind) - i * 1.1) * capeAmp * (0.6 + i * 0.25);
      const target = (i === 0 ? capeBase : capeChain) + flutter;
      const seg = capeSegs[i];
      const k = 1 - Math.exp(-(26 - i * 5) * dt);
      seg.rotation.x = damp(seg.rotation.x, target, k);
      seg.rotation.y = yaw * (i === 0 ? 1 : 0.3);
      seg.rotation.z = Math.sin(t * 9 - i * 0.8) * 0.04 * wind;
    }

    // Boost: Kegel + Aura blenden weich ein/aus
    boostV = damp(boostV, boost ? 1 : 0, 1 - Math.exp(-8 * dt));
    const bv = boostV > 0.01;
    boostCone.visible = bv;
    aura.visible = bv;
    if (bv) {
      const pulse = 1 + Math.sin(t * 22) * 0.06;
      coneMat.opacity = 0.3 * boostV;
      auraMat.opacity = 0.22 * boostV;
      boostCone.scale.set(pulse, pulse, 1 + Math.sin(t * 15) * 0.08);
      boostCone.rotation.z = t * 6;
      aura.scale.set(0.58 * pulse, 0.55 * pulse, 0.8 * pulse);
    }

    emitTrails(dt, state, s01);

    // Blob-Schatten: Root-Transform (Höhe, Banking, Squash) kompensieren -> bleibt flach am Boden
    // (Boden = userData.groundY: Straße 0, Rampe/Zugdach höher; setzt player.ts)
    const rz = root.rotation.z;
    const h = root.position.y - ((root.userData.groundY as number | undefined) ?? 0);
    const oy = -h + 0.024;
    shadowMesh.position.set((oy * Math.sin(rz)) / root.scale.x, (oy * Math.cos(rz)) / root.scale.y, 0);
    shadowMesh.rotation.set(0, 0, -rz);
    const shrink = 1 - Math.min(0.6, (h / CFG.JUMP_H) * 0.6);
    shadowMesh.scale.set(shrink / root.scale.x, 1, shrink / root.scale.z);
  }

  function setSuit(id: SuitId): void {
    const def = SUITS[id] ?? SUITS.classic;
    const look = SUIT_LOOK[def.id];
    main.color.set(def.main);
    accent.color.set(def.accent);
    accent.emissive.set(def.accent);
    cape.color.setHex(look.cape);
    emblem.color.setHex(look.emblem);
    trailMat.color.setHex(look.trail);
    coneMat.color.setHex(look.trail);
    auraMat.color.setHex(look.trail);
  }
  setSuit('classic');

  return { root, update, setSuit };
}

// ---- Hindernis-Modelle (Task 3, veredelt in Task 8) ----
// Alle Teile tragen Vertex-Farben und werden je Material-Art zu EINER Geometrie verschmolzen
// (Toon, Leuchten, Glas, Laser + eine Outline-Hülle) -> wenige Draw-Calls pro Hindernis.

type PartKind = 'toon' | 'glow' | 'glass' | 'laser';

interface MergedPart {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
}

/** Geteilte Materialien aller Hindernisse/Rampen/Deko (Vertex-Farben statt vieler Materialien). */
export interface PartMats {
  toon: THREE.MeshToonMaterial;
  glow: THREE.MeshBasicMaterial;
  glass: THREE.MeshBasicMaterial;
  laser: THREE.MeshBasicMaterial;
}
let PM: PartMats | null = null;

export function partMats(): PartMats {
  if (PM) return PM;
  PM = {
    toon: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), { halftone: 0.14 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
    glass: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    // Laser-Gitter: Deckkraft pulsiert (world.ts), alle Barrieren im Gleichtakt
    laser: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
  return PM;
}

function paint(g: THREE.BufferGeometry, color: number): void {
  _bc.set(color);
  const n = g.getAttribute('position').count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = _bc.r;
    arr[i * 3 + 1] = _bc.g;
    arr[i * 3 + 2] = _bc.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

/** Sammelt eingefärbte Teile je Material-Art + Outline-Hülle (Inverted Hull, absolute Dicke `ow`). */
export class PartBuilder {
  private readonly lists: Record<PartKind, THREE.BufferGeometry[]> = { toon: [], glow: [], glass: [], laser: [] };
  private readonly hull: THREE.BufferGeometry[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  constructor(private readonly ow = 0) {}

  private place(geo: THREE.BufferGeometry, grow: number, xf: number[]): THREE.BufferGeometry {
    const h = halfOf(geo);
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    this.e.set(xf[6], xf[7], xf[8]);
    this.q.setFromEuler(this.e);
    this.p.set(xf[0], xf[1], xf[2]);
    this.s.set(xf[3] + grow / h.x, xf[4] + grow / h.y, xf[5] + grow / h.z);
    g.applyMatrix4(this.m.compose(this.p, this.q, this.s));
    return g;
  }

  /** Teil hinzufügen. `outline` nur für Toon-Teile sinnvoll (Kulisse: false). */
  add(
    kind: PartKind,
    color: number,
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
    outline = false,
  ): this {
    const xf = [x, y, z, sx, sy, sz, rx, ry, rz];
    const g = this.place(geo, 0, xf);
    paint(g, color);
    this.lists[kind].push(g);
    if (outline && this.ow > 0) this.hull.push(this.place(geo, this.ow, xf));
    return this;
  }

  /** Verschmilzt alles; leere Arten fallen weg. Outline nutzt das geteilte Hüllen-Material. */
  build(): MergedPart[] {
    const pm = partMats();
    const out: MergedPart[] = [];
    (Object.keys(this.lists) as PartKind[]).forEach((k) => {
      const list = this.lists[k];
      if (!list.length) return;
      const geo = mergeGeometries(list);
      if (!geo) throw new Error('rigs: mergeGeometries fehlgeschlagen');
      for (const g of list) g.dispose();
      geo.computeBoundingSphere();
      out.push({ geo, mat: pm[k] });
      list.length = 0;
    });
    if (this.hull.length) {
      for (const g of this.hull) g.deleteAttribute('normal');
      const geo = mergeGeometries(this.hull);
      if (!geo) throw new Error('rigs: Outline-Merge fehlgeschlagen');
      for (const g of this.hull) g.dispose();
      out.push({ geo, mat: shared().outline });
      this.hull.length = 0;
    }
    return out;
  }
}

/** Weicher Kontakt-Schatten am Boden (knapp über der Fahrbahn, kein Z-Fighting). */
function groundShadow(parent: THREE.Object3D, w: number, d: number): void {
  const sh = shared();
  const m = new THREE.Mesh(sh.shadowPlane, sh.shadowBoxMat);
  m.position.y = 0.022;
  m.scale.set(w, 1, d);
  m.renderOrder = -1;
  parent.add(m);
}

/** Echte Schatten: nur die festen Toon-Teile werfen (keine Outlines, kein Glühen, keine Partikel). */
function castShadows<T extends THREE.Object3D>(root: T): T {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
    const mat = m.material as THREE.MeshToonMaterial;
    if (!Array.isArray(mat) && mat.isMeshToonMaterial && !mat.transparent) m.castShadow = true;
  });
  return root;
}

function instantiate(parts: MergedPart[], parent: THREE.Object3D): void {
  for (const p of parts) parent.add(new THREE.Mesh(p.geo, p.mat));
}

interface ObstacleShared {
  barrier: MergedPart[];
  gate: MergedPart[];
  train: MergedPart[];
  trainOncoming: MergedPart[];
  ramp: MergedPart[];
}
let OS: ObstacleShared | null = null;

const OUTLINE_W = 0.035; // Hindernis-Outline (≈ 1.04 bei Spurbreite)

function obstacleShared(): ObstacleShared {
  if (OS) return OS;
  const sh = shared();
  const C = CFG.COLORS;
  const METAL = C.metal;
  const BLACK = 0x111111;
  const YELLOW = 0xfacc15;
  const LASER = 0xff2d55;
  const HB = C.hoverBlue;

  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  // ---- Barriere: Laser-Gitter zwischen zwei Emitter-Pfosten (sichtbar 2.0 × 0.8 × 0.4) ----
  const BV = CFG.BARRIER.vis;
  const px = BV.w / 2 - 0.08;
  const b = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    b.add('toon', METAL, sh.box, s * px, 0.04, 0, 0.3, 0.08, BV.d, 0, 0, 0, true); // Fuß
    b.add('toon', 0x3b4458, sh.box, s * px, BV.h / 2, 0, 0.16, BV.h, 0.2, 0, 0, 0, true); // Pfosten
    for (const y of [0.18, 0.38, 0.58]) b.add('glow', C.laneOrange, sh.box, s * (px - 0.085), y, 0, 0.02, 0.06, 0.12); // Emitter
    b.add('glow', C.laneOrange, sh.sphere, s * px, BV.h + 0.02, 0, 0.09);
  }
  // Warnstreifen am Oberholm
  const railW = 2 * px;
  b.add('toon', BLACK, sh.box, 0, BV.h - 0.04, 0, railW, 0.08, 0.1, 0, 0, 0, true);
  for (let i = 0; i < 7; i++) {
    const x = -railW / 2 + (i + 0.5) * (railW / 7);
    b.add('toon', YELLOW, sh.box, x, BV.h - 0.04, 0, railW / 14, 0.085, 0.105, 0, 0, 0.5);
  }
  // Gitter: 3 Laser waagrecht + Senkrechte + zartes Feld
  const gw = 2 * px - 0.18;
  for (const y of [0.18, 0.38, 0.58]) b.add('laser', LASER, sh.box, 0, y, 0, gw, 0.045, 0.045);
  for (let i = 1; i < 6; i++) b.add('laser', 0xff8fab, sh.box, -gw / 2 + (i * gw) / 6, 0.38, 0, 0.025, 0.46, 0.025);
  b.add('laser', 0xff6b8b, plane, 0, 0.38, 0, gw, 1, 0.46, Math.PI / 2);

  // ---- Tor: Ranken-Torbogen, Rollbalken mit Warnstreifen (Unterkante 0.70), Wand bis 3.0 ----
  const G = CFG.GATE;
  const gx = 1.03;
  const g = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    g.add('toon', METAL, sh.box, s * gx, 0.05, 0, 0.38, 0.1, 0.44, 0, 0, 0, true); // Sockel
    g.add('toon', C.towerLight, sh.cyl, s * gx, G.top / 2 + 0.05, 0, 0.12, G.top + 0.1, 0.12, 0, 0, 0, true); // Säule
    g.add('glow', C.laneBlue, sh.cyl, s * gx, G.top / 2 + 0.05, 0.11, 0.025, G.top - 0.3, 0.025); // Neon-Ader
  }
  g.add('toon', C.towerLight, sh.box, 0, G.top + 0.06, 0, 2 * gx + 0.34, 0.24, 0.36, 0, 0, 0, true); // Kopfbalken
  g.add('glow', C.laneBlue, sh.box, 0, G.top - 0.09, 0, 2 * gx - 0.1, 0.05, 0.2);
  // Rollbalken: sichtbare Unterkante exakt G.visBottom, gelb-schwarz geschert
  const barH = 0.26;
  const barW = 2 * gx - 0.1;
  g.add('toon', BLACK, sh.box, 0, G.visBottom + barH / 2, 0, barW, barH, G.d, 0, 0, 0, true);
  const nStripe = 8;
  for (let i = 0; i < nStripe; i++) {
    const x = -barW / 2 + (i + 0.5) * (barW / nStripe);
    g.add('toon', YELLOW, sh.box, x, G.visBottom + barH / 2, 0, barW / nStripe / 2.1, barH * 0.98, G.d + 0.01, 0, 0, 0.55);
  }
  g.add('glow', C.laneBlue, sh.box, 0, G.visBottom + 0.012, 0, barW, 0.024, G.d + 0.04); // leuchtende Unterkante
  // Energie-Vorhang über dem Balken (die "Wand": nicht drüberspringen)
  const curBot = G.visBottom + barH;
  const curTop = G.top - 0.12;
  g.add('glass', 0x6dff7a, sh.box, 0, (curBot + curTop) / 2, 0, barW - 0.02, curTop - curBot, 0.04);
  for (const y of [1.6, 2.25]) g.add('glow', 0x6dff7a, sh.box, 0, y, 0, barW - 0.02, 0.04, 0.06);
  // Blatt-Cluster an Säulen und Kopfbalken + Blüten
  const leaf = [C.green1, C.green2, 0x4ade80];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 0.45 + i * 0.47;
      const a = i * 1.9 + (s > 0 ? 0.8 : 0);
      g.add('toon', leaf[i % 3], sh.dodeca, s * gx + Math.cos(a) * 0.13, y, Math.sin(a) * 0.13, 0.17, 0.14, 0.15, a, a, 0, true);
      g.add('toon', leaf[(i + 1) % 3], sh.dodeca, s * gx + Math.cos(a + 2) * 0.15, y + 0.2, Math.sin(a + 2) * 0.15, 0.12, 0.1, 0.12, a, 0, a, true);
    }
    g.add('glow', 0xfde047, sh.sphere, s * (gx + 0.12), 1.35, 0.14, 0.06);
    g.add('glow', 0xf472b6, sh.sphere, s * (gx + 0.1), 2.3, -0.12, 0.055);
  }
  for (let i = 0; i < 7; i++) {
    const x = -gx - 0.05 + (i / 6) * (2 * gx + 0.1);
    g.add('toon', leaf[i % 3], sh.dodeca, x, G.top + 0.2, (i % 3) * 0.07 - 0.07, 0.24, 0.12, 0.22, i, i * 0.7, 0, true);
    if (i % 2 === 1) g.add('toon', leaf[(i + 1) % 3], sh.dodeca, x + 0.05, G.top - 0.12, 0.17, 0.1, 0.16, 0.1, 0, i, 0, true);
  }
  g.add('glow', 0xfde047, sh.sphere, -0.3, G.top + 0.28, 0.12, 0.06);
  g.add('glow', 0xf472b6, sh.sphere, 0.55, G.top + 0.27, -0.1, 0.06);

  // ---- Hover-Zug (sichtbar 2.0 × 3.0 × 12): flaches, begehbares Dach auf ROOF_H ----
  const TV = CFG.TRAIN.vis;
  const hover = 0.36;
  const bodyH = CFG.ROOF_H - hover;
  const cy = hover + bodyH / 2;
  const half = TV.d / 2;
  const bodyGeo = new RoundedBoxGeometry(TV.w, bodyH, TV.d, 2, 0.4);
  const t = new PartBuilder(0.045);
  t.add('toon', C.trainWhite, bodyGeo, 0, cy, 0, 1, 1, 1, 0, 0, 0, true);
  // Schürze + blaue Zierlinie
  t.add('toon', 0xdde5ee, sh.box, 0, hover + 0.3, 0, TV.w + 0.02, 0.36, TV.d - 0.9);
  t.add('glow', HB, sh.box, 0, hover + 0.52, 0, TV.w + 0.04, 0.07, TV.d - 0.8);
  // Abgesetzte Fenster mit Rahmen (je Seite 5) + Frontscheiben
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -4 + i * 2;
      t.add('toon', 0x334155, sh.box, s * (TV.w / 2 + 0.005), 2.0, z, 0.02, 0.86, 1.52);
      t.add('toon', 0x1e3a5f, sh.box, s * (TV.w / 2 + 0.015), 2.0, z, 0.02, 0.7, 1.36);
      t.add('glow', 0xbfe9ff, sh.box, s * (TV.w / 2 + 0.022), 2.17, z - 0.35, 0.01, 0.1, 0.42, 0.6); // Glanz
    }
    t.add('toon', 0x1e3a5f, sh.box, 0, 2.0, s * (half + 0.005), 1.5, 0.78, 0.02);
    t.add('glow', 0xbfe9ff, sh.box, -0.35, 2.16, s * (half + 0.015), 0.42, 0.08, 0.01, 0, 0, 0.5);
  }
  // Scheinwerfer (emissive) vorn = +z, Rücklichter hinten
  for (const x of [-0.62, 0.62]) {
    t.add('glow', C.headlight, sh.sphere, x, 1.05, half + 0.02, 0.17, 0.12, 0.06);
    t.add('glow', 0xff6b6b, sh.box, x, 1.05, -half - 0.01, 0.3, 0.1, 0.03);
  }
  // Solar-Dach (Lauffläche) mit Leuchtkanten
  for (let i = 0; i < 6; i++) {
    t.add('toon', 0x1e3a8a, sh.box, 0, CFG.ROOF_H + 0.005, -4.6 + i * 1.84, 1.36, 0.03, 1.62);
  }
  for (const s of [-1, 1]) t.add('glow', HB, sh.box, s * 0.8, CFG.ROOF_H + 0.01, 0, 0.06, 0.03, TV.d - 1.2);
  // Blauer Hover-Boden: Kufen + Lichtteppich
  for (const z of [-3.8, 0, 3.8]) t.add('glow', HB, sh.cyl, 0, hover - 0.06, z, 0.62, 0.08, 0.62);
  t.add('glow', HB, sh.box, 0, hover - 0.02, 0, TV.w * 0.55, 0.05, TV.d - 2.6);
  t.add('glass', HB, plane, 0, 0.03, 0, TV.w * 1.05, 1, TV.d + 0.6);

  // Nur entgegenkommend: rote Warnstreifen, Front-Chevrons, Lichtkegel am Boden (Front = +z)
  const o = new PartBuilder();
  for (const s of [-1, 1]) o.add('glow', C.warnRed, sh.box, s * (TV.w / 2 + 0.03), 1.25, 0, 0.02, 0.16, TV.d - 1.4);
  for (let i = 0; i < 3; i++) {
    const y = 1.35 + i * 0.22;
    for (const s of [-1, 1]) o.add('glow', C.warnRed, sh.box, s * 0.22, y, half + 0.03, 0.5, 0.08, 0.02, 0, 0, s * 0.55);
  }
  for (const x of [-0.62, 0.62]) o.add('glow', 0xffffff, sh.sphere, x, 1.05, half + 0.05, 0.12, 0.08, 0.04);
  o.add('glass', C.headlight, plane, 0, 0.05, half + 3.4, TV.w * 0.9, 1, 6.4);

  // ---- Rampe vor dem stehenden Zug: von (z = vorn + RAMP_LEN, y 0) bis (z = Hitbox-Front, y ROOF_H) ----
  const zTop = CFG.TRAIN.hit.d / 2;
  const RL = CFG.RAMP_LEN;
  const RH = CFG.ROOF_H;
  const th = Math.atan2(RH, RL);
  const slope = Math.hypot(RH, RL);
  const thick = 0.16;
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  /** Punkt auf der Rampen-Oberfläche: u 0 = oben, 1 = unten; v = Abstand über der Fläche. */
  const onRamp = (u: number, v: number): [number, number] => [RH * (1 - u) + v * cs, zTop + RL * u + v * sn];
  const r = new PartBuilder(OUTLINE_W);
  let q = onRamp(0.5, -thick / 2);
  r.add('toon', 0x24304a, sh.box, 0, q[0], q[1], 1.9, thick, slope, th, 0, 0, true); // Fahrbahn
  // Plattform oben (liegt auf dem Dach)
  r.add('toon', 0x24304a, sh.box, 0, RH - 0.03, zTop - 0.5, 1.7, 0.06, 1.0, 0, 0, 0, true);
  // Leuchtende Seitenkanten
  for (const s of [-1, 1]) {
    q = onRamp(0.5, 0.04);
    r.add('glow', C.laneBlue, sh.box, s * 0.92, q[0], q[1], 0.08, 0.08, slope, th);
  }
  // Pfeile (Chevrons) zeigen bergauf
  for (let i = 0; i < 4; i++) {
    const u = 0.14 + i * 0.22;
    for (const s of [-1, 1]) {
      const d = 0.17; // Arm-Mitte liegt etwas bergab
      q = onRamp(u + d / slope, 0.015);
      r.add('glow', 0xfde047, sh.box, s * 0.22, q[0], q[1], 0.56, 0.03, 0.14, th, -s * 0.66, 0);
    }
  }
  // Stützen
  for (const u of [0.2, 0.45, 0.7]) {
    const y = RH * (1 - u) - thick;
    const z = zTop + RL * u;
    for (const s of [-1, 1]) r.add('toon', METAL, sh.box, s * 0.7, y / 2, z, 0.14, y, 0.14, 0, 0, 0, true);
  }
  // Warnschwelle unten
  r.add('toon', BLACK, sh.box, 0, 0.02, zTop + RL + 0.25, 1.9, 0.04, 0.5);
  for (let i = 0; i < 6; i++) r.add('toon', YELLOW, sh.box, -0.79 + i * 0.316, 0.025, zTop + RL + 0.25, 0.15, 0.045, 0.5, 0, 0.6, 0);

  OS = {
    barrier: b.build(),
    gate: g.build(),
    train: t.build(),
    trainOncoming: o.build(),
    ramp: r.build(),
  };
  plane.dispose();
  bodyGeo.dispose();
  return OS;
}

/** Barriere: Laser-Gitter, Ursprung = Bodenmitte. */
function buildBarrier(): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'barrier';
  instantiate(obstacleShared().barrier, root);
  groundShadow(root, CFG.BARRIER.vis.w + 0.5, 1.3);
  return root;
}

/** Tor: Ranken-Torbogen über die Spur, Ursprung = Bodenmitte. */
function buildGate(): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'gate';
  instantiate(obstacleShared().gate, root);
  groundShadow(root, CFG.GATE.w + 0.9, 1.1);
  return root;
}

/**
 * Zug: Hover-Wagen, Ursprung = Hitbox-Mitte am Boden (Länge entlang z).
 * Kinder: `body` (schwebt), darin `oncoming` (Gegenzug-Lichter); `ramp` (stehender Zug mit Rampe, bleibt am Boden).
 */
function buildTrain(): THREE.Object3D {
  const os = obstacleShared();
  const root = new THREE.Group();
  root.name = 'train';
  const body = new THREE.Group();
  body.name = 'body';
  instantiate(os.train, body);
  const onc = new THREE.Group();
  onc.name = 'oncoming';
  onc.visible = false;
  instantiate(os.trainOncoming, onc);
  body.add(onc);
  root.add(body);
  const ramp = new THREE.Group();
  ramp.name = 'ramp';
  ramp.visible = false;
  instantiate(os.ramp, ramp);
  root.add(ramp);
  groundShadow(root, CFG.TRAIN.vis.w + 0.7, CFG.TRAIN.vis.d + 1.0);
  return root;
}

// ---- Bösewicht: gepanzerter Anti-Held, ca. 2.1 m (Blick nach -z, Füße bei y = 0) ----
// States: 'lurk' (Menü, geduckt), 'catch' (Griff nach vorn), alles andere = 'chase' (Sprint).
interface ChaserShared {
  armor: THREE.MeshToonMaterial;
  edge: THREE.MeshToonMaterial;
  eyes: THREE.MeshBasicMaterial;
  cloak: THREE.MeshToonMaterial;
  smoke: THREE.MeshBasicMaterial;
}
let CS: ChaserShared | null = null;

function chaserShared(): ChaserShared {
  if (CS) return CS;
  const C = CFG.COLORS;
  CS = {
    armor: applyComic(new THREE.MeshToonMaterial({ color: C.villain }), { rim: RIM.villain, rimStrength: 0.42, rimEdge: 0.7 }),
    // Kanten-Highlights: leicht selbstleuchtend, damit die Segmente auch im Schatten lesbar bleiben
    edge: applyComic(new THREE.MeshToonMaterial({ color: C.villainEdge, emissive: C.villainEdge, emissiveIntensity: 0.45 }), { rim: RIM.villainHot, rimStrength: 0.55 }),
    eyes: new THREE.MeshBasicMaterial({ color: C.villainEyes, fog: false }),
    cloak: applyComic(new THREE.MeshToonMaterial({ color: C.villainCloak, side: THREE.DoubleSide }), { rim: RIM.villain, rimStrength: 0.3, rimEdge: 0.7 }),
    smoke: new THREE.MeshBasicMaterial({ color: 0x0e0c12, transparent: true, opacity: 0.5, depthWrite: false }),
  };
  return CS;
}

function buildChaser(): VisualRig {
  const sh = shared();
  const cs = chaserShared();
  const A = cs.armor;
  const E = cs.edge;
  const R = cs.eyes;
  const root = new THREE.Group();
  root.name = 'chaser';
  const b = new CharBuilder(0.02);

  const shadowMesh = new THREE.Mesh(sh.shadow, sh.shadowMat);
  shadowMesh.scale.set(1.5, 1, 1.3);
  shadowMesh.position.y = 0.024;
  shadowMesh.renderOrder = -1;
  root.add(shadowMesh);

  const _o = new THREE.Vector3();
  const _r = new THREE.Euler();
  /** Panzerplatte + Kanten-Highlight an der Unterkante (gleiche Drehung). */
  const plate = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, rz = 0): void => {
    b.add(sh.box, A, x, y, z, w, h, d, rx, 0, rz);
    _o.set(0, -h / 2, -0.004).applyEuler(_r.set(rx, 0, rz));
    b.add(sh.box, E, x + _o.x, y + _o.y, z + _o.z, w + 0.025, 0.028, d + 0.025, rx, 0, rz, false);
  };
  const spike = (mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, rx: number, rz: number): void => {
    b.add(sh.cone, mat, x, y, z, r, h, r, rx, 0, rz);
  };

  // Hüfte (Pivot) -> Oberkörper lehnt nach vorn
  const HIP_Y = 1.0;
  const hips = group(root, 0, HIP_Y, 0);
  plate(0, 0.02, 0, 0.42, 0.2, 0.3);
  b.add(sh.box, E, 0, 0.1, 0, 0.46, 0.045, 0.34, 0, 0, 0, false); // Gürtel
  b.add(sh.octa, R, 0, 0.1, -0.175, 0.045, 0.045, 0.02, 0, 0, 0, false); // Gürtelkern
  for (const sx of [-1, 1]) plate(sx * 0.12, -0.12, -0.13, 0.17, 0.16, 0.04, 0.2, 0); // Beintaschen
  b.build(hips);

  const torso = group(hips, 0, 0.05, 0);
  // Bauch: drei Segmente, nach oben breiter
  for (let i = 0; i < 3; i++) plate(0, 0.16 + i * 0.12, 0, 0.38 + i * 0.06, 0.1, 0.28 + i * 0.03);
  plate(0, 0.57, 0, 0.66, 0.3, 0.42); // Brustkorb
  for (const sx of [-1, 1]) plate(sx * 0.15, 0.6, -0.2, 0.28, 0.2, 0.07, 0, sx * 0.16); // Brustplatten
  b.add(sh.octa, R, 0, 0.55, -0.245, 0.055, 0.085, 0.03, 0, 0, 0, false); // glühender Brustkern
  b.add(sh.box, E, 0, 0.74, 0, 0.36, 0.06, 0.32, 0, 0, 0, false); // Kragen
  // Zacken-Grat auf dem Rücken
  for (let i = 0; i < 3; i++) spike(E, 0, 0.35 + i * 0.14, 0.2, 0.04, 0.16, 1.2, 0);
  // Breite Schulterpanzer: drei gestaffelte Platten + Zacke
  for (const sx of [-1, 1]) {
    plate(sx * 0.44, 0.76, 0, 0.36, 0.1, 0.42, 0, -sx * 0.3);
    plate(sx * 0.52, 0.67, 0, 0.3, 0.09, 0.4, 0, -sx * 0.55);
    plate(sx * 0.57, 0.58, 0, 0.24, 0.08, 0.36, 0, -sx * 0.8);
    spike(A, sx * 0.5, 0.9, 0, 0.055, 0.24, 0, -sx * 0.55);
    spike(E, sx * 0.38, 0.88, 0.05, 0.04, 0.16, 0.3, -sx * 0.25);
  }
  b.build(torso);

  // Kopf: kantiger Helm, V-Maske mit spitzen Kanten, glühende Augen
  const head = group(torso, 0, 0.92, -0.04);
  b.add(sh.dodeca, A, 0, 0.02, 0, 0.17, 0.19, 0.18);
  b.add(sh.box, A, 0, -0.05, -0.12, 0.22, 0.15, 0.1); // Gesichtsplatte
  for (const sx of [-1, 1]) {
    b.add(sh.box, E, sx * 0.066, 0.045, -0.172, 0.14, 0.035, 0.045, 0, 0, sx * 0.38); // Brauen-V
    b.add(sh.box, R, sx * 0.064, 0.012, -0.176, 0.085, 0.028, 0.02, 0, 0, sx * 0.3, false); // Augen
    spike(E, sx * 0.12, -0.13, -0.11, 0.04, 0.16, Math.PI, -sx * 0.35); // Wangen-Klingen
    spike(A, sx * 0.19, 0.09, 0.03, 0.045, 0.24, 0, -sx * 1.0); // Helm-Flossen
  }
  spike(E, 0, -0.17, -0.13, 0.05, 0.1, Math.PI, 0); // Kinnspitze
  // Additiver Glow-Halo vor den Augen (ein Sprite, vom Helm verdeckt wenn man von hinten schaut)
  const eyeGlow = new THREE.Sprite(sh.glowMat);
  eyeGlow.position.set(0, 0.012, -0.2);
  eyeGlow.scale.set(0.42, 0.17, 1);
  head.add(eyeGlow);
  for (let i = 0; i < 4; i++) spike(i === 0 ? E : A, 0, 0.2 - i * 0.03, -0.1 + i * 0.09, 0.045, 0.2 - i * 0.02, 0.25 + i * 0.3, 0);
  b.build(head);

  // Arme: Schulter- und Ellbogen-Pivot, Panzerhandschuh mit Klauen
  const arms: THREE.Group[] = [];
  const fores: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = group(torso, sx * 0.44, 0.62, 0);
    b.add(sh.cyl, A, 0, -0.17, 0, 0.085, 0.34, 0.085);
    b.add(sh.cyl, E, 0, -0.33, 0, 0.095, 0.04, 0.095, 0, 0, 0, false); // Ellbogenring
    b.build(arm);
    const fore = group(arm, 0, -0.34, 0);
    plate(0, -0.15, 0, 0.17, 0.26, 0.17); // Armschiene
    spike(E, sx * 0.09, -0.1, 0.02, 0.03, 0.14, 0, -sx * 1.4);
    b.add(sh.box, A, 0, -0.34, 0, 0.14, 0.12, 0.13); // Faust
    for (let k = -1; k <= 1; k++) spike(E, k * 0.04, -0.45, -0.03, 0.024, 0.16, Math.PI + 0.35, k * 0.2); // Klauen
    b.build(fore);
    arms.push(arm);
    fores.push(fore);
  }

  // Beine: Hüft- und Knie-Pivot, Stiefel mit Zacke
  const legs: THREE.Group[] = [];
  const shins: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = group(hips, sx * 0.14, -0.05, 0);
    b.add(sh.box, A, 0, -0.22, 0, 0.18, 0.44, 0.19);
    b.add(sh.box, E, sx * 0.093, -0.22, 0, 0.02, 0.36, 0.12, 0, 0, 0, false); // Seitenkante
    b.build(leg);
    const shin = group(leg, 0, -0.45, 0);
    b.add(sh.octa, E, 0, 0, -0.08, 0.08, 0.08, 0.05); // Kniescheibe
    plate(0, -0.2, 0, 0.16, 0.38, 0.17);
    b.add(sh.box, A, 0, -0.45, -0.05, 0.17, 0.1, 0.3); // Stiefel
    b.add(sh.box, E, 0, -0.5, -0.05, 0.19, 0.03, 0.32, 0, 0, 0, false); // Sohle
    spike(E, 0, -0.44, -0.22, 0.045, 0.13, -Math.PI / 2, 0);
    b.build(shin);
    legs.push(leg);
    shins.push(shin);
  }

  // Umhang: 4 Segmente ab den Schultern nach unten (-y), weht nach hinten (+z), Zackensaum
  const cloakSegs: THREE.Group[] = [];
  const SEG_N = 4;
  const SEG_L = 0.32;
  let cp: THREE.Object3D = group(torso, 0, 0.72, 0.2);
  for (let i = 0; i < SEG_N; i++) {
    const seg = group(cp, 0, i === 0 ? 0 : -SEG_L, 0);
    const w = 0.8 + i * 0.1;
    b.add(sh.box, cs.cloak, 0, -SEG_L / 2, 0, w, SEG_L + 0.01, 0.02);
    b.add(sh.box, E, 0, -0.012, 0.004, w + 0.01, 0.022, 0.026, 0, 0, 0, false); // Segment-Naht
    if (i === SEG_N - 1) {
      for (let k = -2; k <= 2; k++) {
        b.add(sh.cone, cs.cloak, k * w * 0.2, -SEG_L - 0.08, 0, 0.075, 0.18, 0.012, Math.PI, 0, 0);
      }
    }
    b.build(seg);
    cloakSegs.push(seg);
    cp = seg;
  }

  // Gepoolte Rauch-Aura (dunkel, halbtransparent), lokal am Root -> verschwindet mit ihm
  const smoke = new ParticlePool(sh.curl, cs.smoke, 40, true);
  root.add(smoke.mesh);
  const eyeBase = new THREE.Color(CFG.COLORS.villainEyes);

  // ---- Animation (nur Instanz-Scratch) ----
  let phase = 0;
  let t = 0;
  let smokeT = 0;

  function update(dt: number, state: RigState, speedRatio: number): void {
    if (dt <= 0) return;
    t += dt;
    const s01 = clamp(speedRatio, 0, 1);
    const caught = state === 'catch';
    const lurk = state === 'lurk';
    phase += dt * TAU * (caught ? 0.6 : lurk ? 0 : 1.9 + 1.2 * s01);
    if (phase > TAU * 1000) phase -= TAU * 1000;
    const k = 1 - Math.exp(-(caught || lurk ? 10 : 26) * dt);
    const sn = Math.sin(phase);

    let hipY = HIP_Y + Math.abs(sn) * 0.07;
    let lean = -0.32 - 0.06 * s01;
    let twist = sn * 0.12;
    let sway = 0;
    let headX = 0.22;
    let aL = -sn * 0.9;
    let aR = sn * 0.9;
    let fL = 1.1;
    let fR = 1.1;
    let lL = sn * 0.85;
    let lR = -sn * 0.85;
    let kL = 0.2 + Math.max(0, Math.sin(phase + 1.6)) * 1.2;
    let kR = 0.2 + Math.max(0, Math.sin(phase + 1.6 + Math.PI)) * 1.2;
    let wind = 1.2 + s01;
    let armZ = 0.18;

    if (caught) {
      // Fang-Pose: weit nach vorn gebeugt, beide Klauen packen zu
      const pulse = Math.sin(t * 6) * 0.05;
      hipY = HIP_Y - 0.12;
      lean = -0.62;
      twist = 0;
      headX = 0.5;
      aL = 1.55 + pulse;
      aR = 1.45 - pulse;
      fL = 0.35;
      fR = 0.45;
      lL = 0.7;
      lR = -0.45;
      kL = 0.6;
      kR = 0.9;
      wind = 0.5;
      armZ = 0.25;
    } else if (lurk) {
      // Lauern: geduckt, langsames Wiegen, Klauen halb erhoben
      const w = Math.sin(t * 1.3);
      hipY = HIP_Y - 0.2 + Math.sin(t * 2.6) * 0.015;
      lean = -0.5;
      twist = w * 0.1;
      sway = w * 0.07;
      headX = 0.45;
      aL = 0.7 + w * 0.1;
      aR = 0.6 - w * 0.1;
      fL = fR = 1.2;
      lL = lR = 0.55;
      kL = kR = 1.05;
      wind = 0.35;
      armZ = 0.35;
    }

    hips.position.y = damp(hips.position.y, hipY, k);
    torso.rotation.x = damp(torso.rotation.x, lean + (caught || lurk ? 0 : sn * 0.04), k);
    torso.rotation.y = damp(torso.rotation.y, twist, k);
    torso.rotation.z = damp(torso.rotation.z, sway, k);
    head.rotation.x = damp(head.rotation.x, headX, k);
    head.rotation.z = -sway * 0.8;
    arms[0].rotation.x = damp(arms[0].rotation.x, aL, k);
    arms[1].rotation.x = damp(arms[1].rotation.x, aR, k);
    arms[0].rotation.z = -armZ;
    arms[1].rotation.z = armZ;
    fores[0].rotation.x = damp(fores[0].rotation.x, fL, k);
    fores[1].rotation.x = damp(fores[1].rotation.x, fR, k);
    legs[0].rotation.x = damp(legs[0].rotation.x, lL, k);
    legs[1].rotation.x = damp(legs[1].rotation.x, lR, k);
    shins[0].rotation.x = damp(shins[0].rotation.x, -kL, k);
    shins[1].rotation.x = damp(shins[1].rotation.x, -kR, k);

    // Umhang: Segmente folgen verzögert (Wanderwelle)
    for (let i = 0; i < cloakSegs.length; i++) {
      const flutter = Math.sin(t * (6 + 2.5 * wind) - i * 0.9) * (0.08 + 0.05 * wind) * (0.5 + i * 0.3);
      const base = i === 0 ? -0.3 - 0.12 * wind + (caught ? 0.15 : lurk ? 0.25 : 0) : -0.06;
      const seg = cloakSegs[i];
      seg.rotation.x = damp(seg.rotation.x, base + flutter, 1 - Math.exp(-(24 - i * 4) * dt));
      seg.rotation.z = Math.sin(t * 7 - i * 0.7) * 0.05 * wind;
    }

    // Augen pulsieren beim Lauern/Fangen
    const glow = caught || lurk ? 0.75 + 0.25 * Math.sin(t * 5) : 1;
    R.color.copy(eyeBase).multiplyScalar(glow);

    // Rauch: an Füßen und Umhang, treibt nach hinten/oben (lokale Koordinaten)
    smokeT -= dt;
    if (smokeT <= 0) {
      smokeT = caught ? 0.03 : lurk ? 0.12 : 0.05;
      const drift = lurk ? 0.2 : caught ? 0.8 : 3 + 3 * s01;
      const hi = Math.random() < 0.5;
      smoke.emit(
        (Math.random() - 0.5) * 0.7,
        hi ? 0.6 + Math.random() * 0.7 : 0.08 + Math.random() * 0.2,
        0.25 + Math.random() * 0.2,
        (Math.random() - 0.5) * 0.4,
        0.3 + Math.random() * 0.5,
        drift,
        0.7 + Math.random() * 0.5,
        0.14 + Math.random() * 0.12,
        1,
      );
    }
    smoke.update(dt);
  }

  return { root, update, setSuit: (): void => {} };
}

// ---- Münze: goldene Energie-Scheibe mit Blitz (eine Geometrie, Vertex-Farben, ein Material) ----
// world.ts nutzt Geometrie + Material des Meshes für ein InstancedMesh (1 Draw-Call für alle Münzen).
let coinGeo: THREE.BufferGeometry | null = null;
let coinMat: THREE.MeshToonMaterial | null = null;

function tinted(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  if (ng !== g) g.dispose();
  const c = new THREE.Color(color);
  const n = ng.getAttribute('position').count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  ng.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return ng;
}

function buildCoin(): THREE.Object3D {
  if (!coinGeo || !coinMat) {
    const C = CFG.COLORS;
    const disc = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 20);
    disc.rotateX(Math.PI / 2); // Flachseite Richtung ±z
    const rim = new THREE.TorusGeometry(0.3, 0.035, 6, 24);
    const front = shared().bolt.clone();
    front.scale(2.2, 2.2, 1.4);
    front.translate(0, 0, 0.034);
    const back = shared().bolt.clone();
    back.scale(2.2, 2.2, 1.4);
    back.rotateY(Math.PI);
    back.translate(0, 0, -0.034);
    const g = mergeGeometries([
      tinted(disc, C.gold),
      tinted(rim, 0xffe08a),
      tinted(front, C.laneOrange),
      tinted(back, C.laneOrange),
    ]);
    if (!g) throw new Error('rigs: Münz-Geometrie fehlgeschlagen');
    g.computeBoundingSphere();
    coinGeo = g;
    coinMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: C.gold,
      emissiveIntensity: 0.3,
    });
  }
  return new THREE.Mesh(coinGeo, coinMat);
}

// ---- Power-Ups (Task 9): 4 Modelle, je Form + Farbe klar unterscheidbar ----
// Toon + Outline über PartBuilder (geteilte Materialien, Vertex-Farben) -> je Modell 2–3 Draw-Calls.
export const POWER_COLORS: Record<PowerId, number> = {
  boost: 0xff6a1a, // Rakete orange-rot
  magnet: 0xef233c, // Hufeisen rot
  shield: 0x22d3ee, // Wappen cyan
  double: 0xd946ef, // Doppel-Münze magenta
};
const PU_OW = 0.03;

function shieldShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w, h);
  s.lineTo(w, h);
  s.lineTo(w, h * 0.1);
  s.quadraticCurveTo(w * 0.85, -h * 0.75, 0, -h * 1.2);
  s.quadraticCurveTo(-w * 0.85, -h * 0.75, -w, h * 0.1);
  s.lineTo(-w, h);
  return s;
}

function buildPowerup(kind: PowerId): THREE.Object3D {
  const sh = shared();
  const root = new THREE.Group();
  root.name = 'powerup-' + kind;
  const spin = new THREE.Group();
  spin.name = 'spin';
  root.add(spin);
  const b = new PartBuilder(PU_OW);
  const col = POWER_COLORS[kind];

  if (kind === 'boost') {
    // Rakete: Rumpf, Spitze, 3 Flossen, Bullauge, Flamme
    b.add('toon', col, sh.cyl, 0, 0, 0, 0.17, 0.5, 0.17, 0, 0, 0, true);
    b.add('toon', 0xffd166, sh.cone, 0, 0.37, 0, 0.17, 0.24, 0.17, 0, 0, 0, true);
    b.add('toon', 0xb3161c, sh.cyl, 0, -0.26, 0, 0.19, 0.06, 0.19, 0, 0, 0, true);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      b.add('toon', 0xd7261e, sh.box, Math.sin(a) * 0.2, -0.2, Math.cos(a) * 0.2, 0.04, 0.22, 0.14, 0, a, 0, true);
    }
    b.add('glow', 0x7fd4e8, sh.sphere, 0, 0.08, 0.15, 0.075, 0.075, 0.04, 0, 0, 0, true);
    b.add('glow', 0xffc93c, sh.cone, 0, -0.42, 0, 0.13, 0.26, 0.13, Math.PI, 0, 0);
    b.add('glow', 0xfff3a0, sh.cone, 0, -0.38, 0, 0.07, 0.16, 0.07, Math.PI, 0, 0);
  } else if (kind === 'magnet') {
    // Hufeisen: Bogen oben, zwei Schenkel, silberne Pole
    const arc = new THREE.TorusGeometry(0.24, 0.1, 8, 18, Math.PI);
    b.add('toon', col, arc, 0, 0.08, 0, 1, 1, 1, 0, 0, 0, true);
    for (const sx of [-1, 1]) {
      b.add('toon', col, sh.cyl, sx * 0.24, -0.08, 0, 0.1, 0.32, 0.1, 0, 0, 0, true);
      b.add('toon', 0xe5e7eb, sh.cyl, sx * 0.24, -0.3, 0, 0.105, 0.14, 0.105, 0, 0, 0, true);
    }
    b.add('glow', 0xfff3a0, sh.bolt, 0, 0.1, 0.11, 1.6, 1.6, 1);
    arc.dispose();
  } else if (kind === 'shield') {
    // Wappen-Schild mit hellem Rand und Blitz
    const outer = new THREE.ExtrudeGeometry(shieldShape(0.34, 0.3), { depth: 0.1, bevelEnabled: false });
    outer.translate(0, 0.05, -0.05);
    const inner = new THREE.ExtrudeGeometry(shieldShape(0.25, 0.22), { depth: 0.02, bevelEnabled: false });
    inner.translate(0, 0.06, 0.05);
    b.add('toon', col, outer, 0, 0, 0, 1, 1, 1, 0, 0, 0, true);
    b.add('toon', 0x0e7490, inner, 0, 0, 0);
    b.add('toon', 0x0e7490, inner, 0, 0, 0, 1, 1, 1, 0, Math.PI, 0);
    b.add('glow', 0xffffff, sh.bolt, 0, 0.04, 0.075, 2.6, 2.6, 1);
    b.add('glow', 0xffffff, sh.bolt, 0, 0.04, -0.075, 2.6, 2.6, 1, 0, Math.PI, 0);
    outer.dispose();
    inner.dispose();
  } else {
    // 2x: zwei goldene Münzen im Magenta-Ring
    const ring = new THREE.TorusGeometry(0.42, 0.06, 8, 28);
    b.add('toon', col, ring, 0, 0, 0, 1, 1, 1, 0, 0, 0, true);
    for (const sx of [-1, 1]) {
      b.add('toon', CFG.COLORS.gold, sh.disc, sx * 0.12, sx * 0.04, sx * 0.03, 0.2, 0.06, 0.2, Math.PI / 2, 0, 0, true);
      b.add('glow', CFG.COLORS.laneOrange, sh.bolt, sx * 0.12, sx * 0.04, sx * 0.03 + 0.035, 1.4, 1.4, 1);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      b.add('glow', 0xfdf4ff, sh.octa, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, 0.06, 0.09, 0.06);
    }
    ring.dispose();
  }
  instantiate(b.build(), spin);

  // weicher Leucht-Hof in Typ-Farbe (dreht nicht mit)
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  halo.position.z = -0.25;
  halo.renderOrder = 1;
  root.add(halo);
  return root;
}

// ---- Power-Effekte an Bali (Task 9): Schild-Kuppel, Schockwelle, Magnet-Feld ----
export interface PowerFx {
  /** shield: 0 aus, 1 Power-Up-Schild, 2 Notfall-Schild; low = läuft gleich ab (blinkt) */
  update(dt: number, shield: number, low: boolean, magnet: boolean): void;
  /** Comic-Schockwelle (Schild schluckt einen Treffer) */
  shock(): void;
  reset(): void;
}

const SHOCK_T = 0.45;

export function createPowerFx(root: THREE.Object3D): PowerFx {
  const add = (c: number, o: number): THREE.MeshBasicMaterial =>
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });

  // Kuppel: Füllung + Energie-Gitter (Kanten eines Ikosaeders) + Bodenring
  const g = new THREE.Group();
  g.position.set(0, 0.5, 0);
  g.visible = false;
  root.add(g);
  const fillMat = add(0x22d3ee, 0.2);
  fillMat.side = THREE.DoubleSide;
  const fill = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 14), fillMat);
  fill.scale.set(1, 0.92, 1.05);
  fill.renderOrder = 3;
  g.add(fill);
  const gridMat = new THREE.LineBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.75, depthWrite: false });
  const grid = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.94, 1)), gridMat);
  grid.scale.copy(fill.scale);
  grid.renderOrder = 3;
  g.add(grid);
  const rimMat = add(0x22d3ee, 0.7);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 32).rotateX(Math.PI / 2), rimMat);
  rim.position.y = -0.46;
  rim.renderOrder = 3;
  g.add(rim);

  // Schockwelle: flacher Ring + Blitzkugel
  const ringMat = add(0xe0f2fe, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 36).rotateX(Math.PI / 2), ringMat);
  ring.position.y = 0.4;
  ring.visible = false;
  ring.renderOrder = 3;
  root.add(ring);
  const flashMat = add(0x7dd3fc, 0);
  const flash = new THREE.Mesh(shared().sphere, flashMat);
  flash.position.y = 0.55;
  flash.visible = false;
  flash.renderOrder = 3;
  root.add(flash);

  // Magnet: Bodenring + nach innen laufende Feld-Ringe
  const magMat = add(POWER_COLORS.magnet, 0.55);
  const magRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 6, 32).rotateX(Math.PI / 2), magMat);
  magRing.position.y = 0.08;
  magRing.visible = false;
  magRing.renderOrder = 3;
  root.add(magRing);
  const pullMat = add(0xff8fa3, 0);
  const pull = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40).rotateX(Math.PI / 2), pullMat);
  pull.position.y = 0.45;
  pull.visible = false;
  pull.renderOrder = 3;
  root.add(pull);

  let t = 0;
  let shockT = 0;
  let domeV = 0;
  let magV = 0;
  let kind = 1;

  function update(dt: number, shield: number, low: boolean, magnet: boolean): void {
    t += dt;
    // Kuppel blendet weich ein/aus, Notfall-Schild leuchtend blau
    if (shield > 0) kind = shield;
    domeV = damp(domeV, shield > 0 ? 1 : 0, 1 - Math.exp(-12 * dt));
    g.visible = domeV > 0.02;
    if (g.visible) {
      const em = kind === 2;
      const blink = low && Math.sin(t * 26) < 0 ? 0.35 : 1;
      const a = domeV * blink;
      fillMat.color.setHex(em ? 0x2f6bff : 0x22d3ee);
      gridMat.color.setHex(em ? 0x93c5fd : 0xa5f3fc);
      rimMat.color.setHex(em ? 0x60a5fa : 0x22d3ee);
      fillMat.opacity = (em ? 0.3 : 0.2) * a;
      gridMat.opacity = (em ? 0.9 : 0.7) * a;
      rimMat.opacity = 0.75 * a;
      const pulse = 1 + Math.sin(t * 7) * 0.03;
      g.scale.set(pulse * (0.6 + 0.4 * domeV), pulse * (0.6 + 0.4 * domeV), pulse * (0.6 + 0.4 * domeV));
      grid.rotation.y = t * 0.8;
    }
    // Schockwelle
    if (shockT > 0) {
      shockT = Math.max(0, shockT - dt);
      const k = 1 - shockT / SHOCK_T; // 0 -> 1
      const e = 1 - (1 - k) * (1 - k);
      ring.visible = flash.visible = shockT > 0;
      ring.scale.set(0.6 + 4.4 * e, 1 + 2 * (1 - k), 0.6 + 4.4 * e);
      ringMat.opacity = 0.95 * (1 - k);
      flash.scale.setScalar(0.7 + 1.6 * e);
      flashMat.opacity = 0.6 * (1 - k) * (1 - k);
    }
    // Magnet
    magV = damp(magV, magnet ? 1 : 0, 1 - Math.exp(-10 * dt));
    const mv = magV > 0.02;
    magRing.visible = pull.visible = mv;
    if (mv) {
      magMat.opacity = 0.55 * magV;
      const sc = 1 + Math.sin(t * 9) * 0.06;
      magRing.scale.set(sc, 1, sc);
      const f = (t * 2.2) % 1; // Feld-Ring läuft von außen nach innen
      const r = 2.8 - 2.1 * f;
      pull.scale.set(r, 1, r);
      pullMat.opacity = 0.6 * magV * Math.sin(Math.PI * f);
    }
  }

  function shock(): void {
    shockT = SHOCK_T;
  }

  function reset(): void {
    shockT = 0;
    domeV = 0;
    magV = 0;
    g.visible = ring.visible = flash.visible = magRing.visible = pull.visible = false;
  }

  return { update, shock, reset };
}

export const proceduralFactory: AssetFactory = {
  bali: () => {
    const r = buildBali();
    castShadows(r.root);
    return r;
  },
  chaser: () => {
    const r = buildChaser();
    castShadows(r.root);
    return r;
  },
  barrier: () => castShadows(buildBarrier()),
  gate: () => castShadows(buildGate()),
  train: () => castShadows(buildTrain()),
  coin: buildCoin,
  powerup: buildPowerup,
};
