// Welt: Chunk-Pool und Fahrbahn (Task 1), Muster-Spawner + Hindernis-Pools (Task 3),
// Münzen + Power-Up (Task 5), Solarpunk-Kulisse, Zonen, Krümmung, Zugdächer + Rampen (Task 8),
// 4 Pickup-Typen, Magnet, Headstart-Räumung (Task 9).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG, ZONES } from './config';
import { CURVE, PartBuilder, applyCurve, partMats, stripGeometry, type AssetFactory } from './rigs';
import type { Player } from './player';
import { banner } from './fx';
import { POWER_IDS, type PowerId } from './powerups';
import { applyComic, applyGroundShadow } from './visuals/comicMaterial';
import { asphaltTexture } from './visuals/textures';
import { createSky, type Sky } from './visuals/sky';

const L = CFG.CHUNK_LEN;
const HALF_ROAD = CFG.ROAD_W / 2;
const EDGE_X = 1.5 * CFG.LANE_W + 0.12; // Randlinie knapp ausserhalb der aeusseren Spur
const RECYCLE_Z = CFG.CHUNK_LEN + 8;

// =====================================================================
// Kulisse (Task 8): je Zone 3 Varianten, jede = Fahrbahn + Deko, zu 3 Geometrien verschmolzen
// (Toon, Leuchten, Glas). Chunks tauschen beim Recycling nur die Geometrie-Referenz.
// =====================================================================

interface ChunkSet {
  toon: THREE.BufferGeometry | null;
  glow: THREE.BufferGeometry | null;
  glass: THREE.BufferGeometry | null;
  leaf: THREE.BufferGeometry | null;
  neon: THREE.BufferGeometry | null;
}
interface Chunk {
  group: THREE.Group;
  road: THREE.Mesh; // Asphalt mit Textur, empfängt die echten Schatten
  toon: THREE.Mesh;
  glow: THREE.Mesh;
  glass: THREE.Mesh;
  leaf: THREE.Mesh; // Laub (weiche Licht-Rampe)
  neon: THREE.Mesh; // additiver Lichtschein (Spurleisten, Laternen)
}

/** Ein Chunk deckt lokal z ∈ [-CHUNK_LEN, 0] ab; group.position.z = Vorderkante (Richtung Kamera). */
const chunks: Chunk[] = [];
let frontIdx = 0; // Index des am weitesten entfernten Chunks (kleinstes z)
const VARIANTS = 3;
const zoneSets: ChunkSet[][] = []; // [zone][variant]
let worldDist = 0; // zuletzt bekannte Distanz (für Zonen-Wahl beim Recycling)

// Deterministischer Zufall beim Bau (Varianten sehen bei jedem Start gleich aus)
let seed = 1;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const rr = (a: number, b: number): number => a + (b - a) * rnd();

// Einheits-Geometrien für den Bau (nur Init)
function makeTrunk(): THREE.BufferGeometry {
  // Leicht geschwungener Stamm, Höhe 1, nach oben verjüngt
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 0.33, 0.02),
    new THREE.Vector3(-0.045, 0.68, -0.02),
    new THREE.Vector3(0.03, 1, 0.03),
  ]);
  const SEG = 6;
  const RAD = 7;
  const g = new THREE.TubeGeometry(curve, SEG, 0.075, RAD, false);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (RAD + 1)) / SEG;
    curve.getPointAt(t, c);
    const k = 1.35 - 0.8 * t + 0.5 * Math.max(0, 0.12 - t) * 8; // Stammfuß läuft breit in den Boden
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
  }
  g.computeVertexNormals();
  return g;
}
function makeVine(): THREE.BufferGeometry {
  // Ranke: hängt von y = 0 bis -1, leicht gewellt
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, -0.3, 0.03),
    new THREE.Vector3(-0.04, -0.65, -0.02),
    new THREE.Vector3(0.02, -1, 0.02),
  ]);
  return new THREE.TubeGeometry(curve, 5, 0.03, 4, false);
}
/**
 * Blattmasse: EINE zusammenhängende Form aus `lobes` weichen Blattgruppen mit kleinen Blattzungen am Rand
 * (statt kantiger Kugel). Attribut `h` (0 = Tal zwischen den Gruppen, 1 = Kuppe) -> der Builder färbt
 * Täler dunkler/kühler und Kuppen oben wärmer. Unterseite etwas flacher.
 */
function makeLeafMass(v: number, detail: number, lobes: number, amp: number): THREE.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute('normal');
  raw.deleteAttribute('uv');
  const g = mergeVertices(raw, 1e-4);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const hr = (n: number): number => {
    const h = Math.sin(n * 127.1 + v * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const cs: number[] = [];
  for (let i = 0; i < lobes; i++) {
    const yy = 1 - (2 * (i + 0.5)) / lobes;
    const r = Math.sqrt(1 - yy * yy);
    const th = i * 2.399963 + (hr(i) - 0.5) * 0.9;
    cs.push(Math.cos(th) * r, yy, Math.sin(th) * r, (2.5 / Math.sqrt(lobes)) * (0.8 + 0.45 * hr(i * 3.1 + 1)));
  }
  const hs = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let s = 0;
    for (let k = 0; k < lobes; k++) {
      const dx = x - cs[k * 4];
      const dy = y - cs[k * 4 + 1];
      const dz = z - cs[k * 4 + 2];
      const w = cs[k * 4 + 3];
      const gk = Math.max(0, 1 - (dx * dx + dy * dy + dz * dz) / (w * w));
      s += gk * gk * gk;
    }
    const h = Math.min(1, Math.pow(s, 1 / 3));
    const tongue = detail >= 2 ? 0.055 * Math.sin(x * 9.1 + v) * Math.sin(y * 8.3 + v * 2) * Math.sin(z * 7.7 + v * 3) : 0;
    const k = 1 + amp * (Math.sqrt(h) - 0.72) + tongue;
    hs[i] = h;
    p.setXYZ(i, x * k, y * k * (y < 0 ? 0.78 : 1), z * k);
  }
  g.setAttribute('h', new THREE.BufferAttribute(hs, 1));
  g.computeVertexNormals();
  return g;
}
/** Dach-Prisma: Dreieck in XY (Basis 1 bei y = 0, First bei y = 1), Länge 1 entlang z. */
function makePrism(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0, 1);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}
/** Arkaden-Bogen: Wandstück 1 × 1 (z × y), Tiefe 1 (x), mit Rundbogen-Öffnung vom Boden aus. */
function makeArch(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(-0.36, 0);
  s.lineTo(-0.36, 0.56);
  for (let i = 1; i <= 10; i++) {
    const a = Math.PI - (i / 10) * Math.PI;
    s.lineTo(Math.cos(a) * 0.36, 0.56 + Math.sin(a) * 0.34);
  }
  s.lineTo(0.36, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0.5, 1);
  s.lineTo(-0.5, 1);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2);
}
const BLOBS = [makeLeafMass(0, 3, 11, 0.5), makeLeafMass(1, 2, 6, 0.46), makeLeafMass(2, 2, 7, 0.46), makeLeafMass(5, 2, 5, 0.42)]; // Baumkronen
const PUFFS = [makeLeafMass(3, 2, 4, 0.34), makeLeafMass(4, 2, 5, 0.34)]; // Büsche, Blüten
const U = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7, 1, true),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  col: new THREE.CylinderGeometry(1, 1, 1, 10), // runde Säule
  round: new THREE.CylinderGeometry(1, 1, 1, 20), // runder Baukörper (Eckhaus)
  cylZ: new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2), // Rohr entlang z
  taper: new THREE.CylinderGeometry(0.45, 1, 1, 6), // Ast
  pot: new THREE.CylinderGeometry(1, 0.7, 1, 10), // Pflanzkübel (oben weiter)
  frustum: new THREE.CylinderGeometry(0.5 * Math.SQRT2 * 0.66, 0.5 * Math.SQRT2, 1, 4).rotateY(Math.PI / 4), // Mansarddach, Basis 1 × 1
  cone: new THREE.ConeGeometry(1, 1, 16),
  cone4: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), // Pyramide, Basis 1 × 1
  sphere: new THREE.SphereGeometry(1, 8, 5),
  dome: new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  leaf: new THREE.OctahedronGeometry(1, 0),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  vplane: new THREE.PlaneGeometry(1, 1),
  strip: stripGeometry(),
  trunk: makeTrunk(),
  vine: makeVine(),
  prism: makePrism(),
  arch: makeArch(),
};

type PB = PartBuilder;
const _mc = new THREE.Color();
const _mw = new THREE.Color();
/** Farbe a zu b mischen (nur Init). */
const mix = (a: number, b2: number, t: number): number => _mc.set(a).lerp(_mw.set(b2), t).getHex();
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length) % arr.length];

// ---- Gemeinsame Palette der Stadt (Art Direction): wenige Töne, überall dieselben ----
const G_SUN = 0x8fae58; // sonnige Blattgruppen
const G_LEAF = 0x6b9148; // Blattgrün (große Flächen)
const G_SHADE = 0x3f654c; // kühles Grün (Kronenschatten, Hecken)
const BARK = 0x6e4e38;
const SAND = 0xe8d3ad;
const CREAM = 0xf0e4c8;
const OCHRE = 0xdcb986;
const TERRA = 0xc47d57;
const ROSE = 0xdcb39a;
const SAGE = 0xc9cfae;
const STONE = 0xbdae94; // Sockel, Mauern
const TRIM = 0xf5ecd9; // Gesimse, Rahmen
const PETROL = 0x397f7a;
const ROOF_T = 0xb5643f; // Ziegeldach
const IRON = 0x3c4448; // Geländer, Laternen
const WOOD = 0x8a5f3c;
const GLASS = [0x34515b, 0x3e5e68, 0x4b5a56, 0x5a5447, 0x2e454e] as const; // Innenräume: kühl und warm, dunkel
const CURTAIN = 0xe9dfc9;
const LAMP = 0xfff0c4;

/** Herabhängende Ranke mit kleinen Blättern. */
function vine(b: PB, x: number, y: number, z: number, len: number): void {
  b.add('toon', G_SHADE, U.vine, x, y, z, 1, len, 1, 0, rnd() * 6, 0);
  const n = Math.max(2, Math.floor(len / 0.4));
  for (let i = 1; i <= n; i++) {
    const a = i * 2.4 + x;
    b.add('toon', i % 2 ? G_LEAF : G_SUN, U.leaf, x + Math.cos(a) * 0.12, y - (i / n) * len, z + Math.sin(a) * 0.12, 0.17, 0.035, 0.1, 0.5, a, 0.4);
  }
}

const _sq = new THREE.Quaternion();
const _se = new THREE.Euler();
const _sv = new THREE.Vector3();
const _UPV = new THREE.Vector3(0, 1, 0);
/** Stab von a (dick) nach b (dünn): Äste, Streben. */
function stick(b: PB, color: number, geo: THREE.BufferGeometry, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): void {
  _sv.set(bx - ax, by - ay, bz - az);
  const d = _sv.length();
  _sq.setFromUnitVectors(_UPV, _sv.divideScalar(d));
  _se.setFromQuaternion(_sq);
  b.add('toon', color, geo, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, d, r, _se.x, _se.y, _se.z);
}

/**
 * Baum: verjüngter, leicht gebogener Stamm in einer Baumscheibe, sichtbare Hauptäste, Krone aus 5–8
 * unterschiedlich großen Blattmassen mit Lücken. `type`: 0 breiter Straßenbaum, 1 schlank und luftig, 2 Zierbaum mit Blüten.
 */
function tree(b: PB, x: number, z: number, s: number, type = 0, grate = true): void {
  const H = (type === 1 ? 4.3 : type === 2 ? 2.5 : 3.4) * s;
  const ry = rnd() * 6.28;
  const lean = rr(-0.06, 0.06);
  const tr = (type === 1 ? 2.1 : type === 2 ? 1.7 : 2.7) * s; // Stammdicke hängt vom Typ ab, nicht von der Höhe
  b.add('toon', BARK, U.trunk, x, 0.05, z, tr, H, tr, lean, ry, lean * 0.6);
  if (grate) {
    // Baumscheibe: dunkle Erde in einem Steinrahmen, bündig im Gehweg
    b.add('toon', 0x5c4a3a, U.box, x, 0.122, z, 1.3, 0.02, 1.3);
    for (const k of [-1, 1]) {
      b.add('toon', STONE, U.box, x + k * 0.7, 0.128, z, 0.1, 0.03, 1.5);
      b.add('toon', STONE, U.box, x, 0.128, z + k * 0.7, 1.3, 0.03, 0.1);
    }
  }
  const top = H * 0.98;
  const wide = type === 1 ? 0.62 : type === 2 ? 0.8 : 1.12;
  const n = type === 1 ? 5 : type === 2 ? 5 : 6 + Math.floor(rnd() * 3);
  const tone = rr(0, 0.12); // Blattton je Baum leicht verschieden
  const leaf = mix(G_LEAF, type === 2 ? 0x86a55a : G_SHADE, tone);
  for (let i = 0; i < n; i++) {
    const first = i === 0;
    const a = ry + i * 2.4 + rr(-0.3, 0.3);
    const lvl = first ? 1 : type === 1 ? 1 - i / n : i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.15 : -0.2; // Höhenstaffel
    const ring = first ? 0.1 : (type === 1 ? 0.45 : 1.0) * (lvl < 0 ? 1.15 : 0.9) * rr(0.85, 1.1);
    const r = (first ? 1.25 : lvl < 0 ? 0.82 : 0.98) * wide * s * rr(0.9, 1.1);
    const cx = x + Math.cos(a) * ring * wide * s;
    const cz = z + Math.sin(a) * ring * wide * s;
    const cy = top + (type === 1 ? (lvl - 0.2) * 2.3 * s : (0.45 + lvl * 0.75) * s);
    if (!first && i <= 4) stick(b, BARK, U.taper, x, H * (0.62 + 0.06 * i), z, cx, cy - r * 0.25, cz, 0.09 * s); // Hauptast trägt die Masse
    b.add('leaf', first ? mix(leaf, G_SUN, 0.45) : lvl < 0 ? mix(leaf, G_SHADE, 0.5) : rnd() < 0.35 ? mix(leaf, G_SUN, 0.3) : leaf, first ? BLOBS[0] : BLOBS[1 + (i % 3)], cx, cy, cz, r, r * (type === 1 ? 0.95 : 0.74), r, 0, rnd() * 6, 0);
    if (type === 2 && !first) {
      // Blüten: kleine helle Tupfen auf den Kuppen
      const bl = (i + Math.round(x)) % 2 ? 0xf3ccd4 : 0xf6ead0;
      for (let k = 0; k < 3; k++) {
        const ba = a + k * 2.1;
        b.add('leaf', bl, PUFFS[k % 2], cx + Math.cos(ba) * r * 0.62, cy + r * 0.42, cz + Math.sin(ba) * r * 0.62, 0.2 * s, 0.14 * s, 0.2 * s, 0, ba, 0);
      }
    }
  }
}

/** Busch aus einer weichen Blattmasse. `k` wählt Form und Ton. */
function bush(b: PB, x: number, y: number, z: number, r: number, k: number): void {
  b.add('leaf', [G_LEAF, G_SHADE, mix(G_LEAF, G_SUN, 0.5)][k % 3], PUFFS[k % 2], x, y, z, r * 1.08, r * 0.8, r * 1.08, 0, rnd() * 6, 0);
}
/** Schlanke Säulen-Zypresse (mediterraner Akzent in Gärten). */
function cypress(b: PB, x: number, z: number, h: number): void {
  b.add('toon', BARK, U.cyl6, x, 0.3, z, 0.09, 0.6, 0.09);
  b.add('leaf', mix(G_SHADE, 0x2f4f3c, 0.4), BLOBS[3], x, 0.5 + h * 0.5, z, h * 0.17, h * 0.56, h * 0.17, 0, rnd() * 6, 0);
}
/** Pflanzkübel mit Randstärke, Erde und Pflanze; steht auf dem Gehweg (y = 0.12). */
function planter(b: PB, x: number, z: number, r: number, c: number, k: number): void {
  const h = r * 1.5;
  b.add('toon', c, U.pot, x, 0.12 + h / 2, z, r, h, r);
  b.add('toon', mix(c, 0xffffff, 0.25), U.col, x, 0.12 + h, z, r * 1.08, 0.07, r * 1.08); // Rand
  b.add('toon', 0x4f3f32, U.col, x, 0.12 + h + 0.03, z, r * 0.88, 0.03, r * 0.88); // Erde
  bush(b, x, 0.12 + h + r * 0.7, z, r * 1.05, k);
  if (k % 3 === 0) for (let i = 0; i < 3; i++) b.add('toon', [0xe8a0b4, 0xf2d98a, 0xf4f0e2][k % 2 ? 0 : 1 + (i % 2)], U.sphere, x + Math.cos(i * 2.1 + k) * r * 0.7, 0.12 + h + r * 1.25, z + Math.sin(i * 2.1 + k) * r * 0.7, 0.09);
}
/** Bank: Sitz- und Lehnenbohlen auf zwei Eisenfüßen, steht längs zur Straße. `face` = Blickrichtung in x. */
function bench(b: PB, x: number, z: number, face: number): void {
  b.add('toon', WOOD, U.box, x, 0.57, z, 0.46, 0.07, 1.7);
  b.add('toon', WOOD, U.box, x - face * 0.24, 0.9, z, 0.06, 0.34, 1.7, 0, 0, face * 0.18);
  for (const k of [-1, 1]) {
    b.add('toon', IRON, U.box, x, 0.33, z + k * 0.7, 0.44, 0.42, 0.06);
    b.add('toon', IRON, U.box, x - face * 0.25, 0.72, z + k * 0.7, 0.05, 0.75, 0.06, 0, 0, face * 0.18);
  }
}
/** Laterne (eine Produktfamilie): Sockel, Mast, Ausleger mit Strebe, Leuchtenkörper mit Dach. `arms` 1 oder 2. */
function lantern(b: PB, x: number, z: number, s: number, arms: number): void {
  const h = arms === 2 ? 4.6 : 4.1;
  b.add('toon', IRON, U.col, x, 0.32, z, 0.17, 0.4, 0.17);
  b.add('toon', IRON, U.col, x, 0.56, z, 0.11, 0.1, 0.11);
  b.add('toon', IRON, U.cyl, x, h / 2 + 0.3, z, 0.055, h - 0.3, 0.055);
  b.add('toon', IRON, U.sphere, x, h + 0.2, z, 0.09);
  for (let k = 0; k < arms; k++) {
    const d = k === 0 ? -s : s; // erster Arm zur Fahrbahn
    const len = k === 0 ? 0.95 : 0.7;
    const y = h - (k === 0 ? 0.1 : 0.9);
    b.add('toon', IRON, U.box, x + (d * len) / 2, y, z, len, 0.06, 0.06);
    stick(b, IRON, U.cyl6, x, y - 0.5, z, x + d * len * 0.7, y - 0.03, z, 0.025);
    const lx = x + d * len;
    b.add('toon', IRON, U.cone4, lx, y - 0.02, z, 0.42, 0.2, 0.42); // Dach
    b.add('glow', LAMP, U.box, lx, y - 0.3, z, 0.24, 0.34, 0.24); // Leuchtenkörper
    b.add('toon', IRON, U.box, lx, y - 0.49, z, 0.3, 0.04, 0.3);
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) b.add('toon', IRON, U.box, lx + cx * 0.13, y - 0.3, z + cz * 0.13, 0.025, 0.36, 0.025);
  }
}
/** Café-Gruppe vor einem Laden: Tisch, zwei Stühle, Tafel, Sonnenschirm. */
function cafe(b: PB, x: number, z: number, s: number, c: number): void {
  b.add('toon', IRON, U.cyl, x, 0.48, z, 0.04, 0.7, 0.04);
  b.add('toon', TRIM, U.col, x, 0.85, z, 0.42, 0.05, 0.42);
  for (const k of [-1, 1]) {
    b.add('toon', WOOD, U.box, x, 0.56, z + k * 0.75, 0.4, 0.05, 0.4);
    b.add('toon', WOOD, U.box, x, 0.86, z + k * 0.94, 0.4, 0.55, 0.05);
    b.add('toon', IRON, U.box, x, 0.33, z + k * 0.75, 0.34, 0.42, 0.34);
  }
  b.add('toon', IRON, U.cyl, x + s * 0.05, 1.5, z, 0.03, 2.8, 0.03);
  b.add('toon', c, U.cone, x + s * 0.05, 2.75, z, 1.25, 0.5, 1.25); // Schirm
  b.add('toon', mix(c, 0x000000, 0.2), U.col, x + s * 0.05, 2.5, z, 1.25, 0.05, 1.25);
  // Tafel (A-Aufsteller)
  for (const k of [-1, 1]) b.add('toon', 0x2f3a3a, U.box, x - s * 0.9, 0.52, z + 1.5 + k * 0.12, 0.5, 0.82, 0.04, k * 0.22, 0, 0);
}

/** Fahrbahn-Ausstattung: Spurführung, Rinne, Bordstein, Gehweg mit Fugen, Laternen. */
function buildRoad(b: PB, zi: number): void {
  const Z = ZONES[zi];
  const walk = [0xe2d3b4, 0xdad2bd, 0xd9cfb4][zi];
  const ground = [0xd3c4a2, 0xcdc6b0, 0x86a35c][zi];
  const zc = -L / 2;
  const CURB_X = HALF_ROAD + 0.24;
  for (const s of [-1, 1]) {
    // Rinne: dunkler, glatter Streifen zwischen Asphalt und Bordstein, darin bündige Abläufe
    b.add('toon', 0x2b3339, U.box, s * (HALF_ROAD + 0.04), 0.006, zc, 0.2, 0.012, L);
    for (const dz of [-6.5, -21.5]) {
      b.add('toon', 0x1d2428, U.box, s * (HALF_ROAD + 0.03), 0.014, dz, 0.17, 0.01, 0.62);
      for (let k = -2; k <= 2; k++) b.add('toon', 0x59636a, U.box, s * (HALF_ROAD + 0.03), 0.02, dz + k * 0.12, 0.15, 0.006, 0.035);
    }
    // Bordstein: helle Steinblöcke mit Fugen und abgesetzter Oberkante
    b.add('toon', 0xcfc5b2, U.box, s * CURB_X, 0.075, zc, 0.24, 0.15, L);
    b.add('toon', 0xe3dac8, U.box, s * (CURB_X + 0.03), 0.158, zc, 0.18, 0.016, L);
    for (let k = 0; k < 15; k++) b.add('toon', 0xa89e8a, U.box, s * CURB_X, 0.0755, -(k + 0.5) * (L / 15), 0.243, 0.1515, 0.018); // Fugen, bündig
    // Gehweg: Platten mit Querfugen, dunkleres Band für Bäume und Möbel
    b.add('toon', walk, U.box, s * (CURB_X + 0.12 + 2.3), 0.06, zc, 4.6, 0.12, L);
    b.add('toon', mix(walk, 0x8c7f6a, 0.22), U.box, s * (CURB_X + 0.12 + 0.95), 0.123, zc, 1.5, 0.006, L);
    for (let k = 0; k < 15; k++) b.add('toon', mix(walk, 0x6f6454, 0.3), U.box, s * (CURB_X + 0.12 + 2.3), 0.124, -(k + 0.5) * (L / 15), 4.6, 0.006, 0.03);
    b.add('toon', mix(walk, 0x6f6454, 0.3), U.box, s * (CURB_X + 0.12 + 1.72), 0.124, zc, 0.03, 0.006, L);
    b.add('toon', ground, U.plane, s * (HALF_ROAD + 4.9 + 30), -0.02, zc, 60, 1, L); // Gelände dahinter
  }
  // Spurführung: zwei schmale Energie-Einlagen als innere Trenner (in dunkler Nut), kleine Bernstein-Einsätze
  // im Takt; die Außenkanten sind matte helle Randlinien -> klar von den Trennern unterscheidbar.
  const cyan = Z.accent[0];
  const amber = Z.accent[1];
  for (const s of [-1, 1]) {
    const x = (s * CFG.LANE_W) / 2;
    b.add('toon', 0x1e262c, U.box, x, 0.004, zc, 0.17, 0.008, L); // Nut / Einfassung
    b.add('glow', mix(cyan, 0x2a3a40, 0.3), U.box, x, 0.01, zc, 0.055, 0.008, L);
    b.add('neon', mix(cyan, 0x000000, 0.45), U.strip, x, 0.016, zc, 0.2, 1, L); // kleiner lokaler Schein
    for (let i = 0; i < 5; i++) b.add('glow', amber, U.box, x, 0.013, -(i + 0.5) * (L / 5), 0.09, 0.008, 0.55);
    b.add('toon', 0xd9d4c4, U.box, s * EDGE_X, 0.006, zc, 0.09, 0.008, L);
  }
  // Laternen: je Seite eine, versetzt; Variante wechselt mit der Zone
  for (const s of [-1, 1]) lantern(b, s * (HALF_ROAD + 0.95), s < 0 ? -L * 0.25 : -L * 0.75, s, zi === 1 ? 2 : 1);
}

// ---- Häuser: Baukasten aus Erdgeschoss, Obergeschossen, Dachabschluss ----
// Haus-Koordinaten: u = entlang der Straße (0 = vordere Hauskante, Richtung -z), y = Höhe,
// o = Abstand VOR der Fassadenebene (negativ = im Haus). Fenster sind echte Öffnungen in einer
// 26 cm starken Wand; das Glas sitzt hinten in der Laibung.
type Ground = 'shop' | 'arcade' | 'door' | 'public';
type Roof = 'flat' | 'hip' | 'mansard' | 'terrace';
interface HouseSpec {
  w: number;
  floors: number;
  wall: number;
  trim: number;
  base: number;
  roof: Roof;
  roofC: number;
  ground: Ground;
  /** Farbe der Fensterläden, -1 = keine */
  shutter: number;
  /** Anteil der Fenster mit Balkon (0..1) */
  balcony: number;
  awning: number;
  /** Fensterbreite */
  ww: number;
}
const GF = 3.7; // Höhe Erdgeschoss
const FH = 3.1; // Geschosshöhe
const WD = 0.26; // Wandstärke / Laibungstiefe
const HD = 8; // Haustiefe
let hS = 1; // Straßenseite des aktuellen Hauses (+1 rechts)
let hF = 0; // Abstand der Fassadenebene von der Straßenmitte
let hZ = 0; // z der vorderen Hauskante

/** Quader in Haus-Koordinaten. */
function fb(b: PB, c: number, u0: number, u1: number, y0: number, y1: number, o0: number, o1: number, kind: 'toon' | 'glow' = 'toon'): void {
  b.add(kind, c, U.box, hS * (hF - (o0 + o1) / 2), (y0 + y1) / 2, hZ - (u0 + u1) / 2, Math.abs(o1 - o0), y1 - y0, u1 - u0);
}

/** Balkon: Bodenplatte auf zwei Konsolen, durchgehendes Geländer mit Stäben, gelegentlich ein Blumenkasten. */
function balcony(b: PB, sp: HouseSpec, c: number, hw: number, y: number): void {
  const u0 = c - hw - 0.28;
  const u1 = c + hw + 0.28;
  fb(b, sp.trim, u0, u1, y + 0.18, y + 0.3, 0, 0.62);
  for (const k of [-1, 1]) fb(b, sp.trim, c + k * (hw + 0.05) - 0.06, c + k * (hw + 0.05) + 0.06, y - 0.08, y + 0.18, 0, 0.4); // Konsole
  fb(b, IRON, u0, u1, y + 1.22, y + 1.28, 0.56, 0.62); // Handlauf
  for (const k of [u0, u1 - 0.05]) fb(b, IRON, k, k + 0.05, y + 1.22, y + 1.28, 0, 0.62);
  const n = Math.round((u1 - u0) / 0.24);
  for (let i = 0; i <= n; i++) {
    const uu = u0 + ((u1 - u0 - 0.03) * i) / n;
    fb(b, IRON, uu, uu + 0.03, y + 0.3, y + 1.22, 0.57, 0.6);
  }
  if (rnd() < 0.45) {
    fb(b, TERRA, u0 + 0.15, u1 - 0.15, y + 0.95, y + 1.2, 0.62, 0.86); // Blumenkasten außen am Geländer
    const fl = pick([0xe8a0b4, 0xf2d98a, 0xd6583f]);
    for (let i = 0; i < 3; i++) {
      const uu = u0 + 0.4 + i * ((u1 - u0 - 0.8) / 2);
      bush(b, hS * (hF - 0.74), y + 1.3, hZ - uu, 0.24, i);
      b.add('toon', fl, U.sphere, hS * (hF - 0.8), y + 1.46, hZ - uu - 0.12, 0.08);
    }
  }
}

/**
 * Eine Geschoss-Reihe mit echten Fensteröffnungen. `sill`/`head` = Unter- und Oberkante der Fenster über y0,
 * `door` = Index der Achse mit Haustür (-1 = keine).
 */
function floorRow(b: PB, sp: HouseSpec, y0: number, fh: number, sill: number, head: number, balc: number, door = -1): void {
  const w = sp.w;
  const n = Math.max(2, Math.round(w / 2.5));
  const pitch = w / n;
  const ww = Math.min(sp.ww, pitch - 0.9);
  fb(b, sp.wall, 0, w, y0 + head, y0 + fh, -WD, 0); // Sturzband
  let prev = 0;
  for (let k = 0; k < n; k++) {
    const c = (k + 0.5) * pitch;
    const isDoor = k === door;
    const hasB = !isDoor && balc > 0 && rnd() < balc;
    const low = isDoor ? 0 : hasB ? 0.3 : sill;
    const hw = isDoor ? 0.6 : ww / 2;
    fb(b, sp.wall, prev, c - hw, y0, y0 + head, -WD, 0); // Pfeiler
    if (low > 0) fb(b, sp.wall, c - hw, c + hw, y0, y0 + low, -WD, 0); // Brüstung
    prev = c + hw;
    if (isDoor) {
      const dc = pick([0x5a3a2a, PETROL, 0x7a3b30, 0x44584a]);
      fb(b, dc, c - 0.52, c + 0.52, y0 + 0.14, y0 + 2.45, -WD + 0.04, -WD + 0.1); // Türblatt
      fb(b, mix(dc, 0x000000, 0.25), c - 0.02, c + 0.02, y0 + 0.14, y0 + 2.45, -WD + 0.1, -WD + 0.12);
      fb(b, 0xd9aa52, c + 0.12, c + 0.17, y0 + 1.1, y0 + 1.3, -WD + 0.1, -WD + 0.15); // Griff
      fb(b, GLASS[0], c - 0.52, c + 0.52, y0 + 2.5, y0 + head, -WD + 0.04, -WD + 0.08); // Oberlicht
      for (const k2 of [-1, 1]) fb(b, sp.trim, c + k2 * 0.66 - 0.07, c + k2 * 0.66 + 0.07, y0, y0 + head + 0.14, 0, 0.07); // Rahmen
      fb(b, sp.trim, c - 0.8, c + 0.8, y0 + head, y0 + head + 0.16, 0, 0.1);
      fb(b, sp.base, c - 0.85, c + 0.85, 0.1, 0.24, -WD, 0.36); // Stufe auf Gehweghöhe
      if (rnd() < 0.6) {
        // Vordach auf zwei Streben
        fb(b, sp.trim, c - 0.9, c + 0.9, y0 + head + 0.3, y0 + head + 0.38, 0, 0.7);
        for (const k2 of [-1, 1]) stick(b, IRON, U.cyl6, hS * hF, y0 + head - 0.1, hZ - (c + k2 * 0.8), hS * (hF - 0.6), y0 + head + 0.3, hZ - (c + k2 * 0.8), 0.025);
      }
      fb(b, IRON, c + 0.92, c + 1.02, y0 + 2.0, y0 + 2.1, 0, 0.16); // Wandleuchte
      fb(b, LAMP, c + 0.9, c + 1.04, y0 + 1.78, y0 + 2.0, 0.08, 0.22, 'glow');
      continue;
    }
    fb(b, pick(GLASS), c - hw, c + hw, y0 + low, y0 + head, -WD - 0.04, -WD + 0.03); // Glas hinten in der Laibung
    fb(b, sp.trim, c - 0.03, c + 0.03, y0 + low, y0 + head, -WD + 0.03, -WD + 0.07); // Mittelsprosse
    fb(b, sp.trim, c - hw, c + hw, y0 + head - 0.5, y0 + head - 0.45, -WD + 0.03, -WD + 0.07); // Kämpfer
    if (rnd() < 0.3) fb(b, CURTAIN, c - hw, c - hw + (rnd() < 0.5 ? 0.3 : ww * 0.5 - 0.04), y0 + low, y0 + head, -WD + 0.03, -WD + 0.05); // Vorhang
    if (hasB) balcony(b, sp, c, hw, y0);
    else fb(b, sp.trim, c - hw - 0.1, c + hw + 0.1, y0 + low - 0.1, y0 + low, -0.06, 0.1); // Fensterbank
    if (sp.shutter >= 0) {
      // Fensterläden; einzelne stehen halb offen (Lebensspur)
      for (const k2 of [-1, 1]) {
        const ajar = rnd() < 0.18;
        const su = c + k2 * (hw + 0.2);
        if (ajar) b.add('toon', sp.shutter, U.box, hS * (hF - 0.16), y0 + (low + head) / 2, hZ - (c + k2 * (hw + 0.1)), 0.34, head - low, 0.04, 0, hS * k2 * 0.5, 0);
        else fb(b, sp.shutter, su - 0.18, su + 0.18, y0 + low, y0 + head, 0, 0.045);
      }
    } else fb(b, sp.trim, c - hw - 0.06, c + hw + 0.06, y0 + head, y0 + head + 0.12, 0, 0.05); // Sturz-Profil
  }
  fb(b, sp.wall, prev, w, y0, y0 + head, -WD, 0);
}

/** Markise: geneigte, gestreifte Stoffbahn mit Volant auf zwei Armen. */
function awning(b: PB, c: number, u0: number, u1: number, y: number): void {
  const n = Math.max(3, Math.round((u1 - u0) / 0.6));
  const sw = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? 0xf3e8d2 : c;
    b.add('toon', col, U.box, hS * (hF - 0.72), y - 0.26, hZ - (u0 + (i + 0.5) * sw), 1.5, 0.05, sw, 0, 0, hS * 0.36);
    fb(b, col, u0 + i * sw, u0 + (i + 1) * sw, y - 0.72, y - 0.5, 1.4, 1.44); // Volant
  }
  for (const uu of [u0 + 0.1, u1 - 0.1]) stick(b, IRON, U.cyl6, hS * hF, y - 0.6, hZ - uu, hS * (hF - 1.38), y - 0.52, hZ - uu, 0.022);
}

/** Erdgeschoss je nach Typ. Liefert nichts; baut zwischen y = 0 und GF. */
function groundFloor(b: PB, sp: HouseSpec): void {
  const w = sp.w;
  const top = GF - 0.2;
  if (sp.ground === 'door') {
    const n = Math.max(2, Math.round(w / 2.5));
    const door = Math.floor(rnd() * n);
    floorRow(b, sp, 0, GF, 1.25, 2.95, 0, door);
    const pitch = w / n;
    const dc = (door + 0.5) * pitch;
    fb(b, sp.base, 0, dc - 0.86, 0, 0.62, 0, 0.06); // Sockel links/rechts der Tür
    fb(b, sp.base, dc + 0.86, w, 0, 0.62, 0, 0.06);
    return;
  }
  if (sp.ground === 'shop') {
    // Laden: Pfeiler, zurückgesetzte Auslage auf niedrigem Sockel, Tür im Rahmen, Schildfläche, Markise
    fb(b, sp.base, 0, 0.5, 0, top, -0.7, 0.05);
    fb(b, sp.base, w - 0.5, w, 0, top, -0.7, 0.05);
    const signC = pick([PETROL, 0x7a3b30, 0x4a5a48, 0x2f4750]);
    fb(b, signC, 0, w, top - 0.75, top, -0.7, 0.04); // Schildband
    fb(b, 0xf0e2c0, w * 0.5 - Math.min(1.1, w * 0.2), w * 0.5 + Math.min(1.1, w * 0.2), top - 0.5, top - 0.25, 0.04, 0.07); // Schriftfeld (Symbol statt Text)
    for (const k of [-1, 1]) fb(b, 0xd9aa52, w * 0.5 + k * (Math.min(1.1, w * 0.2) + 0.2) - 0.06, w * 0.5 + k * (Math.min(1.1, w * 0.2) + 0.2) + 0.06, top - 0.44, top - 0.32, 0.04, 0.07);
    const du = rnd() < 0.5 ? 0.5 : w - 1.7; // Tür links oder rechts
    const g0 = du === 0.5 ? 1.8 : 0.5;
    const g1 = du === 0.5 ? w - 0.5 : w - 1.8;
    fb(b, sp.base, g0, g1, 0, 0.62, -0.62, -0.46); // Auslagen-Sockel
    fb(b, 0x4d5a52, g0, g1, 0.62, top - 0.75, -0.64, -0.58); // Schaufenster
    fb(b, 0x6a5a40, g0 + 0.15, g1 - 0.15, 0.62, 1.0, -0.58, -0.5); // Auslage: Podest
    for (let i = 0; i < 3; i++) {
      const uu = g0 + 0.5 + ((g1 - g0 - 1) * i) / 2;
      fb(b, pick([0xd9aa52, TERRA, 0xe9dfc9, PETROL]), uu - 0.18, uu + 0.18, 1.0, 1.3 + rr(0, 0.35), -0.57, -0.5); // Ware
    }
    fb(b, sp.trim, g0 - 0.06, g0, 0.62, top - 0.75, -0.6, -0.5);
    fb(b, sp.trim, g1, g1 + 0.06, 0.62, top - 0.75, -0.6, -0.5);
    fb(b, sp.trim, (g0 + g1) / 2 - 0.03, (g0 + g1) / 2 + 0.03, 0.62, top - 0.75, -0.6, -0.54);
    const dc = pick([0x5a3a2a, PETROL, 0x44584a]);
    fb(b, dc, du, du + 1.2, 0.14, 2.5, -0.64, -0.56); // Ladentür
    fb(b, 0x5e6e68, du + 0.16, du + 1.04, 1.1, 2.3, -0.56, -0.54); // Türglas
    fb(b, GLASS[1], du, du + 1.2, 2.5, top - 0.75, -0.64, -0.6);
    fb(b, sp.base, du - 0.1, du + 1.3, 0.1, 0.2, -0.7, 0.2); // Schwelle
    awning(b, sp.awning, 0.4, w - 0.4, top - 0.7);
    return;
  }
  if (sp.ground === 'arcade') {
    // Arkade: tragende Pfeiler mit sichtbarer Bogenstärke, dunkler Durchgang, Rückwand mit Tür und Fenster
    const n = Math.max(2, Math.round(w / 2.9));
    const pitch = w / n;
    for (let k = 0; k < n; k++) {
      b.add('toon', sp.wall, U.arch, hS * (hF + 0.2), 0, hZ - (k + 0.5) * pitch, 0.5, top, pitch);
      fb(b, sp.base, k * pitch, k * pitch + pitch * 0.14, 0, 0.5, -0.47, 0.08); // Pfeilerfuß links
      fb(b, sp.base, (k + 1) * pitch - pitch * 0.14, (k + 1) * pitch, 0, 0.5, -0.47, 0.08); // Pfeilerfuß rechts
      fb(b, sp.trim, k * pitch, k * pitch + pitch * 0.14, top * 0.54, top * 0.58, -0.47, 0.08); // Kämpfer
      fb(b, sp.trim, (k + 1) * pitch - pitch * 0.14, (k + 1) * pitch, top * 0.54, top * 0.58, -0.47, 0.08);
      const c = (k + 0.5) * pitch;
      if (k % 2 === 0) {
        fb(b, pick([0x5a3a2a, PETROL]), c - 0.5, c + 0.5, 0.12, 2.4, -2.2, -2.12); // Tür in der Rückwand
        fb(b, TRIM, c - 0.62, c + 0.62, 2.4, 2.52, -2.2, -2.1);
      } else {
        fb(b, GLASS[3], c - 0.7, c + 0.7, 1.0, 2.5, -2.2, -2.14);
        fb(b, TRIM, c - 0.8, c + 0.8, 0.9, 1.0, -2.2, -2.06);
      }
    }
    fb(b, mix(sp.wall, 0x5a4a3a, 0.35), 0, w, 0, top, -2.3, -2.2); // Rückwand im Schatten
    return;
  }
  // Öffentliches Haus: Freitreppe, Säulen, Gebälk mit Giebel, großes Portal
  fb(b, sp.base, 0, w, 0, top, -1.0, -0.8);
  for (let i = 0; i < 3; i++) fb(b, sp.base, w * 0.18 - i * 0.2, w * 0.82 + i * 0.2, 0.1, 0.5 - i * 0.13, -0.8, 0.3 + i * 0.3);
  const nc = 4;
  for (let i = 0; i < nc; i++) {
    const uu = w * 0.22 + ((w * 0.56) * i) / (nc - 1);
    b.add('toon', sp.trim, U.col, hS * (hF - 0.05), 0.5 + (top - 0.9) / 2, hZ - uu, 0.24, top - 0.9, 0.24);
    fb(b, sp.trim, uu - 0.32, uu + 0.32, 0.5, 0.66, -0.28, 0.38);
    fb(b, sp.trim, uu - 0.32, uu + 0.32, top - 0.52, top - 0.4, -0.28, 0.38);
  }
  fb(b, sp.trim, w * 0.14, w * 0.86, top - 0.4, top + 0.15, -0.8, 0.42); // Gebälk
  b.add('toon', sp.trim, U.prism, hS * (hF - 0.1), top + 0.15, hZ - w * 0.5, 0.9, 1.25, w * 0.72, 0, Math.PI / 2, 0);
  b.add('toon', sp.wall, U.prism, hS * (hF - 0.3), top + 0.24, hZ - w * 0.5, 0.6, 0.9, w * 0.56, 0, Math.PI / 2, 0);
  fb(b, 0x4a3324, w * 0.5 - 0.9, w * 0.5 + 0.9, 0.5, 3.0, -0.8, -0.72); // Portal
  fb(b, 0xd9aa52, w * 0.5 - 0.03, w * 0.5 + 0.03, 0.5, 3.0, -0.72, -0.7);
  for (const k of [-1, 1]) fb(b, GLASS[2], w * 0.5 + k * w * 0.3 - 0.5, w * 0.5 + k * w * 0.3 + 0.5, 1.2, 2.9, -0.8, -0.74);
  fb(b, sp.wall, 0, w * 0.14, 0, top, -0.8, 0);
  fb(b, sp.wall, w * 0.86, w, 0, top, -0.8, 0);
}

/** Ganzes Haus an (Seite s, Fassadenabstand F, vordere Kante z0). */
function house(b: PB, s: number, F: number, z0: number, sp: HouseSpec): void {
  hS = s;
  hF = F;
  hZ = z0;
  const w = sp.w;
  const terr = sp.roof === 'terrace' && sp.floors > 2;
  const nf = terr ? sp.floors - 1 : sp.floors;
  const H = GF + nf * FH;
  const gd = sp.ground === 'shop' ? 0.7 : sp.ground === 'arcade' ? 2.3 : sp.ground === 'public' ? 1.0 : WD;
  fb(b, sp.wall, 0, w, 0, GF, -HD, -gd); // Baukörper Erdgeschoss
  fb(b, sp.wall, 0, w, GF, H, -HD, -WD); // Baukörper Obergeschosse
  groundFloor(b, sp);
  fb(b, sp.trim, -0.04, w + 0.04, GF - 0.2, GF + 0.04, -WD, 0.14); // Gurtgesims über dem Erdgeschoss
  for (let i = 0; i < nf; i++) floorRow(b, sp, GF + i * FH, FH, i === 0 ? 0.9 : 0.95, 2.55, i === 0 ? sp.balcony : sp.balcony * 0.5);
  // Fallrohr an der Hauskante: folgt der Fassade bis zum Boden
  b.add('toon', 0x7d8a88, U.cyl, s * (F - 0.07), H / 2 + 0.1, z0 - 0.12, 0.055, H, 0.055);
  // Dachabschluss
  fb(b, sp.trim, -0.08, w + 0.08, H - 0.12, H + 0.22, -WD - 0.1, 0.3); // Hauptgesims
  const xm = s * (F + HD / 2);
  const zm = z0 - w / 2;
  if (sp.roof === 'hip') {
    const rh = rr(2.0, 2.7);
    b.add('toon', sp.roofC, U.prism, xm, H + 0.22, zm, HD + 0.7, rh, w + 0.24);
    b.add('toon', mix(sp.roofC, 0x000000, 0.25), U.box, xm, H + 0.22 + rh, zm, 0.22, 0.12, w + 0.3); // First
    if (rnd() < 0.7) {
      const cu = rr(0.2, 0.8) * w;
      fb(b, mix(sp.wall, STONE, 0.4), cu - 0.3, cu + 0.3, H + 0.6, H + rh + 0.5, -HD * 0.5 - 0.4, -HD * 0.5 + 0.3); // Schornstein
      fb(b, sp.trim, cu - 0.36, cu + 0.36, H + rh + 0.5, H + rh + 0.6, -HD * 0.5 - 0.46, -HD * 0.5 + 0.36);
    }
  } else if (sp.roof === 'mansard') {
    b.add('toon', sp.roofC, U.frustum, xm, H + 0.22 + 1.15, zm, HD + 0.3, 2.3, w + 0.16);
    b.add('toon', mix(sp.roofC, 0xffffff, 0.3), U.box, xm, H + 2.56, zm, (HD + 0.3) * 0.67, 0.1, (w + 0.16) * 0.67); // Dachkante oben
    const n = Math.max(1, Math.round(w / 3.2));
    for (let k = 0; k < n; k++) {
      const c = ((k + 0.5) * w) / n;
      fb(b, sp.trim, c - 0.55, c + 0.55, H + 0.4, H + 1.75, -1.5, -0.3); // Gaube
      fb(b, GLASS[k % 5], c - 0.38, c + 0.38, H + 0.62, H + 1.5, -0.3, -0.27);
      b.add('toon', sp.roofC, U.prism, s * (F + 0.9), H + 1.75, z0 - c, 1.5, 0.42, 1.3, 0, Math.PI / 2, 0);
    }
  } else {
    // Flachdach mit Attika; Terrassenhaus: oberstes Geschoss springt zurück
    fb(b, sp.wall, 0, w, H + 0.22, H + 0.75, -0.5, -0.1);
    fb(b, sp.trim, -0.04, w + 0.04, H + 0.75, H + 0.85, -0.56, -0.04);
    if (terr) {
      fb(b, sp.wall, 0.4, w - 0.4, H, H + FH, -HD, -2.2);
      fb(b, sp.trim, 0.3, w - 0.3, H + FH, H + FH + 0.22, -HD - 0.1, -1.9); // Dachkante
      const n = Math.max(2, Math.round(w / 2.6));
      for (let k = 0; k < n; k++) {
        const c = 0.4 + ((k + 0.5) * (w - 0.8)) / n;
        fb(b, GLASS[k % 5], c - 0.6, c + 0.6, H + 0.35, H + 2.5, -2.2, -2.16);
        fb(b, sp.trim, c - 0.68, c + 0.68, H + 2.5, H + 2.62, -2.2, -2.12);
      }
      fb(b, IRON, 0.1, w - 0.1, H + 1.6, H + 1.66, -0.34, -0.28); // Geländer über der Attika
      for (let k = 0; k <= 4; k++) fb(b, IRON, 0.1 + ((w - 0.25) * k) / 4, 0.15 + ((w - 0.25) * k) / 4, H + 0.85, H + 1.6, -0.34, -0.28);
      for (let k = 0; k < 2; k++) {
        const uu = rr(0.8, w - 0.8);
        fb(b, TERRA, uu - 0.4, uu + 0.4, H + 0.05, H + 0.55, -1.5, -0.8); // Pflanzkübel auf der Terrasse
        bush(b, s * (F + 1.15), H + 0.95, z0 - uu, 0.6, k);
      }
    } else if (rnd() < 0.6) {
      for (let k = 0; k < 3; k++) bush(b, s * (F + rr(1.2, 3)), H + 0.7, z0 - rr(0.8, w - 0.8), rr(0.6, 1.0), k); // Dachgarten
    }
  }
}

/** Runder Eckbau an der vorderen Hauskante: gerundete Fensterbänder, Metallabschluss mit Kuppel, Eingang über Eck. */
function turret(b: PB, s: number, F: number, z0: number, floors: number, wall: number, roofC: number): void {
  const R = 2.5;
  const cx = s * (F + R - 0.75);
  const cz = z0 - R + 0.7;
  const H = GF + floors * FH;
  b.add('toon', mix(wall, STONE, 0.5), U.round, cx, GF / 2, cz, R, GF, R); // Sockelgeschoss
  b.add('toon', GLASS[1], U.round, cx, GF + (H - GF) / 2, cz, R - 0.24, H - GF, R - 0.24); // Glas hinter den Pfeilern
  b.add('toon', TRIM, U.round, cx, GF - 0.08, cz, R + 0.12, 0.24, R + 0.12);
  const M = 9;
  for (let i = 0; i < floors; i++) {
    const y0 = GF + i * FH;
    b.add('toon', wall, U.round, cx, y0 + 0.45, cz, R, 0.9, R); // Brüstungsband
    b.add('toon', wall, U.round, cx, y0 + 2.55 + (FH - 2.55) / 2, cz, R, FH - 2.55, R); // Sturzband
    b.add('toon', TRIM, U.round, cx, y0 + 0.93, cz, R + 0.07, 0.08, R + 0.07); // umlaufende Fensterbank
    for (let k = 0; k < M; k++) {
      const th = -0.62 * Math.PI + (k / (M - 1)) * 1.6 * Math.PI;
      const dx = -s * Math.cos(th);
      const dz = Math.sin(th);
      b.add('toon', wall, U.box, cx + dx * (R - 0.13), y0 + 1.72, cz + dz * (R - 0.13), 0.27, 1.66, 0.5, 0, Math.atan2(-dz, dx), 0);
    }
  }
  // Eingang über Eck: zurückgesetzte Tür im Rahmen, kleines rundes Vordach
  const th = Math.PI * 0.27;
  const dx = -s * Math.cos(th);
  const dz = Math.sin(th);
  const ry = Math.atan2(-dz, dx);
  b.add('toon', 0x33291f, U.box, cx + dx * (R - 0.1), 1.4, cz + dz * (R - 0.1), 0.3, 2.6, 1.5, 0, ry, 0);
  b.add('toon', PETROL, U.box, cx + dx * (R - 0.02), 1.3, cz + dz * (R - 0.02), 0.08, 2.4, 1.2, 0, ry, 0);
  b.add('toon', TRIM, U.box, cx + dx * (R + 0.04), 2.78, cz + dz * (R + 0.04), 0.34, 0.16, 1.8, 0, ry, 0);
  b.add('toon', roofC, U.box, cx + dx * (R + 0.45), 2.95, cz + dz * (R + 0.45), 1.1, 0.08, 2.0, 0, ry, 0);
  // Metallabschluss: Gesimsring, Kuppel, Spitze
  b.add('toon', TRIM, U.round, cx, H + 0.12, cz, R + 0.3, 0.34, R + 0.3);
  b.add('toon', roofC, U.round, cx, H + 0.5, cz, R + 0.06, 0.5, R + 0.06);
  b.add('toon', roofC, U.dome, cx, H + 0.75, cz, R + 0.06, R * 0.72, R + 0.06);
  b.add('toon', mix(roofC, 0xffffff, 0.3), U.col, cx, H + 0.75 + R * 0.72, cz, 0.3, 0.25, 0.3);
  b.add('toon', 0xc9a050, U.cyl6, cx, H + 0.75 + R * 0.72 + 0.7, cz, 0.05, 1.2, 0.05);
  b.add('toon', 0xc9a050, U.sphere, cx, H + 0.75 + R * 0.72 + 0.35, cz, 0.16);
}

/** Kleiner Vorplatz zwischen zwei Häusern (offener Seitenraum): Pflaster, Baum, Bank, optional Brunnen. */
function plaza(b: PB, s: number, F: number, z0: number, w: number, fountain: boolean): void {
  hS = s;
  hF = F;
  hZ = z0;
  fb(b, 0xdccfb2, 0, w, 0, 0.12, -HD - 4, 0.4);
  fb(b, STONE, 0, w, 0.12, 0.9, -HD - 4.3, -HD - 4); // niedrige Mauer als Abschluss
  fb(b, TRIM, -0.05, w + 0.05, 0.9, 1.0, -HD - 4.36, -HD - 3.94);
  for (let k = 0; k < 3; k++) cypress(b, s * (F + HD + 3.3), z0 - (k + 0.5) * (w / 3), rr(4.5, 6.5));
  if (fountain) {
    const x = s * (F + 4.2);
    const z = z0 - w / 2;
    b.add('toon', STONE, U.round, x, 0.37, z, 1.7, 0.5, 1.7);
    b.add('toon', TRIM, U.round, x, 0.64, z, 1.8, 0.08, 1.8);
    b.add('toon', 0x6fbfc0, U.round, x, 0.66, z, 1.5, 0.06, 1.5); // Wasser
    b.add('toon', STONE, U.col, x, 1.1, z, 0.22, 1.0, 0.22);
    b.add('toon', TRIM, U.pot, x, 1.7, z, 0.7, 0.26, 0.7);
    b.add('toon', 0x6fbfc0, U.col, x, 1.83, z, 0.6, 0.04, 0.6);
    bench(b, s * (F + 1.2), z, -s);
  } else {
    tree(b, s * (F + 3.6), z0 - w / 2, rr(1.25, 1.5), 0, true);
    bench(b, s * (F + 1.3), z0 - w / 2, -s);
  }
  planter(b, s * (F + 0.6), z0 - 0.7, 0.42, TERRA, 0);
  planter(b, s * (F + 0.6), z0 - w + 0.7, 0.42, TERRA, 3);
}

/**
 * Fußgängerbrücke zwischen zwei Treppentürmen: flacher Bogen mit sichtbarer Stärke und Randträgern,
 * schlanke Doppelstützen hinter dem Bordstein (außerhalb der Laufspuren), durchgehender Handlauf, gefasstes Glas.
 * `green`: Holzdeck mit Pflanztrögen statt Glas.
 */
function skybridge(b: PB, z: number, y0: number, deck: number, accent: number, green: boolean): void {
  const half = 9.2;
  const rise = 0.9;
  const n = 10;
  const seg = (2 * half) / n;
  const rib = mix(deck, 0x3a3f55, 0.35);
  for (let i = 0; i < n; i++) {
    const xm = -half + (i + 0.5) * seg;
    const ym = y0 + rise * (1 - (xm / half) * (xm / half));
    const ang = Math.atan((-2 * rise * xm) / (half * half));
    const len = seg / Math.cos(ang) + 0.06;
    b.add('toon', deck, U.box, xm, ym, z, len, 0.3, 2.6, 0, 0, ang);
    b.add('toon', mix(deck, 0x000000, 0.3), U.box, xm, ym - 0.2, z, len, 0.12, 1.6, 0, 0, ang); // Unterseite mit Stärke
    for (const k of [-1, 1]) {
      b.add('toon', rib, U.box, xm, ym - 0.2, z + k * 1.2, len, 0.42, 0.22, 0, 0, ang); // Randträger
      if (green) {
        b.add('toon', WOOD, U.box, xm, ym + 0.55, z + k * 1.22, len, 0.8, 0.07, 0, 0, ang);
        if (i % 2 === 0) bush(b, xm, ym + 1.0, z + k * 1.1, 0.5, i);
      } else b.add('glass', 0x9fd6d2, U.box, xm, ym + 0.62, z + k * 1.24, len - 0.08, 0.86, 0.04, 0, 0, ang);
      b.add('toon', rib, U.box, xm, ym + 1.1, z + k * 1.24, len, 0.08, 0.1, 0, 0, ang); // Handlauf
      b.add('toon', rib, U.box, xm - (seg / 2) * Math.cos(ang), ym + 0.62 - (seg / 2) * Math.sin(ang), z + k * 1.24, 0.06, 1.0, 0.07); // Pfosten
    }
    if (green && i % 3 === 1) vine(b, xm, ym - 0.3, z + rr(-1, 1), rr(0.8, 1.8));
  }
  b.add('glow', mix(accent, 0x2a3a40, 0.3), U.box, 0, y0 + rise - 0.27, z, half * 1.2, 0.03, 0.1); // schmale Lichtfuge in der Mitte
  for (const s of [-1, 1]) {
    // Doppelstütze hinter dem Bordstein, mit Fuß und Kopfplatte
    const px = s * (HALF_ROAD + 0.95);
    const py = y0 + rise * (1 - (px / half) * (px / half)) - 0.4;
    for (const k of [-1, 1]) {
      b.add('toon', rib, U.col, px, py / 2, z + k * 0.85, 0.13, py, 0.13);
      b.add('toon', rib, U.col, px, 0.3, z + k * 0.85, 0.24, 0.36, 0.24);
    }
    b.add('toon', rib, U.box, px, py - 0.1, z, 0.5, 0.2, 2.2);
    // Treppenturm als Auflager: Petrol-Rahmen, Glasfeld, flaches Dach
    const tx = s * (half + 1.3);
    const th = y0 + 3.4;
    b.add('toon', mix(deck, STONE, 0.5), U.box, tx, th / 2, z, 2.8, th, 3.6);
    b.add('toon', GLASS[1], U.box, tx - s * 1.42, th / 2 + 0.6, z, 0.06, th - 2.4, 1.6);
    for (const k of [-1, 0, 1]) b.add('toon', PETROL, U.box, tx - s * 1.46, th / 2 + 0.6, z + k * 0.8, 0.08, th - 2.4, 0.09);
    for (let yy = 2.6; yy < th - 1; yy += 2.6) b.add('toon', PETROL, U.box, tx - s * 1.46, yy, z, 0.08, 0.09, 1.7);
    b.add('toon', PETROL, U.box, tx, th + 0.12, z, 3.2, 0.24, 4.0);
    b.add('toon', 0x4a3324, U.box, tx - s * 1.42, 1.15, z, 0.06, 2.1, 1.0); // Tür
  }
}

/** Mittlere Stadtsilhouette hinter den Straßenhäusern: ruhige, zum Dunst hin getönte Baukörper mit einfachen Dächern. */
function backRow(b: PB, zi: number): void {
  const Z = ZONES[zi];
  for (const s of [-1, 1]) {
    let z = -rr(0, 5);
    while (z > -L + 5) {
      const w = rr(10, 16);
      const h = rr(24, 46);
      const x = s * (HALF_ROAD + 40 + rr(0, 14));
      const c = mix(pick([SAND, CREAM, TERRA, SAGE]), Z.fog, rr(0.5, 0.66));
      b.add('glow', c, U.box, x, h / 2, z - w / 2, w, h, w);
      const roof = mix(rnd() < 0.5 ? ROOF_T : PETROL, Z.fog, 0.6);
      if (rnd() < 0.5) b.add('glow', roof, U.cone4, x, h + 2.2, z - w / 2, w * 1.04, 4.4, w * 1.04);
      else b.add('glow', mix(c, Z.fog, 0.2), U.box, x + s * w * 0.12, h + 2.5, z - w / 2, w * 0.6, 5, w * 0.6);
      z -= w + rr(4, 12);
    }
  }
}

/** Zufällige, aber abgestimmte Haus-Beschreibung für einen Abschnittstyp. */
function specFor(zi: number, w: number): HouseSpec {
  const wall = zi === 0 ? pick([SAND, CREAM, OCHRE, TERRA, ROSE, CREAM]) : zi === 1 ? pick([CREAM, SAND, 0xdfd8c8, SAGE, OCHRE]) : pick([CREAM, SAND, SAGE, ROSE]);
  const dark = wall === TERRA;
  const r = rnd();
  const ground: Ground = zi === 0 ? (r < 0.5 ? 'shop' : r < 0.72 ? 'arcade' : 'door') : zi === 1 ? (r < 0.35 ? 'shop' : r < 0.65 ? 'arcade' : 'door') : 'door';
  const r2 = rnd();
  const roof: Roof = zi === 0 ? (r2 < 0.5 ? 'hip' : r2 < 0.75 ? 'flat' : 'terrace') : zi === 1 ? (r2 < 0.55 ? 'mansard' : r2 < 0.8 ? 'flat' : 'terrace') : r2 < 0.6 ? 'hip' : 'terrace';
  return {
    w,
    floors: zi === 0 ? 2 + Math.floor(rnd() * 2.4) : zi === 1 ? 4 + Math.floor(rnd() * 2.6) : 2 + Math.floor(rnd() * 1.6),
    wall,
    trim: dark ? CREAM : TRIM,
    base: mix(STONE, wall, 0.25),
    roof,
    roofC: roof === 'mansard' ? PETROL : rnd() < 0.8 ? ROOF_T : mix(ROOF_T, 0x8a4a34, 0.5),
    ground,
    shutter: zi === 1 ? -1 : rnd() < 0.7 ? pick([PETROL, 0x6f7f4f, 0x8a4a3c, 0x4f6a78]) : -1,
    balcony: zi === 1 ? (rnd() < 0.5 ? 0.5 : 0) : rnd() < 0.5 ? 0.4 : 0,
    awning: pick([0xb94336, PETROL, 0xc98645, 0x6f7f4f]),
    ww: zi === 1 ? 1.5 : 1.15,
  };
}

/**
 * Hausreihe einer Straßenseite: Häuser schließen lückenlos an (auch über die Chunk-Grenze), Breite, Höhe,
 * Farbe und Rücksprung wechseln. `gapAt` >= 0: an dieser Stelle (m ab Chunk-Anfang) bleibt ein Vorplatz /
 * die Lücke für einen Brückenturm frei.
 */
function houseRow(b: PB, zi: number, s: number, F: number, gapAt: number, gapW: number, gapKind: 0 | 1 | 2 | 3, corner: boolean): void {
  let u = 0;
  let first = true;
  let lastWall = -1;
  while (u < L - 0.01) {
    if (gapAt >= 0 && u >= gapAt - 0.01) {
      if (gapKind === 3) {
        // Öffentliches Haus als seltener Orientierungspunkt: breit, symmetrisch, ruhige Flächen
        const sp = specFor(1, gapW);
        sp.ground = 'public';
        sp.floors = 3;
        sp.wall = CREAM;
        sp.trim = TRIM;
        sp.roof = 'flat';
        sp.balcony = 0;
        sp.shutter = -1;
        house(b, s, F - 0.5, -u, sp);
      } else if (gapKind > 0) plaza(b, s, F, -u, gapW, gapKind === 2);
      u += gapW;
      gapAt = -1;
      continue;
    }
    const lim = gapAt >= 0 ? gapAt : L;
    const w = lim - u < 11.2 ? lim - u : Math.min(rr(5.6, 8.6), lim - u - 5.6); // Rest auffüllen, nie ein Splitterhaus
    const sp = specFor(zi, w);
    if (sp.wall === lastWall) sp.wall = sp.wall === CREAM ? SAND : CREAM; // nie zweimal dieselbe Wandfarbe nebeneinander
    lastWall = sp.wall;
    const setback = rnd() < 0.3 ? rr(0.25, 0.6) : 0;
    if (first && corner) {
      sp.ground = 'door';
      sp.roof = 'mansard';
      sp.roofC = PETROL;
      turret(b, s, F + setback, -u, sp.floors + 1, sp.wall, PETROL);
    }
    house(b, s, F + setback, -u, sp);
    if (sp.ground === 'shop' && rnd() < 0.55) cafe(b, s * (F - 1.6), -u - w * 0.5, s, sp.awning);
    else if (sp.ground !== 'arcade' && rnd() < 0.6) planter(b, s * (F + setback - 0.5), -u - rr(0.6, w - 0.6), rr(0.32, 0.42), pick([TERRA, STONE, 0x9c6a4a]), Math.floor(rnd() * 6));
    u += w;
    first = false;
  }
}

/** Promenade: helle Putzfassaden, kleine Läden mit Markisen, Balkone, niedrige Pflanzkübel, breite Baumkronen. */
function zone1(b: PB, v: number): void {
  const F = HALF_ROAD + 4.6;
  for (const s of [-1, 1]) {
    const open = v === 2 && s < 0; // ein Vorplatz mit Brunnen als offener Seitenraum
    const open2 = v === 0 && s > 0;
    houseRow(b, 0, s, F, open ? 10 : open2 ? 17 : -1, open ? 9 : 7, open ? 2 : 1, false);
    const tx = s * (HALF_ROAD + 1.45);
    tree(b, tx, -(s < 0 ? 5.5 : 12.5) - rr(0, 2), rr(1.0, 1.2), 0);
    tree(b, tx, -(s < 0 ? 20.5 : 27) - rr(0, 1.5), rr(0.95, 1.15), (v + (s > 0 ? 1 : 0)) % 3 === 0 ? 2 : 0);
    bench(b, s * (HALF_ROAD + 1.3), s < 0 ? -13 : -19.5, -s);
    for (let k = 0; k < 2; k++) planter(b, s * (HALF_ROAD + 1.05), -(s < 0 ? 26 : 3.5) - k * 1.3, 0.36, TERRA, k + v);
  }
  backRow(b, 0);
}

/** Stadtboulevard: höhere Häuser, rundes Eckhaus, Petrolmetall, größere Eingänge, sparsame Fußgängerbrücke. */
function zone2(b: PB, v: number): void {
  const F = HALF_ROAD + 4.9;
  const bridgeZ = -17;
  for (const s of [-1, 1]) {
    // v = 1: Lücke für die Brückentürme auf beiden Seiten; sonst ein Eckhaus bzw. ein öffentliches Haus
    const pub = v === 2 && s > 0;
    houseRow(b, 1, s, F, v === 1 ? -bridgeZ - 2.2 : pub ? 9 : -1, pub ? 11 : 4.4, pub ? 3 : 0, v !== 1 && (v === 0) === s > 0);
    const tx = s * (HALF_ROAD + 1.45);
    tree(b, tx, -(s < 0 ? 4 : 10.5) - rr(0, 1.5), rr(1.0, 1.15), 1);
    if (v !== 1) tree(b, tx, -(s < 0 ? 19 : 25.5) - rr(0, 1.5), rr(1.0, 1.2), 1);
    else tree(b, tx, -(s < 0 ? 26 : 27.5), rr(0.95, 1.1), 0);
    for (let k = 0; k < 4; k++) {
      // Poller in ruhiger Reihe vor dem Bordstein-Band
      const pz = -(s < 0 ? 12 : 2.5) - k * 1.4;
      b.add('toon', IRON, U.col, s * (HALF_ROAD + 0.62), 0.47, pz, 0.075, 0.7, 0.075);
      b.add('toon', 0xc9a050, U.col, s * (HALF_ROAD + 0.62), 0.74, pz, 0.08, 0.05, 0.08);
    }
  }
  if (v === 1) skybridge(b, bridgeZ, 9.6, 0xece6d8, ZONES[1].accent[0], false);
  backRow(b, 1);
}

/** Gartenquartier: Häuser weiter hinten, niedrige Mauern, Hecken, Pflanzflächen und Gartenbäume dazwischen. */
function zone3(b: PB, v: number): void {
  const F = HALF_ROAD + 9.2;
  const WALL = HALF_ROAD + 4.85;
  for (const s of [-1, 1]) {
    houseRow(b, 2, s, F, (v + (s > 0 ? 1 : 0)) % 2 === 0 ? 11 : -1, 8, 1, false);
    // Vorgarten: Rasen, niedrige Mauer mit Abdeckstein und Pfeilern, Hecke, Beete
    hS = s;
    hF = WALL;
    hZ = 0;
    fb(b, 0x7f9f56, 0, L, 0.02, 0.1, -(F - WALL) + 0.2, -0.3);
    const gate = s < 0 ? 8 + v * 5 : 19 - v * 4; // Gartentor
    for (const [a, c] of [
      [0, gate - 0.8],
      [gate + 0.8, L],
    ] as const) {
      fb(b, STONE, a, c, 0.1, 0.85, -0.32, 0);
      fb(b, TRIM, a, c, 0.85, 0.95, -0.38, 0.06);
      fb(b, mix(G_SHADE, G_LEAF, 0.4), a + 0.2, c - 0.2, 0.1, 1.45, -1.15, -0.4); // geschnittene Hecke
    }
    for (const gu of [gate - 0.8, gate + 0.8, 0.2, L - 0.2, L / 2 + (gate > L / 2 ? -6 : 6)]) {
      fb(b, STONE, gu - 0.24, gu + 0.24, 0.1, 1.3, -0.42, 0.1);
      fb(b, TRIM, gu - 0.3, gu + 0.3, 1.3, 1.42, -0.48, 0.16);
    }
    for (let k = 0; k < 5; k++) fb(b, IRON, gate - 0.5 + k * 0.25, gate - 0.47 + k * 0.25, 0.14, 1.1, -0.2, -0.16); // Tor
    fb(b, IRON, gate - 0.56, gate + 0.56, 1.06, 1.12, -0.2, -0.16);
    fb(b, 0xd8cdb4, gate - 0.6, gate + 0.6, 0.02, 0.12, -(F - WALL) + 0.2, -0.3); // Weg zum Haus
    // Gartenpflanzen: gestaffelt, mit Lücken
    const gx = s * (WALL + 2.4);
    tree(b, gx, -(s < 0 ? 3.5 : 24) - rr(0, 2), rr(1.0, 1.2), 2, false);
    tree(b, s * (WALL + 2.9), -(s < 0 ? 22 : 13.5) - rr(0, 2), rr(1.2, 1.45), 0, false);
    cypress(b, s * (WALL + 3.4), -(s < 0 ? 14 : 5), rr(4.5, 6));
    cypress(b, s * (WALL + 3.5), -(s < 0 ? 15.3 : 6.2), rr(3.6, 4.6));
    for (let k = 0; k < 4; k++) {
      const z = -rr(1.5, L - 1.5);
      const x = s * (WALL + rr(1.6, 3.4));
      bush(b, x, 0.45, z, rr(0.5, 0.8), k);
      if (k % 2 === 0) for (let i = 0; i < 4; i++) b.add('toon', [0xe8a0b4, 0xf2d98a, 0xf4f0e2][(k / 2 + i) % 3], U.sphere, x + rr(-0.9, 0.9), 0.2, z + rr(-0.9, 0.9), 0.1); // Blumen in wenigen Farben
    }
    // Straßenbaum am Gehweg: luftiger, damit der Garten sichtbar bleibt
    tree(b, s * (HALF_ROAD + 1.45), -(s < 0 ? 9.5 : 28) + rr(0, 1), rr(0.95, 1.1), (v + (s > 0 ? 1 : 0)) % 2 ? 1 : 0);
    bench(b, s * (HALF_ROAD + 3.9), s < 0 ? -26 : -10, -s);
  }
  if (v === 2) skybridge(b, -14, 9.8, 0xd9c7a2, ZONES[2].accent[0], true);
  backRow(b, 2);
}

function buildSet(zi: number, v: number): ChunkSet {
  seed = 1 + zi * 101 + v * 37;
  const b = new PartBuilder();
  // Reihenfolge = Zeichenreihenfolge im Mesh: Gebäude zuerst, Boden zuletzt (Early-Z spart Füllrate)
  if (zi === 0) zone1(b, v);
  else if (zi === 1) zone2(b, v);
  else zone3(b, v);
  buildRoad(b, zi);
  const pm = partMats();
  const set: ChunkSet = { toon: null, glow: null, glass: null, leaf: null, neon: null };
  for (const part of b.build()) {
    if (part.mat === pm.toon) set.toon = part.geo;
    else if (part.mat === pm.glow) set.glow = part.geo;
    else if (part.mat === pm.glass) set.glass = part.geo;
    else if (part.mat === pm.leaf) set.leaf = part.geo;
    else if (part.mat === pm.neon) set.neon = part.geo;
  }
  return set;
}

const EMPTY = new THREE.BufferGeometry();

// Asphalt: eine Fläche je Chunk (u = Breite, v = 4 Kacheln je Chunk), Material je Zone leicht getönt
const ROAD_TINT = [0xffffff, 0xf4f6f8, 0xfaf4ea];
const roadMats: THREE.MeshToonMaterial[] = [];
let roadGeo: THREE.BufferGeometry = EMPTY;

function buildRoadMats(): void {
  const lw = CFG.LANE_W / CFG.ROAD_W;
  const map = asphaltTexture([0.5 - lw / 2, 0.5 + lw / 2]);
  map.repeat.set(1, 4);
  roadGeo = new THREE.PlaneGeometry(CFG.ROAD_W, L).rotateX(-Math.PI / 2).translate(0, 0, -L / 2);
  for (let zi = 0; zi < ROAD_TINT.length; zi++) {
    const tint = ROAD_TINT[zi];
    // Glanz zum Horizont hin: flach gesehener Asphalt spiegelt das Himmelslicht
    const m = applyComic(new THREE.MeshToonMaterial({ color: tint, map }), { halftone: 0.05, rim: ZONES[zi].fog, rimStrength: 0.12, rimEdge: 0.88 });
    applyCurve(m);
    applyGroundShadow(m);
    roadMats.push(m);
  }
}

function setChunkZone(c: Chunk, zi: number, v: number): void {
  const set = zoneSets[zi][v];
  c.road.material = roadMats[zi];
  c.toon.geometry = set.toon ?? EMPTY;
  c.glow.geometry = set.glow ?? EMPTY;
  c.glass.geometry = set.glass ?? EMPTY;
  c.glass.visible = set.glass !== null;
  c.leaf.geometry = set.leaf ?? EMPTY;
  c.neon.geometry = set.neon ?? EMPTY;
}

/** Zone an Streckenposition s: alle ZONE_LEN m weiter (1 -> 2 -> 3 -> 1). */
export function zoneAt(s: number): number {
  return (Math.floor(Math.max(0, s) / CFG.ZONE_LEN) + startWorld) % ZONES.length;
}

/** Start-Welt 0..2: der Lauf beginnt in diesem Stadtteil und zu dieser Tageszeit. Danach `resetWorld`. */
let startWorld = 0;
export function setStartWorld(w: number): void {
  startWorld = w === 1 || w === 2 ? w : 0;
}

function assignChunk(c: Chunk): void {
  const sNear = worldDist - c.group.position.z; // Streckenposition der Vorderkante
  const k = Math.floor((sNear + 1) / L);
  const v = (((k * 7 + Math.floor(k / 3)) % VARIANTS) + VARIANTS) % VARIANTS;
  setChunkZone(c, zoneAt(sNear + 1), v);
}

// ---- Himmel: ferne Skyline je Zone (1 Mesh) + Comic-Wolken (1 Mesh), Krümmung gedeckelt ----
let skyline: THREE.Mesh | null = null;
const skyGeos: THREE.BufferGeometry[] = [];
let clouds: THREE.Mesh | null = null;
let cloudMat: THREE.MeshBasicMaterial | null = null;
const SKY_Z = -235;
const SKY_CLAMP = 150;

/**
 * Hintergrund in drei Ebenen (alles 1 Mesh, ohne Nebel, Farben von Hand zum Dunst verblasst):
 * 1. ferne Hügel, 2. Stadtsilhouette mit Dächern, Türmen und Zypressen, 3. ein Wahrzeichen je Abschnitt in der Fluchtachse.
 */
function buildSkyline(zi: number): THREE.BufferGeometry {
  seed = 900 + zi * 13;
  const Z = ZONES[zi];
  const fog = Z.fog;
  const b = new PartBuilder();
  const Y0 = -24; // Fußpunkt unter dem Horizont (Krümmung zieht die Ferne nach unten)
  // 1. Hügelkette
  for (let i = 0; i < 9; i++) {
    const x = -200 + i * 50 + rr(-12, 12);
    const h = rr(34, 62) * (Math.abs(x) < 40 ? 0.75 : 1);
    b.add('glow', mix(i % 2 ? 0x5c8a6a : 0x4f7d70, fog, rr(0.62, 0.72)), U.sphere, x, Y0, SKY_Z - 55, rr(58, 84), h, 20);
  }
  // 2. Stadtsilhouette
  const far = (c: number, t: number): number => mix(c, fog, t);
  for (let x = -180; x < 180; ) {
    const w = rr(7, 13);
    const near = Math.abs(x) < 22;
    const h = rr(16, 30) * (near ? 0.7 : 1);
    const z = SKY_Z + rr(-14, 14);
    const wall = far(pick(Z.building), rr(0.42, 0.55));
    const k = rnd();
    if (k < 0.12) {
      // Zypressen-Gruppe
      for (let c = 0; c < 3; c++) b.add('glow', far(0x3f654c, 0.5), U.cone, x + c * 2.6, Y0 + h * 0.5 + 8, z, 1.6, h + 16, 1.6);
    } else if (k < 0.24 && !near) {
      // Campanile
      const th = h + rr(14, 24);
      b.add('glow', wall, U.box, x, Y0 + th / 2, z, 4.2, th, 4.2);
      b.add('glow', far(TERRA, 0.45), U.cone4, x, Y0 + th + 3, z, 5.4, 6, 5.4);
    } else if (k < 0.34 && !near) {
      // Kuppelbau
      b.add('glow', wall, U.box, x, Y0 + h / 2, z, w, h, 9);
      b.add('glow', far(zi === 1 ? PETROL : TERRA, 0.45), U.dome, x, Y0 + h, z, w * 0.42, w * 0.42, w * 0.42);
    } else {
      b.add('glow', wall, U.box, x, Y0 + h / 2, z, w, h, 9);
      b.add('glow', far(TERRA, 0.45), U.cone4, x, Y0 + h + 1.6, z, w * 1.06, 3.2, 10);
      // Fensterreihen als dunklere Bänder
      for (let f = 0; f < 2; f++) b.add('glow', far(0x6b7f86, 0.55), U.box, x, Y0 + h - 4 - f * 6, z + 4.6, w * 0.7, 1.4, 0.2);
    }
    x += w + rr(-1, 4);
  }
  // 3. Wahrzeichen in der Fluchtachse (leicht neben der Mitte, damit die Fahrspur frei bleibt)
  const LZ = SKY_Z + 24;
  const lm = (c: number): number => mix(c, fog, 0.34);
  if (zi === 0) {
    // Promenade: Leuchtturm am Hafen
    const x = 13;
    b.add('glow', lm(CREAM), U.round, x, Y0 + 27, LZ, 3.6, 54, 3.6);
    b.add('glow', lm(TERRA), U.round, x, Y0 + 30, LZ, 3.7, 5, 3.7);
    b.add('glow', lm(TERRA), U.round, x, Y0 + 44, LZ, 3.7, 5, 3.7);
    b.add('glow', lm(STONE), U.round, x, Y0 + 54.6, LZ, 5, 1.2, 5);
    b.add('glow', 0xfff0c2, U.round, x, Y0 + 57.6, LZ, 2.6, 4.8, 2.6);
    b.add('glow', lm(PETROL), U.cone, x, Y0 + 62.4, LZ, 3.6, 4.8, 3.6);
  } else if (zi === 1) {
    // Boulevard: Kuppeldom
    const x = -14;
    b.add('glow', lm(SAND), U.box, x, Y0 + 20, LZ, 30, 40, 14);
    b.add('glow', lm(TERRA), U.cone4, x, Y0 + 42, LZ, 32, 4, 15);
    b.add('glow', lm(CREAM), U.round, x, Y0 + 47, LZ, 8.5, 9, 8.5);
    b.add('glow', lm(PETROL), U.dome, x, Y0 + 51.5, LZ, 9.4, 10.5, 9.4);
    b.add('glow', lm(CREAM), U.round, x, Y0 + 63.5, LZ, 1.5, 4, 1.5);
    b.add('glow', lm(PETROL), U.cone, x, Y0 + 67, LZ, 1.9, 3.4, 1.9);
    for (const sx of [-1, 1]) {
      b.add('glow', lm(CREAM), U.box, x + sx * 13, Y0 + 26, LZ + 1, 4.6, 52, 4.6);
      b.add('glow', lm(PETROL), U.cone4, x + sx * 13, Y0 + 55, LZ + 1, 5.6, 6, 5.6);
    }
  } else {
    // Gartenquartier: Aquädukt vor dem Hügel, Pavillon obenauf
    const x = 12;
    b.add('glow', lm(0x5c8a6a), U.sphere, x, Y0, LZ - 6, 50, 44, 12);
    for (let i = -3; i <= 3; i++) {
      b.add('glow', lm(SAND), U.box, x + i * 11, Y0 + 15, LZ, 2.6, 30, 3);
      if (i < 3) b.add('glow', lm(SAND), U.arch, x + i * 11 + 5.5, Y0 + 25.6, LZ, 8.4, 4.4, 3);
    }
    b.add('glow', lm(SAND), U.box, x, Y0 + 31.5, LZ, 72, 3, 3.2);
    b.add('glow', lm(CREAM), U.round, x, Y0 + 47, LZ - 6, 4.4, 6, 4.4);
    b.add('glow', lm(TERRA), U.cone, x, Y0 + 52, LZ - 6, 5.6, 4, 5.6);
  }
  const parts = b.build();
  return parts[0].geo;
}

function buildClouds(): THREE.BufferGeometry {
  seed = 4242;
  const b = new PartBuilder();
  // Weiche Haufenwolken: runde Bäusche, unten flach gedrückt und leicht bläulich schattiert
  for (let i = 0; i < 14; i++) {
    const x = rr(-210, 210);
    const y = rr(34, 80);
    const z = rr(-270, -160);
    const s = rr(8, 15);
    const n = 5 + Math.floor(rnd() * 3);
    b.add('glow', 0xdfeaf0, U.sphere, x, y - s * 0.12, z + 1, s * 1.9, s * 0.3, s * 0.6); // Schattenboden
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1) - 0.5;
      const r = s * (0.8 - Math.abs(u) * 0.75) * rr(0.85, 1.1);
      b.add('glow', 0xffffff, U.sphere, x + u * s * 3.0, y + r * 0.28, z, r * 1.2, r * 0.72, r * 0.6);
    }
  }
  return b.build()[0].geo;
}

// ---- Zonen-Stimmung: Himmels-Dom, Fog, Licht mischen über ZONE_BLEND m ----
interface Env {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
}
let env: Env | null = null;
let sky: Sky | null = null;
let lastZone = -1;
const _ca = new THREE.Color();
const _cb = new THREE.Color();

const smooth01 = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// ---- Tageszeit: alle MOOD_LEN m wechselt die Stimmung Tag -> Abend -> blaue Stunde -> Tag ----
// Reine Optik: Himmel, Dunst und Licht werden zur Stimmungsfarbe hin gemischt (w = Stärke).
interface Mood {
  w: number;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fog: number;
  hemiSky: number;
  hemiGround: number;
  sun: number;
  sunMul: number;
  cloud: number;
}
export const MOOD_LEN = 900;
const MOOD_BLEND = 90;
export const MOOD_NAMES = ['TAG', 'ABEND', 'BLAUE STUNDE'] as const;
const MOODS: readonly Mood[] = [
  { w: 0, skyTop: 0, skyMid: 0, skyHorizon: 0, fog: 0, hemiSky: 0, hemiGround: 0, sun: 0, sunMul: 1, cloud: 0xffffff },
  { w: 0.8, skyTop: 0x5a4f96, skyMid: 0xe58f6c, skyHorizon: 0xffc680, fog: 0xf2b98c, hemiSky: 0xd9a7a4, hemiGround: 0xe3a878, sun: 0xffab6b, sunMul: 0.95, cloud: 0xffb89a },
  { w: 0.85, skyTop: 0x17244f, skyMid: 0x35508a, skyHorizon: 0x8088b8, fog: 0x5f72a6, hemiSky: 0x8298d6, hemiGround: 0x56608e, sun: 0xa9bcff, sunMul: 0.7, cloud: 0x8f9fd0 },
];
const _cm = new THREE.Color();
let moodFrom = 0;
let moodTo = 0;
let moodT = 0;

/** Stimmung an Streckenposition (0 Tag, 1 Abend, 2 blaue Stunde). */
export function moodAt(s: number): number {
  return (Math.floor(Math.max(0, s) / MOOD_LEN) + startWorld) % MOODS.length;
}

function setMoodAt(dist: number): void {
  const u = dist + MOOD_BLEND / 2;
  const k = Math.floor(u / MOOD_LEN);
  const r = u - k * MOOD_LEN;
  moodFrom = moodTo = (k + startWorld) % MOODS.length;
  moodT = 0;
  if (k > 0 && r < MOOD_BLEND) {
    moodFrom = (k - 1 + startWorld) % MOODS.length;
    moodT = smooth01(r / MOOD_BLEND);
  }
}

/** Farbe `c` zur Stimmungsfarbe hin mischen (Feld `key`), keine Allocations. */
function moodTint(c: THREE.Color, key: 'skyTop' | 'skyMid' | 'skyHorizon' | 'fog' | 'hemiSky' | 'hemiGround' | 'sun' | 'cloud'): void {
  const A = MOODS[moodFrom];
  const B = MOODS[moodTo];
  if (key === 'cloud') {
    c.multiply(_cm.set(A.cloud).lerp(_cb.set(B.cloud), moodT));
    return;
  }
  if (A.w > 0) c.lerp(_cm.set(A[key]), A.w * (1 - moodT));
  if (B.w > 0 && moodT > 0) c.lerp(_cm.set(B[key]), B.w * moodT);
}

/** Mischt Himmel/Fog/Licht nach Distanz; Banner beim Zonenwechsel. Keine Allocations. */
function updateZoneEnv(dist: number, fog: THREE.Fog | null): void {
  const u = dist + CFG.ZONE_BLEND / 2;
  const k = Math.floor(u / CFG.ZONE_LEN);
  const r = u - k * CFG.ZONE_LEN;
  let from = (k + startWorld) % ZONES.length;
  let t = 0;
  if (k > 0 && r < CFG.ZONE_BLEND) {
    from = (k - 1 + startWorld) % ZONES.length;
    t = smooth01(r / CFG.ZONE_BLEND);
  }
  const to = (from + 1) % ZONES.length;
  const A = ZONES[from];
  const B = ZONES[to];
  setMoodAt(dist);
  if (fog) {
    fog.color.copy(_ca.set(A.fog)).lerp(_cb.set(B.fog), t);
    moodTint(fog.color, 'fog');
  }
  if (env) {
    env.hemi.color.copy(_ca.set(A.hemiSky)).lerp(_cb.set(B.hemiSky), t);
    env.hemi.groundColor.copy(_ca.set(A.hemiGround)).lerp(_cb.set(B.hemiGround), t);
    env.sun.color.copy(_ca.set(A.sun)).lerp(_cb.set(B.sun), t);
    env.sun.intensity = (A.sunI + (B.sunI - A.sunI) * t) * (MOODS[moodFrom].sunMul + (MOODS[moodTo].sunMul - MOODS[moodFrom].sunMul) * moodT);
    moodTint(env.hemi.color, 'hemiSky');
    moodTint(env.hemi.groundColor, 'hemiGround');
    moodTint(env.sun.color, 'sun');
  }
  if (sky) {
    sky.top.copy(_ca.set(A.skyTop)).lerp(_cb.set(B.skyTop), t);
    sky.mid.copy(_ca.set(A.skyMid)).lerp(_cb.set(B.skyMid), t);
    sky.horizon.copy(_ca.set(A.skyHorizon)).lerp(_cb.set(B.skyHorizon), t);
    moodTint(sky.top, 'skyTop');
    moodTint(sky.mid, 'skyMid');
    moodTint(sky.horizon, 'skyHorizon');
  }
  if (cloudMat) {
    cloudMat.color.copy(_ca.set(from === 2 ? 0xffc9b0 : 0xffffff)).lerp(_cb.set(to === 2 ? 0xffc9b0 : 0xffffff), t);
    moodTint(cloudMat.color, 'cloud');
  }
  const zNow = t < 0.5 ? from : to;
  if (skyline && skyline.geometry !== skyGeos[zNow]) skyline.geometry = skyGeos[zNow];
  const zd = zoneAt(dist);
  if (zd !== lastZone) {
    if (lastZone >= 0 && dist > 1) banner(ZONES[zd].name, zd + 1);
    lastZone = zd;
  }
}

// ---- Seitenkurve: alle 25–35 s neues Ziel (-1/0/+1)·BEND_X, 4 s weicher Übergang ----
let bendFrom = 0;
let bendTo = 0;
let bendT = 1;
let bendTimer = 0;

function nextBendTimer(): number {
  return CFG.BEND_EVERY_MIN + Math.random() * (CFG.BEND_EVERY_MAX - CFG.BEND_EVERY_MIN);
}

/** Neues Kurvenziel setzen (dir -1/0/+1); DEV-Helfer nutzt das ebenfalls. */
export function setBend(dir: number): void {
  bendFrom = CURVE.uBend.value.x;
  bendTo = dir * CFG.BEND_X;
  bendT = 0;
  bendTimer = nextBendTimer();
}

function updateBend(dt: number): void {
  bendTimer -= dt;
  if (bendTimer <= 0) {
    const cur = Math.round(bendTo / CFG.BEND_X);
    let d = Math.floor(Math.random() * 3) - 1;
    if (d === cur) d = cur === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    setBend(d);
  }
  if (bendT < 1) {
    bendT = Math.min(1, bendT + dt / CFG.BEND_BLEND_T);
    CURVE.uBend.value.x = bendFrom + (bendTo - bendFrom) * smooth01(bendT);
  }
}

let sceneRef: THREE.Scene | null = null;

export function initWorld(scene: THREE.Scene, f: AssetFactory, e?: Env): void {
  sceneRef = scene;
  env = e ?? null;
  const pm = partMats();
  for (let zi = 0; zi < ZONES.length; zi++) {
    const row: ChunkSet[] = [];
    for (let v = 0; v < VARIANTS; v++) row.push(buildSet(zi, v));
    zoneSets.push(row);
  }
  buildRoadMats();
  for (let i = 0; i < CFG.CHUNK_COUNT; i++) {
    const g = new THREE.Group();
    const road = new THREE.Mesh(roadGeo, roadMats[0]);
    road.receiveShadow = true;
    const toon = new THREE.Mesh(EMPTY, pm.toon);
    const glow = new THREE.Mesh(EMPTY, pm.glow);
    const glass = new THREE.Mesh(EMPTY, pm.glass);
    glass.renderOrder = 1;
    const leaf = new THREE.Mesh(EMPTY, pm.leaf);
    const neon = new THREE.Mesh(EMPTY, pm.neon);
    neon.renderOrder = 2;
    g.add(leaf, toon, glow, glass, road, neon); // Boden nach den Gebäuden (Early-Z spart Füllrate)
    chunks.push({ group: g, road, toon, glow, glass, leaf, neon });
    scene.add(g);
  }
  for (let zi = 0; zi < ZONES.length; zi++) skyGeos.push(buildSkyline(zi));
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  applyCurve(skyMat, SKY_CLAMP);
  skyline = new THREE.Mesh(skyGeos[0], skyMat);
  skyline.frustumCulled = false;
  skyline.renderOrder = -2;
  scene.add(skyline);
  cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  applyCurve(cloudMat, SKY_CLAMP);
  clouds = new THREE.Mesh(buildClouds(), cloudMat);
  clouds.frustumCulled = false;
  clouds.renderOrder = -2;
  scene.add(clouds);
  sky = createSky();
  scene.add(sky.mesh);
  for (const k of Object.keys(U) as (keyof typeof U)[]) U[k].dispose();
  for (const g of BLOBS) g.dispose();
  for (const g of PUFFS) g.dispose();

  validateAllPatterns();
  initObstacles(scene, f);
  initCoins(scene, f);
  resetWorld();
}

/** Bewegt die Welt Richtung +z. Keine Allocations. `dist` = gelaufene Distanz (Spawner-Bezug). */
export function updateWorld(dt: number, speed: number, dist: number): void {
  worldDist = dist;
  const dz = speed * dt;
  for (let i = 0; i < chunks.length; i++) chunks[i].group.position.z += dz;

  // Recycling: hinterster Chunk exakt an den vordersten anhaengen (keine Float-Drift-Luecke)
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (c.group.position.z > RECYCLE_Z) {
      c.group.position.z = chunks[frontIdx].group.position.z - L;
      frontIdx = i;
      assignChunk(c);
    }
  }
  if (clouds) {
    clouds.position.x += dt * 1.2;
    if (clouds.position.x > 60) clouds.position.x -= 120;
  }

  updateBend(dt);
  updateZoneEnv(dist, sceneRef ? (sceneRef.fog as THREE.Fog | null) : null);
  updateSpawner(speed, dist);
  updateObstacles(dt, dist);
  updateCoins(dt, dist);
}

/** Neuer Run (oder DEV-Sprung an `startDist`): Chunks, Zonen, Kurve, Pools zurücksetzen. */
export function resetWorld(startDist = 0): void {
  worldDist = startDist;
  // Chunk 0 beginnt bei z = CHUNK_LEN (hinter der Kamera), Rest lueckenlos nach -z
  for (let i = 0; i < chunks.length; i++) {
    chunks[i].group.position.set(0, 0, L - i * L);
    assignChunk(chunks[i]);
  }
  frontIdx = chunks.length - 1;
  bendFrom = bendTo = 0;
  bendT = 1;
  CURVE.uBend.value.set(0, CFG.BEND_Y);
  bendTimer = nextBendTimer();
  lastZone = zoneAt(startDist);
  updateZoneEnv(startDist, sceneRef ? (sceneRef.fog as THREE.Fog | null) : null);
  resetCoins(startDist);
  resetObstacles(startDist);
  updateCoins(0, startDist);
}

// =====================================================================
// Hindernisse & Muster-Spawner (Task 3, SPEC §10)
// =====================================================================

export type ObstacleType = 'barrier' | 'gate' | 'train' | 'pylon' | 'field';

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
  // intern
  s: number; // Streckenposition (absolute Distanz) der Hitbox-Mitte bei Spawn
  travel: number; // bisher zurückgelegter Eigen-Weg (Gegenzug)
  halfD: number;
  phase: number;
  /** Stehender Zug mit Rampe davor (`R`) */
  ramp: boolean;
  /** Bitfeld OBS_* (Missions-Tracking in collision.ts) */
  flags: number;
}

// Hindernis-Flags (collision.ts: dodge / barrierJump / gateRoll)
export const OBS_TOUCHED = 1; // Bali hat es getroffen (Stumble/Crash/Schild)
export const OBS_PASSED = 2; // schon gezählt
export const OBS_INLANE = 4; // lag kurz vor Bali in seiner Spur
export const OBS_AIR = 8; // Bali war darüber in der Luft
export const OBS_ROLL = 16; // Bali war darunter in der Rolle
export const OBS_LEFT = 32; // Bali hat die Spur des Hindernisses verlassen
export const OBS_NEARED = 128; // Knapp-vorbei schon belohnt
export const OBS_NEAR = 64; // ... und zwar erst im letzten Moment (Knapp-vorbei-Bonus)

/** Aktive Hindernisse (gepoolt). Kollision (Task 4) liest `type`, `lane`, `z`, `box`. */
export const obstacles: Obstacle[] = [];

/** Zelle: frei, Barriere, Tor, Zug steht, Zug kommt entgegen, Zug steht mit Rampe davor (begehbar). */
type Cell = '.' | 'B' | 'G' | 'T' | 'O' | 'R' | 'W' | 'F'; // W = Sperrgitter, F = Störfeld (späte Läufe)
/** Münzpfad: Gerade auf freier Spur, Bogen über B, Diagonale zum freien Weg, Bodenlinie unter G. */
type CoinPath = 'line' | 'arc' | 'diag' | 'under' | 'roof';
interface PatternRow {
  /** Abstand zur Vorreihe in Einheiten des (tempo-skalierten) Reihenabstands; erste Reihe 0 */
  dz: number;
  /** Alternativ fester Abstand in Metern (nur Zug-Reihen, z. B. versetzte Dächer zum Dach-Sprung) */
  dm?: number;
  cells: readonly [Cell, Cell, Cell]; // [L, M, R]
}
export interface Pattern {
  name: string;
  /** 0 = leicht (ab Start), 1 = mittel, 2 = schwer, 3 = spät (ab LATE_DIST) */
  level: 0 | 1 | 2 | 3;
  rows: PatternRow[];
  /** Münzpfad (Task 5): bestimmt Startspur + Vorlieben; Bögen über gewählte B entstehen immer. */
  coins?: CoinPath;
  need: Record<ObstacleType, number>;
  ok: boolean;
}

function row(dz: number, c: string): PatternRow {
  const v = (ch: string): Cell => {
    if (ch === '.' || ch === 'B' || ch === 'G' || ch === 'T' || ch === 'O' || ch === 'R' || ch === 'W' || ch === 'F') return ch;
    throw new Error(`world: ungültige Zelle "${ch}"`);
  };
  if (c.length !== 3) throw new Error(`world: Reihe "${c}" braucht 3 Zellen`);
  return { dz, cells: [v(c[0]), v(c[1]), v(c[2])] };
}

/** Reihe mit festem Meter-Abstand zur Vorreihe (nur Züge). */
function rowM(dm: number, c: string): PatternRow {
  const r = row(1, c);
  r.dm = dm;
  return r;
}

function pattern(name: string, level: 0 | 1 | 2 | 3, rows: PatternRow[], coins?: CoinPath): Pattern {
  const need: Record<ObstacleType, number> = { barrier: 0, gate: 0, train: 0, pylon: 0, field: 0 };
  for (const r of rows)
    for (const c of r.cells) {
      if (c === 'B') need.barrier++;
      else if (c === 'G') need.gate++;
      else if (c === 'T' || c === 'O' || c === 'R') need.train++;
      else if (c === 'W') need.pylon++;
      else if (c === 'F') need.field++;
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
  pattern('doppelzug-luecke', 2, [row(0, 'TT.'), row(3, '.TT')], 'diag'), // 3 Reihen Abstand: Zeit für zwei Spurwechsel hinter dem Zug
  pattern('slalom', 2, [row(0, 'TG.'), row(1.5, '.BT'), row(1.5, 'TG.')], 'line'),
  // Rampen (Task 8, SPEC_V2 §6.5)
  pattern('rampe-muenzen', 0, [row(0, '.R.')], 'roof'),
  pattern('rampe-blockade', 2, [row(0, 'TRT')], 'roof'), // schwer: nur die Rampe führt durch, man muss früh in ihre Spur
  pattern('rampe-dachsprung', 1, [row(0, 'R..'), rowM(4, '.T.')], 'roof'),
  pattern('rampe-neben-zug', 1, [row(0, 'RT.'), row(1.5, '..G')], 'roof'),
  pattern('rampen-treppe', 2, [row(0, 'R..'), rowM(4, '.T.'), rowM(4, '..T')], 'roof'),
  // Graf Finsters Sperrzone (ab LATE_DIST): Sperrgitter W, Störfeld F
  pattern('sperr-slalom', 3, [row(0, 'W.W'), row(1.5, '.W.'), row(1.5, 'W.W')], 'line'),
  pattern('stoerfeld', 3, [row(0, 'FFF')], 'arc'),
  pattern('sperr-feld', 3, [row(0, 'W.W'), row(1.5, 'FFF')], 'arc'),
  pattern('sperr-tor', 3, [row(0, 'WGW'), row(1.5, 'BW.')], 'under'),
  pattern('sperr-zickzack', 3, [row(0, 'WW.'), row(2, '.WW'), row(2, 'WW.')], 'line'),
  pattern('feld-zug', 3, [row(0, 'TF.'), row(1.5, '..W')], 'diag'),
];

const rowGap = (v: number): number => Math.max(CFG.ROW_GAP_MIN, v * CFG.ROW_GAP_K);
const patternGap = (v: number): number => Math.max(CFG.PATTERN_GAP_MIN, v * CFG.PATTERN_GAP_K);
/** Max. Eigen-Weg eines Gegenzugs bis zum Spieler (bei BASE_SPEED am größten) -> konservativ. */
const ONCOMING_TRAVEL =
  (CFG.TRAIN_ONCOMING_V * CFG.TRAIN_ONCOMING_ACT) / (CFG.BASE_SPEED + CFG.TRAIN_ONCOMING_V);
const TRAIN_LEN = CFG.TRAIN.vis.d;
const RAMP_LEN = CFG.RAMP_LEN;
const ROOF_H = CFG.ROOF_H;
const isTrain = (c: Cell): boolean => c === 'T' || c === 'O' || c === 'W'; // nur seitlich passierbar
const isBG = (c: Cell): boolean => c === 'B' || c === 'G' || c === 'F';
const PYLON_HALF = CFG.PYLON.hit.d / 2;
const FIELD_HALF = CFG.FIELD.hit.d / 2;
/** halbe Tiefe eines B/G/F um seine Reihenposition */
const halfOf = (c: Cell): number => (c === 'F' ? FIELD_HALF : 0);

/** Zug-Intervall auf der Strecke: [a, b] Wagen; `walk` = Dach begehbar (T/R); `ramp` = Rampe auf [a-RAMP_LEN, a]. */
interface TrainIv {
  lane: number;
  a: number;
  b: number;
  walk: boolean;
  ramp: boolean;
}

/**
 * Prüft die Solvability-Regeln 1–5 (SPEC §10) + Dächer/Rampen (SPEC_V2 §6.5) für ein Muster bei Tempo `speed`.
 * Streckenkoordinate s wächst nach voraus; Reihe 0 bei s = 0. Gibt Fehlertext oder null zurück.
 */
export function validatePattern(p: Pattern, speed: number): string | null {
  const rows = p.rows;
  if (rows.length === 0) return 'leeres Muster';
  if (rows[0].dz !== 0) return 'erste Reihe braucht dz = 0';
  const rg = rowGap(speed);

  // Regel 3: Reihenabstand ≥ max(9, speed·0.55) <=> dz ≥ 1; Meter-Reihen nur mit Zügen
  const sRow: number[] = [];
  let acc = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (i > 0 && r.dm !== undefined) {
      if (r.dm < 0) return `Regel 3: Reihe ${i} dm < 0`;
      if (r.cells.some(isBG)) return `Regel 3: Meter-Reihe ${i} darf nur Züge enthalten`;
      acc += r.dm;
    } else {
      if (i > 0 && r.dz < 1) return `Regel 3: Reihe ${i} dz ${r.dz} < 1`;
      acc += r.dz * rg;
    }
    sRow.push(acc);
  }

  // Regel 1: jede Reihe hat ≥ 1 Zelle ≠ T/O (R zählt als passierbar)
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].cells.every(isTrain)) return `Regel 1: Reihe ${i} komplett Zug`;
  }

  // Regel 5: Zuglängen als Intervalle; bei O zusätzlich der Fahrweg Richtung Spieler
  const iv: TrainIv[] = [];
  for (let i = 0; i < rows.length; i++) {
    for (let l = 0; l < 3; l++) {
      const c = rows[i].cells[l];
      const s = sRow[i];
      if (c === 'T' || c === 'R') iv.push({ lane: l, a: s, b: s + TRAIN_LEN, walk: true, ramp: c === 'R' });
      else if (c === 'O') iv.push({ lane: l, a: s - ONCOMING_TRAVEL, b: s + TRAIN_LEN, walk: false, ramp: false });
      else if (c === 'W') iv.push({ lane: l, a: s - PYLON_HALF, b: s + PYLON_HALF, walk: false, ramp: false });
    }
  }
  const startOf = (v: TrainIv): number => (v.ramp ? v.a - RAMP_LEN : v.a);
  /** Spur l bei s belegt (Zug, Fahrweg oder Rampe), Rand m. */
  const covered = (l: number, s: number, m: number): boolean => {
    for (const v of iv) if (v.lane === l && s >= startOf(v) - m && s <= v.b + m) return true;
    return false;
  };
  // B/G darf nicht in einem Zug(-Fahrweg), auf einem Dach oder einer Rampe liegen
  for (let i = 0; i < rows.length; i++) {
    for (let l = 0; l < 3; l++) {
      if (isBG(rows[i].cells[l]) && covered(l, sRow[i], 1.0 + halfOf(rows[i].cells[l]))) return `Regel 5: Reihe ${i} Spur ${l} liegt im Zug/auf Rampe`;
    }
  }
  // Züge derselben Spur dürfen sich nicht überlappen (inkl. Rampe)
  for (let i = 0; i < iv.length; i++) {
    for (let j = i + 1; j < iv.length; j++) {
      const A = iv[i];
      const B = iv[j];
      if (A.lane === B.lane && startOf(A) < B.b && startOf(B) < A.b) return `Regel 5: Züge überlappen auf Spur ${A.lane}`;
    }
  }
  // SPEC_V2 §6.5: hinter jedem begehbaren Zug ist die Spur speed·0.75 frei (Landung vom Dach);
  // eine Rampe darf direkt am Zugende beginnen (Bali landet weich darauf).
  // Dächer sind nur über Rampen erreichbar (Muster liegen ≥ PATTERN_GAP auseinander) -> nur Muster mit R.
  const land = speed * CFG.LAND_TRAP_K;
  const hasRamp = iv.some((v) => v.ramp);
  for (const v of iv) {
    if (!v.walk || !hasRamp) continue;
    for (let i = 0; i < rows.length; i++) {
      if (isBG(rows[i].cells[v.lane]) && sRow[i] > v.b && sRow[i] <= v.b + land) return `Zugende Spur ${v.lane}: B/G zu nah`;
    }
    for (const w of iv) {
      if (w === v || w.lane !== v.lane) continue;
      const st = startOf(w);
      if (st >= v.b && st <= v.b + land && !(w.ramp && st >= v.b)) return `Zugende Spur ${v.lane}: Zug zu nah`;
    }
  }

  // Regel 2 (grob): passierbare Spur je Reihe, erreichbar mit ≤ 1 Wechsel (2 Wechsel nur bei dz ≥ 2).
  // Dächer/Rampen zählen als passierbar; den echten Weg prüft die Feinprüfung unten.
  let prev: boolean[] | null = null;
  for (let i = 0; i < rows.length; i++) {
    const pass = [0, 1, 2].map((l) => {
      if (isTrain(rows[i].cells[l])) return false;
      for (const v of iv) if (!v.walk && v.lane === l && sRow[i] >= v.a && sRow[i] <= v.b) return false;
      return true;
    });
    if (!pass.some(Boolean)) return `Regel 2/5: Reihe ${i} ohne passierbare Spur`;
    let reach = pass;
    if (prev) {
      const pv: boolean[] = prev;
      const dz = rows[i].dm !== undefined ? 0 : rows[i].dz;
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
      const ci = rows[i].cells[l];
      if (ci !== 'B' && ci !== 'F') continue;
      for (let j = i + 1; j < rows.length; j++) {
        if (isBG(rows[j].cells[l]) && sRow[j] - sRow[i] - halfOf(ci) - halfOf(rows[j].cells[l]) < minLand) {
          return `Regel 4: Lande-Falle Spur ${l} Reihe ${i}->${j} (${(sRow[j] - sRow[i]).toFixed(1)} m < ${minLand.toFixed(1)} m)`;
        }
      }
    }
  }

  return iv.length > 0 ? fineCheck(iv, sRow, speed) : null;
}

/**
 * Regel 5 (fein): durchgehender Weg über alle Zuglängen, Abtastung 0.25 m, zwei Ebenen je Spur:
 * Straße (G) und Dach (F). Rampe hebt G aufs Dach, Zugende lässt F auf die Straße fallen.
 * Ein Spurwechsel braucht speed·LANE_TIME + 1 m, in dem Start- und Zielspur auf ihrer Ebene frei sind.
 */
function fineCheck(iv: TrainIv[], sRow: number[], speed: number): string | null {
  const h = 0.25;
  const M = CFG.PLAYER_BOX.d / 2;
  let s0 = sRow[0];
  let s1 = sRow[sRow.length - 1];
  for (const v of iv) {
    s0 = Math.min(s0, v.ramp ? v.a - RAMP_LEN : v.a);
    s1 = Math.max(s1, v.b + speed * CFG.LAND_TRAP_K);
  }
  s0 -= 2;
  s1 += 2;
  const K = Math.ceil((s1 - s0) / h) + 1;
  /** Straße gesperrt; `sym` = auch hinter dem Zug mit Rand (seitliches Einscheren). */
  const blockedG = (l: number, s: number, sym: boolean): boolean => {
    for (const v of iv) {
      if (v.lane !== l) continue;
      if (!v.walk) {
        if (s >= v.a - M && s <= v.b + M) return true;
      } else {
        const lo = v.ramp ? v.a : v.a - M; // Rampe führt ohne Kante aufs Dach
        const hi = sym ? v.b + M : v.b;
        if (s > lo && s < hi) return true;
        if (!v.ramp && s === lo) return true;
      }
    }
    return false;
  };
  const roof = (l: number, s: number): boolean => {
    for (const v of iv) if (v.walk && v.lane === l && s >= v.a && s <= v.b) return true;
    return false;
  };
  const rampAt = (l: number, s: number): boolean => {
    for (const v of iv) if (v.ramp && v.lane === l && s >= v.a - RAMP_LEN && s <= v.a) return true;
    return false;
  };
  const m = Math.ceil((speed * CFG.LANE_TIME + 1.0) / h);
  const G: boolean[][] = [];
  const F: boolean[][] = [];
  G.push([0, 1, 2].map((l) => !blockedG(l, s0, true)));
  F.push([false, false, false]);
  for (let k = 1; k < K; k++) {
    const s = s0 + k * h;
    const sp = s - h;
    const g = [false, false, false];
    const f = [false, false, false];
    for (let l = 0; l < 3; l++) {
      // Dach
      if (roof(l, s)) {
        if (F[k - 1][l] || (G[k - 1][l] && rampAt(l, sp))) f[l] = true;
        else if (k - m >= 0) {
          for (const l2 of [l - 1, l + 1]) {
            if (l2 < 0 || l2 > 2 || !F[k - m][l2]) continue;
            let clear = true;
            for (let q = k - m; q <= k && clear; q++) clear = roof(l, s0 + q * h) && roof(l2, s0 + q * h);
            if (clear) f[l] = true;
          }
        }
      }
      // Straße (inkl. Rampe)
      if (!blockedG(l, s, false)) {
        if (G[k - 1][l] || F[k - 1][l]) g[l] = true;
        else if (k - m >= 0) {
          for (const l2 of [l - 1, l + 1]) {
            if (l2 < 0 || l2 > 2 || !(G[k - m][l2] || F[k - m][l2])) continue;
            let clear = true;
            for (let q = k - m; q <= k && clear; q++) {
              const sq = s0 + q * h;
              clear = !blockedG(l, sq, true) && (!blockedG(l2, sq, true) || roof(l2, sq));
            }
            if (clear) g[l] = true;
          }
        }
      }
    }
    if (!g.some(Boolean) && !f.some(Boolean)) return `Regel 5: kein Weg bei s = ${s.toFixed(1)} m`;
    G.push(g);
    F.push(f);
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
const POOL_SIZE: Record<ObstacleType, number> = { barrier: 28, gate: 24, train: 16, pylon: 20, field: 12 };
const freeObs: Record<ObstacleType, Obstacle[]> = { barrier: [], gate: [], train: [], pylon: [], field: [] };
const RECYCLE_OBS_Z = 12; // hinter der Kamera (CAM z = 6.5)

let nextStart = 0; // Streckenposition, ab der das nächste Muster beginnen darf
let lastEnd = 0; // Streckenposition, an der das letzte Muster endet (Münz-Füller danach)
let lastPattern = -1;
let worldTime = 0;

// ---- Darstellung: je Modell-Teil ein InstancedMesh (Draw-Calls unabhängig von der Anzahl) ----
// Die Factory liefert weiterhin ein Object3D je Typ (Naht für .glb); seine Meshes werden instanziert.
interface InstGroup {
  meshes: THREE.InstancedMesh[];
  n: number;
}
// Barriere und Tor: eine Variante je Stadtabschnitt
const instBarrier: InstGroup[] = [0, 1, 2].map(() => ({ meshes: [], n: 0 }));
const instGate: InstGroup[] = [0, 1, 2].map(() => ({ meshes: [], n: 0 }));
const instTrain: InstGroup = { meshes: [], n: 0 };
const instOnc: InstGroup = { meshes: [], n: 0 };
const instRamp: InstGroup = { meshes: [], n: 0 };
const instPylon: InstGroup = { meshes: [], n: 0 };
const instField: InstGroup = { meshes: [], n: 0 };
const ALL_INST = [...instBarrier, ...instGate, instTrain, instOnc, instRamp, instPylon, instField];

function collectInst(scene: THREE.Scene, src: THREE.Object3D | undefined, g: InstGroup, cap: number): void {
  if (!src) return;
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.parent !== src) return; // nur direkte Kinder (Unter-Gruppen eigene Instanzen)
    const im = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, cap);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; // Instanzen wandern + Krümmung
    im.count = 0;
    im.renderOrder = (m.material as THREE.Material).transparent ? 1 : 0;
    scene.add(im);
    g.meshes.push(im);
  });
}

function initObstacles(scene: THREE.Scene, f: AssetFactory): void {
  const types: ObstacleType[] = ['barrier', 'gate', 'train', 'pylon', 'field'];
  for (const type of types) {
    const halfD =
      type === 'barrier' ? CFG.BARRIER.hit.d / 2 : type === 'gate' ? CFG.GATE.d / 2 : type === 'pylon' ? PYLON_HALF : type === 'field' ? FIELD_HALF : CFG.TRAIN.hit.d / 2;
    for (let i = 0; i < POOL_SIZE[type]; i++) {
      freeObs[type].push({
        type,
        lane: 0,
        z: 0,
        vz: 0,
        oncoming: false,
        box: new THREE.Box3(),
        s: 0,
        travel: 0,
        halfD,
        phase: 0,
        ramp: false,
        flags: 0,
      });
    }
  }
  for (let zi = 0; zi < 3; zi++) {
    collectInst(scene, f.barrier(zi), instBarrier[zi], POOL_SIZE.barrier);
    collectInst(scene, f.gate(zi), instGate[zi], POOL_SIZE.gate);
  }
  const tr = f.train();
  const body = tr.getObjectByName('body') ?? tr;
  collectInst(scene, body, instTrain, POOL_SIZE.train);
  collectInst(scene, tr.getObjectByName('oncoming'), instOnc, POOL_SIZE.train);
  collectInst(scene, tr.getObjectByName('ramp'), instRamp, POOL_SIZE.train);
  collectInst(scene, f.pylon(), instPylon, POOL_SIZE.pylon);
  collectInst(scene, f.field(), instField, POOL_SIZE.field);
}

function pushInst(g: InstGroup, x: number, y: number, z: number): void {
  _m.makeTranslation(x, y, z);
  for (let k = 0; k < g.meshes.length; k++) g.meshes[k].setMatrixAt(g.n, _m);
  g.n++;
}

function flushInst(): void {
  for (let i = 0; i < ALL_INST.length; i++) {
    const g = ALL_INST[i];
    for (let k = 0; k < g.meshes.length; k++) {
      const m = g.meshes[k];
      m.count = g.n;
      m.instanceMatrix.needsUpdate = true;
    }
    g.n = 0;
  }
}

function releaseAt(i: number): void {
  const o = obstacles[i];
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

function place(type: ObstacleType, lane: number, sFront: number, oncoming: boolean, ramp = false): void {
  const o = freeObs[type].pop();
  if (!o) return; // vorher geprüft; fehlendes Hindernis macht das Muster nur leichter
  o.lane = lane;
  o.oncoming = oncoming;
  o.ramp = ramp;
  o.vz = oncoming ? CFG.TRAIN_ONCOMING_V : 0;
  o.travel = 0;
  o.s = type === 'train' ? sFront + TRAIN_LEN / 2 : sFront;
  o.phase = Math.random() * Math.PI * 2;
  o.flags = 0;
  obstacles.push(o);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function patternWeight(p: Pattern, dist: number): number {
  if (!p.ok) return 0;
  if (p.level === 0) return 1;
  if (p.level === 1) return 1.2 * clamp01((dist - 150) / 450);
  if (p.level === 3) return 1.6 * clamp01((dist - CFG.LATE_DIST) / CFG.LATE_RAMP + 0.25) * (dist >= CFG.LATE_DIST ? 1 : 0);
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
let forcedIdx = -1; // nur DEV: erzwungenes Muster
// Ruhephase: jedes Muster zählt nach Schwere; ist das Konto voll, folgt eine leichte Strecke mit Blitzen
const REST_LOAD_OF = [1, 1.5, 3, 3] as const;
let restLoad = 0;
let restNext = false; // die Lücke vor dem nächsten Muster ist eine Ruhephase
let exitMask = 7; // Spuren (Bit 0 = links), auf denen Bali das letzte Muster verlassen kann
export const devStats = { rests: 0, widened: 0, flipped: 0 }; // nur Messung

/** Spuren am Musteranfang, die keine Wand sind (Bit 0 = links). */
function entryMask(p: Pattern, mirror: number): number {
  let m = 0;
  for (let c = 0; c < 3; c++) {
    let free = !isTrain(p.rows[0].cells[c]);
    // dicht folgende Zug-Reihen (Meter-Abstand) sperren die Spur gleich mit
    for (let i = 1; i < p.rows.length && p.rows[i].dm !== undefined; i++) if (isTrain(p.rows[i].cells[c])) free = false;
    if (free) m |= 1 << ((c - 1) * mirror + 1);
  }
  return m;
}

/** Von jeder Ausgangsspur ist eine freie Eingangsspur mit höchstens einem Wechsel erreichbar. */
function reachable(exit: number, entry: number): boolean {
  for (let l = 0; l < 3; l++) {
    if (!(exit & (1 << l))) continue;
    if (!(entry & (1 << l)) && !(l > 0 && entry & (1 << (l - 1))) && !(l < 2 && entry & (1 << (l + 1)))) return false;
  }
  return true;
}
let forcedMirror = 1;
let lastSpeed: number = CFG.BASE_SPEED;

function spawnPattern(speed: number, dist: number): boolean {
  const idx = import.meta.env.DEV && forcedIdx >= 0 ? forcedIdx : pickPattern(dist);
  if (idx < 0) return false;
  const p = PATTERNS[idx];
  if (
    freeObs.barrier.length < p.need.barrier ||
    freeObs.gate.length < p.need.gate ||
    freeObs.train.length < p.need.train ||
    freeObs.pylon.length < p.need.pylon ||
    freeObs.field.length < p.need.field
  )
    return false;

  // Abstände mit aktuellem (effektivem, im Boost erhöhtem) Tempo, leicht vorgehalten
  const v = Math.min(CFG.MAX_SPEED * CFG.BOOST_MULT, speed + 1.5);
  const rg = rowGap(v);
  let acc = 0;
  let minRel = 0;
  let maxRel = 0;
  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    acc += i > 0 && r.dm !== undefined ? r.dm : r.dz * rg;
    for (const c of r.cells) {
      if (c === 'T') maxRel = Math.max(maxRel, acc + TRAIN_LEN);
      else if (c === 'R') {
        maxRel = Math.max(maxRel, acc + TRAIN_LEN);
        minRel = Math.min(minRel, acc - RAMP_LEN);
      } else if (c === 'O') {
        maxRel = Math.max(maxRel, acc + TRAIN_LEN);
        minRel = Math.min(minRel, acc - ONCOMING_TRAVEL);
      } else if (c !== '.') maxRel = Math.max(maxRel, acc + (c === 'F' ? FIELD_HALF + 0.2 : 0.5));
    }
  }
  let mirror = import.meta.env.DEV && forcedIdx >= 0 ? forcedMirror : Math.random() < 0.5 ? -1 : 1;
  // Übergang zum Vormuster: kein erzwungener Doppel-Wechsel in der kurzen Lücke.
  // Erst spiegeln; hilft das nicht, wird die Lücke so lang wie zwei Reihen.
  let widen = 0;
  if (!reachable(exitMask, entryMask(p, mirror))) {
    if (!(import.meta.env.DEV && forcedIdx >= 0) && reachable(exitMask, entryMask(p, -mirror))) {
      mirror = -mirror;
      devStats.flipped++;
    } else if (!restNext) {
      widen = Math.max(0, 2 * rg - patternGap(v));
      devStats.widened++;
    }
  }
  const base = nextStart - minRel + widen;
  forcedIdx = -1;
  acc = 0;
  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    acc += i > 0 && r.dm !== undefined ? r.dm : r.dz * rg;
    if (i < MAX_ROWS) pRowS[i] = base + acc;
    for (let c = 0; c < 3; c++) {
      const cell = r.cells[c];
      if (cell === '.') continue;
      const lane = (c - 1) * mirror;
      if (cell === 'B') place('barrier', lane, base + acc, false);
      else if (cell === 'G') place('gate', lane, base + acc, false);
      else if (cell === 'W') place('pylon', lane, base + acc, false);
      else if (cell === 'F') place('field', lane, base + acc, false);
      else place('train', lane, base + acc, cell === 'O', cell === 'R');
    }
  }
  spawnPatternCoins(p, mirror, v, base);
  lastEnd = base + maxRel;
  // Ausgangsspuren: keine Wand in den letzten 0,4 s des Musters (Dächer zählen, wenn es eine Rampe gibt)
  const hasRamp = p.need.train > 0 && p.rows.some((r) => r.cells.includes('R'));
  const tail = maxRel - 0.4 * v;
  exitMask = 7;
  acc = 0;
  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    acc += i > 0 && r.dm !== undefined ? r.dm : r.dz * rg;
    for (let c = 0; c < 3; c++) {
      const cell = r.cells[c];
      const end = cell === 'O' || (!hasRamp && (cell === 'T' || cell === 'R')) ? acc + TRAIN_LEN : cell === 'W' ? acc + PYLON_HALF : -1e9;
      if (end >= tail) exitMask &= ~(1 << ((c - 1) * mirror + 1));
    }
  }
  if (exitMask === 0) exitMask = 7;
  // Ruhephase nach schweren Stellen: 5 s am Anfang, 3 s bei Höchsttempo
  restLoad += REST_LOAD_OF[p.level];
  restNext = restLoad >= CFG.REST_LOAD;
  // Aufwärmen: am Anfang mehr Luft zwischen den Mustern
  let gap = patternGap(v) * (1 + (CFG.WARMUP_GAP - 1) * clamp01(1 - dist / CFG.WARMUP_DIST));
  if (restNext) {
    restLoad = 0;
    const k = clamp01((speed - CFG.BASE_SPEED) / (CFG.MAX_SPEED - CFG.BASE_SPEED));
    gap = Math.min(v, CFG.MAX_SPEED) * (CFG.REST_T_MAX - (CFG.REST_T_MAX - CFG.REST_T_MIN) * k);
    exitMask = 7; // genug Zeit für jede Spur
    devStats.rests++;
  }
  nextStart = lastEnd + gap;
  lastPattern = idx;
  return true;
}

/** Nur DEV-Helfer: Strecke leeren und Muster `name` bei dist + ahead setzen (mirror -1/1). */
export function devSpawn(name: string, dist: number, ahead: number, mirror: number): boolean {
  const idx = PATTERNS.findIndex((p) => p.name === name);
  if (idx < 0) return false;
  for (let i = obstacles.length - 1; i >= 0; i--) releaseAt(i);
  for (let i = coinsActive.length - 1; i >= 0; i--) releaseCoinAt(i);
  lastCoinS = dist;
  nextStart = dist + ahead;
  lastEnd = dist;
  forcedIdx = idx;
  forcedMirror = mirror < 0 ? -1 : 1;
  const ok = spawnPattern(lastSpeed, dist);
  forcedIdx = -1;
  updateObstacles(0, dist);
  updateCoins(0, dist);
  return ok;
}

/**
 * Turbo-Headstart: alle Hindernisse entfernen, deren Vorderkante (inkl. Rampe) näher als `m` vor Bali liegt
 * (auch hinter ihm); der Spawner setzt frühestens bei dist + m wieder ein. Gegenzüge mit Fahrweg-Reserve `onc`.
 * Gibt die Anzahl entfernter Hindernisse zurück.
 */
export function clearAhead(dist: number, m: number, onc = 0): number {
  let n = 0;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    const front = o.box.max.z + (o.ramp ? RAMP_LEN : 0) + (o.oncoming ? onc : 0);
    if (front > -m) {
      releaseAt(i);
      n++;
    }
  }
  if (nextStart < dist + m) nextStart = dist + m;
  if (n > 0) exitMask = 7;
  if (n > 0) updateObstacles(0, dist);
  return n;
}

/**
 * Einführung: Strecke leeren und genau ein Lern-Hindernis bei `s` setzen.
 * 0 = Zug auf `lane` (ausweichen), 1 = Barrieren auf allen Spuren (springen), 2 = Tore auf allen Spuren (rollen).
 * Gibt die Länge des Hindernisses zurück.
 */
export function tutPlace(step: number, s: number, lane: number, dist: number): number {
  for (let i = obstacles.length - 1; i >= 0; i--) releaseAt(i);
  if (step === 0) place('train', lane, s, false);
  else for (let l = -1; l <= 1; l++) place(step === 1 ? 'barrier' : 'gate', l, s, false);
  const len = step === 0 ? TRAIN_LEN : 1;
  lastEnd = s + len;
  nextStart = s + 400; // der Spawner ruht, bis die Einführung fertig ist
  updateObstacles(0, dist);
  return len;
}

/** Einführung fertig: der Spawner setzt nach kurzer freier Strecke normal ein. */
export function tutFinish(dist: number): void {
  nextStart = dist + 30;
  lastEnd = dist + 6;
  exitMask = 7;
}

function updateSpawner(speed: number, dist: number): void {
  lastSpeed = speed;
  // Vorlauf mit effektivem Tempo (Boost), höchstens bis kurz vor das Ende der Chunk-Sicht
  const ahead = Math.min(CFG.CHUNK_LEN * (CFG.CHUNK_COUNT - 1) - 5, Math.max(CFG.SPAWN_AHEAD, speed * 3.2));
  for (let n = 0; n < 4 && nextStart - dist < ahead; n++) {
    if (!spawnPattern(speed, dist)) break;
  }
}

function updateObstacles(dt: number, dist: number): void {
  worldTime += dt;
  const LW = CFG.LANE_W;
  // Laser-Gitter pulsiert (ein geteiltes Material)
  partMats().laser.opacity = 0.62 + 0.3 * Math.sin(worldTime * 10) * Math.sin(worldTime * 3.1 + 1);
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
    const x = o.lane * LW;
    if (o.type === 'barrier') {
      const H = CFG.BARRIER.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
      pushInst(instBarrier[zoneAt(o.s) % 3], x, 0, z);
    } else if (o.type === 'gate') {
      const G = CFG.GATE;
      o.box.min.set(x - G.w / 2, G.hitMinY, z - G.d / 2);
      o.box.max.set(x + G.w / 2, G.top, z + G.d / 2);
      pushInst(instGate[zoneAt(o.s) % 3], x, 0, z);
    } else if (o.type === 'pylon') {
      const H = CFG.PYLON.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
      pushInst(instPylon, x, 0, z);
    } else if (o.type === 'field') {
      const H = CFG.FIELD.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
      pushInst(instField, x, 0, z);
    } else {
      const H = CFG.TRAIN.hit;
      o.box.min.set(x - H.w / 2, 0, z - H.d / 2);
      o.box.max.set(x + H.w / 2, H.h, z + H.d / 2);
      // leichtes Schweben (nur Optik, Hitbox bleibt); stehende Züge kaum (Dach = Lauffläche)
      const bob = (o.oncoming ? 0.05 : 0.02) * Math.sin(worldTime * (o.oncoming ? 5 : 2.2) + o.phase);
      pushInst(instTrain, x, bob, z);
      if (o.oncoming) pushInst(instOnc, x, bob, z);
      if (o.ramp) pushInst(instRamp, x, 0, z);
    }
  }
  flushInst();
}

function resetObstacles(d0: number): void {
  for (let i = obstacles.length - 1; i >= 0; i--) releaseAt(i);
  // SAFE_START: erstes Hindernis frühestens bei BASE_SPEED·SAFE_START_T + Reaktionspuffer
  nextStart = d0 + CFG.BASE_SPEED * CFG.SAFE_START_T + CFG.REACT_BUFFER;
  lastEnd = d0 + 6; // erste Füller-Münzen kurz vor Bali
  lastPattern = -1;
  worldTime = 0;
  restLoad = 0;
  restNext = false;
  exitMask = 7;
  updateSpawner(CFG.BASE_SPEED, d0);
  updateObstacles(0, d0);
}

// ---- Begehbare Zugdächer + Rampen (SPEC_V2 §6.5). Logik gerade, ohne Krümmung. ----
let groundRamp = false;

/**
 * Bodenhöhe auf Spur `lane` an Welt-z: 0 Straße, linear auf Rampen, ROOF_H auf stehenden Zügen (T, R).
 * Entgegenkommende Züge sind nie begehbar. Bezug sind die Hitboxen (wie Kollision).
 */
export function getGroundHeight(lane: number, z: number): number {
  let h = 0;
  groundRamp = false;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (o.type !== 'train' || o.oncoming || o.lane !== lane) continue;
    const front = o.box.max.z;
    if (z <= front && z >= o.box.min.z) {
      if (ROOF_H >= h) {
        h = ROOF_H;
        groundRamp = false;
      }
    } else if (o.ramp && z > front && z < front + RAMP_LEN) {
      const r = ROOF_H * (1 - (z - front) / RAMP_LEN);
      if (r > h) {
        h = r;
        groundRamp = true;
      }
    }
  }
  return h;
}

/** true, wenn die letzte `getGroundHeight`-Abfrage auf einer Rampe lag (Steigung, keine Kante). */
export function groundIsRamp(): boolean {
  return groundRamp;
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

// Power-Up: ein Modell je Typ (immer höchstens eins aktiv)
const puModels: Record<PowerId, THREE.Object3D | null> = { boost: null, magnet: null, shield: null, double: null };
const puSpins: Record<PowerId, THREE.Object3D | null> = { boost: null, magnet: null, shield: null, double: null };
let pu: THREE.Object3D | null = null; // aktuelles Modell
let puSpin: THREE.Object3D | null = null;
let puKind: PowerId = 'boost';
let puActive = false;
let puS = 0;
let puX = 0;
let powerEvery: number = CFG.POWERUP_EVERY; // Nova-Anzug: ÷ 1.25
let nextPowerS: number = CFG.POWERUP_EVERY;
let forcedPower: PowerId | null = null; // nur DEV
let lastPowerS = -1; // Streckenposition des letzten Pickups (DEV-Messung Abstand)

// Magnet (SPEC_V2 §7)
const MAGNET_Z = 14;
const MAGNET_K = 9; // lerp-Rate (1/s)

/** Mindestabstand der Power-Ups (vor `resetWorld` setzen). */
export function setPowerupEvery(m: number): void {
  powerEvery = m;
}

function pickPower(): PowerId {
  if (import.meta.env.DEV && forcedPower) {
    const k = forcedPower;
    forcedPower = null;
    return k;
  }
  return POWER_IDS[Math.min(POWER_IDS.length - 1, Math.floor(Math.random() * POWER_IDS.length))];
}

function showPower(kind: PowerId): void {
  if (pu) pu.visible = false;
  puKind = kind;
  pu = puModels[kind];
  puSpin = puSpins[kind];
  if (pu) pu.visible = true;
}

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

  for (let i = 0; i < POWER_IDS.length; i++) {
    const k = POWER_IDS[i];
    const m = f.powerup(k);
    m.visible = false;
    scene.add(m);
    puModels[k] = m;
    puSpins[k] = m.getObjectByName('spin') ?? m;
  }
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

function resetCoins(d0: number): void {
  coinPathAcc = Math.random();
  coinFillAcc = Math.random();
  for (let i = coinsActive.length - 1; i >= 0; i--) releaseCoinAt(i);
  lastCoinS = d0;
  puActive = false;
  if (pu) pu.visible = false;
  nextPowerS = d0 + powerEvery;
  lastPowerS = -1;
}

let coinPathAcc = 0.5; // Münz-Budget-Konten (Task 11)
let coinFillAcc = 0.5;

function addCoin(s: number, x: number, y: number): void {
  const c = coinsFree.pop();
  if (!c) return;
  if (import.meta.env.DEV) coinsSpawned++;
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
    } else if (o.type === 'pylon' || o.type === 'field') {
      const H = o.type === 'pylon' ? CFG.PYLON.hit : CFG.FIELD.hit;
      hw = H.w / 2;
      y0 = 0;
      y1 = H.h;
    } else {
      hw = CFG.TRAIN.hit.w / 2;
      y0 = 0;
      y1 = CFG.TRAIN.hit.h;
      if (o.oncoming) sLo -= ONCOMING_TRAVEL; // Fahrweg bis zum Spieler
    }
    const ox = o.lane * LW;
    if (x + r + CLEAR_M <= ox - hw || x - r - CLEAR_M >= ox + hw) continue;
    // Rampe: Keil vor dem Zug (Höhe linear bis ROOF_H)
    if (o.ramp && s < sLo && s + r + CLEAR_M > sLo - RAMP_LEN) {
      const rh = ROOF_H * (1 - Math.max(0, sLo - (s + r)) / RAMP_LEN);
      if (y - r < rh) return true;
    }
    if (s + r + CLEAR_M <= sLo || s - r - CLEAR_M >= sHi) continue;
    if (y + r <= y0 || y - r >= y1) continue;
    return true;
  }
  return false;
}

function trainAt(lane: number, s: number, m: number): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if ((o.type !== 'train' && o.type !== 'pylon') || o.lane !== lane) continue;
    const lo = o.s - o.halfD - (o.oncoming ? ONCOMING_TRAVEL : 0);
    if (s >= lo - m && s <= o.s + o.halfD + m) return true;
  }
  return false;
}

/**
 * Bodenhöhe einer Münzlinie an Streckenposition s auf Spur `lane` (Spawn-Zeit, stehende Züge):
 * Rampe linear, Dach ROOF_H, hinter dem Zugende die Fall-Parabel (Tempo v).
 */
function groundS(lane: number, s: number, v: number): number {
  let h = 0;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (o.type !== 'train' || o.oncoming || o.lane !== lane) continue;
    const front = o.s - o.halfD;
    const back = o.s + o.halfD;
    let y = 0;
    if (s >= front && s <= back) y = ROOF_H;
    else if (o.ramp && s < front && s > front - RAMP_LEN) y = ROOF_H * (1 - (front - s) / RAMP_LEN);
    else if (s > back) {
      const t = (s - back) / v;
      y = ROOF_H - 0.5 * CFG.GRAVITY * t * t;
    }
    if (y > h) h = y;
  }
  return h;
}

function cellAt(i: number, lane: number): Cell {
  // Münzpfade kennen nur die alten Zellen: Sperrgitter wie Zug (Spur meiden), Störfeld wie Barriere (Bogen)
  const c: Cell = curPat ? curPat.rows[i].cells[lane * curMirror + 1] : '.';
  return c === 'W' ? 'T' : c === 'F' ? 'B' : c;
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

  // Dach-Linie: Startspur = erste Rampe
  let roofLane = -9;
  let roofRow = 0;
  if (kind === 'roof') {
    for (let i = 0; i < pRows && roofLane < -1; i++) {
      for (let k = 0; k < 3; k++) {
        if (cellAt(i, LANES[k]) === 'R') {
          roofLane = LANES[k];
          roofRow = i;
          break;
        }
      }
    }
  }
  pStart = roofLane >= -1 ? roofLane : chooseStart(kind === 'roof' ? 'line' : kind);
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
  if (!ok || roofLane >= -1) pRows = 0;

  const startS = roofLane >= -1 ? pRowS[roofRow] - RAMP_LEN - CFG.COIN_GAP * 3 : base - lead;
  const LW = CFG.LANE_W;

  // Lücke vor dem Muster: Power-Up (frühestens alle powerEvery m, Typ gleichverteilt) + Füller-Gerade auf der Startspur
  const gA = Math.max(lastEnd + 2, lastCoinS + CFG.COIN_GAP);
  const gB = startS - CFG.COIN_GAP;
  let puHere = -1e9;
  if (!puActive && !(import.meta.env.DEV && noPower) && gB - gA >= 4 && (gA + gB) / 2 >= nextPowerS) {
    const s = (gA + gB) / 2;
    for (let k = 0; k < 3; k++) {
      const l = k === 0 ? pStart : LANES[k] === pStart ? 0 : LANES[k];
      if (blockedAt(s, l * LW, CFG.POWERUP_Y, 0.7)) continue;
      puActive = true;
      puS = s;
      puX = l * LW;
      puHere = s;
      nextPowerS = s + powerEvery;
      if (import.meta.env.DEV) {
        if (lastPowerS >= 0) powerGaps.push(s - lastPowerS);
        lastPowerS = s;
      }
      showPower(pickPower());
      break;
    }
  }
  // Münz-Budget (Task 11): Pfad nur in COIN_PATH_P der Muster, Füller seltener und gedeckelt
  // Anteile als Konto statt Würfel: gleichmäßig verteilt, Runs schwanken wenig
  coinPathAcc += CFG.COIN_PATH_P;
  const path = coinPathAcc >= 1;
  if (path) coinPathAcc -= 1;
  let fill = false;
  if (restNext && gB - gA >= CFG.COIN_GAP * CFG.REST_COINS) {
    // Ruhephase: Blitz-Reihe mitten in der freien Strecke, auf der Startspur des nächsten Musters
    const x = pStart * LW;
    const s0 = (gA + gB) / 2 - ((CFG.REST_COINS - 1) * CFG.COIN_GAP) / 2;
    for (let i = 0; i < CFG.REST_COINS; i++) {
      const s = s0 + i * CFG.COIN_GAP;
      if (Math.abs(s - puHere) < 2.2) continue;
      if (!blockedAt(s, x, CFG.COIN_Y, COIN_PHYS_R)) addCoin(s, x, CFG.COIN_Y);
    }
  } else if (gB - gA >= CFG.COIN_GAP * 3) {
    coinFillAcc += CFG.COIN_FILL_P;
    fill = coinFillAcc >= 1;
    if (fill) coinFillAcc -= 1;
  }
  if (fill) {
    const x = pStart * LW;
    // Füller endet vor dem Muster (führt in den Pfad), höchstens COIN_FILL_MAX Münzen
    const n = Math.min(CFG.COIN_FILL_MAX, Math.floor((gB - gA) / CFG.COIN_GAP) + 1);
    for (let s = gB - (n - 1) * CFG.COIN_GAP; s <= gB + 1e-6; s += CFG.COIN_GAP) {
      if (Math.abs(s - puHere) < 2.2) continue;
      if (!blockedAt(s, x, CFG.COIN_Y, COIN_PHYS_R)) addCoin(s, x, CFG.COIN_Y);
    }
  }

  if (!path) return;
  // Dach-Linie: Rampe hoch, übers Dach, Fall-Parabel hinunter (Höhe = Boden + COIN_Y)
  if (roofLane >= -1) {
    const x = roofLane * LW;
    const endS = pRowS[roofRow] + TRAIN_LEN + v * 0.4;
    for (let s = startS; s <= endS; s += CFG.COIN_GAP) {
      const y = groundS(roofLane, s, v) + CFG.COIN_Y;
      if (!blockedAt(s, x, y, COIN_PHYS_R)) addCoin(s, x, y);
    }
    return;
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
      // eingesammelt: steigt kurz auf und wird klein (verdeckt Bali nicht)
      c.popT += dt;
      const k = c.popT / POP_T;
      if (k >= 1) {
        releaseCoinAt(i);
        continue;
      }
      z = 0;
      y += 0.9 * k;
      sc = 1 - 0.85 * k;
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
export function collectCoins(p: Player, dist: number, dzFrame: number, magnet = false, dt = 0): number {
  const mx = p.x;
  const my = (p.box.min.y + p.box.max.y) / 2;
  const R = CFG.COIN_R;
  const k = 1 - Math.exp(-MAGNET_K * dt);
  let n = 0;
  for (let i = 0; i < coinsActive.length; i++) {
    const c = coinsActive[i];
    if (c.popT > 0) continue;
    // Magnet: Münzen aller Spuren mit |z| < 14 gleiten weich zu Bali (x, Höhe und Strecke)
    if (magnet && Math.abs(dist - c.s) < MAGNET_Z) {
      c.x += (mx - c.x) * k;
      c.y += (my - c.y) * k;
      c.s += (dist - c.s) * k;
    }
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

/** Typ des berührten Power-Ups (dann ist es weg), sonst null. */
export function collectPowerup(p: Player, dist: number, dzFrame: number): PowerId | null {
  if (!puActive) return null;
  const z = dist - puS;
  const R = CFG.POWERUP_R;
  if (z < -R || z - dzFrame > R) return null;
  const zc = z < 0 ? z : z - dzFrame > 0 ? z - dzFrame : 0;
  const dx = puX - p.x;
  const dy = CFG.POWERUP_Y - (p.box.min.y + p.box.max.y) / 2;
  if (dx * dx + dy * dy + zc * zc >= R * R) return null;
  puActive = false;
  if (pu) pu.visible = false;
  return puKind;
}

// ---- Nur DEV: Pickups/Abstände prüfen ----
export const powerGaps: number[] = []; // gemessene Abstände zwischen gespawnten Power-Ups (nur DEV befüllt)

/** Nur DEV: Pickup `kind` bei dist + ahead auf Spur `lane` setzen (ersetzt ein aktives). */
export function devPowerup(kind: PowerId, dist: number, ahead: number, lane: number): void {
  puActive = true;
  puS = dist + ahead;
  puX = lane * CFG.LANE_W;
  showPower(kind);
  updateCoins(0, dist);
}

/** Nur DEV: nächstes regulär gespawntes Pickup hat Typ `kind`. */
export function devForcePower(kind: PowerId | null): void {
  forcedPower = kind;
}

/** Nur DEV: Münzen auf Spur `lane` von dist + a bis dist + b (Abstand COIN_GAP), Höhe y. */
export function devCoins(dist: number, lane: number, a: number, b: number, y: number = CFG.COIN_Y): void {
  for (let s = dist + a; s <= dist + b; s += CFG.COIN_GAP) addCoin(s, lane * CFG.LANE_W, y);
  updateCoins(0, dist);
}

/** Nur DEV: alle Münzen entfernen. */
export function devClearCoins(): void {
  for (let i = coinsActive.length - 1; i >= 0; i--) releaseCoinAt(i);
  updateCoins(0, worldDist);
}

/** Nur DEV: Anzahl aktiver (nicht eingesammelter) Münzen. */
export function devCoinCount(): number {
  let n = 0;
  for (let i = 0; i < coinsActive.length; i++) if (coinsActive[i].popT <= 0) n++;
  return n;
}

// ---- Nur DEV: Balancing-Messung (Task 11) ----
let noPower = false;
let coinsSpawned = 0;

/** Nur DEV: Power-Ups im Spawner aus/an. */
export function devNoPower(on: boolean): void {
  noPower = on;
}

/** Nur DEV: aktive Münzen (Bot liest Streckenposition/Spur/Höhe). */
export function devCoinList(): readonly Coin[] {
  return coinsActive;
}

/** Nur DEV: Zahl aller bisher gespawnten Münzen. */
export function devCoinsSpawned(): number {
  return coinsSpawned;
}
