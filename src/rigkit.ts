// Gemeinsame Bausteine der Figuren-Rigs (Bali, Bösewicht): Grundgeometrien, Charakter-Builder,
// Partikel-Pool, organische Formen, Stoffbahn, Feder-Konstanten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG } from './config';
import { applyCurve, pushBack } from './visuals/comicMaterial';
import { glowTexture, shadowTexture } from './visuals/textures';

// ---- Geteilte Geometrien (lazy, einmalig) ----
export interface Shared {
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

export function shared(): Shared {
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


export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const damp = (cur: number, target: number, k: number): number => cur + (target - cur) * k;

export function group(parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// ---- Charakter-Builder: pro Knochen eine Geometrie je Material + eine Outline-Hülle ----
// Nur beim Bau benutzt (Allocations erlaubt); im update() wird nichts erzeugt.
export const _bm = new THREE.Matrix4();
export const _bq = new THREE.Quaternion();
export const _be = new THREE.Euler();
export const _bp = new THREE.Vector3();
export const _bs = new THREE.Vector3();
export const _bc = new THREE.Color();
export const halfCache = new Map<THREE.BufferGeometry, THREE.Vector3>();

/** Kamera-Abstand (m), ab dem die sparsame Detailstufe gezeichnet wird: Menü/Shop liegen darunter, der Lauf darüber. */
export const LOD_DIST = 4;

/** Halbe Ausdehnung einer Einheits-Geometrie -> Outline-Dicke unabhängig von der Skalierung. */
export function halfOf(geo: THREE.BufferGeometry): THREE.Vector3 {
  let h = halfCache.get(geo);
  if (!h) {
    geo.computeBoundingBox();
    const b = geo.boundingBox as THREE.Box3;
    h = new THREE.Vector3().subVectors(b.max, b.min).multiplyScalar(0.5);
    halfCache.set(geo, h);
  }
  return h;
}

export interface Xf {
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
export const xf: Xf = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 };

/** Box-Projektion je Dreieck (nicht-indizierte Geometrie): UV aus den zwei Achsen quer zur Flächen-Normale. */
export function boxUv(g: THREE.BufferGeometry, scale: number): void {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i + 2 < p.count; i += 3) {
    const ux = p.getX(i + 1) - p.getX(i);
    const uy = p.getY(i + 1) - p.getY(i);
    const uz = p.getZ(i + 1) - p.getZ(i);
    const vx = p.getX(i + 2) - p.getX(i);
    const vy = p.getY(i + 2) - p.getY(i);
    const vz = p.getZ(i + 2) - p.getZ(i);
    const nx = Math.abs(uy * vz - uz * vy);
    const ny = Math.abs(uz * vx - ux * vz);
    const nz = Math.abs(ux * vy - uy * vx);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k);
      const y = p.getY(i + k);
      const z = p.getZ(i + k);
      uv[(i + k) * 2] = (nx >= ny && nx >= nz ? z : x) * scale;
      uv[(i + k) * 2 + 1] = (ny >= nx && ny >= nz ? z : y) * scale;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export class CharBuilder {
  private readonly lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly lods = new Map<THREE.Material, [THREE.BufferGeometry[], THREE.BufferGeometry[]]>();
  private readonly hull: THREE.BufferGeometry[] = [];
  private readonly softHull: THREE.BufferGeometry[] = [];
  /** true: Outline der folgenden Teile geht in die gemeinsame, in der Tiefe versetzte Außenhülle. */
  soft = false;
  /** > 0: getönte Teile (Fell) bekommen Box-UVs in dieser Dichte (Kacheln je m) -> Lockengröße überall gleich. */
  furUv = 0;
  /** Fellvolumen (Attribut `h`): Täler zwischen den Locken in `furDeep`, nach oben zeigende Kuppen in `furLight`. */
  readonly furDeep = new THREE.Color(0x784b31);
  readonly furLight = new THREE.Color(0xe7b77a);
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
    if (grow > 0) _bs.set(xf.sx + grow / h.x, xf.sy + grow / h.y, xf.sz + grow / h.z);
    else _bs.set(xf.sx, xf.sy, xf.sz); // ohne Kontur-Zugabe: flache Geometrien (Halbmaß 0) nicht durch 0 teilen
    g.applyMatrix4(_bm.compose(_bp, _bq, _bs));
    return g;
  }

  /** Geometrie an die aktuelle Stelle (xf) setzen und einfärben. */
  private tinted(geo: THREE.BufferGeometry, tint: number): THREE.BufferGeometry {
    const g = this.place(geo, 0);
    if (tint >= 0) {
      if (this.furUv > 0) boxUv(g, this.furUv);
      _bc.set(tint);
      const n = g.getAttribute('position').count;
      const arr = new Float32Array(n * 3);
      const hA = g.getAttribute('h');
      const nA = g.getAttribute('normal');
      for (let i = 0; i < n; i++) {
        let r = _bc.r;
        let gg = _bc.g;
        let bl = _bc.b;
        if (hA) {
          const h = hA.getX(i);
          const a = 1 - clamp((h - 0.08) / 0.5, 0, 1);
          const d = a * 0.9; // Tal: warme Tiefe
          const l = clamp((h - 0.6) / 0.4, 0, 1) * clamp(nA.getY(i) * 1.3 + 0.15, 0, 1) * 0.55; // Kuppe oben: Licht
          r += (this.furDeep.r - r) * d;
          gg += (this.furDeep.g - gg) * d;
          bl += (this.furDeep.b - bl) * d;
          r += (this.furLight.r - r) * l;
          gg += (this.furLight.g - gg) * l;
          bl += (this.furLight.b - bl) * l;
        }
        arr[i * 3] = r;
        arr[i * 3 + 1] = gg;
        arr[i * 3 + 2] = bl;
      }
      if (hA) g.deleteAttribute('h');
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    return g;
  }

  /**
   * Teil in zwei Detailstufen (ohne Kontur): `fine` aus der Nähe, `lite` ab LOD_DIST Kamera-Abstand.
   * Beide Stufen liegen an derselben Stelle und haben dieselbe Farbe -> der Wechsel fällt aus der Ferne nicht auf.
   */
  addLod(fine: THREE.BufferGeometry, lite: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx: number, ry: number, rz: number, tint: number): this {
    xf.x = x;
    xf.y = y;
    xf.z = z;
    xf.sx = sx;
    xf.sy = sy;
    xf.sz = sz;
    xf.rx = rx;
    xf.ry = ry;
    xf.rz = rz;
    let pair = this.lods.get(mat);
    if (!pair) {
      pair = [[], []];
      this.lods.set(mat, pair);
    }
    pair[0].push(this.tinted(fine, tint));
    pair[1].push(this.tinted(lite, tint));
    return this;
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
    const g = this.tinted(geo, tint);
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
    this.lods.forEach((pair, mat) => {
      const lod = new THREE.LOD();
      for (let k = 0; k < 2; k++) {
        const geo = mergeGeometries(pair[k]);
        if (!geo) throw new Error('rigs: Charakter-Merge fehlgeschlagen');
        for (const g of pair[k]) g.dispose();
        lod.addLevel(new THREE.Mesh(geo, mat), k * LOD_DIST);
      }
      parent.add(lod);
    });
    this.lods.clear();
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
export const _pm = new THREE.Matrix4();
export const _pc = new THREE.Color();

export class ParticlePool {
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
export interface Organic {
  cap: THREE.BufferGeometry; // Kapsel, Radius 0.5, Gesamthöhe 2
  taper: THREE.BufferGeometry; // Kapsel, oben voll, unten auf 60 % verjüngt
  vt: THREE.BufferGeometry; // 8-eckiger V-Kegelstumpf (oben 1, unten 0.58)
  ico: THREE.BufferGeometry; // kantiger Helm-Grundkörper
  pyr: THREE.BufferGeometry; // 4-seitige Pyramide
  ear: THREE.BufferGeometry; // Tropfen-/Paddelohr, hängt von y = 0 nach unten
  arcs: THREE.BufferGeometry[]; // gezackte Blitz-Bänder mit Nebenast, breit (Schein), Länge 1 entlang z
  arcCores: THREE.BufferGeometry[]; // dieselben Blitze als schmaler, weißer Kern
  outlineSoft: THREE.MeshBasicMaterial; // gemeinsame Außenhülle für Locken (in der Tiefe versetzt)
  outlineCloth: THREE.MeshBasicMaterial;
}
let ORG: Organic | null = null;

export function organic(): Organic {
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
  const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
  const ear = new THREE.LatheGeometry(
    [V(0, -0.34), V(0.05, -0.33), V(0.085, -0.28), V(0.092, -0.21), V(0.07, -0.12), V(0.045, -0.05), V(0.03, 0), V(0, 0.01)],
    18,
  );
  // Gezackte Energie-Blitze als flaches Band mit einem Nebenast; je Variante breit (Schein) und schmal (Kern)
  const arcGeo = (v: number, wMul: number): THREE.BufferGeometry => {
    const pos: number[] = [];
    const ribbon = (pts: number[], w: number): void => {
      const n = pts.length / 3;
      for (let i = 0; i < n - 1; i++) {
        const w0 = (w * Math.sin((i / (n - 1)) * Math.PI) + 0.004) * wMul;
        const w1 = (w * Math.sin(((i + 1) / (n - 1)) * Math.PI) + 0.004) * wMul;
        const [x0, y0, z0] = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]];
        const [x1, y1, z1] = [pts[i * 3 + 3], pts[i * 3 + 4], pts[i * 3 + 5]];
        pos.push(x0 - w0, y0, z0, x0 + w0, y0, z0, x1 - w1, y1, z1, x0 + w0, y0, z0, x1 + w1, y1, z1, x1 - w1, y1, z1);
      }
    };
    const n = 9;
    const pts: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const end = i === 0 || i === n - 1 ? 0 : 1;
      pts.push((i % 2 ? 1 : -1) * (0.04 + 0.1 * hash(i, v, 1)) * end, (hash(i, v, 2) - 0.5) * 0.14 * end, u);
    }
    ribbon(pts, 0.026);
    // Nebenast: zweigt in der Mitte seitlich ab und läuft dünn aus
    const k = 3 + (v % 3);
    const sd = v % 2 ? 1 : -1;
    const [bx, by, bz] = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
    ribbon([bx, by, bz, bx + sd * 0.1, by + 0.05, bz + 0.1, bx + sd * 0.13, by - 0.03, bz + 0.2, bx + sd * 0.24, by + 0.04, bz + 0.3], 0.014);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  };
  const arcs = [0, 1, 2, 3, 4].map((v) => arcGeo(v, 1.9));
  const arcCores = [0, 1, 2, 3, 4].map((v) => arcGeo(v, 0.6));

  ORG = {
    cap,
    taper,
    vt: new THREE.CylinderGeometry(1, 0.58, 1, 8).rotateY(Math.PI / 8),
    ico: new THREE.IcosahedronGeometry(1, 0),
    pyr: new THREE.ConeGeometry(1, 1, 4),
    ear,
    arcs,
    arcCores,
    outlineSoft: pushBack(new THREE.MeshBasicMaterial({ color: 0x3a1c0c, side: THREE.BackSide }), 0.085),
    outlineCloth: pushBack(new THREE.MeshBasicMaterial({ color: CFG.COLORS.nose, side: THREE.DoubleSide }), 0.03),
  };
  return ORG;
}

export const _lq = new THREE.Quaternion();
export const _le = new THREE.Euler();
export const _lv = new THREE.Vector3();
export const _UP = new THREE.Vector3(0, 1, 0);

/** Gliedmaße von a (dickes Ende bei `taper`) nach b, Radius r. */
export function limb(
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
export class Cloth {
  readonly group = new THREE.Group();
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly hpos: Float32Array;
  private readonly pa: THREE.BufferAttribute;
  private readonly na: THREE.BufferAttribute;
  private readonly ha: THREE.BufferAttribute;
  private readonly nx: number;
  /** Zahl der Querfalten (Winkel über die halbe Breite) */
  folds = 2.6;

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
    let na = base;
    for (let i = 0; i <= nz; i++) {
      const v = i / nz;
      if (i > 0) {
        const ang = base + chain * v + Math.sin(t * freq - i * 0.75) * amp * (0.25 + 0.75 * v);
        na = ang;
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
        // Querfalten: quer zur Stoffbahn ausgelenkt (liegt sie flach, ist das wie bisher die Höhe)
        const rip = Math.sin(u * this.folds + t * freq * 1.3 - i * 0.9) * ripple * v;
        const y = cy * f + Math.cos(na) * rip;
        const z = cz * f + Math.sin(na) * rip;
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

export const _white = new THREE.Color(0xffffff);

// ---- Feder-Dämpfer auf Winkeln (Ohren, Schwanz, Cape) ----
export const SPRING_K = 90;
export const SPRING_D = 9;
