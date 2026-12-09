// Form-Werkzeug für Bali: Körper werden als Abstandsfelder (SDF) modelliert und mit Marching Cubes
// zu glatten Netzen vernetzt. So entstehen echte, verschmolzene Formen (Brauenwulst, Schnauze, Muskeln)
// statt aneinander gesteckter Kugeln. Läuft nur beim Bau der Figur, nie im Spiel-Loop.
import * as THREE from 'three';
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

export type Sdf = (x: number, y: number, z: number) => number;

// ---- Grundformen ----
/** Ellipsoid um (cx, cy, cz) mit Halbachsen (rx, ry, rz). */
export function ell(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Sdf {
  const ix = 1 / rx;
  const iy = 1 / ry;
  const iz = 1 / rz;
  return (x, y, z) => {
    const px = (x - cx) * ix;
    const py = (y - cy) * iy;
    const pz = (z - cz) * iz;
    const k0 = Math.sqrt(px * px + py * py + pz * pz);
    const k1 = Math.sqrt(px * px * ix * ix + py * py * iy * iy + pz * pz * iz * iz);
    return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
  };
}

/** Kapsel von a nach b, Radius läuft von ra nach rb. */
export function cap(ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb = ra): Sdf {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const il = 1 / (dx * dx + dy * dy + dz * dz);
  return (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    let h = (px * dx + py * dy + pz * dz) * il;
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    const qx = px - dx * h;
    const qy = py - dy * h;
    const qz = pz - dz * h;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * h);
  };
}

/** Abgerundeter Quader um (cx, cy, cz), Halbmaße (hx, hy, hz), Kantenradius r. */
export function rbox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r: number): Sdf {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + r;
    const qy = Math.abs(y - cy) - hy + r;
    const qz = Math.abs(z - cz) - hz + r;
    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    const oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}

/** Form um den Punkt (cx, cy, cz) drehen (Euler XYZ, rad). */
export function rot(f: Sdf, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Sdf {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).invert().elements;
  return (x, y, z) => {
    const px = x - cx;
    const py = y - cy;
    const pz = z - cz;
    return f(cx + m[0] * px + m[4] * py + m[8] * pz, cy + m[1] * px + m[5] * py + m[9] * pz, cz + m[2] * px + m[6] * py + m[10] * pz);
  };
}

/** An der Mittelebene (x = 0) spiegeln: f wird nur für x >= 0 beschrieben. */
export function mirror(f: Sdf): Sdf {
  return (x, y, z) => f(Math.abs(x), y, z);
}

// ---- Verknüpfungen ----
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
export function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}
/** Weiche Vereinigung mehrerer Formen (k = Breite der Verschmelzung). */
export function blend(k: number, ...fs: Sdf[]): Sdf {
  return (x, y, z) => {
    let d = fs[0](x, y, z);
    for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k);
    return d;
  };
}
/** Weiches Ausschneiden: a ohne b. */
export function carve(a: Sdf, b: Sdf, k: number): Sdf {
  return (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
}
/** Schale: Oberfläche von `base` um `t` aufgedickt, begrenzt auf `region` (abgerundete Kante k). */
export function shell(base: Sdf, t: number, region: Sdf, k = 0.004): Sdf {
  return (x, y, z) => smax(base(x, y, z) - t, region(x, y, z), k);
}
export function grow(f: Sdf, t: number): Sdf {
  return (x, y, z) => f(x, y, z) - t;
}

const _g = new THREE.Vector3();
/** Flächen-Normale (Gradient) der Form in p. */
export function gradient(f: Sdf, x: number, y: number, z: number, out = _g): THREE.Vector3 {
  const e = 0.0015;
  return out.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
}
/** Punkt auf die Oberfläche der Form ziehen (plus `lift` nach außen). */
export function snap(f: Sdf, p: THREE.Vector3, lift = 0): THREE.Vector3 {
  for (let i = 0; i < 8; i++) {
    const d = f(p.x, p.y, p.z) - lift;
    if (Math.abs(d) < 1e-5) break;
    gradient(f, p.x, p.y, p.z);
    p.addScaledVector(_g, -d);
  }
  return p;
}

export interface MeshOpts {
  /** Farbe je Punkt (Vertex-Farben); ohne: kein Farb-Attribut */
  color?: (x: number, y: number, z: number, n: THREE.Vector3, out: THREE.Color) => void;
  /** Dreiecke weglassen, deren Mitte tiefer als `cullEps` in dieser Form steckt (verdeckte Flächen) */
  cull?: Sdf;
  cullEps?: number;
}

/**
 * Abstandsfeld vernetzen. `box` = [x0, y0, z0, x1, y1, z1], `cell` = Kantenlänge einer Zelle (m).
 * Ergebnis: indiziertes Netz mit weichen Normalen aus dem Feld.
 */
let detail = 1;
/** Detailstufe: 1 = fein (Nahansicht); größere Werte vergröbern Zellen und Schlauch-Segmente (Fernansicht). */
export function setDetail(q: number): void {
  detail = q;
}
export function getDetail(): number {
  return detail;
}

export function sculpt(f: Sdf, box: readonly number[], cell0: number, o: MeshOpts = {}): THREE.BufferGeometry {
  const cell = cell0 * detail;
  const nx = Math.max(2, Math.ceil((box[3] - box[0]) / cell) + 1);
  const ny = Math.max(2, Math.ceil((box[4] - box[1]) / cell) + 1);
  const nz = Math.max(2, Math.ceil((box[5] - box[2]) / cell) + 1);
  const val = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) {
    const z = box[2] + k * cell;
    for (let j = 0; j < ny; j++) {
      const y = box[1] + j * cell;
      for (let a = 0; a < nx; a++, i++) val[i] = f(box[0] + a * cell, y, z);
    }
  }
  const sx = 1;
  const sy = nx;
  const sz = nx * ny;
  const edgeVert = new Int32Array(nx * ny * nz * 3).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const n = new THREE.Vector3();
  const c = new THREE.Color();
  // Ecken eines Würfels (Marching-Cubes-Reihenfolge) und die 12 Kanten als (Ecke, Achse)
  const cx = [0, 1, 1, 0, 0, 1, 1, 0];
  const cy = [0, 0, 1, 1, 0, 0, 1, 1];
  const cz = [0, 0, 0, 0, 1, 1, 1, 1];
  const eA = [0, 1, 3, 0, 4, 5, 7, 4, 0, 1, 2, 3];
  const eAxis = [0, 1, 0, 1, 0, 1, 0, 1, 2, 2, 2, 2];
  const ev = new Int32Array(12);

  const vertex = (a: number, j: number, k: number, axis: number): number => {
    const node = a + j * sy + k * sz;
    const key = node * 3 + axis;
    let v = edgeVert[key];
    if (v >= 0) return v;
    const node2 = node + (axis === 0 ? sx : axis === 1 ? sy : sz);
    const v0 = val[node];
    const v1 = val[node2];
    const t = Math.abs(v0 - v1) > 1e-12 ? v0 / (v0 - v1) : 0.5;
    const x = box[0] + (a + (axis === 0 ? t : 0)) * cell;
    const y = box[1] + (j + (axis === 1 ? t : 0)) * cell;
    const z = box[2] + (k + (axis === 2 ? t : 0)) * cell;
    gradient(f, x, y, z, n);
    v = pos.length / 3;
    pos.push(x, y, z);
    nor.push(n.x, n.y, n.z);
    if (o.color) {
      o.color(x, y, z, n, c);
      col.push(c.r, c.g, c.b);
    }
    edgeVert[key] = v;
    return v;
  };

  const eps = o.cullEps ?? 0.002;
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let a = 0; a < nx - 1; a++) {
        const base = a + j * sy + k * sz;
        let cube = 0;
        for (let q = 0; q < 8; q++) if (val[base + cx[q] + cy[q] * sy + cz[q] * sz] < 0) cube |= 1 << q;
        const bits = edgeTable[cube];
        if (bits === 0) continue;
        for (let e = 0; e < 12; e++) {
          if (bits & (1 << e)) {
            const q = eA[e];
            ev[e] = vertex(a + cx[q], j + cy[q], k + cz[q], eAxis[e]);
          }
        }
        for (let t = cube * 16; triTable[t] !== -1; t += 3) {
          const i0 = ev[triTable[t]];
          let i1 = ev[triTable[t + 1]];
          let i2 = ev[triTable[t + 2]];
          if (i0 === i1 || i1 === i2 || i0 === i2) continue;
          const ax = pos[i0 * 3];
          const ay = pos[i0 * 3 + 1];
          const az = pos[i0 * 3 + 2];
          const ux = pos[i1 * 3] - ax;
          const uy = pos[i1 * 3 + 1] - ay;
          const uz = pos[i1 * 3 + 2] - az;
          const vx = pos[i2 * 3] - ax;
          const vy = pos[i2 * 3 + 1] - ay;
          const vz = pos[i2 * 3 + 2] - az;
          if (o.cull && o.cull(ax + (ux + vx) / 3, ay + (uy + vy) / 3, az + (uz + vz) / 3) < -eps) continue;
          // Wicklung an der Feld-Normale ausrichten
          const fx = uy * vz - uz * vy;
          const fy = uz * vx - ux * vz;
          const fz = ux * vy - uy * vx;
          if (fx * nor[i0 * 3] + fy * nor[i0 * 3 + 1] + fz * nor[i0 * 3 + 2] < 0) {
            const s = i1;
            i1 = i2;
            i2 = s;
          }
          idx.push(i0, i1, i2);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (o.color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// ---- Schläuche (Paspeln, Locken, Strähnen) ----
const _t = new THREE.Vector3();
const _n = new THREE.Vector3();
const _b = new THREE.Vector3();
const _p = new THREE.Vector3();
const _prev = new THREE.Vector3();

export interface TubeOpts {
  radial?: number;
  /** Querschnitt gestaucht (1 = rund) entlang der Binormalen */
  flat?: number;
  /** Farbe je Vertex: u = Längsanteil 0..1, n = Normale */
  color?: (u: number, n: THREE.Vector3, out: THREE.Color) => void;
  /** UV: u um den Schlauch, v entlang (× vScale) */
  vScale?: number;
}

/**
 * Schlauch durch `pts` (bereits glatt abgetastet) mit Radius je Punkt. Enden laufen spitz zu, wenn der Radius dort 0 ist.
 * Liefert ein indiziertes Netz mit Position, Normale, UV und optional Farbe.
 */
export function tube(pts: readonly THREE.Vector3[], radius: (u: number) => number, o: TubeOpts = {}): THREE.BufferGeometry {
  const m = pts.length;
  const rs = Math.max(3, Math.round((o.radial ?? 6) / Math.sqrt(detail)));
  const flat = o.flat ?? 1;
  const pos = new Float32Array(m * (rs + 1) * 3);
  const nor = new Float32Array(m * (rs + 1) * 3);
  const uv = new Float32Array(m * (rs + 1) * 2);
  const col = o.color ? new Float32Array(m * (rs + 1) * 3) : null;
  const c = new THREE.Color();
  let len = 0;
  for (let i = 0; i < m; i++) {
    const u = i / (m - 1);
    _t.subVectors(pts[Math.min(m - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    if (i === 0) {
      // Start-Rahmen: beliebige Achse quer zur Tangente
      _n.set(Math.abs(_t.y) < 0.9 ? 0 : 1, Math.abs(_t.y) < 0.9 ? 1 : 0, 0);
      _b.crossVectors(_t, _n).normalize();
      _n.crossVectors(_b, _t).normalize();
    } else {
      // Rahmen mitführen (ohne Verdrehen)
      _b.crossVectors(_prev, _t);
      const s = _b.length();
      if (s > 1e-6) {
        _b.divideScalar(s);
        _n.applyAxisAngle(_b, Math.asin(Math.min(1, s)) * (_prev.dot(_t) < 0 ? -1 : 1));
      }
      _n.addScaledVector(_t, -_n.dot(_t)).normalize();
      _b.crossVectors(_t, _n).normalize();
      len += pts[i].distanceTo(pts[i - 1]);
    }
    _prev.copy(_t);
    const r = radius(u);
    for (let j = 0; j <= rs; j++) {
      const a = (j / rs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a) * flat;
      const k = (i * (rs + 1) + j) * 3;
      _p.copy(_n).multiplyScalar(ca).addScaledVector(_b, sa);
      pos[k] = pts[i].x + _p.x * r;
      pos[k + 1] = pts[i].y + _p.y * r;
      pos[k + 2] = pts[i].z + _p.z * r;
      _p.copy(_n).multiplyScalar(ca * flat).addScaledVector(_b, Math.sin(a)).normalize();
      nor[k] = _p.x;
      nor[k + 1] = _p.y;
      nor[k + 2] = _p.z;
      const q = (i * (rs + 1) + j) * 2;
      uv[q] = j / rs;
      uv[q + 1] = len * (o.vScale ?? 1);
      if (col) {
        (o.color as NonNullable<TubeOpts['color']>)(u, _p, c);
        col[k] = c.r;
        col[k + 1] = c.g;
        col[k + 2] = c.b;
      }
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < m - 1; i++) {
    for (let j = 0; j < rs; j++) {
      const a = i * (rs + 1) + j;
      const b2 = a + rs + 1;
      idx.push(a, a + 1, b2, a + 1, b2 + 1, b2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** Glatte Kurve durch Stützpunkte, in `n` Schritten abgetastet. */
export function curve(ctrl: readonly THREE.Vector3[], n0: number): THREE.Vector3[] {
  const n = Math.max(3, Math.round(n0 / detail));
  return new THREE.CatmullRomCurve3(ctrl as THREE.Vector3[], false, 'centripetal').getPoints(n);
}

export const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
