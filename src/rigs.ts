// VisualRig + AssetFactory, prozedurale Modelle (SPEC §11, SPEC_V2 §5), Toon-Gradient + Horizont-Krümmung (Task 8).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG, type RigState } from './config';
import type { SuitId } from './save';
import { SUITS } from './economy';
import type { PowerId } from './powerups';
import { CURVE, RIM, applyComic, applyCurve, applyFurShell, comicGradient, pushBack } from './visuals/comicMaterial';
import { armorTexture, capeTexture, facadeTexture, furBumpTexture, furTexture, glowTexture, shadowTexture, suitTexture } from './visuals/textures';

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
    sphere: new THREE.SphereGeometry(1, 20, 14),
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
  private readonly softHull: THREE.BufferGeometry[] = [];
  /** true: Outline der folgenden Teile geht in die gemeinsame, in der Tiefe versetzte Außenhülle. */
  soft = false;
  constructor(
    private readonly ow: number,
    private readonly outlineMat: THREE.Material | null = null,
  ) {}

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
      const hg = this.place(geo, this.soft ? this.ow * 1.5 : this.ow);
      hg.deleteAttribute('uv');
      (this.soft ? this.softHull : this.hull).push(hg);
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
      parent.add(new THREE.Mesh(geo, this.outlineMat ?? shared().outline));
    }
    if (this.softHull.length) {
      const geo = mergeGeometries(this.softHull);
      if (!geo) throw new Error('rigs: Outline-Merge fehlgeschlagen');
      for (const g of this.softHull) g.dispose();
      parent.add(new THREE.Mesh(geo, organic().outlineSoft));
    }
    this.lists.clear();
    this.hull.length = 0;
    this.softHull.length = 0;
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

// ---- Organische Bausteine (Visual-2): Kapsel-Gliedmaßen, Locken-Varianten, Stoffbahnen ----
interface Organic {
  cap: THREE.BufferGeometry; // Kapsel, Radius 0.5, Gesamthöhe 2
  taper: THREE.BufferGeometry; // Kapsel, oben voll, unten auf 60 % verjüngt
  vt: THREE.BufferGeometry; // 8-eckiger V-Kegelstumpf (oben 1, unten 0.58)
  ico: THREE.BufferGeometry; // kantiger Helm-Grundkörper
  pyr: THREE.BufferGeometry; // 4-seitige Pyramide
  curls: THREE.BufferGeometry[]; // 3 Locken-Büschel mit Vertex-Variation
  ear: THREE.BufferGeometry; // Tropfen-/Paddelohr, hängt von y = 0 nach unten
  torso: THREE.BufferGeometry; // Pudel-Rumpf entlang z: Brust vorn (-z), schlanke Taille
  shoeUpper: THREE.BufferGeometry;
  shoeSole: THREE.BufferGeometry;
  arcs: THREE.BufferGeometry[]; // gezackte Blitz-Bänder (Länge 1 entlang z)
  outlineSoft: THREE.MeshBasicMaterial; // gemeinsame Außenhülle für Locken (in der Tiefe versetzt)
  outlineCloth: THREE.MeshBasicMaterial;
}
let ORG: Organic | null = null;

function organic(): Organic {
  if (ORG) return ORG;
  const hash = (x: number, y: number, z: number): number => {
    const h = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453;
    return h - Math.floor(h);
  };
  const cap = new THREE.CapsuleGeometry(0.5, 1, 6, 16);
  const taper = cap.clone();
  {
    const p = taper.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const k = 0.6 + 0.4 * clamp((p.getY(i) + 1) / 2, 0, 1);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
  }
  // Locken: Icosaeder mit leichter, je Variante anderer Beulen-Variation (geteilte Ecken bleiben zusammen)
  const curls: THREE.BufferGeometry[] = [];
  for (let v = 0; v < 3; v++) {
    // glatt verschmolzene Kugel (weiche Normalen) mit sanften Beulen -> plüschige Locke statt kantigem Stein
    const raw = new THREE.IcosahedronGeometry(1, 1);
    raw.deleteAttribute('normal');
    raw.deleteAttribute('uv');
    const g = mergeVertices(raw, 1e-4);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x0 = p.getX(i);
      const y0 = p.getY(i);
      const z0 = p.getZ(i);
      uv[i * 2] = Math.atan2(z0, x0) / TAU + 0.5;
      uv[i * 2 + 1] = Math.asin(clamp(y0, -1, 1)) / Math.PI + 0.5;
      const k =
        1 +
        0.08 * Math.sin(x0 * 3.1 + v * 1.7) * Math.sin(y0 * 2.7 - v) * Math.sin(z0 * 3.3 + v * 2.3) +
        0.03 * Math.sin(x0 * 6.3 + y0 * 5.1 + z0 * 5.7 + v * 4) +
        (hash(x0 + v * 3.1, y0 - v * 1.7, z0 + v) - 0.5) * 0.05;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * (v === 2 ? 0.86 : 1), p.getZ(i) * k);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    curls.push(g);
  }
  const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
  const ear = new THREE.LatheGeometry(
    [V(0, -0.34), V(0.05, -0.33), V(0.085, -0.28), V(0.092, -0.21), V(0.07, -0.12), V(0.045, -0.05), V(0.03, 0), V(0, 0.01)],
    18,
  );
  const torso = new THREE.LatheGeometry(
    [V(0, -0.4), V(0.09, -0.39), V(0.15, -0.32), V(0.172, -0.2), V(0.15, -0.08), V(0.132, 0), V(0.16, 0.1), V(0.215, 0.21), V(0.238, 0.3), V(0.21, 0.38), V(0.13, 0.43), V(0, 0.445)],
    28,
  ).rotateX(-Math.PI / 2);

  // Speed-Sneaker: Seitenprofil (x = Richtung Zehen, y = hoch), in die Breite extrudiert, Kanten gerundet
  const sole = new THREE.Shape();
  sole.moveTo(-0.095, 0);
  sole.lineTo(0.11, 0);
  sole.quadraticCurveTo(0.155, 0.002, 0.165, 0.034);
  sole.lineTo(0.15, 0.048);
  sole.lineTo(-0.1, 0.042);
  sole.quadraticCurveTo(-0.118, 0.02, -0.095, 0);
  const upper = new THREE.Shape();
  upper.moveTo(-0.092, 0.04);
  upper.lineTo(0.135, 0.044);
  upper.quadraticCurveTo(0.165, 0.055, 0.148, 0.082);
  upper.quadraticCurveTo(0.09, 0.105, 0.03, 0.13);
  upper.lineTo(-0.02, 0.142);
  upper.lineTo(-0.082, 0.136);
  upper.quadraticCurveTo(-0.115, 0.09, -0.092, 0.04);
  const ext = (sh2: THREE.Shape, depth: number, bevel: number): THREE.BufferGeometry =>
    new THREE.ExtrudeGeometry(sh2, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 })
      .translate(0, 0, -depth / 2)
      .rotateY(Math.PI / 2); // Zehen -> -z

  // Gezackte Energie-Blitze als flaches Band
  const arcs: THREE.BufferGeometry[] = [];
  for (let v = 0; v < 3; v++) {
    const n = 7;
    const pts: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const end = i === 0 || i === n - 1 ? 0 : 1;
      pts.push((i % 2 ? 1 : -1) * (0.05 + 0.09 * hash(i, v, 1)) * end, (hash(i, v, 2) - 0.5) * 0.12 * end, u);
    }
    const pos: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const w0 = 0.028 * Math.sin((i / (n - 1)) * Math.PI) + 0.004;
      const w1 = 0.028 * Math.sin(((i + 1) / (n - 1)) * Math.PI) + 0.004;
      const [x0, y0, z0] = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]];
      const [x1, y1, z1] = [pts[i * 3 + 3], pts[i * 3 + 4], pts[i * 3 + 5]];
      pos.push(x0 - w0, y0, z0, x0 + w0, y0, z0, x1 - w1, y1, z1, x0 + w0, y0, z0, x1 + w1, y1, z1, x1 - w1, y1, z1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    arcs.push(g);
  }

  ORG = {
    cap,
    taper,
    vt: new THREE.CylinderGeometry(1, 0.58, 1, 8).rotateY(Math.PI / 8),
    ico: new THREE.IcosahedronGeometry(1, 0),
    pyr: new THREE.ConeGeometry(1, 1, 4),
    curls,
    ear,
    torso,
    shoeUpper: ext(upper, 0.085, 0.018),
    shoeSole: ext(sole, 0.11, 0.012),
    arcs,
    outlineSoft: pushBack(new THREE.MeshBasicMaterial({ color: 0x3a1c0c, side: THREE.BackSide }), 0.085),
    outlineCloth: pushBack(new THREE.MeshBasicMaterial({ color: CFG.COLORS.nose, side: THREE.DoubleSide }), 0.03),
  };
  return ORG;
}

const _lq = new THREE.Quaternion();
const _le = new THREE.Euler();
const _lv = new THREE.Vector3();
const _UP = new THREE.Vector3(0, 1, 0);

/** Gliedmaße von a (dickes Ende bei `taper`) nach b, Radius r. */
function limb(
  b: CharBuilder,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r: number,
  outline = true,
  tint = -1,
): void {
  _lv.set(ax - bx, ay - by, az - bz);
  const d = _lv.length();
  _lq.setFromUnitVectors(_UP, _lv.divideScalar(d));
  _le.setFromQuaternion(_lq);
  b.add(geo, mat, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 2 * r, (d + 2 * r) / 2, 2 * r, _le.x, _le.y, _le.z, outline, tint);
}

/**
 * Stoffbahn (Cape/Umhang): Gitter, das in `update` per Vertex-Welle weht. Verankert im Ursprung,
 * läuft entlang +z; positive Winkel hängen nach -y durch. Keine Allocations im Update.
 */
class Cloth {
  readonly group = new THREE.Group();
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly hpos: Float32Array;
  private readonly pa: THREE.BufferAttribute;
  private readonly na: THREE.BufferAttribute;
  private readonly ha: THREE.BufferAttribute;
  private readonly nx: number;

  /**
   * @param us Spalten-Positionen -1..1 (äußerste Spalten = Kanten-Streifen)
   * @param hw halbe Breite je Längsanteil v (0..1)
   * @param lf Längenfaktor je Spalte (zerrissener/geschwungener Saum)
   */
  constructor(
    private readonly us: readonly number[],
    private readonly nz: number,
    private readonly len: number,
    private readonly hw: (v: number) => number,
    private readonly lf: readonly number[],
    mat: THREE.Material,
    edgeMat: THREE.Material | null,
    private readonly ow: number,
  ) {
    const nx = (this.nx = us.length - 1);
    const count = (nx + 1) * (nz + 1);
    this.pos = new Float32Array(count * 3);
    this.nor = new Float32Array(count * 3);
    this.hpos = new Float32Array(count * 3);
    const inner: number[] = [];
    const edge: number[] = [];
    for (let i = 0; i < nz; i++) {
      for (let j = 0; j < nx; j++) {
        const a = i * (nx + 1) + j;
        const c = a + nx + 1;
        (edgeMat && (j === 0 || j === nx - 1) ? edge : inner).push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    this.pa = new THREE.BufferAttribute(this.pos, 3);
    this.na = new THREE.BufferAttribute(this.nor, 3);
    this.pa.setUsage(THREE.DynamicDrawUsage);
    this.na.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pa);
    geo.setAttribute('normal', this.na);
    const uv = new Float32Array(count * 2);
    for (let i = 0; i <= nz; i++) {
      for (let j = 0; j <= nx; j++) {
        uv[(i * (nx + 1) + j) * 2] = (us[j] + 1) / 2;
        uv[(i * (nx + 1) + j) * 2 + 1] = 1 - i / nz;
      }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(inner.concat(edge));
    let mesh: THREE.Mesh;
    if (edgeMat) {
      geo.addGroup(0, inner.length, 0);
      geo.addGroup(inner.length, edge.length, 1);
      mesh = new THREE.Mesh(geo, [mat, edgeMat]);
    } else mesh = new THREE.Mesh(geo, mat);
    const hgeo = new THREE.BufferGeometry();
    this.ha = new THREE.BufferAttribute(this.hpos, 3);
    this.ha.setUsage(THREE.DynamicDrawUsage);
    hgeo.setAttribute('position', this.ha);
    hgeo.setIndex(inner.concat(edge));
    this.group.add(mesh, new THREE.Mesh(hgeo, organic().outlineCloth));
    this.update(0, 0.3, 0, 0, 1, 0, 0, 0);
  }

  /**
   * @param base Winkel am Ansatz, @param chain zusätzliche Biegung bis zum Saum
   * @param amp/freq Wanderwelle, @param yaw seitliches Ausschwenken, @param sway Seiten-Flattern, @param ripple Querfalten
   */
  update(t: number, base: number, chain: number, amp: number, freq: number, yaw: number, sway: number, ripple: number): void {
    const { nx, nz, pos, hpos, nor, us, lf } = this;
    const dl = this.len / nz;
    const w1 = nx + 1;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i <= nz; i++) {
      const v = i / nz;
      if (i > 0) {
        const ang = base + chain * v + Math.sin(t * freq - i * 0.75) * amp * (0.25 + 0.75 * v);
        cy -= Math.sin(ang) * dl;
        cz += Math.cos(ang) * dl;
      }
      const half = this.hw(v);
      const side = Math.sin(t * freq * 0.8 - i * 0.6) * sway * v + yaw * cz;
      const grow = 1 + (this.ow * 1.6 * v) / this.len;
      for (let j = 0; j <= nx; j++) {
        const u = us[j];
        const f = 1 + (lf[j] - 1) * v;
        const o = (i * w1 + j) * 3;
        const x = u * half + side;
        const y = cy * f + Math.sin(u * 2.6 + t * freq * 1.3 - i * 0.9) * ripple * v;
        const z = cz * f;
        pos[o] = x;
        pos[o + 1] = y;
        pos[o + 2] = z;
        hpos[o] = x + u * this.ow;
        hpos[o + 1] = y * grow;
        hpos[o + 2] = z * grow;
      }
    }
    // Normalen aus Nachbar-Differenzen
    for (let i = 0; i <= nz; i++) {
      const i0 = i > 0 ? i - 1 : i;
      const i1 = i < nz ? i + 1 : i;
      for (let j = 0; j <= nx; j++) {
        const j0 = j > 0 ? j - 1 : j;
        const j1 = j < nx ? j + 1 : j;
        const a = (i * w1 + j0) * 3;
        const b2 = (i * w1 + j1) * 3;
        const c = (i0 * w1 + j) * 3;
        const d = (i1 * w1 + j) * 3;
        const ux = pos[b2] - pos[a];
        const uy = pos[b2 + 1] - pos[a + 1];
        const uz = pos[b2 + 2] - pos[a + 2];
        const vx = pos[d] - pos[c];
        const vy = pos[d + 1] - pos[c + 1];
        const vz = pos[d + 2] - pos[c + 2];
        let nx2 = vy * uz - vz * uy;
        let ny = vz * ux - vx * uz;
        let nz2 = vx * uy - vy * ux;
        const l = Math.hypot(nx2, ny, nz2) || 1;
        nx2 /= l;
        ny /= l;
        nz2 /= l;
        const o = (i * w1 + j) * 3;
        nor[o] = nx2;
        nor[o + 1] = ny;
        nor[o + 2] = nz2;
      }
    }
    this.pa.needsUpdate = true;
    this.na.needsUpdate = true;
    this.ha.needsUpdate = true;
  }
}

// ---- Feder-Dämpfer auf Winkeln (Ohren, Schwanz, Cape) ----
const SPRING_K = 90;
const SPRING_D = 9;

// ---- Anzug-Optik (Haupt/Akzent aus economy.SUITS, Rest hier) ----
// capeGlow = Leuchtfarbe des Cape-Emblems, glow = Leuchtkraft der Akzente (Gürtel, Manschetten, Sohlen)
const SUIT_LOOK: Record<SuitId, { cape: number; trail: number; emblem: number; capeGlow: number; glow: number }> = {
  classic: { cape: 0xb3161c, trail: 0xffc93c, emblem: 0xffd166, capeGlow: 0xffd166, glow: 0.08 },
  solar: { cape: 0x0a6b4a, trail: 0xa3e635, emblem: 0xfde047, capeGlow: 0xd9f99d, glow: 0.3 },
  shadow: { cape: 0x0c2a3a, trail: 0x22d3ee, emblem: 0x22e6ff, capeGlow: 0x22e6ff, glow: 0.75 },
  nova: { cape: 0xd9480f, trail: 0xffa31a, emblem: 0xf59e0b, capeGlow: 0xfff1c2, glow: 0.35 },
};

// ---- Bali: Zwergpudel im Superhelden-Anzug (Blick nach -z, Füße bei y = 0) ----
function buildBali(): VisualRig {
  const sh = shared();
  const org = organic();
  const C = CFG.COLORS;
  const BEARD = 0xf0c08e; // Bart-Flausch
  const BROW = 0x7a3d14;
  const F1 = C.furMid;
  const F2 = C.furDark;
  const F3 = C.furLight;
  const OW = 0.011;

  // Materialien: Anzug-Materialien werden von setSuit umgefärbt (eine Bali-Instanz)
  const rim = { rim: RIM.bali, rimStrength: 0.34, rimEdge: 0.7, soft: true, shade: 0xe6b8a8 }; // warmes Konturlicht
  const furOpts = { ...rim, rimStrength: 0.22, fuzz: 0xffc98a, fuzzStrength: 0.35, shade: 0xd89a7c };
  const mkFur = (): THREE.MeshToonMaterial =>
    applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, map: furTexture(), bumpMap: furBumpTexture(), bumpScale: 0.8 }), furOpts);
  const fur = mkFur();
  // Haar-Schichten über dem Fell: viele feine Haare statt glatter Kugeln
  const FUR_LAYERS = 7;
  const FUR_LEN = 0.03;
  const furShells: THREE.MeshToonMaterial[] = [];
  for (let i = 1; i <= FUR_LAYERS; i++) furShells.push(applyFurShell(mkFur(), i / FUR_LAYERS, FUR_LEN));
  // Gesicht: kurzes, glattes Fell (ohne Haar-Schichten) -> Augen, Schnauze und Maul bleiben klar lesbar
  const face = applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), { ...rim, rimStrength: 0.15, shade: 0xe0a488 });
  const iris = new THREE.MeshToonMaterial({ color: 0xb8681f });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const haloMat = new THREE.SpriteMaterial({ color: 0xffc93c, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const suitMap = suitTexture();
  suitMap.repeat.set(2, 2);
  // Anzug: seidiger Glanz wie Lack-Stoff, Schatten leicht ins Violette
  const main = applyComic(new THREE.MeshToonMaterial({ color: 0xd62828, map: suitMap, bumpMap: suitMap, bumpScale: 0.3 }), {
    ...rim,
    spec: 0xffe2c8,
    specStrength: 0.42,
    gloss: 26,
    shade: 0xd9a0b4,
  });
  // dunklere Anzug-Einsätze (Polster, Gelenke); wird von setSuit mit umgefärbt
  const dark = applyComic(new THREE.MeshToonMaterial({ color: 0x7a1416 }), { ...rim, spec: 0xffd0b0, specStrength: 0.3, gloss: 40 });
  const pink = new THREE.MeshToonMaterial({ color: 0xe8788a });
  // Gold: poliertes Metall mit hartem Glanzpunkt statt Eigenleuchten
  const accent = applyComic(new THREE.MeshToonMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 0.2 }), {
    ...rim,
    spec: 0xfff6d8,
    specStrength: 0.75,
    gloss: 60,
    shade: 0xd89a5a,
  });
  const cape = applyComic(
    new THREE.MeshToonMaterial({ color: 0xb3161c, side: THREE.DoubleSide, emissive: 0xffd166, emissiveMap: capeTexture(), emissiveIntensity: 0.95 }),
    { soft: true, spec: 0xffd9c0, specStrength: 0.25, gloss: 18, shade: 0xd9a0b4 },
  );
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xcbb99a, transparent: true, opacity: 0.2, depthWrite: false });
  const emblem = new THREE.MeshBasicMaterial({ color: 0xffd166 }); // leuchtend
  const white = applyComic(new THREE.MeshToonMaterial({ color: 0xf6f7fb }), { ...rim, shade: 0xc8cfe6 });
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
  const b = new CharBuilder(OW, new THREE.MeshBasicMaterial({ color: 0x2a0f0a, side: THREE.BackSide }));

  /** Flaches Pfoten-Blitz-Emblem direkt auf dem Stoff; liegt in der lokalen XZ-Ebene (Normale +y). */
  const badge = (cb: CharBuilder, x: number, y: number, z: number, r: number, rx: number, fv: number): void => {
    // Punkte in der Emblem-Ebene -> mit rx um X gedreht; fv = -1 spiegelt (Zehen oben)
    const cs = Math.cos(rx);
    const sn = Math.sin(rx);
    const at = (u: number, v: number, h: number): [number, number, number] => {
      v *= fv;
      return [x + u, y + h * cs - v * sn, z + h * sn + v * cs];
    };
    let p = at(0, r * 0.18, 0);
    cb.add(sh.sphere, emblem, p[0], p[1], p[2], r * 0.46, 0.01, r * 0.4, rx, 0, 0, false); // Ballen
    for (let k = 0; k < 4; k++) {
      const a = -0.95 + k * 0.63;
      p = at(Math.sin(a) * r * 0.66, -Math.cos(a) * r * 0.56 + r * 0.05, 0);
      cb.add(sh.sphere, emblem, p[0], p[1], p[2], r * 0.19, 0.01, r * 0.22, rx, 0, 0, false); // Zehen
    }
    // Blitz quer über den Ballen (Bolt-Fläche XY -> in die Emblem-Ebene gelegt)
    p = at(0.004, r * 0.2, 0.008);
    cb.add(sh.bolt, glint, p[0], p[1], p[2], r * 4.2, r * 2.6, 0.6, rx - Math.PI / 2, 0, 0.35, false);
  };
  /** Locken-Büschel ohne eigene Outline-Striche (gemeinsame Außenhülle). */
  const curl = (x: number, y: number, z: number, r: number, tint: number, v = 0): void => {
    b.add(org.curls[v % 3], fur, x, y, z, r, r, r, v * 1.3, v * 2.1 + x * 9, 0, true, tint);
  };

  // Rumpf: kräftige Brust vorn, schlanke Taille, leicht nach vorn geneigt (Sprinthaltung)
  b.add(org.torso, main, 0, 0.6, 0.02, 1, 0.95, 1, -0.1, 0, 0);
  b.add(sh.belt, accent, 0, 0.598, 0.04, 0.63, 0.6, 0.8, -0.1, 0, 0, false); // Gürtel an der Taille
  for (const sx of [-1, 1]) {
    b.add(sh.bolt, emblem, sx * 0.226, 0.66, -0.22, 1.5, 1.2, 0.5, 0, sx * Math.PI * 0.5, 0.5, false); // Flanken-Blitze (Vorlage: Gold-Linien)
    b.add(sh.bolt, emblem, sx * 0.168, 0.6, 0.12, 1.25, 1.0, 0.5, 0, sx * Math.PI * 0.5, -0.4, false);
    b.add(sh.sphere, accent, sx * 0.13, 0.8, -0.2, 0.04, 0.04, 0.04, 0, 0, 0, false); // Cape-Schließen
  }
  for (const sx of [-1, 1]) {
    // Schulter- und Hüftpolster: dunkle Schale, goldene Kappe, Niete
    b.add(sh.sphere, dark, sx * 0.205, 0.67, -0.27, 0.06, 0.1, 0.12, 0, 0, sx * 0.25);
    b.add(sh.sphere, accent, sx * 0.232, 0.69, -0.27, 0.038, 0.06, 0.078, 0, 0, sx * 0.25, false);
    b.add(sh.sphere, dark, sx * 0.158, 0.66, 0.25, 0.05, 0.1, 0.12, 0, 0, sx * 0.2);
    b.add(sh.sphere, accent, sx * 0.19, 0.7, 0.25, 0.022, 0.022, 0.022, 0, 0, 0, false);
    b.add(sh.sphere, accent, sx * 0.192, 0.64, 0.25, 0.016, 0.016, 0.016, 0, 0, 0, false);
    // Gürteltaschen mit Goldknopf
    b.add(sh.box, dark, sx * 0.14, 0.6, 0.05, 0.05, 0.075, 0.07, -0.1, 0, sx * 0.12);
    b.add(sh.sphere, accent, sx * 0.168, 0.61, 0.05, 0.012, 0.012, 0.012, 0, 0, 0, false);
  }
  // Brustgurt und Halskragen (Ringe quer zum Rumpf)
  b.add(sh.belt, dark, 0, 0.6, -0.17, 0.84, 0.8, 0.7, -0.1, 0, 0, false);
  b.add(sh.belt, accent, 0, 0.6, -0.2, 0.9, 0.86, 0.3, -0.1, 0, 0, false);
  b.add(sh.belt, accent, 0, 0.6, 0.2, 0.74, 0.7, 0.3, -0.1, 0, 0, false);
  b.add(sh.belt, accent, 0, 0.765, -0.31, 0.5, 0.5, 0.7, 1.06, 0, 0, false);
  b.add(sh.box, accent, 0, 0.455, 0.04, 0.06, 0.03, 0.05, -0.1, 0, 0, false); // Gürtelschnalle
  // Brust-Emblem: gold-gelb, flach auf dem Anzug
  badge(b, 0, 0.555, -0.425, 0.1, -Math.PI / 2 + 0.12, -1);
  // Hals + Brustkrause
  b.soft = true;
  limb(b, org.taper, fur, 0, 0.84, -0.35, 0, 0.66, -0.25, 0.1, true, F1);
  curl(0, 0.72, -0.37, 0.085, F3, 0);
  curl(-0.09, 0.68, -0.36, 0.07, F1, 1);
  curl(0.09, 0.68, -0.36, 0.07, F1, 2);
  curl(0, 0.655, -0.415, 0.058, F3, 1);
  curl(0, 0.83, -0.24, 0.09, F2, 2);
  b.soft = false;
  b.build(body);

  // Beine: Hüft-Pivot -> Oberschenkel, Knie-Pivot -> Unterschenkel + Sneaker (Gelenkwinkel eingebaut)
  const HIP_Y = 0.4;
  const legs: THREE.Group[] = [];
  const knees: THREE.Group[] = [];
  const feet: THREE.Object3D[] = [];
  const legDefs = [
    [-0.125, -0.26],
    [0.125, -0.26],
    [-0.125, 0.27],
    [0.125, 0.27],
  ];
  for (const [lx, lz] of legDefs) {
    const front = lz < 0;
    const leg = group(body, lx, HIP_Y, lz);
    const kz = front ? 0.04 : -0.045; // Knie leicht versetzt -> sichtbarer Gelenkwinkel
    const ky = -0.19;
    limb(b, org.taper, main, 0, 0.03, 0, 0, ky, kz, front ? 0.066 : 0.074);
    b.add(sh.bolt, emblem, Math.sign(lx) * (front ? 0.07 : 0.078), -0.07, kz * 0.4, 0.8, 0.72, 0.4, 0, Math.sign(lx) * Math.PI * 0.5, 0.25, false); // Blitz am Schenkel
    // Gelenk-Kugel, Knieschoner und Seitenpolster am Schenkel
    const sgn = Math.sign(lx);
    const fr = front ? 0.066 : 0.074;
    b.add(sh.sphere, dark, 0, ky, kz, fr * 0.86, fr * 0.8, fr * 0.86, 0, 0, 0);
    b.add(sh.sphere, accent, 0, ky + 0.005, kz - fr * 0.72, fr * 0.3, fr * 0.36, fr * 0.2, 0, 0, 0, false);
    b.add(sh.sphere, dark, sgn * fr * 0.72, -0.07, kz * 0.4, fr * 0.42, 0.1, fr * 0.78, 0, 0, 0, false);
    b.add(sh.belt, accent, 0, -0.005, 0, fr * 4.1, fr * 4.1, 0.5, Math.PI / 2, 0, 0, false); // Saum oben
    b.build(leg);
    const knee = group(leg, 0, ky, kz);
    const footY = -0.4 - ky; // Sohlen-Unterkante
    const az = -kz * 0.6;
    limb(b, org.cap, main, 0, 0.01, 0, 0, footY + 0.1, az, 0.043);
    // Speed-Sneaker: Sohle weiß, geschwungener Gold-Streifen, Obermaterial in Anzugfarbe, weiße Kappe
    const fz = az + 0.015;
    const SS = 0.82; // Schuhgröße
    b.add(org.shoeSole, accent, 0, footY, fz, SS, SS, SS);
    b.add(sh.box, white, 0, footY + 0.047 * SS, fz - 0.02 * SS, 0.134 * SS, 0.01, 0.25 * SS, 0.05, 0, 0, false);
    b.add(org.shoeUpper, main, 0, footY + 0.004, fz, SS, SS, SS);
    b.add(sh.sphere, accent, 0, footY + 0.06 * SS, fz - 0.128 * SS, 0.054 * SS, 0.034 * SS, 0.042 * SS, 0, 0, 0, false); // Gold-Kappe
    b.add(sh.sphere, accent, 0, footY + 0.2, az * 0.75, 0.056, 0.02, 0.056, 0, 0, 0, false); // Gold-Manschette
    b.add(sh.box, white, 0, footY + 0.118 * SS, fz - 0.06 * SS, 0.07 * SS, 0.012, 0.05 * SS, 0.42, 0, 0, false); // Schnürung
    // Schienbein-Schutz, Fersenlasche, Seiten-Blitz, zweite Schnürung, Profil-Rillen
    limb(b, org.cap, dark, 0, -0.02, -0.03 + az * 0.2, 0, footY + 0.2, az - 0.03, 0.026);
    b.add(sh.box, accent, 0, footY + 0.105 * SS, fz + 0.088 * SS, 0.04 * SS, 0.07 * SS, 0.016, -0.2, 0, 0, false);
    b.add(sh.bolt, emblem, sgn * 0.062 * SS, footY + 0.08 * SS, fz + 0.0, 0.62, 0.36, 0.5, 0, sgn * Math.PI * 0.5, 1.2, false);
    b.add(sh.box, white, 0, footY + 0.1 * SS, fz - 0.092 * SS, 0.066 * SS, 0.012, 0.03 * SS, 0.5, 0, 0, false);
    for (let k = 0; k < 4; k++) b.add(sh.box, dark, 0, footY + 0.006, fz - 0.1 * SS + k * 0.06 * SS, 0.118 * SS, 0.012, 0.012, 0, 0, 0, false);
    // Fell-Bündchen über dem Schuh
    b.soft = true;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.4;
      curl(Math.cos(a) * 0.05, footY + 0.136 + (k % 2) * 0.016, az + Math.sin(a) * 0.05, 0.045, k % 2 ? F1 : F3, k);
    }
    b.soft = false;
    b.build(knee);
    feet.push(group(knee, 0, footY + 0.03, az));
    legs.push(leg);
    knees.push(knee);
  }

  // Kopf: glatter, leicht ovaler Schädel, darauf verschieden große Locken-Büschel in 3 Tönen
  const head = group(body, 0, 0.88, -0.38);
  b.soft = true;
  b.add(sh.sphere, fur, 0, 0, 0.005, 0.15, 0.155, 0.172, 0, 0, 0, true, F1);
  curl(0, 0.165, 0.0, 0.105, F3, 0); // Haarknoten
  curl(-0.075, 0.14, 0.055, 0.082, F1, 1);
  curl(0.08, 0.135, 0.045, 0.086, F1, 2);
  curl(0, 0.158, -0.06, 0.066, F3, 2);
  curl(-0.055, 0.15, -0.075, 0.046, F3, 1); // Stirnlocken
  curl(0.052, 0.148, -0.072, 0.048, F1, 0);
  curl(0, 0.11, 0.115, 0.088, F2, 1);
  curl(-0.105, 0.072, -0.015, 0.06, F3, 2);
  curl(0.105, 0.076, -0.025, 0.062, F1, 0);
  curl(-0.092, 0.03, 0.11, 0.086, F2, 0); // Hinterkopf
  curl(0.092, 0.022, 0.105, 0.082, F2, 2);
  curl(0, -0.02, 0.152, 0.08, F2, 1);
  curl(-0.132, -0.05, -0.005, 0.066, F1, 1); // Wangen
  curl(0.132, -0.055, -0.005, 0.064, F1, 2);
  // zweite Lage kleiner Locken: füllt Lücken, macht das Fell dichter und fransiger
  for (let k = 0; k < 22; k++) {
    const u = (k * 0.618034) % 1;
    const v = (k + 0.5) / 22;
    const th = u * TAU;
    const ph = Math.acos(1 - 1.25 * v); // Oberkopf bis knapp unter den Äquator
    const zz = Math.sin(ph) * Math.sin(th);
    if (zz < -0.2 && Math.cos(ph) < 0.8) continue; // Gesicht frei lassen
    curl(Math.sin(ph) * Math.cos(th) * 0.172, Math.cos(ph) * 0.178 + 0.012, zz * 0.19 + 0.012, 0.03 + ((k * 7) % 5) * 0.004, [F1, F3, F2][k % 3], k);
  }
  b.soft = false;
  // Helle Gesichtsmaske aus kurzem Fell: darauf sitzen Augen und Schnauze frei und klar
  const FACE = 0xf0c493;
  const SNOUT = 0xf7d9b4;
  b.add(sh.sphere, face, 0, 0.012, -0.07, 0.132, 0.118, 0.112, 0, 0, 0, true, FACE);
  b.add(sh.sphere, face, 0, -0.052, -0.178, 0.08, 0.068, 0.118, 0, 0, 0, true, SNOUT); // Schnauze
  for (const sx of [-1, 1]) b.add(sh.sphere, face, sx * 0.04, -0.058, -0.235, 0.05, 0.044, 0.055, 0, 0, 0, false, SNOUT); // Lefzen
  b.soft = true;
  curl(-0.06, -0.112, -0.17, 0.04, BEARD, 0); // Bart unter dem Kinn
  curl(0.06, -0.112, -0.17, 0.04, BEARD, 1);
  curl(0, -0.126, -0.15, 0.046, BEARD, 2);
  b.soft = false;
  b.add(sh.sphere, black, 0, -0.022, -0.292, 0.046, 0.036, 0.034, 0, 0, 0, false); // große, glänzende Nase
  b.add(sh.sphere, glint, 0.014, -0.006, -0.32, 0.012, 0.009, 0.008, 0, 0, 0, false);
  // Maul: klare Linie von der Nase, breites Lächeln, Zunge
  limb(b, org.cap, black, 0, -0.056, -0.293, 0, -0.084, -0.288, 0.006, false);
  b.add(sh.sphere, pink, 0, -0.104, -0.262, 0.024, 0.012, 0.034, 0.3, 0, 0, false);
  for (const sx of [-1, 1]) {
    limb(b, org.cap, black, 0, -0.086, -0.288, sx * 0.034, -0.09, -0.272, 0.006, false);
    limb(b, org.cap, black, sx * 0.034, -0.09, -0.272, sx * 0.062, -0.074, -0.236, 0.006, false);
    for (let k = 0; k < 3; k++) b.add(sh.sphere, black, sx * (0.04 + (k % 2) * 0.016), -0.036 - k * 0.012, -0.282 + (k % 2) * 0.016, 0.005, 0.005, 0.004, 0, 0, 0, false);
  }
  for (const sx of [-1, 1]) {
    // große, runde Augen mit dunklem Rand: Augenweiß, bernsteinfarbene Iris, Pupille, 2 Glanzpunkte
    const ex = sx * 0.066;
    const ey = 0.034;
    const ez = -0.15;
    b.add(sh.sphere, black, ex, ey, ez + 0.006, 0.063, 0.068, 0.03, 0, 0, 0, false); // Lidrand
    b.add(sh.sphere, white, ex, ey, ez, 0.056, 0.061, 0.032, 0, 0, 0, false);
    b.add(sh.sphere, iris, ex - sx * 0.006, ey, ez - 0.012, 0.043, 0.049, 0.027, 0, 0, 0, false);
    b.add(sh.sphere, black, ex - sx * 0.007, ey, ez - 0.023, 0.026, 0.032, 0.021, 0, 0, 0, false);
    b.add(sh.sphere, glint, ex + 0.012, ey + 0.022, ez - 0.041, 0.014, 0.014, 0.007, 0, 0, 0, false);
    b.add(sh.sphere, glint, ex - 0.014, ey - 0.014, ez - 0.041, 0.007, 0.007, 0.004, 0, 0, 0, false);
    // kräftige, freundliche Braue auf dem hellen Gesicht
    limb(b, org.cap, face, sx * 0.03, 0.126, -0.164, sx * 0.108, 0.114, -0.136, 0.012, false, BROW);
  }
  b.build(head);

  // Ohren: organische Tropfen-/Paddelform mit Locken-Büscheln am Rand, federnd aufgehängt
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const ear = group(head, sx * 0.152, 0.07, 0.02);
    b.soft = true;
    b.add(org.ear, fur, sx * 0.025, 0, 0, 0.7, 1.08, 1.3, 0, 0, 0, true, F2);
    curl(sx * 0.035, -0.33, 0.0, 0.072, F3, 0); // große, flauschige Schlappohren (Vorlage)
    curl(sx * 0.03, -0.255, 0.078, 0.062, F1, 1);
    curl(sx * 0.03, -0.26, -0.076, 0.062, F2, 2);
    curl(sx * 0.04, -0.2, 0.0, 0.066, F1, 1);
    curl(sx * 0.035, -0.14, 0.055, 0.052, F1, 0);
    curl(sx * 0.035, -0.135, -0.05, 0.05, F3, 2);
    curl(sx * 0.03, -0.065, 0.01, 0.046, F2, 1);
    for (let k = 0; k < 8; k++) {
      // kleine Fransen-Locken rund ums Ohr
      const a = (k / 8) * TAU;
      curl(sx * (0.045 + (k % 2) * 0.012), -0.1 - (k % 4) * 0.062, Math.cos(a) * 0.07, 0.03 + (k % 3) * 0.005, [F3, F2, F1][k % 3], k + 1);
    }
    b.soft = false;
    b.build(ear);
    ears.push(ear);
  }

  // Schwanz: Stiel + Locken-Pompon
  const tail = group(body, 0, 0.68, 0.38);
  b.soft = true;
  limb(b, org.cap, fur, 0, 0.17, 0, 0, 0, 0, 0.026, true, F1);
  curl(0, 0.2, 0, 0.066, F3, 0);
  curl(-0.045, 0.18, 0.02, 0.05, F1, 1);
  curl(0.045, 0.18, 0.02, 0.05, F2, 2);
  curl(0, 0.25, 0.03, 0.046, F1, 1);
  curl(-0.03, 0.235, -0.025, 0.036, F3, 2);
  curl(0.035, 0.24, -0.02, 0.034, F2, 0);
  curl(0, 0.165, -0.045, 0.036, F1, 2);
  curl(0, 0.16, 0.055, 0.04, F3, 0);
  b.soft = false;
  b.add(sh.cyl, accent, 0, 0.05, 0, 0.034, 0.022, 0.034, 0, 0, 0, false); // Goldring am Schwanz
  b.build(tail);

  // Cape: geschwungene, nach hinten spitz zulaufende Stoffbahn mit goldener Kante (Vertex-Welle)
  const cloth = new Cloth(
    [-1, -0.86, -0.56, -0.27, 0, 0.27, 0.56, 0.86, 1],
    11,
    1.22,
    (v) => 0.19 + 0.3 * Math.sin(Math.min(1, v * 1.15) * 1.57),
    [0.86, 0.9, 1, 0.84, 0.7, 0.84, 1, 0.9, 0.86], // zwei spitze Zipfel
    cape,
    accent,
    0.014,
  );
  cloth.group.position.set(0, 0.83, -0.2);
  body.add(cloth.group);

  // Energie-Blitze um Bali: 3 gezackte Bänder (flackern) + weicher Glow
  const arcs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(org.arcs[i], arcMat);
    m.visible = false;
    root.add(m);
    arcs.push(m);
  }
  // Boden-Blitze: zucken beim Rennen flach über den Asphalt hinter Bali (Vorlage)
  const groundArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(org.arcs[i + 1], arcMat);
    m.visible = false;
    root.add(m);
    groundArcs.push(m);
  }
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.6, 0.15);
  halo.scale.set(1.7, 1.5, 1);
  root.add(halo);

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
  const dust = new ParticlePool(sh.curl, dustMat, 20, true); // Staubwölkchen an den Pfoten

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
  let arcT = 0;
  let capeB = 0.5;
  let capeC = 0.6;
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
    if (!trails.attach(root) || !dust.attach(root)) return;
    const boost = state === 'boost';
    const run = state === 'run' || boost;
    trails.flicker = state === 'stumble' ? 0.6 : 0;
    const drift = 7 + 9 * s01 + (boost ? 8 : 0); // Welt fließt nach +z
    emitT -= dt;
    if (emitT <= 0 && state === 'ready') {
      // Menü: einzelne Funken steigen rund um Bali langsam auf
      emitT = 0.11;
      pivot.getWorldPosition(_w);
      const a = Math.random() * TAU;
      const r = 0.35 + Math.random() * 0.4;
      trails.emit(_w.x + Math.cos(a) * r, 0.15 + Math.random() * 0.8, _w.z + Math.sin(a) * r, 0, 0.35 + Math.random() * 0.4, 0, 0.8, 0.07 + Math.random() * 0.05, 0.16);
    } else if (emitT <= 0 && state !== 'idle' && state !== 'caught') {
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
        if (run && (pawI & 1) === 0) {
          const gy = (root.userData.groundY as number | undefined) ?? 0;
          dust.emit(_w.x + (Math.random() - 0.5) * 0.1, gy + 0.07, _w.z + 0.12, (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.5, drift * 0.45, 0.42, 0.13 + 0.09 * s01, 0);
        }
        if (run || state === 'jump' || state === 'stumble') {
          pivot.getWorldPosition(_w);
          const off = (Math.random() - 0.5) * 0.3;
          trails.emit(_w.x + off, _w.y + 0.05 + off * 0.5, _w.z + 0.45, 0, 0, drift, boost ? 0.3 : 0.18, 0.22 * sc, 0.8 * sc);
        }
      }
    }
    trails.update(dt);
    dust.update(dt);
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
    const wind = state === 'idle' || state === 'caught' ? 0.4 : state === 'ready' ? 0.9 : 1.2 + s01 + (boost ? 1 : 0);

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
    let capeBase = -0.08; // Winkel am Ansatz
    let capeChain = 0.1; // Biegung je Drittel (positiv = hängt durch)
    let kf = 0; // Knie vorn (negativ = Pfote klappt nach hinten)
    let kr = 0; // Knie hinten
    let kPh = 0; // 1 = Knie beugen im Lauf-Takt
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
      kPh = boost ? 0.45 : 0.95;
      capeBase = boost ? -0.3 : -0.24; // steigt an, fällt dann im Bogen -> Oberseite mit Emblem zeigt zur Kamera
      capeChain = boost ? 0.15 : 0.2;
      capeAmp = boost ? 0.12 : 0.08 + 0.03 * wind;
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
    } else if (state === 'ready') {
      // Startblock: Brust tief, Hinterteil hoch, Vorderpfoten nach vorn gestemmt, Kopf hoch, Rute wedelt
      const bounce = Math.sin(t * 5.2);
      pivotY = PIVOT_Y - 0.03 + bounce * 0.005;
      breathe = Math.sin(t * 2.6) * 0.02;
      pitch = -0.14 + bounce * 0.008;
      headX = -0.3 + Math.sin(t * 1.1) * 0.04;
      const ht = t % 5;
      headZ = ht < 0.9 ? Math.sin((ht / 0.9) * Math.PI) * 0.22 : 0;
      fl = 0.92; // Vorderpfoten weit nach vorn gestemmt, Gelenk gebeugt
      fr = 0.8;
      bl = 0.16; // Hinterbeine fast senkrecht unter dem erhöhten Hinterteil
      br = 0.06;
      kf = -1.0;
      kr = 0.05;
      earX = -0.35 - 0.1 * Math.sin(t * 3.1);
      earZ = 0.32 + headZ * 0.6;
      tailX = 0.2;
      tailWag = Math.sin(t * 11) * 0.45;
      capeBase = 0.12;
      capeChain = 0.12;
      capeAmp = 0.11;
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
      kf = 0.15;
      kr = -0.25;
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
      kf = 1.1;
      kr = -1.1;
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
      kf = -0.8;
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
      kf = Math.sin(t * 28 + 1) * 0.5;
      kr = Math.sin(t * 28 + 4) * 0.5;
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
    // Knie: im Lauf beugt jedes Bein, während es nach vorn schwingt
    for (let i = 0; i < 4; i++) {
      const ph = phase + (i > 1 ? Math.PI : 0) + (i % 2 ? 0.45 : 0);
      const target = (i < 2 ? kf : kr) - Math.max(0, Math.cos(ph)) * kPh;
      knees[i].rotation.x = damp(knees[i].rotation.x, target, kFast);
    }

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

    // Cape: Stoffbahn mit Wanderwelle, folgt den Zielwinkeln gedämpft; Spurwechsel lässt es ausschwenken
    const yaw = spring(6, -lat * 0.8, dt);
    capeB = damp(capeB, capeBase, kMid);
    capeC = damp(capeC, capeChain * 3, kMid);
    cloth.update(t, capeB, capeC, capeAmp * 1.5, 7 + 3 * wind, yaw, 0.012 * wind, 0.012 * wind);

    // Energie-Blitze: alle ~70 ms neu würfeln (Lage, Größe, Sichtbarkeit) + Glow je nach Tempo
    const moving = state !== 'idle' && state !== 'caught';
    const energy = boost ? 1 : run ? 0.25 + 0.4 * s01 : state === 'ready' ? 0.16 : moving ? 0.2 : 0.07;
    arcT -= dt;
    if (arcT <= 0) {
      arcT = 0.07;
      for (let i = 0; i < arcs.length; i++) {
        const m = arcs[i];
        m.visible = Math.random() < energy;
        if (!m.visible) continue;
        const a = Math.random() * TAU;
        const sc = 0.45 + Math.random() * 0.5 + (boost ? 0.3 : 0);
        m.position.set(Math.cos(a) * 0.36, 0.58 + Math.sin(a) * 0.3, -0.35 + Math.random() * 0.45);
        m.rotation.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, Math.random() * TAU);
        m.scale.set(sc, sc, sc);
      }
      const gh = root.position.y - ((root.userData.groundY as number | undefined) ?? 0);
      for (let i = 0; i < groundArcs.length; i++) {
        const m = groundArcs[i];
        m.visible = run && gh < 0.05 && Math.random() < 0.3 + energy * 0.6;
        if (!m.visible) continue;
        const sc = 0.9 + Math.random() * 0.9 + (boost ? 0.6 : 0);
        m.position.set((Math.random() - 0.5) * 0.7, 0.035 - gh, -0.25 + Math.random() * 0.5);
        m.rotation.set(0, (Math.random() - 0.5) * 0.9, 0);
        m.scale.set(1.5, 0.3, sc);
      }
    }
    haloMat.opacity = damp(haloMat.opacity, boost ? 0.4 : run ? 0.1 + 0.14 * s01 : 0.07, kMid);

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
    dark.color.set(def.main).multiplyScalar(0.5);
    accent.color.set(def.accent);
    accent.emissive.set(def.accent);
    cape.color.setHex(look.cape);
    emblem.color.setHex(look.emblem);
    cape.emissive.setHex(look.capeGlow);
    accent.emissiveIntensity = look.glow;
    trailMat.color.setHex(look.trail);
    arcMat.color.setHex(look.trail);
    haloMat.color.setHex(look.trail);
    coneMat.color.setHex(look.trail);
    auraMat.color.setHex(look.trail);
  }
  setSuit('classic');

  // Haar-Schichten an jedes Fell-Mesh hängen (gleiche Geometrie, nur das Material unterscheidet sich)
  const furMeshes: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material === fur) furMeshes.push(m);
  });
  for (const m of furMeshes) {
    for (const sm of furShells) (m.parent as THREE.Object3D).add(new THREE.Mesh(m.geometry, sm));
  }

  return { root, update, setSuit };
}

// ---- Hindernis-Modelle (Task 3, veredelt in Task 8) ----
// Alle Teile tragen Vertex-Farben und werden je Material-Art zu EINER Geometrie verschmolzen
// (Toon, Leuchten, Glas, Laser + eine Outline-Hülle) -> wenige Draw-Calls pro Hindernis.

type PartKind = 'toon' | 'glow' | 'glass' | 'laser' | 'facade' | 'neon';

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
  /** Gebäude-Fassade: Fenster-Textur, UVs aus der Weltposition (Kachel 12 × 12.8 m) */
  facade: THREE.MeshToonMaterial;
  /** Weicher Neon-Schein (additiv, Glow-Textur): Spurleisten, Scheinwerfer, Hover-Licht */
  neon: THREE.MeshBasicMaterial;
}
/** Fassaden-Kachel in Metern: 4 Fenster breit, 4 Etagen hoch. */
const FACADE_U = 12;
const FACADE_V = 12.8;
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
    facade: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, map: facadeTexture() }), { halftone: 0.1 }),
    neon: new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: glowTexture(),
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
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

/** UVs einer Fassade aus Position + Normale (Box-Mapping in Weltmaßen): Fenster bleiben überall gleich groß. */
function facadeUv(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
    if (Math.abs(n.getY(i)) > 0.7) {
      uv[i * 2] = 0.03; // Dachflächen: einfarbige Platte (Fugen-Ecke der Kachel)
      uv[i * 2 + 1] = 0.99;
    } else {
      uv[i * 2] = (side ? p.getZ(i) : p.getX(i)) / FACADE_U;
      uv[i * 2 + 1] = p.getY(i) / FACADE_V;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Fläche (XZ) für Neon-Leisten: Verlauf nur quer (u), längs konstant -> durchgehender Lichtstreifen. */
export function stripGeometry(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5);
  return g;
}

/** Sammelt eingefärbte Teile je Material-Art + Outline-Hülle (Inverted Hull, absolute Dicke `ow`). */
export class PartBuilder {
  private readonly lists: Record<PartKind, THREE.BufferGeometry[]> = { toon: [], glow: [], glass: [], laser: [], facade: [], neon: [] };
  private readonly hull: THREE.BufferGeometry[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  constructor(private readonly ow = 0) {}

  private place(geo: THREE.BufferGeometry, grow: number, xf: number[], keepUv = false): THREE.BufferGeometry {
    const h = halfOf(geo);
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!keepUv) g.deleteAttribute('uv');
    this.e.set(xf[6], xf[7], xf[8]);
    this.q.setFromEuler(this.e);
    this.p.set(xf[0], xf[1], xf[2]);
    if (grow > 0) this.s.set(xf[3] + grow / h.x, xf[4] + grow / h.y, xf[5] + grow / h.z);
    else this.s.set(xf[3], xf[4], xf[5]); // flache Geometrien (Halbmaß 0) nicht durch 0 teilen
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
    const g = this.place(geo, 0, xf, kind === 'neon');
    if (kind === 'facade') facadeUv(g);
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
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshToonMaterial;
    if (mat.isMeshToonMaterial && !mat.transparent) m.castShadow = true;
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
  // Comic-Glühen: weiß-heißer Kern in den Lasern, roter Schein auf dem Asphalt, Lichthof an den Warnlampen
  for (const y of [0.18, 0.38, 0.58]) b.add('glow', 0xffe3ea, sh.box, 0, y, 0, gw, 0.014, 0.05);
  b.add('neon', LASER, plane, 0, 0.03, 0, gw + 0.9, 1, 1.7);
  for (const s of [-1, 1]) b.add('neon', C.laneOrange, plane, s * px, BV.h + 0.02, 0.13, 0.55, 1, 0.55, Math.PI / 2);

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
  // Comic-Glühen: grüner Schein des Vorhangs auf dem Asphalt, blauer Lichthof unter dem Balken
  g.add('neon', 0x6dff7a, plane, 0, 0.03, 0, barW + 0.8, 1, 2.2);
  g.add('neon', C.laneBlue, plane, 0, G.visBottom + 0.012, 0.14, barW + 0.3, 1, 0.5, Math.PI / 2);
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
  const half = TV.d / 2;
  // Wagenkasten aus dem Grundriss extrudiert: Heck gerundet, Bug läuft vorn (+z) keilförmig zu.
  // Das Dach bleibt in Spurmitte bis zur Spitze begehbar.
  const BV2 = 0.1; // Kantenrundung
  const NOSE_Z = 4.3; // ab hier verjüngt sich der Bug
  const TIP = 0.4; // halbe Breite der Bugspitze
  const hw = TV.w / 2 - BV2;
  const hl = half - BV2;
  const plan = new THREE.Shape(); // Grundriss: Shape-y = -Welt-z
  plan.moveTo(-hw, -NOSE_Z);
  plan.lineTo(-(TIP - BV2), -hl);
  plan.lineTo(TIP - BV2, -hl);
  plan.lineTo(hw, -NOSE_Z);
  plan.lineTo(hw, hl - 0.5);
  plan.quadraticCurveTo(hw, hl, hw - 0.5, hl);
  plan.lineTo(-hw + 0.5, hl);
  plan.quadraticCurveTo(-hw, hl, -hw, hl - 0.5);
  plan.lineTo(-hw, -NOSE_Z);
  const bodyGeo = new THREE.ExtrudeGeometry(plan, { depth: bodyH - 2 * BV2, bevelEnabled: true, bevelSize: BV2, bevelThickness: BV2, bevelSegments: 2, curveSegments: 5 })
    .rotateX(-Math.PI / 2)
    .translate(0, BV2, 0);
  const strip = stripGeometry();
  const t = new PartBuilder(0.045);
  // Schatten-Transporter des Bösewichts: dunkle Panzerung, rote Krallen-Schlitze, böse Augen am Bug.
  // Rot = Gefahr (Seiten/Front), Blau = sicherer Weg (Dach).
  const DARK = 0x2a3044;
  const DEEP = 0x161a26;
  const PLATE = 0x3a4259;
  const STEEL = 0x66728c;
  const RED = 0xff2d3d;
  t.add('toon', DARK, bodyGeo, 0, hover, 0, 1, 1, 1, 0, 0, 0, true);
  // Bug-Flanken: Mitte, Außen-Normale und Drehung
  const fx = (TV.w / 2 + TIP) / 2;
  const fz = (NOSE_Z + half) / 2;
  const fl = Math.hypot(TV.w / 2 - TIP, half - NOSE_Z);
  const nx = (half - NOSE_Z) / fl;
  const nz = (TV.w / 2 - TIP) / fl;
  const fry = Math.atan2(nx, nz);
  const SIDE_LEN = NOSE_Z + half - 0.5; // gerade Flanke (Heck bis Bug-Ansatz)
  const SIDE_Z = (NOSE_Z - half + 0.5) / 2;
  t.add('toon', DEEP, sh.box, 0, hover + 0.3, SIDE_Z, TV.w + 0.02, 0.36, SIDE_LEN); // Panzer-Schürze
  for (const s of [-1, 1]) {
    const sx = s * (TV.w / 2);
    t.add('glow', RED, sh.box, sx + s * 0.015, hover + 0.52, SIDE_Z, 0.02, 0.05, SIDE_LEN); // rote Lichtkante
    t.add('neon', RED, strip, sx + s * 0.035, hover + 0.52, SIDE_Z, 0.6, 1, SIDE_LEN, 0, 0, Math.PI / 2);
    t.add('toon', STEEL, sh.box, sx + s * 0.012, 2.66, SIDE_Z, 0.03, 0.1, SIDE_LEN - 0.6); // Stahlkante am Dach
    // Panzerplatten: je 3 schräge Krallen-Schlitze, mittlere Platte mit Bösewicht-Kern
    for (let i = 0; i < 4; i++) {
      const z = -4.2 + i * 2;
      t.add('toon', PLATE, sh.box, sx + s * 0.012, 1.8, z, 0.03, 1.2, 1.64);
      t.add('toon', STEEL, sh.box, sx + s * 0.02, 1.215, z, 0.03, 0.05, 1.64);
      if (i === 2) {
        t.add('toon', DEEP, sh.octa, sx + s * 0.03, 1.82, z, 0.02, 0.46, 0.4);
        t.add('glow', RED, sh.octa, sx + s * 0.04, 1.82, z, 0.02, 0.3, 0.24);
      } else {
        for (let k = -1; k <= 1; k++) t.add('glow', RED, sh.box, sx + s * 0.03, 1.82 + k * 0.05, z + k * 0.34, 0.012, 0.07, 0.86, 0.75);
      }
    }
    // Böse Augen auf den Bug-Flanken: dunkle Braue, schräger roter Schlitz, Lichthof
    const px = s * (fx + nx * 0.014);
    const pz = fz + nz * 0.014;
    t.add('toon', DEEP, sh.box, px, 2.02, pz, fl * 0.9, 0.62, 0.02, 0, s * fry, 0);
    t.add('glow', RED, sh.box, s * (fx + nx * 0.03), 1.98, fz + nz * 0.03, fl * 0.7, 0.2, 0.02, 0, s * fry, s * 0.3);
    t.add('glow', 0xffd9dc, sh.box, s * (fx + nx * 0.04), 1.98, fz + nz * 0.04, fl * 0.42, 0.06, 0.02, 0, s * fry, s * 0.3);
    t.add('neon', RED, plane, s * (fx + nx * 0.1), 1.98, fz + nz * 0.1, 1.5, 1, 0.9, Math.PI / 2, 0, 0);
    t.add('toon', STEEL, sh.box, s * (fx + nx * 0.02), 1.0, fz + nz * 0.02, fl * 0.9, 0.5, 0.03, 0, s * fry, 0); // Ramm-Platte
    t.add('glow', 0xff6b6b, sh.box, s * 0.62, 1.05, -half - 0.01, 0.3, 0.1, 0.03); // Rücklicht
    // Fledermaus-Finnen an den Dachkanten (außerhalb der Lauffläche), nach hinten gezogen
    for (const z of [NOSE_Z - 0.5, -half + 1.2]) t.add('toon', DEEP, sh.cone, s * 0.93, CFG.ROOF_H + 0.22, z, 0.1, 0.7, 0.34, -0.5, 0, -s * 0.18, true);
  }
  t.add('toon', STEEL, sh.box, 0, 1.25, half + 0.01, 2 * TIP - 0.06, 1.7, 0.04); // Ramm-Klinge an der Bugspitze
  t.add('glow', RED, sh.box, 0, 1.25, half + 0.035, 0.06, 1.5, 0.02);
  t.add('toon', PLATE, sh.box, 0, 2.0, -half - 0.005, 1.5, 0.78, 0.02); // Heckklappe
  // Dach (Lauffläche): dunkle Platten mit blauen Leuchtkanten = sicherer Weg
  for (let i = 0; i < 6; i++) {
    t.add('toon', 0x1c2740, sh.box, 0, CFG.ROOF_H + 0.005, -4.6 + i * 1.84, i === 5 ? 0.86 : 1.36, 0.03, 1.62);
  }
  for (const s of [-1, 1]) t.add('glow', HB, sh.box, s * 0.72, CFG.ROOF_H + 0.012, SIDE_Z, 0.06, 0.03, SIDE_LEN - 0.4);
  // Roter Hover-Antrieb: Düsen + Schein auf dem Asphalt
  for (const z of [-3.8, 0, 3.8]) t.add('glow', RED, sh.cyl, 0, hover - 0.06, z, 0.62, 0.08, 0.62);
  t.add('glow', 0xffc2c7, sh.box, 0, hover - 0.02, 0, TV.w * 0.5, 0.05, TV.d - 2.8);
  t.add('neon', RED, plane, 0, 0.04, 0, TV.w * 2.3, 1, TV.d + 2.4);

  // Nur entgegenkommend: rote Warnstreifen, Front-Chevrons, glühende Augen, Lichtkegel am Boden (Front = +z)
  const o = new PartBuilder();
  for (const s of [-1, 1]) o.add('glow', C.warnRed, sh.box, s * (TV.w / 2 + 0.03), 2.5, 0, 0.02, 0.1, TV.d - 1.4);
  for (let i = 0; i < 3; i++) {
    const y = 0.75 + i * 0.22;
    for (const s of [-1, 1]) o.add('glow', 0xfde047, sh.box, s * 0.14, y - 0.1, half + 0.05, 0.32, 0.07, 0.02, 0, 0, s * 0.55);
  }
  for (const s of [-1, 1]) o.add('glow', 0xffffff, sh.box, s * (fx + nx * 0.05), 1.98, fz + nz * 0.05, fl * 0.5, 0.1, 0.02, 0, s * fry, s * 0.3);
  o.add('glass', 0xff5a5a, plane, 0, 0.05, half + 3.4, TV.w * 0.9, 1, 6.4);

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
  strip.dispose();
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
    armor: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, map: armorTexture() }), { rim: RIM.villain, rimStrength: 0.42, rimEdge: 0.7, soft: true, spec: 0xb8d4ff, specStrength: 0.55, gloss: 34, shade: 0xb0a8d8 }),
    // Kanten-Highlights: leicht selbstleuchtend, damit die Segmente auch im Schatten lesbar bleiben
    edge: applyComic(new THREE.MeshToonMaterial({ color: C.villainEdge, emissive: C.villainEdge, emissiveIntensity: 0.45 }), { rim: RIM.villainHot, rimStrength: 0.55, soft: true, spec: 0xdde8ff, specStrength: 0.7, gloss: 50 }),
    eyes: new THREE.MeshBasicMaterial({ color: C.villainEyes, fog: false }),
    cloak: applyComic(new THREE.MeshToonMaterial({ color: C.villainCloak, side: THREE.DoubleSide }), { rim: RIM.villain, rimStrength: 0.3, rimEdge: 0.7, soft: true, spec: 0x8fa8d8, specStrength: 0.22, gloss: 14 }),
    smoke: new THREE.MeshBasicMaterial({ color: 0x0e0c12, transparent: true, opacity: 0.36, depthWrite: false }),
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

  const org = organic();
  const _o = new THREE.Vector3();
  const _r = new THREE.Euler();
  /** Panzerplatte + Kanten-Highlight an der Unterkante (gleiche Drehung). */
  const plate = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, rz = 0): void => {
    b.add(sh.box, A, x, y, z, w, h, d, rx, 0, rz);
    _o.set(0, -h / 2, -0.004).applyEuler(_r.set(rx, 0, rz));
    b.add(sh.box, E, x + _o.x, y + _o.y, z + _o.z, w + 0.025, 0.028, d + 0.025, rx, 0, rz, false);
  };
  const spike = (mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, rx: number, rz: number, outline = true): void => {
    b.add(sh.cone, mat, x, y, z, r, h, r, rx, 0, rz, outline);
  };

  // Hüfte (Pivot): schmales Becken, Gürtel mit rotem Kern, schräge Hüftplatten
  const HIP_Y = 1.0;
  const hips = group(root, 0, HIP_Y, 0);
  b.add(org.vt, A, 0, 0, 0, 0.215, 0.24, 0.16);
  b.add(sh.cyl, E, 0, 0.11, 0, 0.215, 0.045, 0.165, 0, 0, 0, false); // Gürtel
  b.add(sh.octa, R, 0, 0.11, -0.168, 0.045, 0.045, 0.02, 0, 0, 0, false); // Gürtelkern
  for (const sx of [-1, 1]) {
    plate(sx * 0.2, -0.06, 0, 0.05, 0.24, 0.22, 0, sx * 0.22); // Hüftplatten
    plate(sx * 0.1, -0.1, -0.13, 0.15, 0.17, 0.035, 0.22, 0); // Schurz
  }
  b.build(hips);

  // Oberkörper: schmale Taille -> breiter Brustkorb (V-Taper), mehrschichtige Platten
  const torso = group(hips, 0, 0.05, 0);
  b.add(org.vt, A, 0, 0.24, 0, 0.205, 0.28, 0.15); // Bauch
  for (let i = 0; i < 2; i++) b.add(sh.cyl, E, 0, 0.17 + i * 0.1, 0, 0.165 + i * 0.03, 0.018, 0.128 + i * 0.012, 0, 0, 0, false); // Bauch-Fugen
  b.add(org.vt, A, 0, 0.56, 0, 0.38, 0.42, 0.225); // Brustkorb
  for (const sx of [-1, 1]) {
    // Brustplatten: Kanten-Akzent darunter, Platte darüber
    b.add(sh.octa, E, sx * 0.135, 0.6, -0.185, 0.185, 0.15, 0.05, 0, 0, sx * 0.22, false);
    b.add(sh.octa, A, sx * 0.135, 0.615, -0.2, 0.165, 0.13, 0.05, 0, 0, sx * 0.22);
    // abgeschrägte Schulterpartie (Trapez) -> breite Schultern
    limb(b, org.taper, A, sx * 0.1, 0.79, 0.02, sx * 0.42, 0.7, 0.01, 0.1);
    // Schulterpanzer in drei Lagen + nach hinten gezogene Finne
    b.add(sh.sphere, E, sx * 0.47, 0.7, 0, 0.225, 0.06, 0.245, 0, 0, -sx * 0.35, false);
    b.add(sh.sphere, A, sx * 0.47, 0.735, 0, 0.21, 0.15, 0.23, 0, 0, -sx * 0.35);
    b.add(sh.sphere, E, sx * 0.575, 0.615, 0, 0.16, 0.045, 0.2, 0, 0, -sx * 0.75, false);
    b.add(sh.sphere, A, sx * 0.57, 0.64, 0, 0.15, 0.1, 0.185, 0, 0, -sx * 0.75);
  }
  for (const sx of [-1, 1]) {
    // Bauchpanzer in drei Segmenten, Leucht-Schlitze auf den Schultern, Nieten, Kabel am Hals
    for (let i = 0; i < 3; i++) plate(sx * 0.052, 0.15 + i * 0.085, -0.122 - i * 0.012, 0.085, 0.062, 0.03, 0.06);
    for (let i = -1; i <= 1; i++) b.add(sh.box, R, sx * 0.521, 0.878, i * 0.075, 0.1, 0.022, 0.022, 0, 0, -sx * 0.35, false);
    for (let i = -1; i <= 1; i += 2) b.add(sh.sphere, E, sx * 0.4, 0.8, i * 0.15, 0.022, 0.022, 0.022, 0, 0, 0, false);
    limb(b, org.cap, E, sx * 0.07, 0.86, -0.07, sx * 0.21, 0.76, -0.16, 0.014, false);
    limb(b, org.cap, E, sx * 0.07, 0.86, 0.06, sx * 0.24, 0.78, 0.1, 0.014, false);
    b.add(sh.box, R, sx * 0.135, 0.74, -0.215, 0.09, 0.014, 0.012, 0, 0, sx * 0.22, false); // Brust-Schlitz
  }
  b.add(sh.octa, E, 0, 0.5, -0.198, 0.075, 0.115, 0.03, 0, 0, 0, false); // Fassung des Kerns
  b.add(sh.octa, R, 0, 0.5, -0.205, 0.05, 0.085, 0.03, 0, 0, 0, false); // roter Brust-Kern
  b.add(sh.cyl, E, 0, 0.78, 0, 0.16, 0.06, 0.14, 0, 0, 0, false); // Kragen
  const coreGlow = new THREE.Sprite(sh.glowMat);
  coreGlow.position.set(0, 0.5, -0.25);
  coreGlow.scale.set(0.26, 0.3, 1);
  torso.add(coreGlow);
  b.build(torso);

  // Kopf: windschnittiger, kantiger Helm mit nach hinten gezogenen Finnen, geschlitzte rote Augen
  const head = group(torso, 0, 0.93, -0.04);
  b.add(sh.cyl, A, 0, -0.12, 0.02, 0.075, 0.1, 0.075, 0, 0, 0, false); // Hals
  b.add(org.ico, A, 0, 0.03, 0.015, 0.165, 0.185, 0.215); // Helm
  b.add(org.pyr, A, 0, -0.045, -0.12, 0.14, 0.22, 0.12, -Math.PI / 2 - 0.3, Math.PI / 4, 0); // Maske, keilförmig nach vorn
  for (const sx of [-1, 1]) {
    b.add(sh.box, E, sx * 0.068, 0.052, -0.168, 0.15, 0.036, 0.05, 0, 0, sx * 0.42, false); // Brauen-V
    b.add(sh.box, R, sx * 0.07, 0.014, -0.182, 0.1, 0.022, 0.02, 0, 0, sx * 0.36, false); // Augenschlitze
    // spitze Ohren/Finnen, nach hinten gezogen (Kante vorn in Stahlgrau)
    spike(A, sx * 0.125, 0.25, 0.04, 0.062, 0.44, 0.3, -sx * 0.2); // hohe Fledermaus-Ohren (Vorlage)
    spike(E, sx * 0.122, 0.21, 0.012, 0.034, 0.3, 0.3, -sx * 0.2, false);
  }
  spike(E, 0, -0.17, -0.12, 0.045, 0.1, Math.PI, 0, false); // Kinnspitze
  b.add(sh.box, E, 0, 0.2, 0.05, 0.024, 0.05, 0.28, -0.22, 0, 0, false); // Helmgrat
  b.add(sh.octa, R, 0, 0.115, -0.185, 0.02, 0.036, 0.016, 0, 0, 0, false); // Stirn-Kristall
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) b.add(sh.box, E, sx * (0.112 - i * 0.012), -0.05 - i * 0.03, -0.1 + i * 0.008, 0.05, 0.012, 0.05, 0, 0, sx * 0.4, false); // Wangen-Lamellen
  }
  // Additiver Glow-Halo vor den Augen (ein Sprite, vom Helm verdeckt wenn man von hinten schaut)
  const eyeGlow = new THREE.Sprite(sh.glowMat);
  eyeGlow.position.set(0, 0.014, -0.21);
  eyeGlow.scale.set(0.46, 0.18, 1);
  head.add(eyeGlow);
  b.build(head);

  // Arme: verjüngter Oberarm, Unterarm mit ausgestellter, schräger Stulpe, Klauenhand
  const arms: THREE.Group[] = [];
  const fores: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = group(torso, sx * 0.46, 0.64, 0);
    limb(b, org.taper, A, 0, 0.02, 0, 0, -0.33, 0, 0.1);
    b.add(sh.sphere, E, 0, -0.34, 0, 0.074, 0.074, 0.074, 0, 0, 0, false); // Ellbogen
    b.add(sh.box, A, sx * 0.082, -0.15, 0, 0.034, 0.2, 0.1, 0, 0, -sx * 0.1); // Oberarm-Platte
    b.add(sh.box, R, sx * 0.101, -0.15, 0, 0.008, 0.13, 0.022, 0, 0, -sx * 0.1, false); // Leuchtstreifen
    b.build(arm);
    const fore = group(arm, 0, -0.34, 0);
    limb(b, org.taper, A, 0, -0.3, 0, 0, -0.02, 0, 0.088); // zum Handgelenk hin kräftiger
    b.add(org.vt, E, 0, -0.095, 0.012, 0.128, 0.03, 0.128, 0.28, 0, 0, false); // Stulpen-Kante
    b.add(org.vt, A, 0, -0.16, 0.0, 0.118, 0.15, 0.118, 0.28, 0, 0); // ausgestellte Stulpe
    spike(E, sx * 0.1, -0.14, 0.03, 0.028, 0.17, 0.4, -sx * 1.2, false); // Klinge
    b.add(org.ico, A, 0, -0.37, 0, 0.085, 0.08, 0.09); // Faust
    for (let k = -1; k <= 1; k++) b.add(sh.sphere, E, k * 0.042, -0.395, -0.072, 0.02, 0.02, 0.02, 0, 0, 0, false); // Knöchel
    b.add(sh.box, R, 0, -0.2, -0.108, 0.03, 0.075, 0.01, 0.28, 0, 0, false); // Leuchtstreifen an der Stulpe
    for (let k = -1; k <= 1; k++) spike(E, k * 0.045, -0.47, -0.035, 0.022, 0.16, Math.PI + 0.35, k * 0.2, false); // Klauen
    b.build(fore);
    arms.push(arm);
    fores.push(fore);
  }

  // Beine: kräftiger Oberschenkel, Knieschutz, schlanker Unterschenkel, schräge Stiefel-Stulpe
  const legs: THREE.Group[] = [];
  const shins: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = group(hips, sx * 0.14, -0.05, 0);
    limb(b, org.taper, A, 0, 0.02, 0, 0, -0.45, 0, 0.125);
    b.add(sh.box, E, sx * 0.1, -0.2, 0, 0.02, 0.3, 0.1, 0, 0, sx * 0.08, false); // Seitenkante
    plate(0, -0.2, -0.1, 0.13, 0.22, 0.04, 0.09); // Schenkelplatte
    b.add(sh.box, R, 0, -0.2, -0.124, 0.016, 0.12, 0.008, 0.09, 0, 0, false);
    b.build(leg);
    const shin = group(leg, 0, -0.45, 0);
    b.add(sh.octa, E, 0, 0, -0.085, 0.085, 0.095, 0.05, 0, 0, 0, false); // Kniescheibe
    limb(b, org.taper, A, 0, 0.0, 0, 0, -0.42, 0, 0.098);
    b.add(org.vt, E, 0, -0.145, 0.006, 0.135, 0.03, 0.135, -0.22, 0, 0, false);
    b.add(org.vt, A, 0, -0.22, 0, 0.125, 0.17, 0.125, -0.22, 0, 0); // Stiefel-Stulpe
    b.add(sh.sphere, A, 0, -0.455, -0.075, 0.098, 0.072, 0.195); // Stiefel
    b.add(sh.box, E, 0, -0.508, -0.07, 0.18, 0.03, 0.35, 0, 0, 0, false); // Sohle
    spike(E, 0, -0.44, -0.27, 0.04, 0.13, -Math.PI / 2, 0, false);
    for (const tx of [-1, 1]) spike(E, tx * 0.052, -0.455, -0.24, 0.028, 0.09, -Math.PI / 2, 0, false); // Zehenklauen
    b.add(sh.box, R, 0, -0.225, -0.118, 0.03, 0.09, 0.008, -0.22, 0, 0, false); // Leuchtstreifen am Stiefel
    b.build(shin);
    legs.push(leg);
    shins.push(shin);
  }

  // Umhang: große Stoffbahn von den Schultern nach unten, zerrissener/geschwungener Saum (Vertex-Welle)
  const cloak = new Cloth(
    [-1, -0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78, 1],
    11,
    1.7,
    (v) => 0.4 + 0.62 * v - 0.05 * Math.sin(v * Math.PI), // weit ausgestellt: von vorn hinter dem Körper sichtbar
    [1.12, 0.84, 1.02, 0.78, 0.98, 0.74, 1.03, 0.82, 1.12],
    cs.cloak,
    null,
    0.022,
  );
  cloak.group.position.set(0, 0.76, 0.17);
  cloak.group.rotation.x = Math.PI / 2; // Bahn hängt nach -y, negative Winkel wehen nach hinten (+z)
  torso.add(cloak.group);

  // Gepoolte Rauch-Aura (dunkel, halbtransparent), lokal am Root -> verschwindet mit ihm
  const smoke = new ParticlePool(sh.curl, cs.smoke, 40, true);
  root.add(smoke.mesh);
  const eyeBase = new THREE.Color(CFG.COLORS.villainEyes);

  // ---- Animation (nur Instanz-Scratch) ----
  let phase = 0;
  let t = 0;
  let smokeT = 0;
  let cloakB = -0.3;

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
      wind = 0.95; // Umhang weht auch im Stand dramatisch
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

    // Umhang: Stoffbahn weht nach hinten, Wanderwelle + Querfalten
    cloakB = damp(cloakB, -0.22 - 0.2 * wind + (caught ? 0.15 : lurk ? 0.2 : 0), 1 - Math.exp(-8 * dt));
    cloak.update(t, cloakB, -0.25 - 0.12 * wind, 0.1 + 0.07 * wind, 6 + 2.5 * wind, 0, 0.03 * wind, 0.025 + 0.012 * wind);

    // Augen pulsieren beim Lauern/Fangen
    const glow = caught || lurk ? 0.75 + 0.25 * Math.sin(t * 5) : 1;
    R.color.copy(eyeBase).multiplyScalar(glow);

    // Rauch: an Füßen und Umhang, treibt nach hinten/oben (lokale Koordinaten)
    smokeT -= dt;
    if (smokeT <= 0) {
      smokeT = caught ? 0.03 : lurk ? 0.07 : 0.05;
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
    // Comic-Look: dunkle Außenkontur, heller Innenring, Glanzlichter auf beiden Seiten
    const edge = new THREE.TorusGeometry(0.338, 0.02, 5, 24);
    const parts = [tinted(disc, C.gold), tinted(rim, 0xffe08a), tinted(edge, 0x6b3a00), tinted(front, C.laneOrange), tinted(back, C.laneOrange)];
    for (const sz of [-1, 1]) {
      const ring = new THREE.RingGeometry(0.215, 0.24, 20);
      if (sz < 0) ring.rotateY(Math.PI);
      ring.translate(0, 0, sz * 0.037);
      parts.push(tinted(ring, 0xfff0b3));
      const gl = new THREE.CircleGeometry(0.05, 8);
      gl.scale(1, 1.7, 1);
      gl.rotateZ(sz * 0.6);
      if (sz < 0) gl.rotateY(Math.PI);
      gl.translate(-0.15, 0.14, sz * 0.039);
      parts.push(tinted(gl, 0xffffff));
    }
    const g = mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q)));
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
    b.add('toon', 0xffd166, sh.cyl, 0, 0.2, 0, 0.175, 0.04, 0.175); // Gold-Ring
    for (const a of [0.9, 4.0]) b.add('glow', 0xffffff, sh.sphere, Math.sin(a) * 0.15, 0.1, Math.cos(a) * 0.15, 0.03, 0.12, 0.03); // Glanzstreifen
  } else if (kind === 'magnet') {
    // Hufeisen: Bogen oben, zwei Schenkel, silberne Pole
    const arc = new THREE.TorusGeometry(0.24, 0.1, 8, 18, Math.PI);
    b.add('toon', col, arc, 0, 0.08, 0, 1, 1, 1, 0, 0, 0, true);
    for (const sx of [-1, 1]) {
      b.add('toon', col, sh.cyl, sx * 0.24, -0.08, 0, 0.1, 0.32, 0.1, 0, 0, 0, true);
      b.add('toon', 0xe5e7eb, sh.cyl, sx * 0.24, -0.3, 0, 0.105, 0.14, 0.105, 0, 0, 0, true);
    }
    b.add('glow', 0xfff3a0, sh.bolt, 0, 0.1, 0.11, 1.6, 1.6, 1);
    b.add('glow', 0xfff3a0, sh.bolt, 0, 0.1, -0.11, 1.6, 1.6, 1, 0, Math.PI, 0);
    for (const sx of [-1, 1]) {
      b.add('glow', 0xffffff, sh.sphere, sx * 0.2, 0.2, 0.09, 0.035, 0.09, 0.02, 0, 0, -sx * 0.5); // Glanz
      // Funken zwischen den Polen
      b.add('glow', 0x7fe3ff, sh.bolt, sx * 0.1, -0.36, 0, 1.0, 0.7, 1, 0, 0, sx * 1.2);
    }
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
    for (const sz of [-1, 1]) b.add('glow', 0xcffafe, sh.box, 0, 0.3, sz * 0.062, 0.52, 0.035, 0.01); // helle Oberkante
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

  // Comic-Auftritt (dreht nicht mit): Zacken-Stern, weicher Lichthof und Lichtsäule in Typ-Farbe
  const add = (geo: THREE.BufferGeometry, opacity: number, map: THREE.Texture | null, z: number): THREE.Mesh => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, map, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.z = z;
    m.renderOrder = 1;
    root.add(m);
    return m;
  };
  const star = new THREE.Shape();
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU;
    const r = k % 2 ? 0.5 : 0.78 + (k % 4 ? 0 : 0.1);
    if (k === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  add(new THREE.ShapeGeometry(star), 0.22, null, -0.28);
  add(new THREE.PlaneGeometry(1.9, 1.9), 0.75, glowTexture(), -0.25);
  const beam = add(new THREE.PlaneGeometry(1.0, 5), 0.55, glowTexture(), -0.3);
  beam.position.y = 1.6;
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
