// VisualRig + AssetFactory, prozedurale Modelle (SPEC §11, SPEC_V2 §5). Toon-Gradient/Krümmung folgen in Task 8.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG, type RigState } from './config';
import type { SuitId } from './save';
import { SUITS } from './economy';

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
  powerup(): THREE.Object3D;
}

// ---- Geteilte Geometrien (lazy, einmalig) ----
interface Shared {
  sphere: THREE.SphereGeometry;
  cyl: THREE.CylinderGeometry;
  box: THREE.BoxGeometry;
  bolt: THREE.ExtrudeGeometry;
  belt: THREE.TorusGeometry;
  shadow: THREE.CircleGeometry;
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

  const shadow = new THREE.CircleGeometry(0.42, 24);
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
    shadowMat: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
    // Inverted Hull: Rückseiten einer leicht vergrößerten Kopie (SPEC_V2 §6.1)
    outline: new THREE.MeshBasicMaterial({ color: CFG.COLORS.nose, side: THREE.BackSide }),
  };
  return S;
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
  const fur = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true });
  const main = new THREE.MeshToonMaterial({ color: 0xd62828 });
  const accent = new THREE.MeshToonMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 0.2 });
  const cape = new THREE.MeshToonMaterial({ color: 0xb3161c, side: THREE.DoubleSide });
  const emblem = new THREE.MeshBasicMaterial({ color: 0xffd166 }); // leuchtend
  const white = new THREE.MeshToonMaterial({ color: 0xf6f7fb });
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
    const rz = root.rotation.z;
    const h = root.position.y;
    const oy = -h + 0.015;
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

// ---- Hindernis-Modelle (Task 3) ----
// Jedes Modell wird einmal pro Material zu einer Geometrie verschmolzen (wenige Draw-Calls);
// die Factory liefert je Aufruf eine neue Gruppe, die diese Geometrien/Materialien teilt.

interface MergedPart {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
}

class MergeBuilder {
  private readonly lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  add(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    const g = geo.clone();
    this.e.set(rx, ry, rz);
    this.q.setFromEuler(this.e);
    this.p.set(x, y, z);
    this.s.set(sx, sy, sz);
    g.applyMatrix4(this.m.compose(this.p, this.q, this.s));
    let list = this.lists.get(mat);
    if (!list) {
      list = [];
      this.lists.set(mat, list);
    }
    list.push(g);
  }

  build(): MergedPart[] {
    const out: MergedPart[] = [];
    this.lists.forEach((list, mat) => {
      const geo = mergeGeometries(list);
      if (!geo) throw new Error('rigs: mergeGeometries fehlgeschlagen');
      for (const g of list) g.dispose();
      out.push({ geo, mat });
    });
    return out;
  }
}

function instantiate(parts: MergedPart[], parent: THREE.Object3D): void {
  for (const p of parts) parent.add(new THREE.Mesh(p.geo, p.mat));
}

interface ObstacleShared {
  barrier: MergedPart[];
  gate: MergedPart[];
  train: MergedPart[];
  trainOncoming: MergedPart[];
}
let OS: ObstacleShared | null = null;

function obstacleShared(): ObstacleShared {
  if (OS) return OS;
  const sh = shared();
  const C = CFG.COLORS;
  const toon = (color: number, emissive = 0, ei = 0): THREE.MeshToonMaterial =>
    new THREE.MeshToonMaterial({ color, emissive, emissiveIntensity: ei });
  const glow = (color: number, opacity: number): THREE.MeshBasicMaterial =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

  const metal = toon(C.metal);
  const white = toon(C.towerLight);
  const cyan = toon(C.laneBlue, C.laneBlue, 1.1);
  const orange = toon(C.laneOrange, C.laneOrange, 0.9);
  const green1 = toon(C.green1, C.green1, 0.15);
  const green2 = toon(C.green2);
  const neonGreen = toon(0x6dff7a, 0x3fff5a, 0.9);
  const gold = toon(C.baliGold, C.baliGold, 0.3);
  const trainWhite = toon(C.trainWhite);
  const glass = toon(C.glass, C.glass, 0.25);
  const warn = toon(C.warnRed, C.warnRed, 1.0);
  const headlight = toon(C.headlight, C.headlight, 1.6);
  const cyanHalo = glow(C.laneBlue, 0.32);
  const greenCurtain = glow(0x6dff7a, 0.28);
  const underGlow = glow(C.laneBlue, 0.4);
  const beamGlow = glow(C.headlight, 0.3);

  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // Capsule entlang z: Radius 1, Mittelteil 10 -> Gesamtlänge 12
  const capsule = new THREE.CapsuleGeometry(1, 10, 6, 18).rotateX(Math.PI / 2);

  // ---- Barriere: zwei Pfosten + Energie-Balken (sichtbar 2.0 × 0.8 × 0.4) ----
  const BV = CFG.BARRIER.vis;
  const px = BV.w / 2 - 0.08;
  const b = new MergeBuilder();
  for (const s of [-1, 1]) {
    b.add(sh.box, metal, s * px, 0.03, 0, 0.26, 0.06, BV.d); // Fuß
    b.add(sh.cyl, metal, s * px, BV.h / 2, 0, 0.075, BV.h - 0.06, 0.075); // Pfosten
    b.add(sh.cyl, orange, s * px, 0.25, 0, 0.1, 0.07, 0.1); // Emitter-Ringe
    b.add(sh.cyl, orange, s * px, 0.56, 0, 0.1, 0.07, 0.1);
    b.add(sh.sphere, orange, s * px, BV.h - 0.07, 0, 0.09); // leuchtende Kappe
  }
  const beamW = 2 * px - 0.1;
  b.add(sh.box, cyan, 0, 0.56, 0, beamW, 0.15, 0.09); // Haupt-Energiebalken (Oberkante ≈ Hitbox 0.65)
  b.add(sh.box, cyan, 0, 0.25, 0, beamW, 0.06, 0.05);
  b.add(sh.box, orange, 0, 0.4, 0, beamW, 0.025, 0.03);
  b.add(sh.box, cyanHalo, 0, 0.45, 0, beamW, 0.42, 0.26); // Glow-Hülle

  // ---- Tor: hoher Torbogen, Balken-Unterkante 0.70, Wand bis 3.0 -> drunter durchrollen ----
  const G = CFG.GATE;
  const gx = 1.03;
  const g = new MergeBuilder();
  for (const s of [-1, 1]) {
    g.add(sh.box, metal, s * gx, 0.04, 0, 0.36, 0.08, 0.42); // Sockel
    g.add(sh.cyl, white, s * gx, G.top / 2 + 0.05, 0, 0.11, G.top + 0.1, 0.11); // Säule
    g.add(sh.cyl, cyan, s * gx, G.top / 2 + 0.05, 0.1, 0.025, G.top - 0.3, 0.025); // Neon-Ader
  }
  g.add(sh.box, white, 0, G.top + 0.05, 0, 2 * gx + 0.3, 0.22, 0.34); // Kopfbalken
  g.add(sh.box, cyan, 0, G.top - 0.09, 0.0, 2 * gx - 0.1, 0.05, 0.2);
  // Rollbalken: sichtbare Unterkante exakt G.visBottom
  const barH = 0.24;
  g.add(sh.box, neonGreen, 0, G.visBottom + barH / 2, 0, 2 * gx - 0.08, barH, G.d);
  g.add(sh.box, cyan, 0, G.visBottom + 0.015, 0, 2 * gx - 0.08, 0.03, G.d + 0.04); // leuchtende Unterkante
  // Energie-Vorhang zwischen Balken und Kopf (die "Wand": nicht drüberspringen)
  const curBot = G.visBottom + barH;
  const curTop = G.top - 0.12;
  g.add(sh.box, greenCurtain, 0, (curBot + curTop) / 2, 0, 2 * gx - 0.12, curTop - curBot, 0.05);
  g.add(sh.box, green2, 0, 1.75, 0, 2 * gx - 0.1, 0.06, 0.08);
  g.add(sh.box, green2, 0, 2.4, 0, 2 * gx - 0.1, 0.06, 0.08);
  // Ranken: Blattkugeln an Säulen und Kopfbalken, ein paar goldene Blüten
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const y = 0.35 + i * 0.4;
      const a = i * 1.9 + (s > 0 ? 0.8 : 0);
      g.add(sh.sphere, i % 2 ? green2 : green1, s * gx + Math.cos(a) * 0.12, y, Math.sin(a) * 0.12, 0.11, 0.09, 0.11);
      g.add(sh.sphere, green1, s * gx + Math.cos(a + 1.4) * 0.16, y + 0.17, Math.sin(a + 1.4) * 0.16, 0.12, 0.04, 0.08, 0, a, 0.5);
    }
    g.add(sh.sphere, gold, s * (gx + 0.05), 1.3, 0.14, 0.06);
  }
  for (let i = 0; i < 9; i++) {
    const x = -gx + (i / 8) * 2 * gx;
    g.add(sh.sphere, i % 2 ? green1 : green2, x, G.top + 0.2, (i % 3) * 0.06 - 0.06, 0.15, 0.11, 0.15);
    if (i % 2 === 1) {
      // herabhängende Ranke (bleibt oberhalb der Hitbox-Unterkante -> rein optisch)
      g.add(sh.sphere, green1, x, G.top - 0.18, 0.12, 0.07, 0.12, 0.07);
      g.add(sh.sphere, green2, x + 0.04, G.top - 0.38, 0.12, 0.06, 0.1, 0.06);
    }
  }
  g.add(sh.sphere, gold, -0.3, G.top + 0.3, 0.1, 0.07);
  g.add(sh.sphere, gold, 0.55, G.top + 0.28, -0.08, 0.07);

  // ---- Zug: heller abgerundeter Hover-Wagen (sichtbar 2.0 × 3.0 × 12) ----
  const TV = CFG.TRAIN.vis;
  const hover = 0.36; // Bodenabstand des Wagenkörpers
  const ry = (TV.h - hover) / 2; // Halbhöhe Körper
  const cy = hover + ry;
  const half = TV.d / 2;
  const t = new MergeBuilder();
  t.add(capsule, trainWhite, 0, cy, 0, TV.w / 2, ry, 1);
  // Glasband an beiden Seiten + Frontscheiben an beiden Enden
  t.add(sh.box, glass, 0, cy + 0.42, 0, TV.w + 0.04, 0.46, TV.d - 2.4);
  t.add(sh.sphere, glass, 0, cy + 0.42, half - 1, 0.78, 0.42, 1.02);
  t.add(sh.sphere, glass, 0, cy + 0.42, -(half - 1), 0.78, 0.42, 1.02);
  // Zierstreifen
  t.add(sh.box, cyan, 0, cy - 0.35, 0, TV.w + 0.03, 0.07, TV.d - 2.2);
  // Unterseite + leuchtende Schwebe-Kufen
  t.add(sh.box, metal, 0, hover + 0.14, 0, TV.w * 0.78, 0.22, TV.d - 2.0);
  for (const z of [-3.6, 0, 3.6]) t.add(sh.cyl, cyan, 0, hover - 0.02, z, 0.55, 0.06, 0.55);
  t.add(sh.box, cyan, 0, hover + 0.02, 0, TV.w * 0.6, 0.04, TV.d - 2.6);
  t.add(plane, underGlow, 0, 0.03, 0, TV.w * 0.95, 1, TV.d - 1);
  // kleine Positionslichter an beiden Enden
  for (const s of [-1, 1]) {
    for (const x of [-0.5, 0.5]) t.add(sh.sphere, cyan, x, hover + 0.55, s * (half - 0.25), 0.08);
  }

  // Nur entgegenkommend: Scheinwerfer, rote Warnstreifen, Lichtkegel am Boden (Front = +z)
  const o = new MergeBuilder();
  for (const x of [-0.55, 0.55]) {
    o.add(sh.sphere, headlight, x, hover + 0.75, half - 0.32, 0.17, 0.13, 0.1);
  }
  o.add(sh.box, warn, 0, cy - 0.35, 0, TV.w + 0.06, 0.13, TV.d - 2.2);
  o.add(sh.box, warn, 0, hover + 0.38, half - 0.4, 1.3, 0.1, 0.12);
  for (const s of [-1, 1]) o.add(sh.box, warn, s * 0.42, cy + 1.0, half - 1.05, 0.34, 0.08, 0.08, 0, 0, s * 0.5);
  o.add(plane, beamGlow, 0, 0.04, half + 3.2, TV.w * 0.85, 1, 6);

  OS = { barrier: b.build(), gate: g.build(), train: t.build(), trainOncoming: o.build() };
  plane.dispose();
  capsule.dispose();
  return OS;
}

/** Barriere: niedrige Energie-Schranke, Ursprung = Bodenmitte. */
function buildBarrier(): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'barrier';
  instantiate(obstacleShared().barrier, root);
  return root;
}

/** Tor: Neon-Ranken-Torbogen über die Spur, Ursprung = Bodenmitte. */
function buildGate(): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'gate';
  instantiate(obstacleShared().gate, root);
  return root;
}

/** Zug: Hover-Wagen, Ursprung = Bodenmitte (Länge entlang z). Kind `oncoming` = Gegenzug-Lichter. */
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
    armor: new THREE.MeshToonMaterial({ color: C.villain }),
    // Kanten-Highlights: leicht selbstleuchtend, damit die Segmente auch im Schatten lesbar bleiben
    edge: new THREE.MeshToonMaterial({ color: C.villainEdge, emissive: C.villainEdge, emissiveIntensity: 0.45 }),
    eyes: new THREE.MeshBasicMaterial({ color: C.villainEyes, fog: false }),
    cloak: new THREE.MeshToonMaterial({ color: C.villainCloak, side: THREE.DoubleSide }),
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
  shadowMesh.position.y = 0.015;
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

// ---- Power-Up: leuchtender goldener Blitz in einem Ring (nur 1 Instanz) ----
function buildPowerup(): THREE.Object3D {
  const C = CFG.COLORS;
  const root = new THREE.Group();
  const spin = new THREE.Group();
  spin.name = 'spin';
  root.add(spin);
  const ringMat = new THREE.MeshToonMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.6 });
  const boltMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
  const glowMat = new THREE.MeshBasicMaterial({
    color: C.gold,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  spin.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 32), ringMat));
  spin.add(new THREE.Mesh(new THREE.CircleGeometry(0.47, 28), glowMat));
  const bolt = shared().bolt.clone();
  bolt.scale(3.6, 3.6, 4);
  bolt.translate(0, 0, -0.03);
  spin.add(new THREE.Mesh(bolt, boltMat));
  return root;
}

export const proceduralFactory: AssetFactory = {
  bali: buildBali,
  chaser: buildChaser,
  barrier: buildBarrier,
  gate: buildGate,
  train: buildTrain,
  coin: buildCoin,
  powerup: buildPowerup,
};
