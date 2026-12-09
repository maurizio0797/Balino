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
  facade: THREE.BufferGeometry | null;
  neon: THREE.BufferGeometry | null;
}
interface Chunk {
  group: THREE.Group;
  road: THREE.Mesh; // Asphalt mit Textur, empfängt die echten Schatten
  toon: THREE.Mesh;
  glow: THREE.Mesh;
  glass: THREE.Mesh;
  facade: THREE.Mesh; // Gebäude mit Fenster-Textur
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
  const RAD = 6;
  const g = new THREE.TubeGeometry(curve, SEG, 0.075, RAD, false);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (RAD + 1)) / SEG;
    curve.getPointAt(t, c);
    const k = 1.25 - 0.7 * t;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
  }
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
 * Weiche Blattmasse: Kugel mit sanften Beulen und glatten Normalen (statt kantiger Kristalle).
 * Zwei Detailstufen: `detail` 2 für Baumkronen, 1 für kleine Büsche.
 */
function makeBlob(v: number, detail: number): THREE.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute('normal');
  raw.deleteAttribute('uv');
  const g = mergeVertices(raw, 1e-4);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + 0.13 * Math.sin(x * 3.1 + v * 1.7) * Math.cos(z * 2.7 + v) + 0.1 * Math.sin(y * 3.7 + x * 1.9 + v * 2.3) + 0.06 * Math.sin(z * 5.3 + y * 4.1 + v);
    p.setXYZ(i, x * k, y * k * (y < 0 ? 0.82 : 1), z * k); // Unterseite etwas flacher
  }
  g.computeVertexNormals();
  return g;
}
const BLOBS = [makeBlob(0, 2), makeBlob(1, 2), makeBlob(2, 2)]; // Baumkronen
const PUFFS = [makeBlob(3, 1), makeBlob(4, 1)]; // Büsche
const U = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 7, 1, true),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  col: new THREE.CylinderGeometry(1, 1, 1, 10), // runde Fassaden-Säule
  cylZ: new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2), // Rohr entlang z (Leitplanke)
  taper: new THREE.CylinderGeometry(0.45, 1, 1, 6), // Ast
  sphere: new THREE.SphereGeometry(1, 8, 5),
  dome: new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  ico: new THREE.IcosahedronGeometry(1, 0),
  leaf: new THREE.OctahedronGeometry(1, 0),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  vplane: new THREE.PlaneGeometry(1, 1),
  strip: stripGeometry(),
  trunk: makeTrunk(),
  vine: makeVine(),
};

type PB = PartBuilder;
const _mc = new THREE.Color();
const _mw = new THREE.Color();
/** Farbe a zu b mischen (nur Init). */
const mix = (a: number, b2: number, t: number): number => _mc.set(a).lerp(_mw.set(b2), t).getHex();

// Natur-Palette: Sonnengrün oben, Blattgrün Mitte, Schattengrün unten
const G_SUN = 0x9cb86a; // gedämpftes Salbei-Sonnengrün
const G_LEAF = 0x6a9a55;
const G_SHADE = 0x3f6a48; // tiefes Blattgrün
const BARK = 0x6e4730;

/** Herabhängende Ranke mit kleinen Blättern. */
function vine(b: PB, x: number, y: number, z: number, len: number): void {
  b.add('toon', G_SHADE, U.vine, x, y, z, 1, len, 1, 0, rnd() * 6, 0);
  const n = Math.max(2, Math.floor(len / 0.4));
  for (let i = 1; i <= n; i++) {
    const a = i * 2.4 + x;
    b.add('toon', i % 2 ? G_LEAF : G_SUN, U.leaf, x + Math.cos(a) * 0.12, y - (i / n) * len, z + Math.sin(a) * 0.12, 0.17, 0.035, 0.1, 0.5, a, 0.4);
  }
}

/** Organischer Baum: geschwungener Stamm, Äste, asymmetrische Krone aus 5–7 überlappenden Clustern. */
function tree(b: PB, x: number, z: number, s: number): void {
  const H = 2.7 * s;
  const ry = rnd() * 6.28;
  b.add('toon', BARK, U.trunk, x, 0, z, H, H, H, 0, ry, 0);
  b.add('toon', mix(BARK, 0x000000, 0.25), U.cyl6, x, 0.08, z, 0.3 * s, 0.16, 0.3 * s); // Wurzelansatz
  // sichtbare Äste
  for (let i = 0; i < 2; i++) {
    const a = ry + i * 2.6 + 0.8;
    const len = rr(0.8, 1.1) * s;
    const tilt = 0.85;
    const bx = x + Math.cos(a) * Math.sin(tilt) * len * 0.5;
    const bz = z - Math.sin(a) * Math.sin(tilt) * len * 0.5;
    b.add('toon', BARK, U.taper, bx, H * (0.68 + i * 0.12) + Math.cos(tilt) * len * 0.5, bz, 0.07 * s, len, 0.07 * s, 0, a, -tilt);
  }
  // Krone
  const top = H + 0.25 * s;
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const low = i >= n - 2;
    const first = i === 0;
    const a = ry + i * 2.3;
    const ring = first ? 0.15 : low ? 0.95 : 0.7;
    const r = (first ? 1.1 : low ? 0.8 : 0.92) * s * rr(0.9, 1.12); // überlappen stärker -> eine zusammenhängende Krone
    const cy = top + (first ? 0.55 : low ? -0.45 : 0.05 + rr(-0.15, 0.2)) * s;
    b.add(
      'toon',
      first || (!low && rnd() < 0.3) ? G_SUN : low ? G_SHADE : G_LEAF,
      first ? BLOBS[i % 3] : PUFFS[i % 2], // große Kuppe fein, die Massen darunter sparsamer
      x + Math.cos(a) * ring * s,
      cy,
      z + Math.sin(a) * ring * s,
      r,
      r * 0.72,
      r,
      rnd() * 3,
      rnd() * 3,
      0,
    );
  }
}

/** Busch aus weichen Clustern (Pflanzkästen, Dachgärten). */
function bush(b: PB, x: number, y: number, z: number, r: number, k: number): void {
  b.add('toon', [G_LEAF, G_SHADE, G_SUN][k % 3], PUFFS[k % 2], x, y, z, r * 1.08, r * 0.8, r * 1.08, 0, rnd() * 6, 0);
}

/** Fahrbahn-Ausstattung: Gehweg, Energie-Spurleisten, geschwungene Leitplanke mit Blumenkästen, Bogen-Laternen. */
function buildRoad(b: PB, zi: number): void {
  const Z = ZONES[zi];
  const walk = [0xe2d3b4, 0xcfd8bf, 0x9484b4][zi];
  const ground = [0x9db265, 0x6f9a56, 0x55487c][zi];
  const zc = -L / 2;
  for (const s of [-1, 1]) {
    b.add('toon', walk, U.box, s * (HALF_ROAD + 1.9), 0.06, zc, 3.8, 0.12, L); // Gehweg
    b.add('toon', 0xbfb6a6, U.box, s * (HALF_ROAD + 0.05), 0.08, zc, 0.12, 0.16, L); // Bordstein
    b.add('toon', ground, U.plane, s * (HALF_ROAD + 3.8 + 30), -0.02, zc, 60, 1, L); // Gelände
    // Leitstreifen auf dem Gehweg (Zonen-Akzente)
    b.add('glow', Z.accent[0], U.box, s * (HALF_ROAD + 2.6), 0.125, zc, 0.12, 0.01, L);
    b.add('glow', Z.accent[1], U.box, s * (HALF_ROAD + 2.85), 0.125, zc, 0.07, 0.01, L);
  }
  // Energie-Spurleisten: scharfer heller Kern + weicher Neon-Schein; links Akzent 0, rechts Akzent 1
  const period = L / 5;
  for (const s of [-1, 1]) {
    const col = Z.accent[s < 0 ? 0 : 1];
    const core = mix(col, 0xffffff, 0.3);
    const x = (s * CFG.LANE_W) / 2;
    for (let i = 0; i < 5; i++) {
      const z = -(i + 0.5) * period;
      b.add('glow', core, U.box, x, 0.014, z, 0.1, 0.024, 3.6); // heller Puls auf der Leiste
      b.add('neon', col, U.plane, x, 0.022, z, 0.5, 1, 4.6);
    }
    b.add('glow', mix(col, 0xffffff, 0.12), U.box, x, 0.011, zc, 0.075, 0.02, L); // durchgehende Leuchtspur (Vorlage)
    b.add('neon', col, U.strip, x, 0.02, zc, 0.34, 1, L); // schmaler Schein: die Spur bleibt lesbar, die Fahrbahn ruhig
    b.add('glow', core, U.box, s * EDGE_X, 0.013, zc, 0.1, 0.025, L);
    b.add('neon', col, U.strip, s * EDGE_X, 0.024, zc, 0.6, 1, L);
  }

  // Leitplanke: zwei runde Metall-Holme mit Glanzlinie, nach außen geschwungene Pfosten
  const postGap = L / 6;
  for (const s of [-1, 1]) {
    const x = s * (HALF_ROAD - 0.08);
    b.add('toon', CFG.COLORS.rail, U.cylZ, x, 0.66, zc, 0.075, 0.075, L);
    b.add('toon', 0xaab6c2, U.cylZ, x + s * 0.03, 0.4, zc, 0.05, 0.05, L);
    b.add('glow', 0xffffff, U.box, x - s * 0.03, 0.728, zc, 0.022, 0.012, L); // metallischer Schimmer
    for (let i = 0; i < 6; i++) {
      const z = -(i + 0.5) * postGap;
      b.add('toon', 0x8794a3, U.box, x + s * 0.09, 0.22, z, 0.08, 0.46, 0.1, 0, 0, -s * 0.22);
      b.add('toon', 0x8794a3, U.box, x + s * 0.07, 0.55, z, 0.07, 0.3, 0.1, 0, 0, s * 0.28);
    }
    // integrierte Blumenkästen: abgerundeter Trog, Büsche, Blüten, überhängende Ranken
    for (let i = 0; i < 3; i++) {
      const z = -(i + 0.5) * (L / 3);
      const px = s * (HALF_ROAD + 0.55);
      const boxC = [0xc08457, 0xe8f1ec, 0x5b4b8a][zi];
      b.add('toon', boxC, U.box, px, 0.3, z, 0.66, 0.46, 3.6);
      b.add('toon', mix(boxC, 0xffffff, 0.35), U.box, px, 0.55, z, 0.76, 0.07, 3.7);
      for (let k = 0; k < 5; k++) bush(b, px + rr(-0.12, 0.12), 0.72 + rr(0, 0.14), z - 1.4 + k * 0.7, rr(0.3, 0.42), k);
      const fl = [0xf472b6, 0xfde047, 0xfb923c][(i + (s > 0 ? 1 : 0)) % 3];
      for (let k = 0; k < 3; k++) b.add('glow', fl, U.sphere, px + rr(-0.2, 0.2), 1.02, z - 1.1 + k * 1.1, 0.08);
      vine(b, px - s * 0.36, 0.56, z + rr(-1.4, 1.4), rr(0.3, 0.45));
    }
  }
  // Moderne Bogen-Laternen (je Seite 1, versetzt): Mast, Bogen zur Fahrbahn, Lampe mit Lichtschein, Solar-Panel
  for (const s of [-1, 1]) {
    const z = s < 0 ? -L * 0.25 : -L * 0.75;
    const x0 = s * (HALF_ROAD + 0.9);
    const metal = [0x64748b, 0x5f7f6f, 0x4a3f6b][zi];
    const lamp = [0xfff3b0, 0xeaffc2, 0xf9a8d4][zi];
    b.add('toon', metal, U.cyl, x0, 2.4, z, 0.07, 4.8, 0.07);
    b.add('toon', metal, U.cyl, x0, 0.15, z, 0.18, 0.3, 0.18);
    let px = x0;
    let py = 4.8;
    for (let k = 0; k < 6; k++) {
      const a = 0.22 + k * 0.27; // Winkel gegen die Senkrechte
      const len = 0.46;
      const dx = -s * Math.sin(a) * len;
      const dy = Math.cos(a) * len;
      b.add('toon', metal, U.cyl, px + dx / 2, py + dy / 2, z, 0.06 - k * 0.004, len + 0.04, 0.06 - k * 0.004, 0, 0, s * a);
      px += dx;
      py += dy;
    }
    b.add('toon', metal, U.sphere, px, py - 0.06, z, 0.3, 0.1, 0.22);
    b.add('glow', lamp, U.sphere, px, py - 0.16, z, 0.22, 0.1, 0.16);
    b.add('neon', lamp, U.vplane, px, py - 0.16, z + 0.05, 2.0, 2.0, 1); // Lichtschein der Lampe
    b.add('neon', lamp, U.plane, px, 0.03, z, 4.2, 1, 5.5); // Lichtpfütze auf der Fahrbahn
    b.add('toon', 0x1e3a8a, U.box, x0, 5.0, z, 0.6, 0.04, 0.45, 0, 0, s * 0.3); // Solar-Panel
  }
}

/** Höhe der ersten Gebäudestufe (bis zum ersten Rücksprung). */
const tier1 = (h: number): number => (h > 24 ? h * 0.5 : h * 0.62);

/**
 * Hochhaus mit Silhouette: Sockel, runde Ecksäulen, 2–3 gestufte Rücksprünge mit Gesims,
 * schräges Solar-Dach, Antenne oder Solar-Finnen. Fassade trägt die Fenster-Textur.
 */
function tower(b: PB, x: number, z: number, w: number, d: number, h: number, c: number, glowWin = -1): void {
  const s = Math.sign(x); // Straße liegt bei -s
  const trim = mix(c, 0xffffff, 0.55);
  const base = mix(c, 0x3a3f55, 0.35);
  b.add('toon', base, U.box, x, 1.5, z, w + 0.5, 3.0, d + 0.5); // Sockel
  b.add('toon', trim, U.box, x, 3.1, z, w + 0.8, 0.22, d + 0.8);
  const h1 = tier1(h);
  for (const k of [-1, 1]) b.add('toon', trim, U.col, x - s * (w / 2), h1 / 2, z + k * (d / 2), 0.5, h1, 0.5); // Ecksäulen
  const n = h > 24 ? 3 : 2;
  let y = 0;
  let tw = w;
  let td = d;
  let tx = x;
  for (let i = 0; i < n; i++) {
    const th = i === n - 1 ? h - y : i === 0 ? h1 : h * 0.28;
    b.add('facade', c, U.box, tx, y + th / 2, z, tw, th, td);
    b.add('toon', trim, U.box, tx, y + th + 0.13, z, tw + 0.5, 0.26, td + 0.5); // Gesims
    if (glowWin >= 0) b.add('glow', glowWin, U.box, tx - s * (tw / 2 + 0.27), y + th + 0.13, z, 0.05, 0.14, td + 0.5);
    y += th + 0.26;
    if (i < n - 1) {
      // Rücksprung: nächste Stufe schmaler und von der Straße weg versetzt, Terrasse begrünt
      const nw = tw * 0.72;
      for (let k = 0; k < 3; k++) bush(b, tx - s * (tw / 2 - 0.7), y + 0.4, z + (k - 1) * td * 0.3, rr(0.6, 0.9), k);
      if (rnd() < 0.7) vine(b, tx - s * (tw / 2 + 0.28), y - 0.05, z + rr(-td / 3, td / 3), rr(1.4, 3.2));
      tx += (s * (tw - nw)) / 2;
      tw = nw;
      td *= 0.8;
    }
  }
  // Schräges Dach mit Solarfläche
  const tilt = s * 0.2;
  b.add('toon', trim, U.box, tx, y + 0.45, z, tw * 0.92, 0.16, td * 0.92, 0, 0, tilt);
  b.add('toon', 0x1e3a8a, U.box, tx, y + 0.56, z, tw * 0.74, 0.05, td * 0.74, 0, 0, tilt);
  b.add('toon', base, U.box, tx + s * tw * 0.25, y + 0.3, z, tw * 0.3, 0.6, td * 0.6);
  if (rnd() < 0.5) {
    // Antenne mit Leuchtspitze
    const ah = rr(3, 6.5);
    b.add('toon', 0x94a3b8, U.cyl, tx + s * tw * 0.25, y + 0.6 + ah / 2, z, 0.07, ah, 0.07);
    b.add('toon', 0x94a3b8, U.cyl, tx + s * tw * 0.25, y + 0.6 + ah * 0.45, z, 0.3, 0.05, 0.3);
    b.add('glow', glowWin >= 0 ? glowWin : 0xff6b6b, U.sphere, tx + s * tw * 0.25, y + 0.7 + ah, z, 0.16);
  } else {
    // Solar-Finnen
    for (let k = -1; k <= 1; k++) b.add('toon', 0x1e3a8a, U.box, tx + s * tw * 0.2, y + 1.3, z + k * td * 0.22, 0.08, 1.6, td * 0.14, 0, 0, tilt * 2);
  }
}

/** Überhängende Garten-Balkone an der Straßenfassade der ersten Stufe (Glasbrüstung, Büsche, Ranken). */
/** Organischer Rundturm (Vorlage): gestapelte, sich verjüngende Glas-Ringe mit weißen Bändern, begrünte Absätze, Kuppel. */
function roundTower(b: PB, x: number, z: number, r: number, h: number, c: number): void {
  const s = Math.sign(x);
  const white = mix(c, 0xffffff, 0.7);
  const glassC = 0x7fb9b2;
  b.add('toon', mix(c, 0x3a3f55, 0.3), U.col, x, 1.4, z, r + 0.35, 2.8, r + 0.35); // Sockel
  const n = h > 26 ? 3 : 2;
  let y = 2.8;
  let tr = r;
  let tx = x;
  for (let i = 0; i < n; i++) {
    const th = i === n - 1 ? h - y : (h - 2.8) * (n === 3 ? 0.4 : 0.6);
    b.add('toon', glassC, U.col, tx, y + th / 2, z, tr, th, tr); // Glaskörper
    for (let yy = y; yy < y + th - 0.5; yy += 3.1) b.add('toon', white, U.col, tx, yy + 0.3, z, tr + 0.22, 0.6, tr + 0.22); // Geschoss-Bänder
    b.add('glow', 0xdff6ff, U.box, tx - s * tr * 0.72, y + th / 2, z - tr * 0.72, 0.12, th * 0.9, 0.12, 0, 0.78, 0); // Glanzkante
    y += th;
    b.add('toon', white, U.col, tx, y + 0.18, z, tr + 0.5, 0.36, tr + 0.5); // auskragender Ring
    if (i < n - 1) {
      // begrünter Absatz rundum zur Straße hin
      for (let k = 0; k < 5; k++) {
        const a = (k - 2) * 0.6;
        bush(b, tx - s * Math.cos(a) * (tr - 0.2), y + 0.75, z + Math.sin(a) * (tr - 0.2), rr(0.6, 0.95), k + i);
      }
      vine(b, tx - s * (tr + 0.5), y + 0.2, z + rr(-1, 1), rr(1.6, 3.4));
      vine(b, tx - s * (tr + 0.3), y + 0.2, z + rr(1.2, 2) * (rnd() < 0.5 ? -1 : 1), rr(1.2, 2.6));
      const nr = tr * 0.76;
      tx += s * (tr - nr) * 0.6;
      tr = nr;
      y += 0.36;
    }
  }
  // Kuppel mit Dachgarten
  b.add('toon', white, U.dome, tx, y + 0.3, z, tr * 0.96, tr * 0.5, tr * 0.96);
  for (let k = 0; k < 3; k++) bush(b, tx + rr(-0.4, 0.4) * tr, y + tr * 0.42 + rr(0, 0.3), z + rr(-0.4, 0.4) * tr, rr(0.7, 1.1), k);
}

function gardenTerrace(b: PB, x: number, z: number, w: number, d: number, h: number): void {
  const s = Math.sign(x);
  const fx = x - s * (w / 2 + 0.75);
  let i = 0;
  for (let y = 4.6; y < tier1(h) - 1.5; y += 4.8, i++) {
    const len = d * 0.46;
    const bz = z + (i % 2 ? 1 : -1) * d * 0.2;
    b.add('toon', 0xf3e7cc, U.box, fx, y, bz, 1.6, 0.24, len); // Balkonplatte
    b.add('toon', 0xd9c5a0, U.box, fx + s * 0.3, y - 0.3, bz, 0.9, 0.4, len * 0.8, 0, 0, -s * 0.5); // Konsole
    b.add('glass', 0x9fe6ff, U.box, fx - s * 0.76, y + 0.6, bz, 0.06, 1.0, len); // Glasbrüstung
    for (let k = 0; k < 3; k++) bush(b, fx - s * 0.3, y + 0.5, bz + (k - 1) * len * 0.3, rr(0.5, 0.7), k + i);
    vine(b, fx - s * 0.8, y - 0.1, bz + rr(-len / 3, len / 3), rr(1.2, 2.6));
    if (rnd() < 0.6) vine(b, fx - s * 0.8, y - 0.1, bz + rr(-len / 3, len / 3), rr(0.8, 1.8));
  }
}

/** Geschwungene Sci-Fi-Skybridge hoch über der Strecke: Bogen-Deck, Glas-Geländer, Lichtband, Ranken (unten ≥ 6.5 m). */
function skybridge(b: PB, z: number, y0: number, deck: number, accent: number): void {
  const half = 13.5;
  const rise = 1.6;
  const n = 12;
  const seg = (2 * half) / n;
  const rib = mix(deck, 0x3a3f55, 0.3); // Tragstruktur etwas dunkler als das Deck
  for (let i = 0; i < n; i++) {
    const xm = -half + (i + 0.5) * seg;
    const ym = y0 + rise * (1 - (xm / half) * (xm / half));
    const ang = Math.atan((-2 * rise * xm) / (half * half));
    const len = seg / Math.cos(ang) + 0.06;
    b.add('toon', deck, U.box, xm, ym, z, len, 0.34, 3.2, 0, 0, ang);
    b.add('glow', accent, U.box, xm, ym - 0.19, z, len, 0.04, 0.16, 0, 0, ang); // schmale Lichtfuge unten
    for (const k of [-1, 1]) {
      b.add('toon', rib, U.box, xm, ym - 0.26, z + k * 1.42, len, 0.3, 0.26, 0, 0, ang); // Randträger: trägt das Deck sichtbar
      b.add('glass', 0x8fd9d4, U.box, xm, ym + 0.72, z + k * 1.52, len, 1.1, 0.05, 0, 0, ang);
      b.add('toon', deck, U.box, xm, ym + 1.32, z + k * 1.52, len, 0.1, 0.14, 0, 0, ang); // Handlauf
      b.add('toon', rib, U.box, xm - (seg / 2) * Math.cos(ang), ym + 0.72 - (seg / 2) * Math.sin(ang), z + k * 1.52, 0.07, 1.2, 0.09); // Geländerpfosten
    }
    if (i % 2 === 0 && Math.abs(xm) > 1) vine(b, xm, ym - 0.2, z + rr(-1.3, 1.3), rr(1.0, 2.6));
    if (i % 3 === 1) bush(b, xm, ym + 0.5, z - 1.2, 0.5, i);
  }
  for (const s of [-1, 1]) {
    b.add('toon', deck, U.col, s * half, y0 / 2, z, 0.55, y0, 0.55); // Pylon
    b.add('toon', rib, U.col, s * half, 0.5, z, 0.8, 1.0, 0.8); // Sockel
    b.add('toon', rib, U.col, s * half, y0 - 0.25, z, 0.78, 0.5, 0.78); // Kapitell: klarer Anschluss ans Deck
    b.add('glow', accent, U.box, s * (half - 0.58), y0 * 0.55, z, 0.05, y0 * 0.7, 0.12);
  }
}

/** Ferne Skyline hinter den vorderen Gebäuden: große, zum Horizont-Dunst hin getönte Silhouetten. */
function backRow(b: PB, zi: number): void {
  const Z = ZONES[zi];
  for (const s of [-1, 1]) {
    let z = -rr(0, 5);
    while (z > -L + 5) {
      const w = rr(10, 16);
      const h = rr(40, 88);
      const x = s * (HALF_ROAD + 46 + rr(0, 14));
      const c = mix(Z.building[rnd() < 0.5 ? 0 : 1], Z.fog, rr(0.42, 0.6));
      b.add('glow', c, U.box, x, h / 2, z - w / 2, w, h, w);
      b.add('glow', mix(c, Z.fog, 0.2), U.box, x + s * w * 0.12, h + h * 0.11, z - w / 2, w * 0.6, h * 0.22, w * 0.6); // Rücksprung
      if (rnd() < 0.5) b.add('glow', mix(c, Z.fog, 0.3), U.cyl6, x + s * w * 0.12, h * 1.22 + 5, z - w / 2, 0.5, 10, 0.5); // Spitze
      z -= w + rr(2, 9);
    }
  }
}

function zone1(b: PB, v: number): void {
  const Z = ZONES[0];
  for (const s of [-1, 1]) {
    let z = -rr(0, 4);
    while (z > -L + 2) {
      const w = rr(6, 10);
      const d = rr(6, 9);
      const h = rr(12, v === 2 ? 44 : 32);
      const x = s * (HALF_ROAD + 6 + w / 2 + rr(0, 6));
      if (rnd() < 0.45) roundTower(b, x, z - d / 2, Math.min(w, d) / 2, h, Z.building[0]);
      else {
        tower(b, x, z - d / 2, w, d, h, Z.building[rnd() < 0.6 ? 0 : 1]);
        if (rnd() < 0.75) gardenTerrace(b, x, z - d / 2, w, d, h);
        if (rnd() < 0.5) b.add('glow', Z.accent[rnd() < 0.5 ? 0 : 1], U.box, x - s * (w / 2 + 0.3), tier1(h) - 0.5, z - d / 2, 0.06, 0.25, d);
      }
      z -= d + rr(1.5, 4);
    }
    for (let i = 0; i < 3; i++) tree(b, s * (HALF_ROAD + 2.9), -(i + 0.2 + rnd() * 0.5) * (L / 3), rr(0.85, 1.15));
    // Baumriese: Krone ragt über die Leitplanke (Vorlage)
    if ((v + (s > 0 ? 1 : 0)) % 2 === 0) tree(b, s * (HALF_ROAD + 4.4), -rr(0.15, 0.85) * L, rr(1.9, 2.3));
  }
  if (v === 1) skybridge(b, -rr(10, 20), 10.5, 0xf4efe6, Z.accent[0]);
  if (v === 2) skybridge(b, -rr(8, 22), 14, 0xf4efe6, Z.accent[1]);
  backRow(b, 0);
}

function zone2(b: PB, v: number): void {
  const Z = ZONES[1];
  for (const s of [-1, 1]) {
    let z = -rr(0, 3);
    while (z > -L + 2) {
      const w = rr(6, 9);
      const d = rr(6, 10);
      const h = rr(14, 34);
      const x = s * (HALF_ROAD + 6.5 + w / 2 + rr(0, 5));
      if (rnd() < 0.35) roundTower(b, x, z - d / 2, Math.min(w, d) / 2, h, Z.building[0]);
      else {
        tower(b, x, z - d / 2, w, d, h, Z.building[0]);
        b.add('glass', 0x7fd4e8, U.box, x - s * (w / 2 + 0.1), tier1(h) * 0.55, z - d / 2, 0.15, tier1(h) * 0.7, d * 0.5);
        if (rnd() < 0.5) gardenTerrace(b, x, z - d / 2, w, d, h);
      }
      z -= d + rr(2, 4);
    }
    for (let i = 0; i < 2; i++) tree(b, s * (HALF_ROAD + 2.9), -(i + 0.25 + rnd() * 0.4) * (L / 2), rr(0.9, 1.25));
    // Reklametafel (Comic-Anzeige)
    const bz = -rr(5, 25);
    const bx = s * (HALF_ROAD + 4.2);
    b.add('toon', 0x334155, U.cyl, bx, 3.5, bz, 0.12, 7, 0.12);
    b.add('toon', 0x111111, U.box, bx, 7.4, bz, 0.25, 3.0, 4.6, 0, s * 0.35, 0);
    const ad = [0xf472b6, 0xfde047, 0x22c55e][(v + (s > 0 ? 1 : 0)) % 3];
    b.add('glow', ad, U.box, bx - s * 0.1, 7.4, bz, 0.08, 2.6, 4.2, 0, s * 0.35, 0);
    b.add('glow', 0xffffff, U.box, bx - s * 0.16, 7.7, bz, 0.06, 0.5, 2.8, 0, s * 0.35, 0.2);
    b.add('glow', 0x111111, U.box, bx - s * 0.16, 6.9, bz, 0.06, 0.3, 2.0, 0, s * 0.35, -0.15);
    // Drohnen
    for (let k = 0; k < 2; k++) {
      const dx = s * rr(5, 9);
      const dy = rr(7, 11);
      const dz = -rr(2, 28);
      b.add('toon', 0xe8f1ec, U.box, dx, dy, dz, 0.7, 0.22, 0.7);
      for (const ox of [-0.45, 0.45]) for (const oz of [-0.45, 0.45]) b.add('glow', 0x7fd4e8, U.cyl6, dx + ox, dy + 0.14, dz + oz, 0.28, 0.02, 0.28);
      b.add('glow', 0x22c55e, U.sphere, dx, dy - 0.12, dz, 0.12);
    }
  }
  // Geschwungene Skybridge über der Strecke oder Solar-Torbogen
  const z = -rr(8, 22);
  if (v !== 1) skybridge(b, z, 10.2, 0xe8f1ec, Z.accent[0]);
  if (v !== 0) {
    // Solar-Torbogen: Bogen aus Segmenten, Panels obenauf, grüne Leuchtkante, Ranken
    const za = v === 1 ? z : -rr(2, 6);
    const R = 7.6;
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI;
      const a1 = ((i + 1) / n) * Math.PI;
      const am = (a0 + a1) / 2;
      const x = Math.cos(am) * R;
      const y = Math.sin(am) * R * 0.95;
      const len = R * (a1 - a0) * 1.05;
      b.add('toon', 0xe8f1ec, U.box, x, y, za, 0.5, len, 0.6, 0, 0, am);
      b.add('glow', 0x22c55e, U.box, x * 0.95, y * 0.95, za + 0.32, 0.12, len, 0.05, 0, 0, am);
      if (i > 1 && i < n - 2) b.add('toon', 0x1e3a8a, U.box, x * 1.06, y * 1.06, za, 0.08, len * 0.9, 1.6, 0, 0, am);
      if (i > 2 && i < n - 3 && i % 2) vine(b, x * 0.93, y * 0.93, za + rr(-0.2, 0.2), rr(0.6, 1.2));
    }
  }
  backRow(b, 1);
}

function zone3(b: PB, v: number): void {
  const Z = ZONES[2];
  for (const s of [-1, 1]) {
    let z = -rr(0, 3);
    while (z > -L + 2) {
      const w = rr(6, 9);
      const d = rr(6, 9);
      const x = s * (HALF_ROAD + 7 + w / 2 + rr(0, 5));
      const pick = rnd();
      if (pick < 0.4) {
        // Gewächshaus-Kuppel
        const r = rr(4, 6);
        b.add('toon', Z.building[1], U.cyl6, x, 0.4, z - r, r + 0.3, 0.8, r + 0.3);
        for (let k = 0; k < 5; k++) bush(b, x + rr(-r / 2, r / 2), rr(1, r * 0.6), z - r + rr(-r / 2, r / 2), rr(0.9, 1.6), k);
        b.add('glass', 0x99f6e4, U.dome, x, 0.8, z - r, r, r * 0.9, r);
        b.add('glow', Z.accent[0], U.cyl, x, 0.85, z - r, r + 0.05, 0.08, r + 0.05);
        z -= 2 * r + rr(1, 3);
      } else if (pick < 0.7) {
        // Energieturm mit Licht-Fall
        const h = rr(18, 32);
        b.add('toon', Z.building[1], U.cyl6, x, h / 2, z - 2, 1.4, h, 1.4);
        for (let y = 4; y < h; y += 4) b.add('glow', Z.accent[(y / 4) % 2 ? 0 : 1], U.cyl6, x, y, z - 2, 1.5, 0.25, 1.5);
        b.add('glow', Z.accent[1], U.sphere, x, h + 1.2, z - 2, 1.3);
        b.add('neon', Z.accent[1], U.vplane, x, h + 1.2, z - 1.9, 9, 9, 1);
        b.add('glass', Z.accent[0], U.box, x - s * 1.6, h / 2, z - 2, 0.4, h, 1.6);
        b.add('glass', 0xf9a8d4, U.box, x - s * 2.2, h * 0.4, z - 2, 0.25, h * 0.8, 1.1);
        z -= 5 + rr(1, 3);
      } else {
        const h = rr(12, 30);
        tower(b, x, z - d / 2, w, d, h, Z.building[rnd() < 0.6 ? 0 : 1], Z.accent[rnd() < 0.5 ? 0 : 1]);
        z -= d + rr(1.5, 3);
      }
    }
    // Neon-Pflanzen am Gehweg
    for (let i = 0; i < 2; i++) {
      const z2 = -(i + 0.3 + rnd() * 0.4) * (L / 2);
      const x2 = s * (HALF_ROAD + 2.9);
      b.add('toon', 0x15803d, U.trunk, x2, 0, z2, 2.4, 2.4, 2.4, 0, rnd() * 6, 0);
      b.add('glow', Z.accent[i % 2], U.dodeca, x2, 2.6, z2, 0.55, 0.4, 0.55);
      b.add('glow', Z.accent[(i + 1) % 2], U.ico, x2 + 0.35, 2.25, z2 + 0.2, 0.3, 0.24, 0.3);
      b.add('neon', Z.accent[i % 2], U.vplane, x2, 2.6, z2 + 0.1, 3, 3, 1);
    }
    // Ferne Hochbahn (Träger durchgehend, Pfeiler alle 15 m)
    const hx = s * 34;
    b.add('toon', 0x4c3d7a, U.box, hx, 12, -L / 2, 2.2, 0.8, L);
    b.add('glow', Z.accent[s > 0 ? 1 : 0], U.box, hx - s * 1.15, 12.1, -L / 2, 0.08, 0.15, L);
    for (const pz of [-7.5, -22.5]) b.add('toon', 0x4c3d7a, U.box, hx, 6, pz, 1.0, 12, 1.0);
    if ((v + (s > 0 ? 1 : 0)) % 2 === 0) {
      b.add('toon', 0xf4f6f8, U.box, hx, 13.4, -L / 2, 1.8, 2.0, 14);
      b.add('glow', 0x22d3ee, U.box, hx - s * 0.91, 13.6, -L / 2, 0.05, 0.6, 12);
    }
  }
  if (v === 0) skybridge(b, -rr(8, 20), 10.4, 0x6a5aa8, Z.accent[0]);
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
  const set: ChunkSet = { toon: null, glow: null, glass: null, facade: null, neon: null };
  for (const part of b.build()) {
    if (part.mat === pm.toon) set.toon = part.geo;
    else if (part.mat === pm.glow) set.glow = part.geo;
    else if (part.mat === pm.glass) set.glass = part.geo;
    else if (part.mat === pm.facade) set.facade = part.geo;
    else if (part.mat === pm.neon) set.neon = part.geo;
  }
  return set;
}

const EMPTY = new THREE.BufferGeometry();

// Asphalt: eine Fläche je Chunk (u = Breite, v = 4 Kacheln je Chunk), Material je Zone leicht getönt
const ROAD_TINT = [0xffffff, 0xeaf5e6, 0xe6d8f2];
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
    const m = applyComic(new THREE.MeshToonMaterial({ color: tint, map }), { halftone: 0.22, rim: ZONES[zi].fog, rimStrength: 0.16, rimEdge: 0.88 });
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
  c.facade.geometry = set.facade ?? EMPTY;
  c.neon.geometry = set.neon ?? EMPTY;
}

/** Zone an Streckenposition s: alle ZONE_LEN m weiter (1 -> 2 -> 3 -> 1). */
export function zoneAt(s: number): number {
  return Math.floor(Math.max(0, s) / CFG.ZONE_LEN) % ZONES.length;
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

function buildSkyline(zi: number): THREE.BufferGeometry {
  seed = 900 + zi * 13;
  const Z = ZONES[zi];
  const col = new THREE.Color();
  const fog = new THREE.Color(Z.fog);
  const b = new PartBuilder();
  for (let x = -190; x < 190; ) {
    const w = rr(8, 20);
    const h = rr(18, 70) * (Math.abs(x) < 25 ? 0.6 : 1);
    // Farbe stark zum Horizont hin verblasst (Luftperspektive)
    col.set(Z.building[rnd() < 0.5 ? 0 : 1]).lerp(fog, rr(0.45, 0.65));
    const c = col.getHex();
    if (zi === 2 && rnd() < 0.35) {
      b.add('glow', c, U.cyl6, x, h / 2 - 30, SKY_Z + rr(-20, 20), w / 3, h, w / 3);
      col.set(Z.accent[rnd() < 0.5 ? 0 : 1]).lerp(fog, 0.35);
      b.add('glow', col.getHex(), U.sphere, x, h - 30 + 2, SKY_Z, w / 3);
    } else if (zi === 1 && rnd() < 0.3) {
      b.add('glow', c, U.dome, x, -30, SKY_Z + rr(-20, 20), w, h * 0.5, w);
    } else {
      b.add('glow', c, U.box, x, h / 2 - 30, SKY_Z + rr(-25, 25), w, h, rr(8, 14));
      if (rnd() < 0.4) b.add('glow', c, U.box, x, h - 30 + 4, SKY_Z, w * 0.4, 8, 4);
    }
    x += w + rr(-2, 6);
  }
  const parts = b.build();
  return parts[0].geo;
}

function buildClouds(): THREE.BufferGeometry {
  seed = 4242;
  const b = new PartBuilder();
  // Flache Comic-Wolken: breite, gestauchte Bäusche auf gerader, leicht bläulicher Unterkante
  for (let i = 0; i < 18; i++) {
    const x = rr(-210, 210);
    const y = rr(30, 78);
    const z = rr(-270, -150);
    const s = rr(7, 14);
    const n = 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const u = n > 1 ? k / (n - 1) - 0.5 : 0;
      const r = s * (0.75 - Math.abs(u) * 0.7) * rr(0.85, 1.1);
      b.add('glow', 0xffffff, U.dome, x + u * s * 2.6, y, z, r * 1.25, r * 0.62, r * 0.5);
    }
    b.add('glow', 0xffffff, U.box, x, y - s * 0.06, z, s * 3.0, s * 0.14, s * 0.5);
    b.add('glow', 0xcfe6f7, U.box, x, y - s * 0.17, z + 0.5, s * 2.7, s * 0.1, s * 0.45);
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

/** Mischt Himmel/Fog/Licht nach Distanz; Banner beim Zonenwechsel. Keine Allocations. */
function updateZoneEnv(dist: number, fog: THREE.Fog | null): void {
  const u = dist + CFG.ZONE_BLEND / 2;
  const k = Math.floor(u / CFG.ZONE_LEN);
  const r = u - k * CFG.ZONE_LEN;
  let from = k % ZONES.length;
  let t = 0;
  if (k > 0 && r < CFG.ZONE_BLEND) {
    from = (k - 1) % ZONES.length;
    t = smooth01(r / CFG.ZONE_BLEND);
  }
  const to = (from + 1) % ZONES.length;
  const A = ZONES[from];
  const B = ZONES[to];
  if (fog) fog.color.copy(_ca.set(A.fog)).lerp(_cb.set(B.fog), t);
  if (env) {
    env.hemi.color.copy(_ca.set(A.hemiSky)).lerp(_cb.set(B.hemiSky), t);
    env.hemi.groundColor.copy(_ca.set(A.hemiGround)).lerp(_cb.set(B.hemiGround), t);
    env.sun.color.copy(_ca.set(A.sun)).lerp(_cb.set(B.sun), t);
    env.sun.intensity = A.sunI + (B.sunI - A.sunI) * t;
  }
  if (sky) {
    sky.top.copy(_ca.set(A.skyTop)).lerp(_cb.set(B.skyTop), t);
    sky.mid.copy(_ca.set(A.skyMid)).lerp(_cb.set(B.skyMid), t);
    sky.horizon.copy(_ca.set(A.skyHorizon)).lerp(_cb.set(B.skyHorizon), t);
  }
  if (cloudMat) cloudMat.color.copy(_ca.set(from === 2 ? 0xffc9b0 : 0xffffff)).lerp(_cb.set(to === 2 ? 0xffc9b0 : 0xffffff), t);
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
    const facade = new THREE.Mesh(EMPTY, pm.facade);
    const neon = new THREE.Mesh(EMPTY, pm.neon);
    neon.renderOrder = 2;
    g.add(facade, toon, glow, glass, road, neon); // Boden nach den Gebäuden (Early-Z spart Füllrate)
    chunks.push({ group: g, road, toon, glow, glass, facade, neon });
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

export type ObstacleType = 'barrier' | 'gate' | 'train';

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

/** Aktive Hindernisse (gepoolt). Kollision (Task 4) liest `type`, `lane`, `z`, `box`. */
export const obstacles: Obstacle[] = [];

/** Zelle: frei, Barriere, Tor, Zug steht, Zug kommt entgegen, Zug steht mit Rampe davor (begehbar). */
type Cell = '.' | 'B' | 'G' | 'T' | 'O' | 'R';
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
  /** 0 = leicht (ab Start), 1 = mittel, 2 = schwer */
  level: 0 | 1 | 2;
  rows: PatternRow[];
  /** Münzpfad (Task 5): bestimmt Startspur + Vorlieben; Bögen über gewählte B entstehen immer. */
  coins?: CoinPath;
  need: Record<ObstacleType, number>;
  ok: boolean;
}

function row(dz: number, c: string): PatternRow {
  const v = (ch: string): Cell => {
    if (ch === '.' || ch === 'B' || ch === 'G' || ch === 'T' || ch === 'O' || ch === 'R') return ch;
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

function pattern(name: string, level: 0 | 1 | 2, rows: PatternRow[], coins?: CoinPath): Pattern {
  const need: Record<ObstacleType, number> = { barrier: 0, gate: 0, train: 0 };
  for (const r of rows)
    for (const c of r.cells) {
      if (c === 'B') need.barrier++;
      else if (c === 'G') need.gate++;
      else if (c === 'T' || c === 'O' || c === 'R') need.train++;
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
  pattern('doppelzug-luecke', 2, [row(0, 'TT.'), row(2.5, '.TT')], 'diag'),
  pattern('slalom', 2, [row(0, 'TG.'), row(1.5, '.BT'), row(1.5, 'TG.')], 'line'),
  // Rampen (Task 8, SPEC_V2 §6.5)
  pattern('rampe-muenzen', 0, [row(0, '.R.')], 'roof'),
  pattern('rampe-blockade', 1, [row(0, 'TRT')], 'roof'),
  pattern('rampe-dachsprung', 1, [row(0, 'R..'), rowM(4, '.T.')], 'roof'),
  pattern('rampe-neben-zug', 1, [row(0, 'RT.'), row(1.5, '..G')], 'roof'),
  pattern('rampen-treppe', 2, [row(0, 'R..'), rowM(4, '.T.'), rowM(4, '..T')], 'roof'),
];

const rowGap = (v: number): number => Math.max(CFG.ROW_GAP_MIN, v * CFG.ROW_GAP_K);
const patternGap = (v: number): number => Math.max(CFG.PATTERN_GAP_MIN, v * CFG.PATTERN_GAP_K);
/** Max. Eigen-Weg eines Gegenzugs bis zum Spieler (bei BASE_SPEED am größten) -> konservativ. */
const ONCOMING_TRAVEL =
  (CFG.TRAIN_ONCOMING_V * CFG.TRAIN_ONCOMING_ACT) / (CFG.BASE_SPEED + CFG.TRAIN_ONCOMING_V);
const TRAIN_LEN = CFG.TRAIN.vis.d;
const RAMP_LEN = CFG.RAMP_LEN;
const ROOF_H = CFG.ROOF_H;
const isTrain = (c: Cell): boolean => c === 'T' || c === 'O';
const isBG = (c: Cell): boolean => c === 'B' || c === 'G';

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
      if (isBG(rows[i].cells[l]) && covered(l, sRow[i], 1.0)) return `Regel 5: Reihe ${i} Spur ${l} liegt im Zug/auf Rampe`;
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
      if (rows[i].cells[l] !== 'B') continue;
      for (let j = i + 1; j < rows.length; j++) {
        if (isBG(rows[j].cells[l]) && sRow[j] - sRow[i] < minLand) {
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
const POOL_SIZE: Record<ObstacleType, number> = { barrier: 28, gate: 24, train: 16 };
const freeObs: Record<ObstacleType, Obstacle[]> = { barrier: [], gate: [], train: [] };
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
const instBarrier: InstGroup = { meshes: [], n: 0 };
const instGate: InstGroup = { meshes: [], n: 0 };
const instTrain: InstGroup = { meshes: [], n: 0 };
const instOnc: InstGroup = { meshes: [], n: 0 };
const instRamp: InstGroup = { meshes: [], n: 0 };
const ALL_INST = [instBarrier, instGate, instTrain, instOnc, instRamp];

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
  const types: ObstacleType[] = ['barrier', 'gate', 'train'];
  for (const type of types) {
    const halfD =
      type === 'barrier' ? CFG.BARRIER.hit.d / 2 : type === 'gate' ? CFG.GATE.d / 2 : CFG.TRAIN.hit.d / 2;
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
  collectInst(scene, f.barrier(), instBarrier, POOL_SIZE.barrier);
  collectInst(scene, f.gate(), instGate, POOL_SIZE.gate);
  const tr = f.train();
  const body = tr.getObjectByName('body') ?? tr;
  collectInst(scene, body, instTrain, POOL_SIZE.train);
  collectInst(scene, tr.getObjectByName('oncoming'), instOnc, POOL_SIZE.train);
  collectInst(scene, tr.getObjectByName('ramp'), instRamp, POOL_SIZE.train);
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
let forcedMirror = 1;
let lastSpeed: number = CFG.BASE_SPEED;

function spawnPattern(speed: number, dist: number): boolean {
  const idx = import.meta.env.DEV && forcedIdx >= 0 ? forcedIdx : pickPattern(dist);
  if (idx < 0) return false;
  const p = PATTERNS[idx];
  if (
    freeObs.barrier.length < p.need.barrier ||
    freeObs.gate.length < p.need.gate ||
    freeObs.train.length < p.need.train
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
      } else if (c !== '.') maxRel = Math.max(maxRel, acc + 0.5);
    }
  }
  const base = nextStart - minRel;
  const mirror = import.meta.env.DEV && forcedIdx >= 0 ? forcedMirror : Math.random() < 0.5 ? -1 : 1;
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
      else place('train', lane, base + acc, cell === 'O', cell === 'R');
    }
  }
  spawnPatternCoins(p, mirror, v, base);
  lastEnd = base + maxRel;
  nextStart = lastEnd + patternGap(v);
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
  if (n > 0) updateObstacles(0, dist);
  return n;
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
      pushInst(instBarrier, x, 0, z);
    } else if (o.type === 'gate') {
      const G = CFG.GATE;
      o.box.min.set(x - G.w / 2, G.hitMinY, z - G.d / 2);
      o.box.max.set(x + G.w / 2, G.top, z + G.d / 2);
      pushInst(instGate, x, 0, z);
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
    if (o.type !== 'train' || o.lane !== lane) continue;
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
  return curPat ? curPat.rows[i].cells[lane * curMirror + 1] : '.';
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
  if (gB - gA >= CFG.COIN_GAP * 3) {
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
      // eingesammelt: bleibt bei Bali, steigt kurz auf und skaliert hoch
      c.popT += dt;
      const k = c.popT / POP_T;
      if (k >= 1) {
        releaseCoinAt(i);
        continue;
      }
      z = 0;
      y += 0.6 * k;
      sc = 1 + 0.9 * k;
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
