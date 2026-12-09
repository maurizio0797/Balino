// VisualRig + AssetFactory, prozedurale Modelle (SPEC §11, SPEC_V2 §5), Toon-Gradient + Horizont-Krümmung (Task 8).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG, type RigState } from './config';
import type { SuitId } from './save';
import { SUITS } from './economy';
import type { PowerId } from './powerups';
import { CURVE, RIM, applyComic, applyCurve, comicGradient, pushBack } from './visuals/comicMaterial';
import { armorTexture, irisTexture, noseTexture, streakTexture, furBumpTexture, furTexture, shortFurBumpTexture, shortFurTexture, glowTexture, shadowTexture, suitTexture } from './visuals/textures';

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
  /** `zone` 0..2: Variante je Stadtabschnitt (gleiche Maße und Hitbox) */
  barrier(zone?: number): THREE.Object3D;
  gate(zone?: number): THREE.Object3D;
  train(): THREE.Object3D;
  /** Späte Hindernisse (Graf Finster): Sperrgitter und Störfeld */
  pylon(): THREE.Object3D;
  field(): THREE.Object3D;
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

/** Kamera-Abstand (m), ab dem die sparsame Detailstufe gezeichnet wird: Menü/Shop liegen darunter, der Lauf darüber. */
const LOD_DIST = 4;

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

/** Box-Projektion je Dreieck (nicht-indizierte Geometrie): UV aus den zwei Achsen quer zur Flächen-Normale. */
function boxUv(g: THREE.BufferGeometry, scale: number): void {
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

class CharBuilder {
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
  ear: THREE.BufferGeometry; // Tropfen-/Paddelohr, hängt von y = 0 nach unten
  arcs: THREE.BufferGeometry[]; // gezackte Blitz-Bänder mit Nebenast, breit (Schein), Länge 1 entlang z
  arcCores: THREE.BufferGeometry[]; // dieselben Blitze als schmaler, weißer Kern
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

const _white = new THREE.Color(0xffffff);

// ---- Feder-Dämpfer auf Winkeln (Ohren, Schwanz, Cape) ----
const SPRING_K = 90;
const SPRING_D = 9;

// ---- Anzug-Optik (Haupt/Akzent aus economy.SUITS, Rest hier) ----
// capeGlow = Leuchtfarbe des Cape-Emblems, glow = Leuchtkraft der Akzente (Gürtel, Manschetten, Sohlen)
const SUIT_LOOK: Record<SuitId, { cape: number; trail: number; emblem: number; capeGlow: number; glow: number }> = {
  classic: { cape: 0xa5181f, trail: 0xffd76a, emblem: 0xffe287, capeGlow: 0xffe287, glow: 0.05 },
  solar: { cape: 0x0a6b4a, trail: 0xa3e635, emblem: 0xfde047, capeGlow: 0xd9f99d, glow: 0.3 },
  shadow: { cape: 0x0c2a3a, trail: 0x22d3ee, emblem: 0x22e6ff, capeGlow: 0x22e6ff, glow: 0.75 },
  nova: { cape: 0xd9480f, trail: 0xffa31a, emblem: 0xf59e0b, capeGlow: 0xfff1c2, glow: 0.35 },
  aqua: { cape: 0x0b6f7a, trail: 0x67e8f9, emblem: 0xfde68a, capeGlow: 0xa5f3fc, glow: 0.3 },
  royal: { cape: 0x4c1d95, trail: 0xc4b5fd, emblem: 0xfbbf24, capeGlow: 0xfde68a, glow: 0.4 },
  neon: { cape: 0x0f1224, trail: 0xf472b6, emblem: 0xf9a8d4, capeGlow: 0xf472b6, glow: 0.8 },
};

// ---- Bali: aufrecht laufender Zwergpudel in rot-goldener Rüstung (Blick nach -z, Sohlen bei y = 0) ----
// Nur Optik: Hitbox, Tempo und Steuerung liegen in player.ts und bleiben unberührt.
const B_THIGH = 0.2; // Hüfte -> Knie
const B_SHIN = 0.2; // Knie -> Knöchel
const B_ANKLE = 0.09; // Knöchel über der Sohle
const B_REACH = (B_THIGH + B_SHIN) * 0.995;
const B_HIP_X = 0.074;
const B_STAND = 0.48; // Hüfthöhe im Stand (Knie minimal gebeugt)

// Posen-Kanäle (ein Zielwert je Kanal, weich nachgeführt)
const PEL_Y = 0; // Hüfthöhe
const PEL_Z = 1; // Hüfte vor (+) / zurück
const LEAN = 2; // Oberkörper-Neigung nach vorn (+)
const HIP_TW = 3; // Becken-Drehung um die Hochachse
const CH_TW = 4; // Brustkorb-Drehung (gegen das Becken)
const HIP_RL = 5; // Becken kippt seitlich
const CH_RL = 6;
const HD_X = 7; // Kopf nicken (+ = nach unten)
const HD_Y = 8;
const HD_Z = 9;
const LF = 10; // linker Fuß: vor (+), Höhe, Fußwinkel (+ = Spitze hoch)
const LY = 11;
const LP = 12;
const RF = 13;
const RY = 14;
const RP = 15;
const SW = 16; // halbe Standbreite
const LA_S = 17; // linker Arm: Schwung vor (+), Abspreizen, Einwärtsdrehen, Ellenbogen
const LA_A = 18;
const LA_T = 19;
const LA_E = 20;
const RA_S = 21;
const RA_A = 22;
const RA_T = 23;
const RA_E = 24;
const EAR_X = 25;
const EAR_Z = 26;
const TAIL_X = 27;
const TAIL_W = 28;
const CAPE_B = 29;
const CAPE_C = 30;
const CAPE_A = 31;
const PIV_Y = 32;
const PIV_S = 33;
const PITCH = 34; // ganze Figur kippt um die Körpermitte
const POSE_N = 35;

function buildBali(): VisualRig {
  const sh = shared();
  const org = organic();
  // Fell (Art Direction): ruhiger Apricot-Grundton, helle Lichter oben, warme Tiefen, helle Schnauze
  const F_BASE = 0xc98645;
  const F_LIGHT = 0xe7b77a;
  const F_DEEP = 0x8a5632;
  const F_MUZ = 0xf1d4aa;
  const F_EAR = 0xb9763a; // Ohren einen Ton tiefer -> eigene Form neben dem Kopf
  const OW = 0.005;

  // Materialien: Anzug-Materialien werden von setSuit umgefärbt (eine Bali-Instanz)
  const rim = { rim: RIM.bali, rimStrength: 0.2, rimEdge: 0.72, soft: true };
  // Fell: matt, breite weiche Lichter, kein Glanzpunkt
  const fur = applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, map: furTexture(), bumpMap: furBumpTexture(), bumpScale: 0.06 }), {
    ...rim,
    fuzz: 0xffd9a8,
    fuzzStrength: 0.2,
    shade: 0xdcaa8c,
  });
  // kurzes Fell (Gesicht, Pfoten): feine Striche statt Locken -> Mimik bleibt lesbar
  const faceFur = applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, map: shortFurTexture(), bumpMap: shortFurBumpTexture(), bumpScale: 0.12 }), {
    ...rim,
    fuzz: 0xffe2bc,
    fuzzStrength: 0.2,
    shade: 0xdcaa8c,
  });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const arcCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); // weißglühender Kern
  const haloMat = new THREE.SpriteMaterial({ color: 0xffc93c, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  // Stoff: matt, Form über Licht und Nähte (kein Glanzpunkt)
  const suitMap = suitTexture();
  suitMap.repeat.set(3, 3);
  const main = applyComic(new THREE.MeshToonMaterial({ color: 0xb94336, map: suitMap, bumpMap: suitMap, bumpScale: 0.2 }), {
    ...rim,
    rimStrength: 0.14,
    fuzz: 0xf0a088,
    fuzzStrength: 0.16,
    shade: 0xcf9aa2,
  });
  // Leder (Gelenk-Einsätze, Gürtel): dunkler, etwas glatter (wird von setSuit mit umgefärbt)
  const dark = applyComic(new THREE.MeshToonMaterial({ color: 0x652d2b }), { ...rim, rimStrength: 0.12, spec: 0xffd8c0, specStrength: 0.2, gloss: 22 });
  // Gold: satiniert -> breiter, weicher Glanzverlauf statt Eigenleuchten
  const accent = applyComic(new THREE.MeshToonMaterial({ color: 0xd9aa52, emissive: 0xd9aa52, emissiveIntensity: 0.04 }), {
    ...rim,
    spec: 0xfff0c8,
    specStrength: 0.42,
    gloss: 20,
    shade: 0xd49a66,
  });
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xcbb99a, transparent: true, opacity: 0.2, depthWrite: false });
  const emblem = new THREE.MeshBasicMaterial({ color: 0xffd166 }); // Blitz im Brust-Emblem
  const black = new THREE.MeshPhongMaterial({ color: 0x120c0a, specular: 0x8a8078, shininess: 60 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshPhongMaterial({ color: 0xffffff, map: irisTexture(), specular: 0x6a5a4c, shininess: 70 });
  const noseMat = new THREE.MeshPhongMaterial({ color: 0x241612, bumpMap: noseTexture(), bumpScale: 0.4, specular: 0x9a9088, shininess: 40 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x40200f }); // Mund, Lidrand
  const padMat = new THREE.MeshPhongMaterial({ color: 0x4a2e28, specular: 0x6a5048, shininess: 30 }); // Pfotenballen
  const glowOpts = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false };
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, side: THREE.DoubleSide, ...glowOpts });
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xffc93c, ...glowOpts });

  // ---- Geometrien (einmalig) ----
  const hrnd = (n: number): number => {
    const h = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  /**
   * Fellvolumen: EINE zusammenhängende Form mit weichen Lockenwülsten (kein Haufen einzelner Kugeln).
   * `lobes` Locken liegen auf der Einheitskugel, `amp` = Tiefe der Täler dazwischen, `flow` > 0 streckt
   * die Locken entlang y (hängendes Fell an den Ohren). Das Attribut `h` (0 Tal .. 1 Kuppe) färbt der Builder ein.
   */
  const mkBlob = (detail: number, lobes: number, amp: number, seed: number, flow = 0): THREE.BufferGeometry => {
    const raw = new THREE.IcosahedronGeometry(1, detail);
    raw.deleteAttribute('normal');
    raw.deleteAttribute('uv');
    const g = mergeVertices(raw, 1e-4);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const cs: number[] = [];
    for (let i = 0; i < lobes; i++) {
      const yy = 1 - (2 * (i + 0.5)) / lobes;
      const rr = Math.sqrt(1 - yy * yy);
      const th = i * 2.399963 + (hrnd(seed * 31 + i) - 0.5) * 0.8;
      cs.push(Math.cos(th) * rr, yy, Math.sin(th) * rr, (2.5 / Math.sqrt(lobes)) * (0.82 + 0.4 * hrnd(seed * 17 + i * 3.1)));
    }
    const hs = new Float32Array(p.count);
    const fy = 1 / (1 + flow);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      let s = 0;
      for (let k = 0; k < lobes; k++) {
        const dx = x - cs[k * 4];
        const dy = (y - cs[k * 4 + 1]) * fy;
        const dz = z - cs[k * 4 + 2];
        const w = cs[k * 4 + 3];
        const gk = Math.max(0, 1 - (dx * dx + dy * dy + dz * dz) / (w * w));
        s += gk * gk * gk;
      }
      const h = clamp(Math.pow(s, 1 / 3), 0, 1);
      // Kuppe rund, Tal weich eingezogen
      const k = 1 + amp * (Math.sqrt(h) - 0.72);
      hs[i] = h;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.setAttribute('h', new THREE.BufferAttribute(hs, 1));
    g.computeVertexNormals();
    return g;
  };
  const V2 = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
  // Jacke: schmale Taille, Brustkorb, Schulterlinie, offener Kragen
  const torsoGeo = new THREE.LatheGeometry(
    [V2(0, -0.005), V2(0.076, 0), V2(0.08, 0.05), V2(0.096, 0.115), V2(0.112, 0.18), V2(0.108, 0.225), V2(0.086, 0.262), V2(0.058, 0.284), V2(0.05, 0.3), V2(0, 0.3)],
    24,
  );
  // Nase: weiches Dreieck (oben breit, unten schmal), Vorderseite nach -z
  const noseGeo = new THREE.SphereGeometry(1, 16, 12);
  {
    const p = noseGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setX(i, p.getX(i) * (1 + 0.42 * y));
      if (p.getZ(i) < 0) p.setZ(i, p.getZ(i) * (0.85 + 0.15 * y));
    }
    noseGeo.computeVertexNormals();
  }
  // Iris: Kugelkappe mit Blick nach -z, Textur von vorn aufgelegt
  const IRIS_A = 1.08;
  const irisGeo = new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, IRIS_A).rotateX(-Math.PI / 2);
  {
    const ip = irisGeo.getAttribute('position') as THREE.BufferAttribute;
    const iu = irisGeo.getAttribute('uv') as THREE.BufferAttribute;
    const k = 0.5 / Math.sin(IRIS_A);
    for (let i = 0; i < ip.count; i++) iu.setXY(i, 0.5 - ip.getX(i) * k, 0.5 + ip.getY(i) * k);
  }
  const ring = new THREE.TorusGeometry(1, 0.16, 6, 20).rotateX(Math.PI / 2); // liegender Ring (Gürtel, Bänder)

  const root = new THREE.Group();
  root.name = 'bali';

  // Blob-Schatten (bleibt per Kompensation am Boden)
  const shadowMesh = new THREE.Mesh(sh.shadow, sh.shadowMat);
  shadowMesh.renderOrder = -1;
  root.add(shadowMesh);

  // Pivot in Körpermitte (für Rolle), body darunter in Root-Koordinaten
  const PIVOT_Y = 0.56;
  // Gesamtgröße der Figur (um den Boden skaliert): eine Stellschraube, ohne die Hitbox zu berühren
  const fig = group(root, 0, 0, 0);
  fig.scale.set(1.08, 0.97, 1.08); // etwas kompakter: kleiner Hund, kein langer Mensch
  const pivot = group(fig, 0, PIVOT_Y, 0);
  const body = group(pivot, 0, -PIVOT_Y, 0);
  const b = new CharBuilder(OW, new THREE.MeshBasicMaterial({ color: 0x2a0f0a, side: THREE.BackSide }));
  b.furDeep.set(F_DEEP);
  b.furLight.set(F_LIGHT);
  b.furUv = 2.4;

  let blobN = 0;
  /** Fellvolumen an (x, y, z) mit Halbachsen (rx, ry, rz); ohne Kontur (Fell bleibt weich). */
  const blob = (x: number, y: number, z: number, rx: number, ry: number, rz: number, lobes: number, amp: number, tint: number, flow = 0, detail = 3, rotX = 0, rotZ = 0): void => {
    b.add(mkBlob(detail, lobes, amp, ++blobN * 7.13, flow), fur, x, y, z, rx, ry, rz, rotX, 0, rotZ, false, tint);
  };
  /** Glattes Fell-Teil (kurzes Fell). */
  const short = (x: number, y: number, z: number, rx: number, ry: number, rz: number, tint: number, rotX = 0, rotZ = 0): void => {
    b.furUv = 9;
    b.add(sh.sphere, faceFur, x, y, z, rx, ry, rz, rotX, 0, rotZ, false, tint);
    b.furUv = 2.4;
  };
  /** Liegender Ring um eine Gliedmaße. */
  const band = (mat: THREE.Material, y: number, r: number, thick = 1.5, x = 0, z = 0): void => {
    b.add(ring, mat, x, y, z, r, r * thick, r, 0, 0, 0, false);
  };
  /** Pfote: kompakter Ballen mit vier kurzen Zehen (nach -z), dunkle Ballen an der Unterseite. */
  const paw = (y: number, z: number, w: number, h: number, len: number): void => {
    short(0, y, z, w, h, len, F_BASE);
    for (let k = 0; k < 4; k++) {
      const tx = (k - 1.5) * w * 0.5;
      const edge = Math.abs(k - 1.5) - 0.5;
      const tz = z - len * (0.78 - edge * 0.16);
      short(tx, y - h * 0.28, tz, w * 0.3, h * 0.5, len * 0.36, k % 2 ? F_LIGHT : F_MUZ);
      b.add(sh.sphere, padMat, tx, y - h * 0.72, tz + len * 0.04, w * 0.19, h * 0.14, len * 0.2, 0, 0, 0, false);
    }
    b.add(sh.sphere, padMat, 0, y - h * 0.92, z + len * 0.08, w * 0.5, h * 0.16, len * 0.42, 0, 0, 0, false);
  };

  // ---- Becken: rote Hose, Ledergürtel mit Goldschnalle, gefasste Öffnung für den Schwanz ----
  const hips = group(body, 0, B_STAND, 0);
  b.add(sh.sphere, main, 0, 0.0, 0, 0.098, 0.082, 0.084);
  band(dark, 0.052, 0.084, 1.5);
  b.add(sh.box, accent, 0, 0.052, -0.083, 0.036, 0.03, 0.012, 0, 0, 0, false); // Schnalle
  b.add(sh.box, dark, 0, 0.052, -0.088, 0.018, 0.014, 0.006, 0, 0, 0, false);
  b.add(ring, dark, 0, 0.022, 0.074, 0.03, 0.03, 0.03, Math.PI / 2 - 0.5, 0, 0, false); // Saum der Schwanz-Öffnung
  b.build(hips);

  // Schwanz: kurzer, locker gebogener Stiel + Fell-Pompon (tritt über dem Gürtel aus dem Anzug)
  const tail = group(hips, 0, 0.026, 0.078);
  b.furUv = 9;
  limb(b, org.cap, faceFur, 0, 0.055, 0, 0, 0, 0, 0.018, false, F_BASE);
  limb(b, org.cap, faceFur, 0, 0.1, -0.02, 0, 0.055, 0, 0.016, false, F_BASE);
  b.furUv = 2.4;
  blob(0, 0.15, -0.04, 0.062, 0.066, 0.062, 7, 0.42, F_BASE);
  b.build(tail);

  // ---- Brustkorb (dreht gegen das Becken) ----
  const chest = group(hips, 0, 0.05, 0);
  limb(b, org.cap, dark, 0, 0.07, 0, 0, 0.0, 0, 0.074); // Taille: bewegliches Leder
  b.add(torsoGeo, main, 0, 0.012, 0, 1.06, 0.76, 0.86);
  // Vordernaht der Jacke + goldene Kragenkante (V-Ausschnitt)
  limb(b, org.cap, dark, 0, 0.15, -0.096, 0, 0.03, -0.072, 0.004, false);
  for (const sx of [-1, 1]) {
    limb(b, org.cap, accent, sx * 0.062, 0.23, -0.022, 0, 0.176, -0.096, 0.007, false);
    limb(b, org.cap, accent, sx * 0.062, 0.23, -0.022, sx * 0.044, 0.236, 0.044, 0.007, false);
    limb(b, org.cap, dark, sx * 0.108, 0.15, -0.045, sx * 0.092, 0.06, -0.04, 0.004, false); // Seitennaht
  }
  limb(b, org.cap, accent, -0.044, 0.236, 0.044, 0.044, 0.236, 0.044, 0.007, false);
  // Brust-Emblem: runde Goldplakette mit Blitz (klein, Blick nach -z)
  b.add(sh.disc, accent, 0, 0.122, -0.097, 0.034, 0.012, 0.034, Math.PI / 2 - 0.1, 0, 0, false);
  b.add(sh.disc, dark, 0, 0.122, -0.1, 0.027, 0.012, 0.027, Math.PI / 2 - 0.1, 0, 0, false);
  b.add(sh.bolt, emblem, 0, 0.122, -0.111, 0.17, 0.16, 0.3, -0.1, 0, 0, false);
  // Rücken: Lederschild mit goldenem Blitz -> auch klein lesbar, blendet nicht
  b.add(sh.sphere, dark, 0, 0.128, 0.074, 0.068, 0.076, 0.034);
  b.add(sh.bolt, accent, 0, 0.128, 0.104, 0.66, 0.52, 0.6, 0.06, 0, 0, false);
  // Hals: sichtbarer Fell-Übergang, heller Brustlatz im Ausschnitt
  b.furUv = 9;
  limb(b, org.cap, faceFur, 0, 0.3, -0.006, 0, 0.22, 0, 0.05, false, F_BASE);
  b.furUv = 2.4;
  blob(0, 0.22, -0.056, 0.044, 0.036, 0.03, 5, 0.25, F_MUZ);
  b.build(chest);

  // ---- Arme: Schulterstück -> Ärmel, Leder am Ellenbogen, Unterarmschiene, Fell-Pfote ----
  const UA = 0.15;
  const arms: THREE.Group[] = [];
  const elbows: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = group(chest, sx * 0.142, 0.186, 0);
    arm.rotation.order = 'XZY'; // erst um die eigene Achse drehen, dann abspreizen, dann schwingen
    b.add(sh.sphere, main, 0, 0, 0, 0.047);
    limb(b, org.cap, main, 0, -0.01, 0, 0, -UA + 0.01, 0, 0.041);
    // Schulterstück: eine gewölbte Goldschale, liegt auf dem Stoff
    b.add(sh.sphere, accent, sx * 0.012, 0.014, 0, 0.056, 0.04, 0.058, 0, 0, sx * -0.4);
    b.add(sh.sphere, dark, sx * 0.008, -0.004, 0, 0.05, 0.03, 0.052, 0, 0, sx * -0.4, false); // Fuge darunter
    b.build(arm);
    const elbow = group(arm, 0, -UA, 0);
    b.add(sh.sphere, dark, 0, 0, 0, 0.042); // Ellenbogen: Leder-Einsatz
    limb(b, org.cap, main, 0, -0.02, 0, 0, -0.09, 0, 0.037);
    limb(b, org.taper, accent, 0, -0.04, 0, 0, -0.098, 0, 0.044); // Unterarmschiene
    band(dark, -0.032, 0.044, 1.2); // Verschluss-Riemen
    band(dark, -0.108, 0.039, 1.2);
    blob(0, -0.138, 0, 0.052, 0.032, 0.052, 6, 0.36, F_BASE); // Fellkranz am Handgelenk
    paw(-0.184, -0.004, 0.046, 0.044, 0.05);
    b.build(elbow);
    arms.push(arm);
    elbows.push(elbow);
  }

  // ---- Beine: hängen am Körper, die Hüftposition folgt dem Becken; Winkel kommen aus der Bein-IK ----
  const legs: THREE.Group[] = [];
  const knees: THREE.Group[] = [];
  const ankles: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = group(body, sx * B_HIP_X, B_STAND, 0);
    b.add(sh.sphere, main, 0, 0, 0, 0.074);
    limb(b, org.taper, main, 0, -0.02, 0, 0, -B_THIGH + 0.03, 0, 0.074); // Oberschenkel: Stoff
    limb(b, org.cap, dark, sx * 0.07, -0.03, 0, sx * 0.056, -0.2, 0, 0.004, false); // Seitennaht
    b.build(leg);
    const knee = group(leg, 0, -B_THIGH, 0);
    b.add(sh.sphere, dark, 0, 0, 0, 0.056); // Knie: Leder-Einsatz
    b.add(sh.sphere, accent, 0, 0.004, -0.04, 0.038, 0.042, 0.026); // Knieschale
    limb(b, org.taper, main, 0, -0.03, 0, 0, -B_SHIN + 0.075, 0, 0.054); // Unterschenkel
    b.add(sh.sphere, accent, 0, -0.098, -0.03, 0.042, 0.062, 0.028); // Schienbeinschiene
    limb(b, org.cap, dark, -0.03, -0.045, -0.046, 0.03, -0.045, -0.046, 0.004, false); // Fuge unter der Knieschale
    band(dark, -0.165, 0.044, 1.3); // Hosensaum
    b.build(knee);
    const ankle = group(knee, 0, -B_SHIN, 0);
    blob(0, 0.03, 0.004, 0.064, 0.042, 0.066, 7, 0.36, F_BASE); // Fellkranz über der Pfote
    b.furUv = 9;
    limb(b, org.cap, faceFur, 0, 0.03, 0.006, 0, -0.04, 0.0, 0.034, false, F_BASE); // Fessel
    b.furUv = 2.4;
    paw(-0.044, -0.024, 0.06, 0.046, 0.088); // runde Hinterpfote, Sohle bei -B_ANKLE
    b.build(ankle);
    legs.push(leg);
    knees.push(knee);
    ankles.push(ankle);
  }

  // ---- Kopf: runder Schädel, klar abgesetzte Schnauze, weiche Wangen; Locken sitzen als Schopf obenauf ----
  const head = group(chest, 0, 0.412, -0.012);
  head.scale.setScalar(1.16); // leicht großer Kopf: Figur misst rund 3,3 Kopfhöhen
  short(0, 0, 0.008, 0.132, 0.128, 0.138, F_BASE); // Schädel (kurzes Fell)
  blob(0, -0.01, 0.062, 0.128, 0.122, 0.104, 8, 0.36, F_BASE); // Hinterkopf: ruhiges Lockenvolumen
  for (const sx of [-1, 1]) blob(sx * 0.094, -0.05, -0.042, 0.056, 0.054, 0.06, 5, 0.34, F_LIGHT, 0.4); // Wangen
  // Schnauze: Nasenbrücke, verjüngter Fang, Lefzen-Polster, Kinn
  short(0, -0.006, -0.128, 0.038, 0.034, 0.07, 0xdba060);
  short(0, -0.04, -0.148, 0.057, 0.043, 0.076, F_MUZ);
  for (const sx of [-1, 1]) short(sx * 0.024, -0.052, -0.194, 0.033, 0.03, 0.034, F_MUZ);
  short(0, -0.08, -0.158, 0.032, 0.02, 0.044, 0xe8c79c);
  // Nase: weiches Dreieck mit kleiner Glanzfläche
  b.add(noseGeo, noseMat, 0, -0.022, -0.226, 0.025, 0.018, 0.017, 0.15, 0, 0, false);
  b.add(sh.sphere, glint, 0.006, -0.013, -0.2405, 0.007, 0.0035, 0.003, 0, 0, 0, false);
  // Mund: kurze Rinne, dann je ein Bogen unter den Polstern, Mundwinkel leicht nach oben
  limb(b, org.cap, lineMat, 0, -0.04, -0.2385, 0, -0.064, -0.2265, 0.0028, false);
  for (const sx of [-1, 1]) {
    const M: [number, number, number][] = [
      [0, -0.064, -0.2265],
      [0.016, -0.076, -0.221],
      [0.033, -0.078, -0.208],
      [0.047, -0.071, -0.19],
      [0.056, -0.059, -0.172],
    ];
    for (let k = 0; k < 4; k++) limb(b, org.cap, lineMat, sx * M[k][0], M[k][1], M[k][2], sx * M[k + 1][0], M[k + 1][1], M[k + 1][2], 0.0028 - k * 0.0003, false);
    // Braue: kleines helles Fellpolster über dem Auge (keine Comic-Striche)
    short(sx * 0.058, 0.071, -0.108, 0.03, 0.012, 0.02, F_LIGHT, 0.1, sx * -0.14); // außen leicht tiefer = freundlich
  }
  b.build(head);

  // Augen: dunkelbraun, leicht mandelförmig; Ober- und Unterlid geben Volumen, ein Lichtreflex je Auge
  const EYE_X = 0.056;
  const EYE_Y = 0.02;
  const EYE_Z = -0.112;
  const eyes = group(head, 0, EYE_Y, 0);
  for (const sx of [-1, 1]) {
    const ex = sx * EYE_X;
    b.add(sh.sphere, lineMat, ex, 0, EYE_Z + 0.009, 0.034, 0.033, 0.02, 0, 0, 0, false); // dunkler Lidrand
    b.add(sh.sphere, black, ex, 0, EYE_Z, 0.03, 0.029, 0.024, 0, 0, 0, false);
    b.add(irisGeo, irisMat, ex, 0, EYE_Z, 0.0305, 0.0295, 0.0252, 0, 0, 0, false);
    b.add(sh.sphere, glint, ex + 0.009, 0.012, EYE_Z - 0.0225, 0.009, 0.009, 0.004, 0, 0, 0, false);
    short(ex, 0.031, EYE_Z + 0.006, 0.036, 0.01, 0.022, 0xd49552, 0.1, sx * -0.14); // Oberlid: außen etwas tiefer
    short(ex, -0.028, EYE_Z + 0.004, 0.034, 0.01, 0.024, 0xe0a868, -0.2, sx * 0.1); // Unterlid
  }
  b.build(eyes);
  // Lider: wachsen von oben über das Auge (Blinzeln)
  const lids = group(head, 0, EYE_Y + 0.036, 0);
  b.furUv = 9;
  for (const sx of [-1, 1]) b.add(sh.sphere, faceFur, sx * EYE_X, -0.036, EYE_Z, 0.034, 0.036, 0.03, 0, 0, 0, false, 0xd49552);
  b.furUv = 2.4;
  b.build(lids);
  lids.scale.y = 0.02;
  lids.visible = false;

  // Schopf: wenige große Locken fächern sich über dem Schädel auf (eigene Gruppe, wippt sparsam nach)
  const tuft = group(head, 0, 0.09, 0.02);
  blob(0, 0.022, 0.004, 0.164, 0.092, 0.158, 13, 0.5, F_BASE, 0, 4);
  blob(0, 0.006, -0.1, 0.09, 0.046, 0.052, 5, 0.36, F_LIGHT); // Stirnlocken
  b.build(tuft);

  // Ohren: setzen seitlich am Schädel an und hängen weich herab; drei Glieder (Ansatz, Mitte, Spitze)
  // -> schwingen verzögert nach. Schmaler Ansatz, breites unteres Drittel: klare eigene Form.
  const EAR_J = [0, -0.06, -0.12]; // Gelenkhöhen im Ohr
  const EAR_C = [-0.03, -0.092, -0.148]; // Mitte je Glied
  const EAR_R: [number, number, number][] = [
    [0.03, 0.05, 0.044],
    [0.04, 0.056, 0.064],
    [0.042, 0.05, 0.066],
  ];
  const ears: THREE.Group[] = []; // je Ohr: Ansatz, Mitte, Spitze
  for (const sx of [-1, 1]) {
    let parent: THREE.Object3D = head;
    for (let s = 0; s < 3; s++) {
      const seg: THREE.Group = s === 0 ? group(parent, sx * 0.13, 0.036, 0.022) : group(parent, 0, EAR_J[s] - EAR_J[s - 1], 0);
      blob(sx * (0.012 + s * 0.006), EAR_C[s] - EAR_J[s], 0, EAR_R[s][0], EAR_R[s][1], EAR_R[s][2], 4 + s, 0.36, F_EAR, 1.1);
      b.build(seg);
      ears.push(seg);
      parent = seg;
    }
  }
  // Energie-Blitze um Bali: 5 gezackte Bänder (flackern), je farbiger Schein + weißer Kern, dazu weicher Glow
  const mkArc = (v: number): THREE.Mesh => {
    const m = new THREE.Mesh(org.arcs[v], arcMat);
    m.add(new THREE.Mesh(org.arcCores[v], arcCoreMat));
    m.visible = false;
    root.add(m);
    return m;
  };
  const arcs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) arcs.push(mkArc(i));
  // Boden-Blitze: zucken beim Rennen flach über den Asphalt hinter Bali
  const groundArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) groundArcs.push(mkArc((i + 2) % 5));
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.6, 0.12);
  halo.scale.set(1.4, 1.7, 1);
  root.add(halo);

  // Boost: zwei ineinander liegende Energie-Kegel mit fließenden Schlieren, Aura, Bugflamme, Schockringe, Funkenstreifen
  // (Root-Kinder, nur im Boost sichtbar)
  const streakA = streakTexture();
  const streakB = streakA.clone();
  streakA.repeat.set(3, 1);
  streakB.repeat.set(2, 0.7);
  const coneMat2 = new THREE.MeshBasicMaterial({ color: 0xffc93c, side: THREE.DoubleSide, map: streakB, ...glowOpts });
  coneMat.map = streakA;
  const coneGeo = new THREE.ConeGeometry(0.5, 1.5, 20, 1, true).rotateX(-Math.PI / 2);
  const boostCone = new THREE.Mesh(coneGeo, coneMat);
  boostCone.position.set(0, 0.66, -0.3);
  boostCone.visible = false;
  root.add(boostCone);
  const boostCone2 = new THREE.Mesh(coneGeo, coneMat2);
  boostCone2.position.set(0, 0.66, 0.05);
  boostCone2.visible = false;
  root.add(boostCone2);
  const aura = new THREE.Mesh(sh.sphere, auraMat);
  aura.position.set(0, 0.62, 0);
  aura.visible = false;
  root.add(aura);
  const flareMat = new THREE.SpriteMaterial({ color: 0xfff3c4, map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const flare = new THREE.Sprite(flareMat);
  flare.position.set(0, 0.72, -0.7);
  flare.visible = false;
  root.add(flare);
  // Schockringe: wandern nach hinten, wachsen und verblassen (additiv: Helligkeit = Deckkraft)
  const ringGeo = new THREE.TorusGeometry(1, 0.03, 5, 30);
  const ringBase = new THREE.Color(0xffc93c);
  const rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false;
    root.add(m);
    rings.push(m);
  }
  // Funkenstreifen: schmale Kreuz-Blätter (Länge 1 entlang z), fliegen im Boost an Bali vorbei.
  // Der Pool skaliert nur Breite (x) und Länge (z) -> das senkrechte Blatt hat eine feste, kleine Höhe.
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0.5, 0, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, -0.5, 0, 0, 0, 0, -0.5, 0, 0.014, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.014, 0], 3));
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const streaks = new ParticlePool(streakGeo, streakMat, 48, false);

  // Blitz-Trails: flach liegender Zickzack-Streifen (Länge 1 entlang +z)
  const trailGeo = sh.bolt.clone();
  trailGeo.center();
  trailGeo.scale(1 / 0.1, 1 / 0.24, 1);
  trailGeo.rotateX(-Math.PI / 2);
  const trails = new ParticlePool(trailGeo, trailMat, 72, false);
  const dust = new ParticlePool(sh.curl, dustMat, 20, true); // Staubwölkchen an den Stiefeln

  // ---- Animation (nur Instanz-Scratch, keine Allocations) ----
  const tg = new Float32Array(POSE_N); // Ziel-Pose
  const cu = new Float32Array(POSE_N); // aktuelle Pose
  let posed = false;
  let phase = 0; // Laufzyklus 0..1 (0 = linker Fuß setzt auf)
  let gait = 0; // 0 = Antritt, 1 = voller Lauf
  let runW = 0; // 0..1: wie lange schon im Lauf (Zyklus wird dann ungedämpft übernommen)
  let spin = 0;
  let t = 0;
  let lastX = 0;
  let lastY = 0;
  let emitT = 0;
  let pawI = 0;
  let boostV = 0;
  let arcT = 0;
  let landT = 0; // Abfedern nach der Landung
  let wasAir = false;
  let wasBoost = false;
  let streakT = 0; // Zeit bis zum nächsten Funkenstreifen
  let blinkT = 2.5; // Zeit bis zum nächsten Blinzeln
  let blinkA = 0; // > 0: Lid in Bewegung
  let stepSide = 0; // letzter Fuß mit Bodenkontakt (Staub)
  // Federn: 0/1 Ohr x, 2/3 Ohr z, 4/5 Schwanz x/z, 6 Cape-Gier, 7 Schopf
  // 8..15 Ohr-Mitte und Ohr-Spitze (je Ohr x/z): weichere Federn -> die Spitze läuft dem Ansatz hinterher
  const sp = new Float32Array(16);
  const sv = new Float32Array(16);
  const springSoft = (i: number, target: number, dt: number, k: number, d: number): number => {
    sv[i] += (k * (target - sp[i]) - d * sv[i]) * dt;
    sp[i] += sv[i] * dt;
    return sp[i];
  };
  const _w = new THREE.Vector3();
  const spring = (i: number, target: number, dt: number): number => {
    sv[i] += (SPRING_K * (target - sp[i]) - SPRING_D * sv[i]) * dt;
    sp[i] += sv[i] * dt;
    return sp[i];
  };
  const smooth = (x: number): number => {
    const c = clamp(x, 0, 1);
    return c * c * (3 - 2 * c);
  };

  /**
   * Fußbahn im Laufzyklus (u = 0 Aufsetzen ... d Abstoßen ... 1): Standphase läuft gerade nach hinten,
   * die Schwungphase hebt die Ferse an und holt den Fuß im Bogen nach vorn. Schreibt nach tg[o..o+2].
   */
  function footPath(o: number, u: number, d: number, L: number, lift: number): void {
    let f: number;
    let y: number;
    let p: number;
    if (u < d) {
      const s = u / d;
      const heel = smooth((s - 0.55) / 0.45); // Ferse löst sich, Fußballen drückt ab
      f = L * (0.5 - s);
      y = 0.065 * heel;
      p = 0.2 * clamp(1 - s * 4, 0, 1) - 0.55 * heel;
    } else {
      const s = (u - d) / (1 - d);
      const v = (-L * (1 - d)) / d / 2; // halbe Stand-Geschwindigkeit an beiden Enden -> weicher Anschluss
      const s2 = s * s;
      const s3 = s2 * s;
      f = (2 * s3 - 3 * s2 + 1) * (-L / 2) + (s3 - 2 * s2 + s) * v + (-2 * s3 + 3 * s2) * (L / 2) + (s3 - s2) * v;
      y = 0.065 * (1 - s) * (1 - s) + lift * Math.sin(Math.PI * Math.pow(s, 0.85));
      p = s < 0.3 ? -0.55 - 0.4 * (s / 0.3) : s < 0.75 ? -0.95 + 1.05 * smooth((s - 0.3) / 0.45) : 0.1 + 0.1 * ((s - 0.75) / 0.25);
    }
    tg[o] = f;
    tg[o + 1] = y;
    tg[o + 2] = p;
  }

  /** Zwei-Gelenk-IK in der Laufebene: Knöchel (ax, ay, az) im Körper-Raum, Knie beugt nach vorn. */
  function solveLeg(i: number, hx: number, hy: number, hz: number, ax: number, ay: number, az: number, footPitch: number): void {
    const leg = legs[i];
    leg.position.set(hx, hy, hz);
    const down = Math.max(0.02, hy - ay);
    const fwd = hz - az;
    const D = clamp(Math.hypot(down, fwd), 0.09, B_REACH);
    const a = Math.atan2(fwd, down);
    const beta = Math.acos(clamp((B_THIGH * B_THIGH + D * D - B_SHIN * B_SHIN) / (2 * B_THIGH * D), -1, 1));
    const bend = Math.PI - Math.acos(clamp((B_THIGH * B_THIGH + B_SHIN * B_SHIN - D * D) / (2 * B_THIGH * B_SHIN), -1, 1));
    leg.rotation.x = a + beta;
    leg.rotation.z = Math.atan2(ax - hx, down);
    knees[i].rotation.x = -bend;
    ankles[i].rotation.x = footPitch - (a + beta - bend);
  }

  function emitTrails(dt: number, state: RigState, s01: number): void {
    if (!trails.attach(root) || !dust.attach(root) || !streaks.attach(root)) return;
    const boost = state === 'boost';
    const run = state === 'run' || boost;
    trails.flicker = state === 'stumble' ? 0.6 : 0;
    const drift = 7 + 9 * s01 + (boost ? 8 : 0); // Welt fließt nach +z
    // Staub genau dann, wenn ein Fuß aufsetzt
    if (run) {
      const side = phase < 0.5 ? 0 : 1;
      if (side !== stepSide) {
        stepSide = side;
        ankles[side].getWorldPosition(_w);
        const gy = (root.userData.groundY as number | undefined) ?? 0;
        if (root.position.y - gy < 0.05) dust.emit(_w.x + (Math.random() - 0.5) * 0.08, gy + 0.05, _w.z + 0.12, (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.4, drift * 0.45, 0.3, 0.07 + 0.04 * s01, 0);
      }
    }
    emitT -= dt;
    if (emitT <= 0 && state === 'ready') {
      // Menü: einzelne Funken steigen rund um Bali langsam auf
      emitT = 0.3;
      pivot.getWorldPosition(_w);
      const a = Math.random() * TAU;
      const r = 0.35 + Math.random() * 0.4;
      trails.emit(_w.x + Math.cos(a) * r, 0.15 + Math.random() * 0.8, _w.z + Math.sin(a) * r, 0, 0.35 + Math.random() * 0.4, 0, 0.8, 0.07 + Math.random() * 0.05, 0.16);
    } else if (emitT <= 0 && state !== 'idle' && state !== 'caught') {
      if (state === 'roll') {
        // Funken unter der Kugel
        emitT = 0.045;
        pivot.getWorldPosition(_w);
        const a = Math.random() * TAU;
        trails.emit(_w.x + Math.cos(a) * 0.2, 0.08, _w.z + 0.15, Math.cos(a) * 2.5, 2 + Math.random() * 2.5, drift * 0.6, 0.32, 0.16, 0.25, 14);
      } else {
        // Normaler Lauf: nur ein kleiner Funke hinter dem Stiefel. Boost: kurze, schmale Energiespuren.
        // Alles beginnt hinter den Füßen -> Fußkontakt und Landepunkt bleiben frei.
        emitT = boost ? 0.022 : run ? 0.085 : 0.11;
        ankles[pawI].getWorldPosition(_w);
        pawI = (pawI + 1) % 2;
        if (boost) trails.emit(_w.x, _w.y - 0.05, _w.z + 0.3, 0, 0, drift, 0.24, 0.07, 0.5);
        else trails.emit(_w.x, _w.y - 0.05, _w.z + 0.28, 0, 0, drift, 0.14, 0.045, 0.2);
        if (boost && pawI === 0) {
          pivot.getWorldPosition(_w);
          const off = (Math.random() - 0.5) * 0.3;
          trails.emit(_w.x + off, _w.y + 0.05 + off * 0.5, _w.z + 0.5, 0, 0, drift, 0.22, 0.08, 0.7);
        }
      }
    }
    // Boost: Funkenstreifen schießen rund um Bali von vorn nach hinten; beim Zünden ein Kranz nach außen
    if (boost) {
      pivot.getWorldPosition(_w);
      if (!wasBoost) {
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
    trails.update(dt);
    dust.update(dt);
    streaks.update(dt);
  }

  function update(dt: number, state: RigState, speedRatio: number): void {
    if (dt <= 0) return;
    t += dt;
    const s01 = clamp(speedRatio, 0, 1);
    const boost = state === 'boost';
    const run = state === 'run' || boost;

    // Root-Geschwindigkeit (Spurwechsel/Sprung) -> Pose in der Luft, Nachwippen der Federn
    const px = root.position.x;
    const py = root.position.y;
    let vx = (px - lastX) / dt;
    let vy = (py - lastY) / dt;
    if (Math.abs(px - lastX) > 1.5 || Math.abs(py - lastY) > 1.5) vx = vy = 0; // Reset-Sprung
    lastX = px;
    lastY = py;

    // Antritt: aus dem Stand zieht der Lauf über ~0,5 s an (Schrittfrequenz, Schrittlänge, Vorneigung)
    if (run) gait = damp(gait, 1, 1 - Math.exp(-4.5 * dt));
    else if (state === 'idle' || state === 'ready' || state === 'caught') gait = 0;
    runW = run ? Math.min(1, runW + dt * 5) : 0;
    // Landung: kurzer Stoß in die Knie
    const air = state === 'jump';
    if (wasAir && !air && state !== 'roll') landT = 0.2;
    wasAir = air;
    if (landT > 0) landT -= dt;

    // Schrittfrequenz folgt dem Tempo (zeitbasiert, unabhängig von der Bildrate)
    const hz = run ? (1.7 + 1.25 * gait) * (1 + 0.32 * s01) + (boost ? 0.7 : 0) : 0;
    phase += dt * hz;
    phase -= Math.floor(phase);
    const wind = state === 'idle' || state === 'caught' ? 0.4 : state === 'ready' ? 0.9 : 1.2 + s01 + (boost ? 1 : 0);
    const lat = clamp(vx * 0.035, -0.75, 0.75);

    // Grundhaltung (Stand); jeder Zustand überschreibt nur, was er braucht
    tg[PEL_Y] = B_STAND;
    tg[PEL_Z] = 0;
    tg[LEAN] = 0.02;
    tg[HIP_TW] = tg[CH_TW] = tg[HIP_RL] = tg[CH_RL] = 0;
    tg[HD_X] = tg[HD_Y] = tg[HD_Z] = 0;
    tg[LF] = tg[RF] = 0;
    tg[LY] = tg[RY] = 0;
    tg[LP] = tg[RP] = 0;
    tg[SW] = 0.078;
    tg[LA_S] = tg[RA_S] = 0.05;
    tg[LA_A] = tg[RA_A] = 0.14;
    tg[LA_T] = tg[RA_T] = 0.2;
    tg[LA_E] = tg[RA_E] = 0.3;
    tg[EAR_X] = -0.05;
    tg[EAR_Z] = 0.2;
    tg[TAIL_X] = -0.95;
    tg[TAIL_W] = 0;
    tg[CAPE_B] = 1.22;
    tg[CAPE_C] = 0.22;
    tg[CAPE_A] = 0.03;
    tg[PIV_Y] = PIVOT_Y;
    tg[PIV_S] = 1;
    tg[PITCH] = 0;
    let breathe = 0;
    let rollZ = 0;

    if (run) {
      // Laufzyklus: Stand (Aufsetzen -> Abfedern -> Abstoßen), kurze Flugphase, Schwung nach vorn
      const d = boost ? 0.3 : 0.4 - 0.06 * gait; // Anteil mit Bodenkontakt; < 0.5 = Flugphase
      const L = (0.22 + 0.13 * gait) * (1 + 0.26 * s01) + (boost ? 0.035 : 0);
      const lift = 0.11 + 0.08 * gait + 0.04 * s01 + (boost ? 0.025 : 0);
      const uL = phase;
      const uR = phase + 0.5 - Math.floor(phase + 0.5);
      footPath(LF, uL, d, L, lift);
      footPath(RF, uR, d, L, lift);
      const c = Math.cos(TAU * uL); // +1: linkes Bein vorn
      const sn = Math.sin(TAU * uL);
      // Schwerpunkt: am tiefsten kurz nach dem Aufsetzen, am höchsten in der Flugphase
      tg[PEL_Y] = B_STAND - 0.026 - 0.02 * s01 - 0.014 * gait - (boost ? 0.014 : 0) - 0.03 * Math.cos(2 * TAU * (uL - d / 2));
      const accel = (1 - gait) * 0.2; // Beschleunigen: stärkere Vorneigung
      tg[LEAN] = 0.15 + 0.07 * s01 + accel + (boost ? 0.16 : 0) + 0.02 * Math.cos(2 * TAU * uL);
      tg[PEL_Z] = 0.03;
      tg[HIP_TW] = -0.14 * c; // linke Hüfte geht mit dem linken Bein nach vorn
      tg[CH_TW] = 0.3 * c; // Brustkorb dreht dagegen
      tg[HIP_RL] = 0.05 * sn;
      tg[CH_RL] = -0.04 * sn;
      // Kopf bleibt ruhig: gleicht Neigung und Drehung des Brustkorbs aus
      tg[HD_X] = -tg[LEAN] * 0.75 - 0.03;
      tg[HD_Y] = -0.16 * c;
      tg[SW] = 0.05;
      // Arme gegengleich: linkes Bein vorn -> rechter Arm vorn
      const aa = 0.62 + 0.2 * gait + (boost ? 0.12 : 0);
      const ca = Math.cos(TAU * uL - 0.25);
      tg[RA_S] = 0.12 + aa * ca;
      tg[LA_S] = 0.12 - aa * ca;
      tg[RA_E] = 1.45 + 0.4 * ca;
      tg[LA_E] = 1.45 - 0.4 * ca;
      tg[RA_A] = tg[LA_A] = 0.3;
      tg[RA_T] = 0.3 + 0.25 * ca;
      tg[LA_T] = 0.3 - 0.25 * ca;
      tg[EAR_X] = (boost ? -0.95 : -0.35 - 0.25 * s01 - 0.15 * gait) - 0.12 * Math.cos(2 * TAU * uL + 0.9);
      tg[EAR_Z] = 0.3 + 0.06 * s01 + 0.06 * Math.cos(2 * TAU * uL + 1.6);
      tg[TAIL_X] = -1.15 + 0.12 * Math.cos(2 * TAU * uL + 0.8); // liegt unter dem Cape-Saum, bleibt als eigener Akzent sichtbar
      tg[TAIL_W] = 0.3 * c; // Schwanz pendelt gegen die Hüfte
      tg[CAPE_B] = boost ? 0.35 : 1.0 - 0.3 * gait - 0.12 * s01; // weht schräg nach hinten, bleibt über der Hüfte
      tg[CAPE_C] = boost ? 0.05 : 0.12;
      tg[CAPE_A] = boost ? 0.1 : 0.05 + 0.02 * wind;
      rollZ = clamp(-vx * 0.012, -0.2, 0.2); // legt sich in den Spurwechsel
    } else if (state === 'idle') {
      // Ruhig stehen: atmen, Gewicht verlagern, ab und zu den Kopf neigen
      const shift = Math.sin(t * 0.7);
      breathe = Math.sin(t * 2.1);
      tg[PEL_Y] = B_STAND - 0.004 - 0.004 * Math.abs(shift);
      tg[HIP_RL] = 0.04 * shift;
      tg[CH_RL] = -0.03 * shift;
      tg[LEAN] = 0.02 + 0.012 * breathe;
      const ht = t % 5;
      tg[HD_Z] = ht < 1.1 ? Math.sin((ht / 1.1) * Math.PI) * 0.22 : 0;
      tg[HD_Y] = Math.sin(t * 0.45) * 0.14;
      tg[HD_X] = -0.02 + Math.sin(t * 0.9) * 0.03;
      tg[LA_A] = tg[RA_A] = 0.16 + 0.015 * breathe;
      tg[TAIL_W] = Math.sin(t * 5) * 0.3;
      tg[EAR_Z] = 0.1 + tg[HD_Z] * 0.4;
    } else if (state === 'ready') {
      // Menü: Heldenpose – breiter Stand, Brust raus, Pfoten in die Hüften, Schwanz wedelt
      breathe = Math.sin(t * 2.3);
      tg[SW] = 0.105;
      tg[PEL_Y] = B_STAND - 0.012 + 0.003 * breathe;
      tg[LEAN] = -0.05 + 0.012 * breathe;
      tg[HIP_RL] = 0.025 * Math.sin(t * 0.8);
      const ht = t % 6;
      tg[HD_Z] = ht < 1 ? Math.sin(ht * Math.PI) * 0.18 : 0;
      tg[HD_X] = -0.06 + Math.sin(t * 1.1) * 0.025;
      tg[HD_Y] = Math.sin(t * 0.5) * 0.08;
      tg[LA_S] = tg[RA_S] = -0.3;
      tg[LA_A] = tg[RA_A] = 0.66;
      tg[LA_T] = tg[RA_T] = 1.2;
      tg[LA_E] = tg[RA_E] = 1.5;
      tg[EAR_X] = -0.12 - 0.05 * Math.sin(t * 2.6);
      tg[EAR_Z] = 0.14 + tg[HD_Z] * 0.4;
      tg[TAIL_X] = -1.0;
      tg[TAIL_W] = Math.sin(t * 9) * 0.45;
      tg[CAPE_B] = 1.05;
      tg[CAPE_C] = 0.3;
      tg[CAPE_A] = 0.09;
    } else if (state === 'jump') {
      // Steigen: ein Knie hoch, Gegenarm nach vorn; Fallen: Beine strecken sich dem Boden entgegen, Arme stabilisieren
      const up = smooth(vy / 16 + 0.5); // 1 = steigt, 0 = fällt
      tg[PEL_Y] = B_STAND;
      tg[LEAN] = 0.2 * up - 0.02;
      tg[LF] = 0.18 * up + 0.05;
      tg[LY] = 0.26 * up + 0.04;
      tg[LP] = -0.25 - 0.2 * up;
      tg[RF] = -0.24 * up - 0.02;
      tg[RY] = 0.12 * up + 0.02;
      tg[RP] = -0.75 * up - 0.15;
      tg[RA_S] = 1.7 * up + 0.2;
      tg[RA_E] = 0.9 - 0.3 * up;
      tg[RA_A] = 0.2 + 0.75 * (1 - up);
      tg[LA_S] = -0.75 * up + 0.2;
      tg[LA_E] = 0.75;
      tg[LA_A] = 0.3 + 0.65 * (1 - up);
      tg[HD_X] = -0.12 * up + 0.12 * (1 - up);
      tg[EAR_X] = -0.5 - 0.5 * up;
      tg[EAR_Z] = 0.3 + 0.55 * (1 - up);
      tg[TAIL_X] = -0.9 + 0.7 * (1 - up);
      tg[CAPE_B] = 0.75 * up - 0.25 * (1 - up);
      tg[CAPE_C] = 0.25;
      tg[CAPE_A] = 0.08;
      tg[PITCH] = 0.1 * up;
    } else if (state === 'roll') {
      // Rolle: Knie an die Brust, Kopf eingezogen, Arme um die Knie
      // (Becken nach hinten/unten versetzt: die Kugel dreht um ihre eigene Mitte, nicht um die Hüfte)
      tg[PIV_Y] = 0.3;
      tg[PIV_S] = 0.76;
      tg[PEL_Y] = B_STAND - 0.09;
      tg[PEL_Z] = -0.2;
      tg[LEAN] = 0.95;
      tg[HD_X] = 0.55;
      tg[LF] = tg[RF] = -0.04;
      tg[LY] = tg[RY] = 0.29;
      tg[LP] = tg[RP] = 0.3;
      tg[LA_S] = tg[RA_S] = 0.75;
      tg[LA_A] = tg[RA_A] = 0.1;
      tg[LA_T] = tg[RA_T] = 0.7;
      tg[LA_E] = tg[RA_E] = 1.5;
      tg[EAR_X] = -0.1;
      tg[TAIL_X] = -0.2;
      tg[CAPE_B] = 1.75; // liegt am Rücken an
      tg[CAPE_C] = 0.5;
      tg[CAPE_A] = 0.02;
    } else if (state === 'caught') {
      // Schreck: zurückgelehnt, Pfoten hoch, Ohren stehen ab, zittert
      tg[PEL_Y] = B_STAND - 0.03;
      tg[LEAN] = -0.16;
      tg[SW] = 0.095;
      tg[LF] = 0.03;
      tg[RF] = -0.04;
      tg[LA_S] = 2.2;
      tg[RA_S] = 2.0;
      tg[LA_A] = tg[RA_A] = 0.5;
      tg[LA_E] = tg[RA_E] = 0.9;
      tg[HD_X] = -0.22;
      tg[EAR_X] = -0.3;
      tg[EAR_Z] = 0.95;
      tg[TAIL_X] = 0.3;
      tg[CAPE_B] = 1.2;
      tg[CAPE_C] = 0.25;
      rollZ = Math.sin(t * 45) * 0.025;
    } else {
      // stumble: Oberkörper zurückgeworfen, Arme rudern, kurze Stolperschritte, Kopfschütteln
      const w = t * 24;
      tg[PEL_Y] = B_STAND - 0.035;
      tg[LEAN] = -0.22;
      tg[LF] = 0.1 * Math.sin(w);
      tg[RF] = -0.1 * Math.sin(w);
      tg[LY] = 0.05 * Math.max(0, Math.cos(w));
      tg[RY] = 0.05 * Math.max(0, -Math.cos(w));
      tg[LA_S] = 0.9 + 0.8 * Math.sin(w * 0.8);
      tg[RA_S] = 0.9 - 0.8 * Math.sin(w * 0.8);
      tg[LA_A] = tg[RA_A] = 0.85;
      tg[LA_E] = tg[RA_E] = 0.7;
      tg[HD_X] = -0.12;
      tg[HD_Z] = Math.sin(t * 30) * 0.25;
      tg[EAR_X] = -0.8;
      tg[EAR_Z] = 0.6 + 0.2 * Math.sin(t * 28);
      tg[TAIL_W] = Math.sin(t * 30) * 0.5;
      tg[CAPE_B] = 0.9;
      rollZ = Math.sin(t * 26) * 0.12;
    }
    // Landung: Becken sackt kurz ab, die Knie fangen den Stoß ab (IK beugt mit)
    if (landT > 0) {
      const e = Math.sin((landT / 0.2) * Math.PI);
      tg[PEL_Y] -= 0.08 * e;
      tg[LEAN] += 0.12 * e;
    }

    // Pose nachführen: im eingeschwungenen Lauf direkt (exakter Fußkontakt), sonst weich überblenden
    const kPose = posed ? Math.max(1 - Math.exp(-(state === 'jump' || state === 'roll' ? 22 : 16) * dt), runW * runW) : 1;
    posed = true;
    for (let i = 0; i < POSE_N; i++) cu[i] += (tg[i] - cu[i]) * kPose;

    // Rolle: Drehung nach vorn; danach auf nächstes Vielfaches von 2π zurück
    const kMid = 1 - Math.exp(-14 * dt);
    if (state === 'roll') {
      spin -= dt * TAU * 2.4;
    } else {
      spin -= Math.round(spin / TAU) * TAU;
      spin = damp(spin, 0, kMid);
    }
    pivot.position.y = cu[PIV_Y];
    pivot.scale.setScalar(cu[PIV_S]);
    pivot.rotation.x = spin - cu[PITCH];
    pivot.rotation.z = damp(pivot.rotation.z, rollZ, 1 - Math.exp(-30 * dt));

    // Becken, Brustkorb, Kopf
    hips.position.set(0, cu[PEL_Y], -cu[PEL_Z]);
    hips.rotation.set(0, cu[HIP_TW], cu[HIP_RL]);
    chest.rotation.set(-cu[LEAN], cu[CH_TW] - cu[HIP_TW], cu[CH_RL] - cu[HIP_RL]);
    chest.scale.set(1 + 0.012 * breathe, 1, 1 + 0.03 * breathe);
    head.rotation.set(cu[HD_X], cu[HD_Y] - cu[CH_TW], cu[HD_Z]);

    // Beine: Fußziele -> Gelenkwinkel
    const tw = Math.sin(cu[HIP_TW]) * B_HIP_X;
    const hy = cu[PEL_Y];
    const hpz = -cu[PEL_Z];
    solveLeg(0, -B_HIP_X, hy - cu[HIP_RL] * B_HIP_X, hpz - tw, -cu[SW], B_ANKLE + cu[LY], -cu[LF], cu[LP]);
    solveLeg(1, B_HIP_X, hy + cu[HIP_RL] * B_HIP_X, hpz + tw, cu[SW], B_ANKLE + cu[RY], -cu[RF], cu[RP]);

    // Arme
    arms[0].rotation.set(cu[LA_S], -cu[LA_T], -cu[LA_A]);
    arms[1].rotation.set(cu[RA_S], cu[RA_T], cu[RA_A]);
    elbows[0].rotation.x = cu[LA_E];
    elbows[1].rotation.x = cu[RA_E];

    // Blinzeln: alle paar Sekunden, gelegentlich doppelt
    blinkT -= dt;
    if (blinkT <= 0) {
      blinkA = 0.14;
      blinkT = Math.random() < 0.2 ? 0.28 : 2.4 + Math.random() * 3;
    }
    let lid = state === 'caught' ? 0 : 0.02;
    if (blinkA > 0) {
      blinkA -= dt;
      lid = Math.max(lid, Math.sin(clamp(1 - blinkA / 0.14, 0, 1) * Math.PI));
    }
    lids.scale.y = Math.max(0.02, lid);
    lids.visible = lid > 0.03; // offen: Lid ganz weg (sonst steht es als dünne Scheibe über dem Auge)
    eyes.scale.y = state === 'caught' ? 1.12 : 1;

    // Ohren/Schwanz/Schopf: Feder-Dämpfer, Spurwechsel und Sprung wirken als Fahrtwind
    const lift = clamp(-vy * 0.04, -0.25, 0.5);
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      // Ansatz trägt gut die Hälfte der Auslenkung, die Mitte biegt weiter, die Spitze hängt durch die Schwerkraft
      // zurück nach unten; Mitte und Spitze hinken zeitlich nach und peitschen gegen die Bewegung des Ansatzes
      const ex = cu[EAR_X];
      const ez = sx * (cu[EAR_Z] + lift) - lat;
      const fl = Math.sin(t * 7 + i * 1.7) * wind;
      const e0 = ears[i * 3];
      const e1 = ears[i * 3 + 1];
      const e2 = ears[i * 3 + 2];
      e0.rotation.x = spring(i, ex * 0.55 + 0.03 * fl, dt);
      e0.rotation.z = spring(2 + i, ez * 0.6, dt);
      e1.rotation.x = springSoft(8 + i * 4, ex * 0.2 - 0.05 * sv[i] + 0.05 * Math.sin(t * 7 + i * 1.7 - 0.9) * wind, dt, SPRING_K * 0.45, SPRING_D * 0.5);
      e1.rotation.z = springSoft(9 + i * 4, ez * 0.22 - 0.04 * sv[2 + i], dt, SPRING_K * 0.45, SPRING_D * 0.5);
      e2.rotation.x = springSoft(10 + i * 4, ex * -0.28 - 0.09 * sv[i] + 0.08 * Math.sin(t * 7 + i * 1.7 - 1.8) * wind, dt, SPRING_K * 0.24, SPRING_D * 0.32);
      e2.rotation.z = springSoft(11 + i * 4, ez * -0.2 - 0.07 * sv[2 + i], dt, SPRING_K * 0.24, SPRING_D * 0.32);
    }
    tail.rotation.x = -spring(4, cu[TAIL_X] + clamp(vy * 0.04, -0.5, 0.5), dt); // negativer Zielwert = nach hinten geneigt
    tail.rotation.z = spring(5, cu[TAIL_W] + lat * 0.8, dt);
    tuft.rotation.x = spring(7, clamp(vy * 0.012, -0.12, 0.12) - (run ? 0.05 : 0), dt);
    tuft.rotation.z = -lat * 0.12;
    // Cape: Ansatzwinkel und Biegung aus der Pose, Wellen mit dem Fahrtwind; schwenkt beim Spurwechsel verzögert aus

    // Energie-Blitze: alle ~70 ms neu würfeln (Lage, Größe, Sichtbarkeit) + Glow je nach Tempo
    const moving = state !== 'idle' && state !== 'caught';
    const energy = boost ? 0.7 : run ? 0.04 + 0.05 * s01 : state === 'ready' ? 0.06 : moving ? 0.08 : 0.02; // Blitze gehören zum Boost; sonst nur seltenes Aufzucken
    arcT -= dt;
    if (arcT <= 0) {
      arcT = 0.07;
      for (let i = 0; i < arcs.length; i++) {
        const m = arcs[i];
        m.visible = Math.random() < energy;
        if (!m.visible) continue;
        const a = Math.random() * TAU;
        const sc = 0.28 + Math.random() * 0.3 + (boost ? 0.25 : 0);
        m.position.set(Math.cos(a) * 0.34, 0.6 + Math.sin(a) * 0.42, -0.2 + Math.random() * 0.4);
        m.rotation.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, Math.random() * TAU);
        m.scale.set(sc, sc, sc);
      }
      const gh = root.position.y - ((root.userData.groundY as number | undefined) ?? 0);
      for (let i = 0; i < groundArcs.length; i++) {
        const m = groundArcs[i];
        m.visible = boost && gh < 0.05 && Math.random() < 0.45;
        if (!m.visible) continue;
        const sc = 0.6 + Math.random() * 0.5;
        m.position.set((Math.random() - 0.5) * 0.7, 0.035 - gh, 0.35 + Math.random() * 0.4); // hinter den Füßen
        m.rotation.set(0, (Math.random() - 0.5) * 0.9, 0);
        m.scale.set(0.8, 0.3, sc);
      }
    }
    haloMat.opacity = damp(haloMat.opacity, boost ? 0.22 : run ? 0.04 + 0.04 * s01 : 0.04, kMid);

    // Boost: Kegel + Aura blenden weich ein/aus
    boostV = damp(boostV, boost ? 1 : 0, 1 - Math.exp(-8 * dt));
    const bv = boostV > 0.01;
    boostCone.visible = bv;
    boostCone2.visible = bv;
    aura.visible = bv;
    flare.visible = bv;
    if (bv) {
      const pulse = 1 + Math.sin(t * 22) * 0.06;
      coneMat.opacity = 0.3 * boostV;
      coneMat2.opacity = 0.14 * boostV;
      auraMat.opacity = 0.04 * boostV;
      // Schlieren fließen von der Spitze nach hinten, die Kegel drehen gegenläufig
      streakA.offset.y = (t * 2.6) % 1;
      streakB.offset.y = (t * 1.7) % 1;
      boostCone.scale.set(pulse, pulse, 1 + Math.sin(t * 15) * 0.08);
      boostCone.rotation.z = t * 5;
      boostCone2.scale.set(1.3 * pulse, 1.3 * pulse, 1.4);
      boostCone2.rotation.z = -t * 3;
      aura.scale.set(0.5 * pulse, 0.74 * pulse, 0.56 * pulse);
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
      m.position.set(0, 0.62, 0.15 + p * 2.4);
      m.scale.set(sc, sc, 1);
      m.material.color.copy(ringBase).multiplyScalar((1 - p) * (1 - p) * 0.4 * boostV);
    }

    emitTrails(dt, state, s01);

    // Blob-Schatten: Root-Transform (Höhe, Banking, Squash) kompensieren -> bleibt flach am Boden
    // (Boden = userData.groundY: Straße 0, Rampe/Zugdach höher; setzt player.ts)
    const rz = root.rotation.z;
    const h = root.position.y - ((root.userData.groundY as number | undefined) ?? 0);
    const oy = -h + 0.024;
    shadowMesh.position.set((oy * Math.sin(rz)) / root.scale.x, (oy * Math.cos(rz)) / root.scale.y, 0);
    shadowMesh.rotation.set(0, 0, -rz);
    const shrink = 0.78 * (1 - Math.min(0.6, (h / CFG.JUMP_H) * 0.6));
    shadowMesh.scale.set(shrink / root.scale.x, 1, shrink / root.scale.z);
  }

  function setSuit(id: SuitId): void {
    const def = SUITS[id] ?? SUITS.classic;
    const look = SUIT_LOOK[def.id];
    main.color.set(def.main);
    dark.color.set(def.main).multiplyScalar(0.55);
    accent.color.set(def.accent).multiplyScalar(0.84); // satiniert: das Licht hellt genug auf
    accent.emissive.set(def.accent);
    emblem.color.setHex(look.emblem);
    accent.emissiveIntensity = look.glow;
    trailMat.color.setHex(look.trail);
    arcMat.color.setHex(look.trail);
    haloMat.color.setHex(look.trail);
    coneMat.color.setHex(look.trail);
    coneMat2.color.setHex(look.trail);
    ringBase.setHex(look.trail);
    streakMat.color.setHex(look.trail).lerp(_white, 0.45).multiplyScalar(0.8);
    flareMat.color.setHex(look.trail).lerp(_white, 0.6);
    auraMat.color.setHex(look.trail);
  }
  setSuit('classic');
  update(1 / 60, 'idle', 0); // Grundpose setzen (Schatten-Erfassung, erster Frame)

  return { root, update, setSuit };
}

// ---- Hindernis-Modelle (Task 3, veredelt in Task 8) ----
// Alle Teile tragen Vertex-Farben und werden je Material-Art zu EINER Geometrie verschmolzen
// (Toon, Leuchten, Glas, Laser + eine Outline-Hülle) -> wenige Draw-Calls pro Hindernis.

type PartKind = 'toon' | 'glow' | 'glass' | 'laser' | 'leaf' | 'neon';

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
  /** Laub: weiche, stufenlose Licht-Rampe statt harter Cel-Stufen -> Kronen wirken rund, nicht kantig */
  leaf: THREE.MeshToonMaterial;
  /** Weicher Neon-Schein (additiv, Glow-Textur): Spurleisten, Scheinwerfer, Hover-Licht */
  neon: THREE.MeshBasicMaterial;
}
let PM: PartMats | null = null;

export function partMats(): PartMats {
  if (PM) return PM;
  PM = {
    toon: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), { halftone: 0.06 }),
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
    leaf: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true }), { soft: true, fuzz: 0xd9e8a0, fuzzStrength: 0.12, shade: 0xb9d2c8 }),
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
  // Blattmassen (Attribut `h`): Täler zwischen den Blattgruppen dunkler, Kuppen oben wärmer, Unterseite kühler
  const hA = g.getAttribute('h');
  const nA = g.getAttribute('normal');
  for (let i = 0; i < n; i++) {
    let r = _bc.r;
    let gr = _bc.g;
    let bl = _bc.b;
    if (hA) {
      const h = hA.getX(i);
      const ny = nA.getY(i);
      const up = Math.max(0, ny) * h;
      const dn = Math.max(0, -ny);
      const sh = 0.58 + 0.42 * h;
      r *= sh * (1 + 0.3 * up) * (1 - 0.22 * dn);
      gr *= sh * (1 + 0.2 * up) * (1 - 0.12 * dn);
      bl *= sh * (1 - 0.1 * up);
    }
    arr[i * 3] = r;
    arr[i * 3 + 1] = gr;
    arr[i * 3 + 2] = bl;
  }
  if (hA) g.deleteAttribute('h');
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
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
  private readonly lists: Record<PartKind, THREE.BufferGeometry[]> = { toon: [], glow: [], glass: [], laser: [], leaf: [], neon: [] };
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
  barrier: MergedPart[][];
  gate: MergedPart[][];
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
  const BLACK = 0x23292f;
  const YELLOW = 0xf4c45d;
  const IRON = 0x2f3a40;
  const STONE = 0xd9c7a3;
  const CREAM = 0xf3e6cc;
  const RED_B = 0xb94336;
  const PETROL = 0x397f7a;
  const HB = C.hoverBlue;

  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  // ================= Hindernisse je Stadtabschnitt (0 Promenade, 1 Boulevard, 2 Garten) =================
  // Gleiche Maße und Hitboxen für alle Varianten: niedrig + bunt = springen, Dach über der Spur = rutschen.
  const BV = CFG.BARRIER.vis;
  const G = CFG.GATE;
  const gx = 1.03;
  const barW = 2 * gx - 0.1;
  const WOOD = 0x9a6b3f;
  const WOOD_D = 0x74502e;
  const LEAF = [0x6b9148, 0x3f654c, 0x7da356];
  const ROSE = [0xc9483a, 0xe59aa8, 0xf3e6cc];
  const disc = sh.disc;

  // ---- Barriere 0: Marktkisten mit Obst ----
  const b0 = new PartBuilder(OUTLINE_W);
  const crate = (b: PartBuilder, x: number, y: number, w: number, h: number, d: number, ry = 0): void => {
    b.add('toon', WOOD, sh.box, x, y + h / 2, 0, w, h, d, 0, ry, 0, true);
    for (const k of [0.28, 0.72]) b.add('toon', WOOD_D, sh.box, x, y + h * k, 0, w + 0.012, 0.03, d + 0.012, 0, ry, 0);
  };
  const fruit = (b: PartBuilder, x: number, y: number, w: number, col: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      for (const z of [-0.09, 0.09]) b.add('toon', col, sh.sphere, x - w / 2 + ((i + 0.5) * w) / n, y + (((i + (z > 0 ? 1 : 0)) % 2) * 0.025), z, 0.088, 0.088, 0.088, 0, 0, 0, i % 2 === 0 && z > 0);
    }
  };
  crate(b0, -0.66, 0, 0.6, 0.36, 0.38);
  crate(b0, 0.66, 0, 0.6, 0.36, 0.38);
  crate(b0, 0, 0, 0.64, 0.36, 0.38);
  crate(b0, 0, 0.36, 0.54, 0.28, 0.36, 0.12);
  fruit(b0, -0.66, 0.41, 0.5, 0xf08a2a, 3); // Orangen
  fruit(b0, 0.66, 0.41, 0.5, 0xf4c45d, 3); // Zitronen
  fruit(b0, 0, 0.69, 0.44, 0xc9483a, 3); // Äpfel
  b0.add('toon', LEAF[0], sh.dodeca, -0.86, 0.5, 0.02, 0.07, 0.03, 0.06, 0.3, 0.4, 0);
  b0.add('toon', LEAF[0], sh.dodeca, 0.5, 0.5, -0.03, 0.07, 0.03, 0.06, 0.2, 1.4, 0);

  // ---- Barriere 1: Café-Tische und Lieferkisten ----
  const b1 = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    const x = s * 0.67;
    b1.add('toon', CREAM, disc, x, 0.33, 0, 0.29, 0.66, 0.29, 0, 0, 0, true); // Tischtuch bis zum Boden
    b1.add('toon', RED_B, disc, x, 0.675, 0, 0.31, 0.04, 0.31, 0, 0, 0, true); // Decke
    b1.add('toon', 0xe9dcc2, disc, x, 0.2, 0, 0.294, 0.05, 0.294); // Saum
    b1.add('toon', 0xffffff, sh.cyl, x - s * 0.1, 0.73, 0.06, 0.045, 0.07, 0.045); // Tasse
    b1.add('toon', PETROL, sh.cyl, x + s * 0.09, 0.76, -0.06, 0.05, 0.13, 0.05); // Kanne
    b1.add('toon', PETROL, sh.sphere, x + s * 0.09, 0.83, -0.06, 0.05, 0.03, 0.05);
  }
  b1.add('toon', 0xc9a36b, sh.box, 0, 0.21, 0, 0.56, 0.42, 0.38, 0, 0, 0, true); // Karton
  b1.add('toon', 0xe8d3ad, sh.box, 0, 0.21, 0, 0.09, 0.425, 0.385); // Klebeband
  b1.add('toon', PETROL, sh.box, 0.02, 0.57, 0, 0.44, 0.3, 0.34, 0, 0.18, 0, true); // Lieferkiste
  b1.add('toon', CREAM, sh.box, 0.02, 0.57, 0, 0.2, 0.12, 0.345, 0, 0.18, 0); // Etikett

  // ---- Barriere 2: niedrige Hecke im Steinbeet ----
  const b2 = new PartBuilder(OUTLINE_W);
  b2.add('toon', STONE, sh.box, 0, 0.07, 0, BV.w - 0.04, 0.14, 0.44, 0, 0, 0, true);
  b2.add('toon', LEAF[1], sh.box, 0, 0.42, 0, BV.w - 0.16, 0.56, 0.32, 0, 0, 0, true);
  for (let i = 0; i < 8; i++) {
    const x = -0.82 + i * 0.234;
    b2.add('toon', LEAF[i % 3], sh.dodeca, x, 0.69 + (i % 2) * 0.03, (i % 3) * 0.05 - 0.05, 0.17, 0.11, 0.17, i, i * 0.7, 0, i % 2 === 0);
    for (const z of [-1, 1]) {
      b2.add('toon', LEAF[(i + 1) % 3], sh.dodeca, x + 0.06, 0.4 + ((i * 3) % 4) * 0.07, z * 0.16, 0.13, 0.12, 0.06, i * 1.3, 0, i);
      if (i % 2 === 0) b2.add('toon', ROSE[(i / 2) % 3], sh.sphere, x - 0.03, 0.34 + ((i * 5) % 7) * 0.05, z * 0.19, 0.05, 0.05, 0.035);
    }
  }

  // ---- Tore: gemeinsamer Hinweis (zwei Pfeile nach unten) ----
  const chevrons = (g: PartBuilder, yTop: number, plate: number, ink: number): void => {
    g.add('toon', plate, sh.box, 0, yTop - 0.3, 0, 1.0, 0.82, 0.1, 0, 0, 0, true);
    for (const y of [yTop - 0.12, yTop - 0.44]) {
      for (const sd of [-1, 1]) g.add('glow', ink, sh.box, sd * 0.2, y, 0, 0.5, 0.075, 0.115, 0, 0, sd * 0.6);
    }
  };

  // ---- Tor 0: Marktstand mit gestreifter Stoffbahn quer über die Spur ----
  const g0 = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    g0.add('toon', STONE, sh.box, s * gx, 0.07, 0, 0.3, 0.14, 0.34, 0, 0, 0, true);
    g0.add('toon', WOOD, sh.cyl, s * gx, G.top / 2, 0, 0.055, G.top, 0.055, 0, 0, 0, true);
  }
  g0.add('toon', WOOD, sh.box, 0, G.top - 0.05, 0, 2 * gx + 0.24, 0.1, 0.12, 0, 0, 0, true);
  g0.add('toon', RED_B, sh.box, 0, G.top + 0.04, 0.22, 2 * gx + 0.3, 0.05, 0.6, 0.3, 0, 0, true); // Vordach
  const nS = 8;
  const sw = barW / nS;
  const sr = sw / 2;
  const cBot = G.visBottom + sr;
  for (let i = 0; i < nS; i++) {
    const x = -barW / 2 + (i + 0.5) * sw;
    const col = i % 2 === 0 ? RED_B : CREAM;
    g0.add('toon', col, sh.box, x, (cBot + G.top - 0.1) / 2, 0, sw, G.top - 0.1 - cBot, 0.05);
    g0.add('toon', col, disc, x, cBot, 0, sr, 0.05, sr, Math.PI / 2); // Bogenkante
  }
  chevrons(g0, 2.3, 0x2f5f5c, CREAM);

  // ---- Tor 1: großes Ladenschild zwischen zwei Laternen, Wimpel darunter ----
  const g1 = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    g1.add('toon', IRON, sh.cyl, s * gx, 0.1, 0, 0.11, 0.2, 0.11, 0, 0, 0, true);
    g1.add('toon', IRON, sh.cyl, s * gx, G.top / 2, 0, 0.045, G.top, 0.045, 0, 0, 0, true);
    g1.add('toon', IRON, sh.box, s * gx, G.top + 0.03, 0, 0.2, 0.04, 0.2);
    g1.add('glow', 0xffe2a8, sh.sphere, s * gx, G.top + 0.15, 0, 0.1);
  }
  g1.add('toon', IRON, sh.box, 0, G.top - 0.08, 0, 2 * gx, 0.05, 0.05);
  g1.add('toon', PETROL, sh.box, 0, 1.9, 0, barW, 1.9, 0.08, 0, 0, 0, true); // Schild 0.95 .. 2.85
  for (const y of [1.02, 2.78]) g1.add('toon', 0xd9aa52, sh.box, 0, y, 0, barW - 0.1, 0.035, 0.1);
  for (const sx of [-1, 1]) g1.add('toon', 0xd9aa52, sh.box, sx * (barW / 2 - 0.07), 1.9, 0, 0.035, 1.76, 0.1);
  chevrons(g1, 2.3, 0x2a5f5b, CREAM);
  const PEN = [RED_B, YELLOW, CREAM];
  for (let i = 0; i < 9; i++) {
    const x = -barW / 2 + (i + 0.5) * (barW / 9);
    g1.add('toon', PEN[i % 3], sh.box, x, 0.868, 0, 0.235, 0.235, 0.03, 0, 0, Math.PI / 4); // Spitze bei 0.70
  }

  // ---- Tor 2: Rosenbogen mit tief hängenden Ranken ----
  const g2 = new PartBuilder(OUTLINE_W);
  for (const s of [-1, 1]) {
    g2.add('toon', STONE, sh.box, s * gx, 0.07, 0, 0.3, 0.14, 0.34, 0, 0, 0, true);
    g2.add('toon', CREAM, sh.box, s * gx, G.top / 2, 0, 0.1, G.top, 0.1, 0, 0, 0, true);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + (s > 0 ? 0.8 : 0);
      g2.add('toon', LEAF[i % 3], sh.dodeca, s * gx + Math.cos(a) * 0.1, 0.5 + i * 0.5, Math.sin(a) * 0.1, 0.15, 0.13, 0.14, a, a, 0, true);
    }
  }
  g2.add('toon', CREAM, sh.box, 0, G.top - 0.03, 0, 2 * gx + 0.3, 0.1, 0.16, 0, 0, 0, true);
  g2.add('toon', LEAF[1], sh.box, 0, 1.97, 0, barW, 1.86, 0.1, 0, 0, 0, true); // dichte Laubwand 1.04 .. 2.9
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const k = r * 7 + c;
      const x = -barW / 2 + 0.14 + (c + (r % 2) * 0.5) * ((barW - 0.28) / 6.5);
      const y = 1.14 + r * 0.33;
      if (Math.abs(x) < 0.62 && y > 1.45 && y < 2.4) continue; // Hinweistafel frei lassen
      g2.add('toon', LEAF[k % 3], sh.dodeca, x, y, ((k * 7) % 5) * 0.012, 0.19, 0.17, 0.1, k, k * 0.7, 0);
      if (k % 4 === 1) for (const z of [-1, 1]) g2.add('toon', ROSE[(k >> 2) % 3], sh.sphere, x + 0.05, y + 0.04, z * 0.105, 0.065, 0.065, 0.04);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -barW / 2 + 0.1 + (i * (barW - 0.2)) / 7;
    const len = 0.16 + ((i * 5) % 4) * 0.045; // Ranken, Spitze nie unter 0.70
    g2.add('toon', LEAF[0], sh.box, x, 1.06 - len / 2, 0, 0.025, len, 0.025);
    g2.add('toon', LEAF[(i + 2) % 3], sh.dodeca, x, 1.06 - len, 0, 0.07, 0.07, 0.05, i, 0, i, false);
    if (i % 3 === 0) g2.add('toon', ROSE[i % 2], sh.sphere, x + 0.04, 1.0 - len / 2, 0.03, 0.045);
  }
  chevrons(g2, 2.3, WOOD, CREAM);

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
  const DARK = 0x2f6f6b; // Wagenkasten Petrol
  const DEEP = 0x243338; // Schürze
  const PLATE = 0x22313a; // Fensterband
  const STEEL = 0xe8d3ad; // Zierleisten Sand
  const RED = 0xc9483a; // Warnrot, matt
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
    t.add('toon', STEEL, sh.box, sx + s * 0.012, 2.66, SIDE_Z, 0.03, 0.1, SIDE_LEN - 0.6); // Stahlkante am Dach
    // Panzerplatten: je 3 schräge Krallen-Schlitze, mittlere Platte mit Bösewicht-Kern
    for (let i = 0; i < 4; i++) {
      const z = -4.2 + i * 2;
      t.add('toon', PLATE, sh.box, sx + s * 0.012, 1.8, z, 0.03, 1.2, 1.64);
      t.add('toon', STEEL, sh.box, sx + s * 0.02, 1.215, z, 0.03, 0.05, 1.64);
      t.add('toon', 0x4f6f78, sh.box, sx + s * 0.02, 2.05, z - 0.3, 0.02, 0.36, 0.5, 0, 0, 0); // Spiegelung im Fenster
    }
    // Böse Augen auf den Bug-Flanken: dunkle Braue, schräger roter Schlitz, Lichthof
    const px = s * (fx + nx * 0.014);
    const pz = fz + nz * 0.014;
    t.add('toon', DEEP, sh.box, px, 2.02, pz, fl * 0.9, 0.62, 0.02, 0, s * fry, 0);
    t.add('glow', 0xf4c45d, sh.box, s * (fx + nx * 0.03), 1.98, fz + nz * 0.03, fl * 0.6, 0.16, 0.02, 0, s * fry, 0);
    t.add('glow', 0xfff3d6, sh.box, s * (fx + nx * 0.04), 1.98, fz + nz * 0.04, fl * 0.36, 0.06, 0.02, 0, s * fry, 0);
    t.add('toon', STEEL, sh.box, s * (fx + nx * 0.02), 1.0, fz + nz * 0.02, fl * 0.9, 0.5, 0.03, 0, s * fry, 0); // Ramm-Platte
    t.add('glow', 0xff6b6b, sh.box, s * 0.62, 1.05, -half - 0.01, 0.3, 0.1, 0.03); // Rücklicht
  }
  t.add('toon', STEEL, sh.box, 0, 1.25, half + 0.01, 2 * TIP - 0.06, 1.7, 0.04); // Ramm-Klinge an der Bugspitze
  t.add('glow', RED, sh.box, 0, 1.25, half + 0.035, 0.06, 1.5, 0.02);
  t.add('toon', PLATE, sh.box, 0, 2.0, -half - 0.005, 1.5, 0.78, 0.02); // Heckklappe
  // Dach (Lauffläche): dunkle Platten mit blauen Leuchtkanten = sicherer Weg
  for (let i = 0; i < 6; i++) {
    t.add('toon', 0x3a4650, sh.box, 0, CFG.ROOF_H + 0.005, -4.6 + i * 1.84, i === 5 ? 0.86 : 1.36, 0.03, 1.62);
  }
  for (const s of [-1, 1]) t.add('glow', HB, sh.box, s * 0.72, CFG.ROOF_H + 0.012, SIDE_Z, 0.06, 0.03, SIDE_LEN - 0.4);
  // Roter Hover-Antrieb: Düsen + Schein auf dem Asphalt
  for (const z of [-3.8, 0, 3.8]) t.add('toon', DEEP, sh.cyl, 0, hover - 0.06, z, 0.62, 0.08, 0.62);
  t.add('glow', 0x70d8d0, sh.box, 0, hover - 0.02, 0, TV.w * 0.4, 0.04, TV.d - 2.8); // Schwebe-Schiene

  // Nur entgegenkommend: rote Warnstreifen, Front-Chevrons, glühende Augen, Lichtkegel am Boden (Front = +z)
  const o = new PartBuilder();
  for (const s of [-1, 1]) o.add('glow', C.warnRed, sh.box, s * (TV.w / 2 + 0.03), 2.5, 0, 0.02, 0.1, TV.d - 1.4);
  for (let i = 0; i < 3; i++) {
    const y = 0.75 + i * 0.22;
    for (const s of [-1, 1]) o.add('glow', YELLOW, sh.box, s * 0.14, y - 0.1, half + 0.05, 0.32, 0.07, 0.02, 0, 0, s * 0.55);
  }
  for (const s of [-1, 1]) o.add('glow', 0xffffff, sh.box, s * (fx + nx * 0.05), 1.98, fz + nz * 0.05, fl * 0.5, 0.1, 0.02, 0, s * fry, 0);
  o.add('glass', 0xf4c45d, plane, 0, 0.05, half + 3.4, TV.w * 0.9, 1, 6.4);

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
  r.add('toon', 0x46525c, sh.box, 0, q[0], q[1], 1.9, thick, slope, th, 0, 0, true); // Fahrbahn
  // Plattform oben (liegt auf dem Dach)
  r.add('toon', 0x46525c, sh.box, 0, RH - 0.03, zTop - 0.5, 1.7, 0.06, 1.0, 0, 0, 0, true);
  // Leuchtende Seitenkanten
  for (const s of [-1, 1]) {
    q = onRamp(0.5, 0.04);
    r.add('glow', 0x70d8d0, sh.box, s * 0.92, q[0], q[1], 0.05, 0.06, slope, th);
  }
  // Pfeile (Chevrons) zeigen bergauf
  for (let i = 0; i < 4; i++) {
    const u = 0.14 + i * 0.22;
    for (const s of [-1, 1]) {
      const d = 0.17; // Arm-Mitte liegt etwas bergab
      q = onRamp(u + d / slope, 0.015);
      r.add('glow', YELLOW, sh.box, s * 0.22, q[0], q[1], 0.56, 0.03, 0.14, th, -s * 0.66, 0);
    }
  }
  // Stützen
  for (const u of [0.2, 0.45, 0.7]) {
    const y = RH * (1 - u) - thick;
    const z = zTop + RL * u;
    for (const s of [-1, 1]) r.add('toon', IRON, sh.box, s * 0.7, y / 2, z, 0.14, y, 0.14, 0, 0, 0, true);
  }
  // Warnschwelle unten
  r.add('toon', BLACK, sh.box, 0, 0.02, zTop + RL + 0.25, 1.9, 0.04, 0.5);
  for (let i = 0; i < 6; i++) r.add('toon', YELLOW, sh.box, -0.79 + i * 0.316, 0.025, zTop + RL + 0.25, 0.15, 0.045, 0.5, 0, 0.6, 0);

  OS = {
    barrier: [b0.build(), b1.build(), b2.build()],
    gate: [g0.build(), g1.build(), g2.build()],
    train: t.build(),
    trainOncoming: o.build(),
    ramp: r.build(),
  };
  plane.dispose();
  strip.dispose();
  bodyGeo.dispose();
  return OS;
}

// ---- Späte Hindernisse: Graf Finsters Technik (Graphit, Rot nur als Energie) ----
function boxAt(w: number, h: number, d: number, x: number, y: number, z: number, rz = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

function mergedMesh(list: THREE.BufferGeometry[], mat: THREE.Material): THREE.Mesh {
  const geo = mergeGeometries(list);
  if (!geo) throw new Error('rigs: mergeGeometries fehlgeschlagen');
  for (const g of list) g.dispose();
  return new THREE.Mesh(geo, mat);
}

let lateMats: { dark: THREE.MeshToonMaterial; red: THREE.MeshBasicMaterial; veil: THREE.MeshBasicMaterial } | null = null;
function lateM(): NonNullable<typeof lateMats> {
  if (!lateMats) {
    lateMats = {
      dark: new THREE.MeshToonMaterial({ color: 0x2a2f3c }),
      red: new THREE.MeshBasicMaterial({ color: 0xff3340 }),
      veil: new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }),
    };
  }
  return lateMats;
}

/** Sperrgitter: Rahmen über die ganze Spur mit rotem Energie-Vorhang. Kein Drüber, kein Drunter. Ursprung = Bodenmitte. */
function buildPylon(): THREE.Object3D {
  const V = CFG.PYLON.vis;
  const M = lateM();
  const root = new THREE.Group();
  root.name = 'pylon';
  const px = V.w / 2 - 0.14;
  const dark = mergedMesh(
    [
      boxAt(0.28, V.h, V.d, -px, V.h / 2, 0),
      boxAt(0.28, V.h, V.d, px, V.h / 2, 0),
      boxAt(V.w + 0.2, 0.3, V.d + 0.1, 0, V.h + 0.05, 0),
      boxAt(0.62, 0.22, V.d + 0.3, -px, 0.11, 0),
      boxAt(0.62, 0.22, V.d + 0.3, px, 0.11, 0),
    ],
    M.dark,
  );
  // gekreuzte Energie-Balken + Warnlichter: von weitem als "gesperrt" lesbar
  const inner = V.w - 0.56;
  const diag = Math.hypot(inner, V.h - 0.5);
  const ang = Math.atan2(V.h - 0.5, inner);
  const red = mergedMesh(
    [
      boxAt(diag, 0.12, 0.08, 0, V.h / 2, 0, ang),
      boxAt(diag, 0.12, 0.08, 0, V.h / 2, 0, -ang),
      boxAt(inner, 0.1, 0.08, 0, 0.3, 0),
      boxAt(inner, 0.1, 0.08, 0, V.h - 0.2, 0),
      boxAt(0.3, 0.3, 0.3, -px, V.h + 0.32, 0, Math.PI / 4),
      boxAt(0.3, 0.3, 0.3, px, V.h + 0.32, 0, Math.PI / 4),
    ],
    M.red,
  );
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(inner, V.h - 0.1).translate(0, V.h / 2 + 0.05, 0), M.veil);
  root.add(dark, red, veil);
  groundShadow(root, V.w + 0.4, 1.2);
  return root;
}

/** Störfeld: lange Bodenplatte mit roten Energie-Zacken. Nur mit einem frühen Sprung zu schaffen. Ursprung = Bodenmitte. */
function buildField(): THREE.Object3D {
  const V = CFG.FIELD.vis;
  const M = lateM();
  const root = new THREE.Group();
  root.name = 'field';
  const dark = mergedMesh(
    [boxAt(V.w, 0.1, V.d, 0, 0.05, 0), boxAt(V.w + 0.16, 0.16, 0.22, 0, 0.08, -V.d / 2), boxAt(V.w + 0.16, 0.16, 0.22, 0, 0.08, V.d / 2)],
    M.dark,
  );
  const reds: THREE.BufferGeometry[] = [boxAt(0.08, 0.04, V.d, -V.w / 2 + 0.1, 0.12, 0), boxAt(0.08, 0.04, V.d, V.w / 2 - 0.1, 0.12, 0)];
  // Zacken-Reihen quer über die Platte
  for (let k = 0; k < 7; k++) {
    const z = -V.d / 2 + 0.35 + (k * (V.d - 0.7)) / 6;
    for (let i = 0; i < 4; i++) {
      const c = new THREE.ConeGeometry(0.11, V.h - 0.08 - (i % 2) * 0.08, 4);
      c.translate(-V.w / 2 + 0.36 + i * ((V.w - 0.72) / 3) + (k % 2 ? 0.12 : -0.12), 0.1 + (V.h - 0.08) / 2, z);
      reds.push(c.toNonIndexed());
    }
  }
  const boxes = reds.slice(0, 2).map((g) => g.toNonIndexed());
  const red = mergedMesh([...boxes, ...reds.slice(2)], M.red);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(V.w - 0.2, V.d - 0.2).rotateX(-Math.PI / 2).translate(0, 0.2, 0), M.veil);
  root.add(dark, red, veil);
  return root;
}

/** Barriere: Laser-Gitter, Ursprung = Bodenmitte. */
function buildBarrier(zone = 0): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'barrier';
  instantiate(obstacleShared().barrier[zone % 3], root);
  groundShadow(root, CFG.BARRIER.vis.w + 0.5, 1.3);
  return root;
}

/** Tor: Ranken-Torbogen über die Spur, Ursprung = Bodenmitte. */
function buildGate(zone = 0): THREE.Object3D {
  const root = new THREE.Group();
  root.name = 'gate';
  instantiate(obstacleShared().gate[zone % 3], root);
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
    armor: applyComic(new THREE.MeshToonMaterial({ color: 0xffffff, map: armorTexture() }), { rim: RIM.villain, rimStrength: 0.3, rimEdge: 0.7, soft: true, spec: 0xb8c4d8, specStrength: 0.26, gloss: 22, shade: 0xb0a8d8 }),
    // Kanten-Highlights: leicht selbstleuchtend, damit die Segmente auch im Schatten lesbar bleiben
    edge: applyComic(new THREE.MeshToonMaterial({ color: C.villainEdge, emissive: C.villainEdge, emissiveIntensity: 0.3 }), { rim: RIM.villain, rimStrength: 0.3, soft: true, spec: 0xdde8ff, specStrength: 0.3, gloss: 30 }),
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

// ---- Sammelobjekt: goldener Blitz mit Dicke (eine Geometrie, Vertex-Farben, ein Material) ----
// world.ts nutzt Geometrie + Material des Meshes für ein InstancedMesh (1 Draw-Call für alle Münzen).
let coinGeo: THREE.BufferGeometry | null = null;
let coinMat: THREE.MeshToonMaterial | null = null;

function buildCoin(): THREE.Object3D {
  if (!coinGeo || !coinMat) {
    // Blitz mit klarer Dicke: extrudierte Zickzack-Form mit schmaler Fase. Flächen in Energiegold (oben heller),
    // Kanten dunkler -> die Form bleibt auch von der Seite und aus der Ferne als Blitz lesbar.
    const sh = new THREE.Shape();
    const P: [number, number][] = [
      [0.15, 0.38],
      [-0.23, -0.05],
      [-0.03, -0.05],
      [-0.15, -0.38],
      [0.23, 0.09],
      [0.04, 0.09],
    ];
    sh.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length; i++) sh.lineTo(P[i][0], P[i][1]);
    sh.closePath();
    const g0 = new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 1 });
    g0.translate(0, 0, -0.065);
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const col = new Float32Array(p.count * 3);
    const top = new THREE.Color(0xffe6a0);
    const mid = new THREE.Color(0xf4c45d);
    const side = new THREE.Color(0xc48a2e);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const face = Math.abs(n.getZ(i));
      c.copy(mid).lerp(top, clamp((p.getY(i) + 0.05) / 0.4, 0, 1) * 0.8);
      c.lerp(side, 1 - clamp((face - 0.3) / 0.5, 0, 1));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    coinGeo = g;
    coinMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: 0xf4c45d,
      emissiveIntensity: 0.28,
    });
  }
  return new THREE.Mesh(coinGeo, coinMat);
}

// ---- Power-Ups (Task 9): 4 Modelle, je Form + Farbe klar unterscheidbar ----
// Toon + Outline über PartBuilder (geteilte Materialien, Vertex-Farben) -> je Modell 2–3 Draw-Calls.
export const POWER_COLORS: Record<PowerId, number> = {
  boost: 0xd9482b, // Chili rot
  magnet: 0x3f74b8, // Hufeisen blau
  shield: 0x45b8b0, // Stadtwappen petrol-cyan
  double: 0x9a5fb8, // Doppel-Blitz violett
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
    // Feurige Chili vom Markt: gebogene Schote, grüner Stiel, kleine Flamme an der Spitze = Tempo
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10; // 0 Spitze .. 1 Schulter
      prof.push(new THREE.Vector2(0.012 + 0.17 * Math.pow(Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.5), 0.75) * (u > 0.9 ? 1 - (u - 0.9) * 3.5 : 1), -0.5 + u * 0.9));
    }
    const pod = new THREE.LatheGeometry(prof, 12);
    const pp = pod.getAttribute('position');
    for (let i = 0; i < pp.count; i++) {
      const d = 0.4 - pp.getY(i); // Abstand von der Schulter: Spitze schwingt zur Seite
      pp.setX(i, pp.getX(i) + d * d * 0.42);
    }
    pod.computeVertexNormals();
    b.add('toon', col, pod, -0.12, 0, 0, 1, 1, 1, 0, 0, 0, true);
    pod.dispose();
    b.add('toon', 0x4f8a3c, sh.cone, -0.12, 0.44, 0, 0.13, 0.12, 0.13, 0, 0, 0, true); // Kelch
    b.add('toon', 0x3f654c, sh.cyl, -0.15, 0.56, 0, 0.035, 0.16, 0.035, 0, 0, 0.4, true); // Stiel
    for (const sz of [-1, 1]) b.add('glow', 0xffe3c2, sh.sphere, -0.13, 0.2, sz * 0.165, 0.03, 0.11, 0.015); // Glanz
    b.add('glow', 0xf4c45d, sh.cone, 0.3, -0.56, 0, 0.08, 0.22, 0.08, 0, 0, 2.5);
    b.add('glow', 0xfff3c0, sh.cone, 0.28, -0.53, 0, 0.045, 0.13, 0.045, 0, 0, 2.5);
  } else if (kind === 'magnet') {
    // Hufeisen-Magnet: blauer Bogen, cremefarbene Pole, goldene Funken dazwischen
    const arc = new THREE.TorusGeometry(0.24, 0.1, 8, 18, Math.PI);
    b.add('toon', col, arc, 0, 0.08, 0, 1, 1, 1, 0, 0, 0, true);
    for (const sx of [-1, 1]) {
      b.add('toon', col, sh.cyl, sx * 0.24, -0.08, 0, 0.1, 0.32, 0.1, 0, 0, 0, true);
      b.add('toon', 0xf3e6cc, sh.cyl, sx * 0.24, -0.3, 0, 0.105, 0.14, 0.105, 0, 0, 0, true);
      b.add('toon', 0xd9aa52, sh.cyl, sx * 0.24, -0.225, 0, 0.108, 0.025, 0.108); // Goldband
      b.add('glow', 0xffffff, sh.sphere, sx * 0.2, 0.2, 0.09, 0.03, 0.08, 0.02, 0, 0, -sx * 0.5); // Glanz
      b.add('glow', 0xf4c45d, sh.bolt, sx * 0.1, -0.36, 0, 1.0, 0.7, 1, 0, 0, sx * 1.2);
    }
    arc.dispose();
  } else if (kind === 'shield') {
    // Stadtwappen: petrolfarbener Schild mit Goldrand und Blitz
    const outer = new THREE.ExtrudeGeometry(shieldShape(0.34, 0.3), { depth: 0.1, bevelEnabled: false });
    outer.translate(0, 0.05, -0.05);
    const inner = new THREE.ExtrudeGeometry(shieldShape(0.27, 0.235), { depth: 0.02, bevelEnabled: false });
    inner.translate(0, 0.06, 0.05);
    b.add('toon', 0xd9aa52, outer, 0, 0, 0, 1, 1, 1, 0, 0, 0, true);
    b.add('toon', col, inner, 0, 0, 0);
    b.add('toon', col, inner, 0, 0, 0, 1, 1, 1, 0, Math.PI, 0);
    b.add('glow', 0xfff3d6, sh.bolt, 0, 0.04, 0.075, 2.4, 2.4, 1);
    b.add('glow', 0xfff3d6, sh.bolt, 0, 0.04, -0.075, 2.4, 2.4, 1, 0, Math.PI, 0);
    outer.dispose();
    inner.dispose();
  } else {
    // 2x: zwei dicke Gold-Blitze (wie die Sammel-Blitze) im violetten Reif
    buildCoin();
    const ring = new THREE.TorusGeometry(0.44, 0.055, 8, 28);
    b.add('toon', col, ring, 0, 0, 0, 1, 1, 1, 0, 0, 0, true);
    if (coinGeo) {
      const bolt = coinGeo.clone();
      bolt.deleteAttribute('color'); // der Baukasten färbt selbst
      b.add('toon', 0xf4c45d, bolt, -0.13, 0.03, 0.03, 0.72, 0.72, 0.9, 0, 0, 0.12, true);
      b.add('toon', 0xffd98a, bolt, 0.14, -0.03, -0.03, 0.72, 0.72, 0.9, 0, 0, 0.12, true);
      bolt.dispose();
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      b.add('toon', 0xd9aa52, sh.sphere, Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0, 0.07, 0.07, 0.07);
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
  add(new THREE.ShapeGeometry(star), 0.12, null, -0.28);
  add(new THREE.PlaneGeometry(1.7, 1.7), 0.5, glowTexture(), -0.25);
  const beam = add(new THREE.PlaneGeometry(0.8, 4), 0.3, glowTexture(), -0.3);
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
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 6, 32).rotateX(Math.PI / 2), rimMat);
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
  const magRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.028, 6, 32).rotateX(Math.PI / 2), magMat);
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
      fillMat.color.setHex(em ? 0x2f6bff : 0x70d8d0);
      gridMat.color.setHex(em ? 0x93c5fd : 0xa5f3fc);
      rimMat.color.setHex(em ? 0x60a5fa : 0x70d8d0);
      // Dünne Kontur statt voller Kugel: Füllung fast durchsichtig, nur beim Zünden kurz ein heller Impuls
      const kick = shield > 0 ? (1 - domeV) * 0.45 : 0;
      fillMat.opacity = (em ? 0.09 : 0.06) * a + kick;
      gridMat.opacity = (em ? 0.4 : 0.26) * a;
      rimMat.opacity = 0.6 * a;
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
  barrier: (zone = 0) => castShadows(buildBarrier(zone)),
  gate: (zone = 0) => castShadows(buildGate(zone)),
  train: () => castShadows(buildTrain()),
  pylon: () => castShadows(buildPylon()),
  field: () => buildField(),
  coin: buildCoin,
  powerup: buildPowerup,
};
