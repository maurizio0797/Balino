// VisualRig + AssetFactory, prozedurale Modelle (SPEC §11). Outlines/Toon-Gradient folgen in Task 6.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CFG, type RigState } from './config';

export interface VisualRig {
  root: THREE.Object3D;
  update(dt: number, state: RigState, speed01: number): void;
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

// ---- Geteilte Geometrien / Materialien (lazy, einmalig) ----
interface Shared {
  sphere: THREE.SphereGeometry;
  cyl: THREE.CylinderGeometry;
  box: THREE.BoxGeometry;
  bolt: THREE.ExtrudeGeometry;
  belt: THREE.TorusGeometry;
  shadow: THREE.CircleGeometry;
  fur: THREE.MeshToonMaterial;
  suit: THREE.MeshToonMaterial;
  gold: THREE.MeshToonMaterial;
  cape: THREE.MeshToonMaterial;
  dark: THREE.MeshToonMaterial;
  shadowMat: THREE.MeshBasicMaterial;
}
let S: Shared | null = null;

function shared(): Shared {
  if (S) return S;
  const C = CFG.COLORS;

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
    fur: new THREE.MeshToonMaterial({ color: C.baliFur }),
    suit: new THREE.MeshToonMaterial({ color: C.baliSuit }),
    gold: new THREE.MeshToonMaterial({ color: C.baliGold, emissive: C.baliGold, emissiveIntensity: 0.15 }),
    cape: new THREE.MeshToonMaterial({ color: C.baliCape, side: THREE.DoubleSide }),
    dark: new THREE.MeshToonMaterial({ color: C.outline }),
    shadowMat: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
  };
  return S;
}

function part(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = sx,
  sz = sx,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

function group(parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** Lockiger Fellbausch aus mehreren kleinen Kugeln. */
function puff(parent: THREE.Object3D, x: number, y: number, z: number, r: number, n: number, spread: number): void {
  const sh = shared();
  part(parent, sh.sphere, sh.fur, x, y, z, r);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const b = (i % 2 === 0 ? 0.5 : -0.4) * spread;
    part(parent, sh.sphere, sh.fur, x + Math.cos(a) * spread, y + b, z + Math.sin(a) * spread, r * 0.78);
  }
}

const damp = (cur: number, target: number, k: number): number => cur + (target - cur) * k;

// ---- Bali: Zwergpudel im Speedster-Anzug (Blick nach -z, Füße bei y = 0) ----
function buildBali(): VisualRig {
  const sh = shared();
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

  // Rumpf (Anzug)
  part(body, sh.sphere, sh.suit, 0, 0.56, 0.04, 0.25, 0.22, 0.4);
  part(body, sh.sphere, sh.suit, 0, 0.62, -0.2, 0.24, 0.24, 0.24);
  // Gürtel + Schnalle
  part(body, sh.belt, sh.gold, 0, 0.56, 0.14, 1.06, 0.96, 1);
  part(body, sh.box, sh.gold, 0, 0.78, 0.14, 0.11, 0.035, 0.08);
  // Blitze an den Flanken
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(sh.bolt, sh.gold);
    b.position.set(sx * 0.245, 0.6, -0.1);
    b.rotation.y = sx * Math.PI * 0.5;
    b.scale.setScalar(1.15);
    body.add(b);
  }
  // Fellkragen
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    part(body, sh.sphere, sh.fur, Math.cos(a) * 0.12, 0.74 + Math.sin(a) * 0.06, -0.3, 0.085);
  }

  // Beine: Pivot an Hüfte/Schulter, Länge 0.40
  const HIP_Y = 0.4;
  const legs: THREE.Group[] = [];
  const legDefs = [
    [-0.14, -0.26],
    [0.14, -0.26],
    [-0.14, 0.28],
    [0.14, 0.28],
  ];
  for (const [lx, lz] of legDefs) {
    const leg = group(body, lx, HIP_Y, lz);
    part(leg, sh.cyl, sh.suit, 0, -0.12, 0, 0.062, 0.24, 0.062);
    // Pfoten-Puschel (Pudel-Pompon) über dem Stiefel
    puff(leg, 0, -0.21, 0, 0.06, 4, 0.04);
    part(leg, sh.cyl, sh.gold, 0, -0.27, 0, 0.078, 0.05, 0.078); // goldene Stulpe
    part(leg, sh.sphere, sh.suit, 0, -0.345, -0.025, 0.08, 0.065, 0.11); // roter Stiefel
    part(leg, sh.box, sh.gold, 0, -0.392, -0.025, 0.13, 0.016, 0.19); // goldene Sohle
    legs.push(leg);
  }

  // Kopf
  const head = group(body, 0, 0.86, -0.38);
  part(head, sh.sphere, sh.fur, 0, 0, 0, 0.17, 0.16, 0.17);
  // Lockiger Haarknoten
  puff(head, 0, 0.15, 0.02, 0.085, 5, 0.065);
  // Schnauze, Nase, Augen
  part(head, sh.sphere, sh.fur, 0, -0.05, -0.16, 0.085, 0.075, 0.12);
  part(head, sh.sphere, sh.dark, 0, -0.02, -0.28, 0.038);
  for (const sx of [-1, 1]) part(head, sh.sphere, sh.dark, sx * 0.075, 0.035, -0.14, 0.024);
  // Rote Heldenmaske
  part(head, sh.box, sh.suit, 0, 0.04, -0.12, 0.28, 0.05, 0.08);
  // Große flauschige Schlappohren
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const ear = group(head, sx * 0.16, 0.06, 0.01);
    part(ear, sh.sphere, sh.fur, 0, -0.03, 0, 0.085);
    part(ear, sh.sphere, sh.fur, sx * 0.025, -0.12, 0.01, 0.1);
    part(ear, sh.sphere, sh.fur, sx * 0.02, -0.21, 0.02, 0.098);
    part(ear, sh.sphere, sh.fur, sx * 0.045, -0.18, -0.04, 0.075);
    part(ear, sh.sphere, sh.fur, 0, -0.28, 0, 0.08);
    ears.push(ear);
  }

  // Schwanz mit Pompon
  const tail = group(body, 0, 0.7, 0.4);
  const stick = part(tail, sh.cyl, sh.fur, 0, 0.07, 0.03, 0.03, 0.16, 0.03);
  stick.rotation.x = 0.4;
  puff(tail, 0, 0.17, 0.07, 0.07, 6, 0.05);

  // Cape: Kette aus Segmenten, Anker an den Schultern, weht nach +z
  part(body, sh.sphere, sh.gold, -0.2, 0.78, -0.24, 0.04);
  part(body, sh.sphere, sh.gold, 0.2, 0.78, -0.24, 0.04);
  const capeSegs: THREE.Group[] = [];
  const SEG_N = 4;
  const SEG_L = 0.18;
  let capeParent: THREE.Object3D = group(body, 0, 0.8, -0.24);
  for (let i = 0; i < SEG_N; i++) {
    const seg = group(capeParent, 0, 0, i === 0 ? 0 : SEG_L);
    const w = 0.44 + i * 0.045;
    part(seg, sh.box, sh.cape, 0, 0, SEG_L / 2, w, 0.015, SEG_L + 0.01);
    if (i === 1) {
      const b = new THREE.Mesh(sh.bolt, sh.gold);
      b.position.set(0, 0.012, SEG_L * 0.55);
      b.rotation.set(-Math.PI / 2, 0, 0);
      b.scale.setScalar(1.25);
      seg.add(b);
    }
    capeSegs.push(seg);
    capeParent = seg;
  }

  // ---- Animation ----
  let phase = 0;
  let wind = 0;
  let spin = 0;
  let pitchCur = 0;
  let t = 0;
  const TAU = Math.PI * 2;

  function update(dt: number, state: RigState, speed01: number): void {
    t += dt;
    const s01 = speed01 < 0 ? 0 : speed01 > 1 ? 1 : speed01;
    const boost = state === 'boost';
    const hz = state === 'roll' ? 0 : 2.6 + 1.6 * s01 + (boost ? 1.2 : 0);
    phase += dt * TAU * hz;
    if (phase > TAU * 1000) phase -= TAU * 1000;
    wind = 1.2 + s01 + (boost ? 1 : 0);

    const kFast = 1 - Math.exp(-30 * dt);
    const kMid = 1 - Math.exp(-14 * dt);

    // Zielwerte
    let pivotY = PIVOT_Y;
    let pivotScale = 1;
    let pitch = 0;
    let headX = 0;
    let earX = -0.35;
    let earZ = 0.2;
    let capeBase = -0.08;
    let capeAmp = 0.12 + 0.06 * wind;
    let rollZ = 0;
    let fl = 0;
    let fr = 0;
    let bl = 0;
    let br = 0;

    if (state === 'run' || boost) {
      const a = boost ? 1.05 : 0.85;
      fl = Math.sin(phase) * a;
      fr = Math.sin(phase + 0.45) * a;
      bl = Math.sin(phase + Math.PI) * a;
      br = Math.sin(phase + Math.PI + 0.45) * a;
      pivotY = PIVOT_Y + Math.abs(Math.sin(phase)) * 0.06;
      pitch = Math.sin(phase) * 0.08 + (boost ? -0.18 : 0);
      headX = -Math.sin(phase) * 0.06;
      earX = (boost ? -1.0 : -0.4) - 0.25 * Math.sin(phase * 2 + 0.6);
      earZ = 0.2 + 0.12 * Math.sin(phase * 2 + 1.2);
      if (boost) capeBase = -0.22;
    } else if (state === 'jump') {
      fl = 1.05; // vorne gestreckt
      fr = 0.95;
      bl = -1.1; // hinten gestreckt
      br = -1.0;
      pitch = -0.12;
      headX = 0.1;
      earX = -1.25 - 0.15 * Math.sin(t * 18);
      earZ = 0.45;
      capeBase = 0.05;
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
      capeBase = 0.55; // wickelt sich um den Körper
      capeAmp = 0.05;
    } else {
      // stumble: zurückgeworfen, strampelnd, Kopfschütteln
      fl = Math.sin(t * 28) * 1.1;
      fr = Math.sin(t * 28 + 1.5) * 1.1;
      bl = Math.sin(t * 28 + 3) * 0.8;
      br = Math.sin(t * 28 + 4.5) * 0.8;
      pitch = 0.3;
      rollZ = Math.sin(t * 30) * 0.2;
      headX = -0.2;
      earX = -1.1;
      earZ = 0.6 + 0.2 * Math.sin(t * 30);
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
    pivot.scale.set(ps, ps, ps);
    pitchCur = damp(pitchCur, pitch, kFast);
    pivot.rotation.x = spin + pitchCur;
    pivot.rotation.z = damp(pivot.rotation.z, rollZ, kFast);
    head.rotation.x = damp(head.rotation.x, headX, kFast);

    legs[0].rotation.x = damp(legs[0].rotation.x, fl, kFast);
    legs[1].rotation.x = damp(legs[1].rotation.x, fr, kFast);
    legs[2].rotation.x = damp(legs[2].rotation.x, bl, kFast);
    legs[3].rotation.x = damp(legs[3].rotation.x, br, kFast);

    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      const e = ears[i];
      e.rotation.x = damp(e.rotation.x, earX + 0.08 * Math.sin(t * 11 + i), kFast);
      e.rotation.z = damp(e.rotation.z, sx * earZ, kFast);
    }

    tail.rotation.z = Math.sin(phase * 2) * 0.35;
    tail.rotation.x = state === 'roll' ? 0.8 : -0.1;

    for (let i = 0; i < capeSegs.length; i++) {
      const flutter = Math.sin(t * (7 + 3 * wind) - i * 1.1) * capeAmp * (0.6 + i * 0.25);
      const target = (i === 0 ? capeBase : capeBase * 0.6) + flutter;
      const seg = capeSegs[i];
      seg.rotation.x = damp(seg.rotation.x, target, kFast);
      seg.rotation.z = Math.sin(t * 9 - i * 0.8) * 0.04 * wind;
    }

    // Blob-Schatten: Root-Transform (Höhe, Banking, Squash) kompensieren -> bleibt flach am Boden
    const rz = root.rotation.z;
    const h = root.position.y;
    const oy = -h + 0.015;
    shadowMesh.position.set((oy * Math.sin(rz)) / root.scale.x, (oy * Math.cos(rz)) / root.scale.y, 0);
    shadowMesh.rotation.set(0, 0, -rz);
    const shrink = 1 - Math.min(0.6, (h / CFG.JUMP_H) * 0.6);
    shadowMesh.scale.set(shrink / root.scale.x, 1, shrink / root.scale.z);
  }

  return { root, update };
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

// ---- Verfolger: dunkler Anti-Held, ca. 2.1 m (Blick nach -z, Füße bei y = 0) ----
// Rig-State: 'stumble' = Fang-Pose (Sprung nach vorn, Klauen greifen), alles andere = Rennen.
interface ChaserShared {
  cone: THREE.ConeGeometry;
  armor: THREE.MeshToonMaterial;
  plate: THREE.MeshToonMaterial;
  eyes: THREE.MeshBasicMaterial;
  cloak: THREE.MeshToonMaterial;
}
let CS: ChaserShared | null = null;

function chaserShared(): ChaserShared {
  if (CS) return CS;
  const C = CFG.COLORS;
  CS = {
    cone: new THREE.ConeGeometry(1, 1, 7),
    armor: new THREE.MeshToonMaterial({ color: C.villain }),
    plate: new THREE.MeshToonMaterial({ color: C.metal }),
    eyes: new THREE.MeshBasicMaterial({ color: C.villainEyes, fog: false }),
    cloak: new THREE.MeshToonMaterial({ color: C.villain, side: THREE.DoubleSide }),
  };
  return CS;
}

function buildChaser(): VisualRig {
  const sh = shared();
  const cs = chaserShared();
  const A = cs.armor;
  const root = new THREE.Group();
  root.name = 'chaser';

  const shadowMesh = new THREE.Mesh(sh.shadow, sh.shadowMat);
  shadowMesh.scale.set(1.5, 1, 1.3);
  shadowMesh.position.y = 0.015;
  shadowMesh.renderOrder = -1;
  root.add(shadowMesh);

  const spike = (parent: THREE.Object3D, x: number, y: number, z: number, r: number, h: number, rx: number, rz: number): void => {
    const m = part(parent, cs.cone, A, x, y, z, r, h, r);
    m.rotation.set(rx, 0, rz);
  };

  // Hüfte (Pivot) -> Oberkörper lehnt nach vorn
  const HIP_Y = 1.0;
  const hips = group(root, 0, HIP_Y, 0);
  part(hips, sh.sphere, A, 0, 0, 0, 0.24, 0.16, 0.18);
  part(hips, sh.box, cs.plate, 0, 0.02, -0.17, 0.2, 0.12, 0.03); // Gürtelplatte

  const torso = group(hips, 0, 0.05, 0);
  part(torso, sh.sphere, A, 0, 0.3, 0, 0.27, 0.3, 0.2); // Bauch
  part(torso, sh.sphere, A, 0, 0.55, 0, 0.38, 0.24, 0.24); // breiter Brustkorb
  part(torso, sh.box, cs.plate, 0, 0.55, -0.22, 0.34, 0.22, 0.04); // Brustplatte
  // Zacken-Grat auf dem Rücken
  for (let i = 0; i < 3; i++) spike(torso, 0, 0.35 + i * 0.14, 0.2, 0.04, 0.16, 1.2, 0);

  // Schulterpanzer mit Zacken
  for (const sx of [-1, 1]) {
    part(torso, sh.sphere, A, sx * 0.4, 0.66, 0, 0.17, 0.13, 0.17);
    spike(torso, sx * 0.47, 0.78, -0.02, 0.05, 0.2, 0, -sx * 0.6);
    spike(torso, sx * 0.36, 0.8, 0.06, 0.04, 0.15, 0.3, -sx * 0.25);
  }

  // Kopf: Helm mit spitzen Ohren, Kinnschutz, glühende Augen
  const head = group(torso, 0, 0.88, -0.04);
  part(head, sh.sphere, A, 0, 0, 0, 0.17, 0.19, 0.18);
  part(head, sh.box, cs.plate, 0, -0.1, -0.11, 0.2, 0.08, 0.1); // Kinnschutz
  part(head, sh.box, A, 0, 0.06, -0.15, 0.27, 0.05, 0.07); // Stirn-Visier
  // Eigenes Design: Helm-Kamm (Klingen-Grat von vorn nach hinten) + seitliche Hörner
  for (let i = 0; i < 4; i++) spike(head, 0, 0.2 - i * 0.03, -0.1 + i * 0.09, 0.045, 0.2 - i * 0.02, 0.25 + i * 0.3, 0);
  for (const sx of [-1, 1]) {
    spike(head, sx * 0.2, 0.05, 0.02, 0.05, 0.24, 0, -sx * 1.25); // Hörner zur Seite
    const eye = part(head, sh.sphere, cs.eyes, sx * 0.07, 0.015, -0.165, 0.045, 0.018, 0.02);
    eye.rotation.z = sx * 0.3; // böse schräg
  }

  // Arme: Pivot an der Schulter, Unterarm-Pivot am Ellbogen, Klauenhand
  const arms: THREE.Group[] = [];
  const fores: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = group(torso, sx * 0.44, 0.62, 0);
    part(arm, sh.cyl, A, 0, -0.17, 0, 0.08, 0.34, 0.08);
    const fore = group(arm, 0, -0.34, 0);
    part(fore, sh.cyl, A, 0, -0.15, 0, 0.075, 0.3, 0.075);
    part(fore, sh.cyl, cs.plate, 0, -0.12, 0, 0.09, 0.14, 0.09); // Armschiene
    spike(fore, sx * 0.08, -0.1, 0.02, 0.03, 0.12, 0, -sx * 1.4);
    part(fore, sh.sphere, A, 0, -0.33, 0, 0.08, 0.07, 0.08); // Hand
    for (let k = -1; k <= 1; k++) {
      const c = part(fore, cs.cone, cs.plate, k * 0.04, -0.44, -0.03, 0.022, 0.15, 0.022);
      c.rotation.set(Math.PI + 0.35, 0, k * 0.2);
    }
    arms.push(arm);
    fores.push(fore);
  }

  // Beine: Hüft- und Knie-Pivot, Stiefel mit Zacke
  const legs: THREE.Group[] = [];
  const shins: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = group(hips, sx * 0.14, -0.05, 0);
    part(leg, sh.cyl, A, 0, -0.22, 0, 0.1, 0.44, 0.1);
    const shin = group(leg, 0, -0.45, 0);
    part(shin, sh.sphere, cs.plate, 0, 0, -0.06, 0.07); // Kniescheibe
    part(shin, sh.cyl, A, 0, -0.2, 0, 0.085, 0.4, 0.085);
    part(shin, sh.box, A, 0, -0.45, -0.05, 0.15, 0.1, 0.28); // Stiefel
    spike(shin, 0, -0.43, -0.2, 0.04, 0.12, -Math.PI / 2, 0);
    legs.push(leg);
    shins.push(shin);
  }

  // Umhang: Segmentkette ab den Schultern nach unten (-y), weht nach hinten (+z)
  const cloakSegs: THREE.Group[] = [];
  const SEG_N = 5;
  const SEG_L = 0.26;
  let cp: THREE.Object3D = group(torso, 0, 0.72, 0.18);
  for (let i = 0; i < SEG_N; i++) {
    const seg = group(cp, 0, i === 0 ? 0 : -SEG_L, 0);
    const w = 0.78 + i * 0.09;
    part(seg, sh.box, cs.cloak, 0, -SEG_L / 2, 0, w, SEG_L + 0.01, 0.02);
    if (i === SEG_N - 1) {
      // gezackter Saum
      for (let k = -2; k <= 2; k++) {
        const z = part(seg, cs.cone, cs.cloak, k * w * 0.2, -SEG_L - 0.07, 0, 0.06, 0.16, 0.01);
        z.rotation.x = Math.PI;
      }
    }
    cloakSegs.push(seg);
    cp = seg;
  }

  // ---- Animation ----
  let phase = 0;
  let t = 0;
  const TAU = Math.PI * 2;

  function update(dt: number, state: RigState, speed01: number): void {
    t += dt;
    const s01 = speed01 < 0 ? 0 : speed01 > 1 ? 1 : speed01;
    const caught = state === 'stumble';
    phase += dt * TAU * (caught ? 0.6 : 1.9 + 1.2 * s01);
    if (phase > TAU * 1000) phase -= TAU * 1000;
    const k = 1 - Math.exp(-(caught ? 12 : 26) * dt);
    const sn = Math.sin(phase);

    let hipY = HIP_Y + Math.abs(sn) * 0.07;
    let lean = -0.32 - 0.06 * s01;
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

    if (caught) {
      // Fang-Pose: weit nach vorn gebeugt, beide Klauen packen zu
      const pulse = Math.sin(t * 6) * 0.05;
      hipY = HIP_Y - 0.12;
      lean = -0.62;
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
    }

    hips.position.y = hips.position.y + (hipY - hips.position.y) * k;
    torso.rotation.x += (lean + (caught ? 0 : sn * 0.04) - torso.rotation.x) * k;
    torso.rotation.y = caught ? 0 : sn * 0.12;
    head.rotation.x += (headX - head.rotation.x) * k;
    arms[0].rotation.x += (aL - arms[0].rotation.x) * k;
    arms[1].rotation.x += (aR - arms[1].rotation.x) * k;
    arms[0].rotation.z = caught ? -0.25 : -0.18;
    arms[1].rotation.z = caught ? 0.25 : 0.18;
    fores[0].rotation.x += (fL - fores[0].rotation.x) * k;
    fores[1].rotation.x += (fR - fores[1].rotation.x) * k;
    legs[0].rotation.x += (lL - legs[0].rotation.x) * k;
    legs[1].rotation.x += (lR - legs[1].rotation.x) * k;
    shins[0].rotation.x += (-kL - shins[0].rotation.x) * k;
    shins[1].rotation.x += (-kR - shins[1].rotation.x) * k;

    // Umhang flattert (Sinus pro Segment, Phasenversatz)
    for (let i = 0; i < cloakSegs.length; i++) {
      const flutter = Math.sin(t * (6 + 2.5 * wind) - i * 0.9) * (0.08 + 0.05 * wind) * (0.5 + i * 0.3);
      const base = i === 0 ? -0.55 - 0.25 * wind + (caught ? 0.3 : 0) : -0.12;
      const seg = cloakSegs[i];
      seg.rotation.x += (base + flutter - seg.rotation.x) * k;
      seg.rotation.z = Math.sin(t * 7 - i * 0.7) * 0.05 * wind;
    }
  }

  return { root, update };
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
