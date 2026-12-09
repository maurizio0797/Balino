// Bali – Kopf & Gesicht: Schädel mit Brauenwulst, Wangenknochen, Kiefer und markanter Schnauze (ein verschmolzenes Netz),
// mehrschichtige Augen (Sklera, Iris, Pupille, Hornhaut, Glanzlichter, bewegliche Lider), Nase, Mund mit Kiefer und Zähnen.
// Kopf-Raum: Ursprung = Schädelmitte, Blick nach -z.
import * as THREE from 'three';
import { COL, type BaliMats } from './materials';
import { Parts, paint, place } from './parts';
import { V3, blend, cap, carve, curve, ell, mirror, rbox, rot, sculpt, snap, tube, type Sdf } from './sculpt';

export interface HeadRig {
  /** Blickrichtung je Auge (Iris + Hornhaut drehen um die Augenmitte) */
  gaze: THREE.Group[];
  lidUp: THREE.Group[];
  lidLow: THREE.Group[];
  jaw: THREE.Group;
  /** obere Zahnreihe: rutscht ins Bild, wenn sich die Lippen öffnen */
  teeth: THREE.Group;
  tris: number;
}

/** Augen-Maße (Kopf-Raum); auch von den Haaren/der Animation gelesen */
export const EYE = { x: 0.042, y: 0.014, z: -0.071, r: 0.033, yaw: 0.1 };
/** Lid-Winkel: offen / zu (rad um die Augen-Querachse) */
export const LID = { upOpen: 0.7, upShut: -0.24, lowOpen: -0.8, lowShut: 0.12 };

const TAU = Math.PI * 2;
const ss = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Schnauze kompakter: alles vor z = MZ0 wird um den Faktor MZK gestaucht (kurze, kräftige Schnauze statt Fuchsnase)
const MZ0 = -0.085;
const MZK = 0.9;
/** Modell-z -> tatsächliches z */
export const mz = (z: number): number => (z < MZ0 ? MZ0 + (z - MZ0) * MZK : z);
const warp =
  (f: Sdf, dz = 0): Sdf =>
  (x, y, z) => {
    const h = z + dz; // Kopf-Raum
    return f(x, y, (h < MZ0 ? MZ0 + (h - MZ0) / MZK : h) - dz);
  };
const mzp = (p: THREE.Vector3): THREE.Vector3 => p.setZ(mz(p.z));

/** Verschmolzene Kopfform (ohne Unterkiefer der Schnauze). */
export function headSdf(): Sdf {
  const skull = ell(0, 0.012, 0.012, 0.092, 0.1, 0.108);
  const jaw = rbox(0, -0.05, -0.014, 0.054, 0.04, 0.062, 0.03); // stabile Kieferlinie
  const cheek = mirror(ell(0.052, -0.024, -0.056, 0.03, 0.026, 0.034)); // Wangenknochen
  const muzzle = rbox(0, -0.03, -0.125, 0.037, 0.03, 0.062, 0.024);
  const bridge = cap(0, 0.018, -0.088, 0, -0.008, -0.178, 0.022, 0.019); // Nasenrücken
  const pads = mirror(ell(0.018, -0.045, -0.172, 0.023, 0.02, 0.024)); // Lefzen-Polster
  // Brauenwulst: innen tief, außen hoch -> entschlossenes V
  const brow = mirror(cap(0.014, 0.041, -0.09, 0.066, 0.057, -0.05, 0.016, 0.01));
  const socket = mirror(ell(EYE.x, EYE.y, EYE.z, 0.0365, 0.0365, 0.0365));
  const soft = blend(0.032, skull, jaw, cheek, muzzle, bridge, pads);
  const withBrow = blend(0.014, soft, brow);
  // Unterkante der Schnauze gerade abschneiden: dort sitzt der bewegliche Unterkiefer
  const cut = rbox(0, -0.096, -0.16, 0.06, 0.032, 0.07, 0.006);
  return warp(carve(carve(withBrow, socket, 0.007), cut, 0.006));
}

export function buildHead(head: THREE.Group, M: BaliMats): HeadRig {
  const P = new Parts(M.outline, 0.002);
  const f = headSdf();
  const cFace = new THREE.Color(COL.face);
  const cLight = new THREE.Color(COL.faceLight);
  const cDeep = new THREE.Color(COL.faceDeep);
  const cMuz = new THREE.Color(COL.muzzle);
  const cRim = new THREE.Color(COL.eyeRim);

  // ---- Schädel + Schnauze ----
  const faceColor = (x: number, y: number, z: number, _n: THREE.Vector3, out: THREE.Color): void => {
    const ax = Math.abs(x);
    out.copy(cFace);
    // Schnauze heller, nach vorn und unten zunehmend
    out.lerp(cMuz, ss(-0.095, -0.15, z) * ss(0.012, -0.03, y) * 0.9);
    // Nasenrücken: warmer Mittelton, Wangen etwas heller
    out.lerp(cLight, ss(0.02, 0.0, ax) * ss(-0.08, -0.14, z) * ss(-0.03, 0.0, y) * 0.5);
    out.lerp(cLight, ss(0.035, 0.07, ax) * ss(0.0, -0.04, y) * ss(-0.02, -0.07, z) * 0.45);
    // Kieferunterseite und Hinterkopf dunkler
    out.lerp(cDeep, ss(-0.06, -0.095, y) * 0.6);
    // dunkler Lidrand um die Augen (sauberer Rahmen)
    const d = Math.hypot(ax - EYE.x, y - EYE.y, z - EYE.z);
    out.lerp(cRim, ss(0.046, 0.037, d) * 0.7);
  };
  P.add(sculpt(f, [-0.11, -0.105, -0.215, 0.11, 0.12, 0.13], 0.006, { color: faceColor }), M.fur);

  // ---- Nase: plastisch, feucht glänzend, mit Nasenlöchern ----
  const noseF = carve(
    blend(0.008, ell(0, -0.006, -0.195, 0.022, 0.017, 0.017), ell(0, -0.017, -0.193, 0.011, 0.011, 0.013), mirror(ell(0.012, -0.01, -0.193, 0.012, 0.012, 0.014))),
    mirror(rot(ell(0.0095, -0.0145, -0.207, 0.0056, 0.0042, 0.0075), 0.0095, -0.0145, -0.207, 0, 0, 0.5)),
    0.003,
  );
  P.add(sculpt(warp((x, y, z) => noseF(x / 0.98, (y + 0.004) / 0.98 - 0.004, z)), [-0.034, -0.04, -0.215, 0.034, 0.02, -0.15], 0.003), M.nose);
  P.add(place(new THREE.SphereGeometry(1, 10, 8), -0.006, 0.007, mz(-0.2085) + 0.0005, 0.5, 0, 0.2, 0.0075, 0.0034, 0.0026), M.glint);

  // ---- Brauen: kräftig, dunkel, innen tief und außen hoch (liegen auf dem Brauenwulst) ----
  {
    const a = snap(f, V3(0.011, 0.034, -0.112), 0.003);
    const b = snap(f, V3(0.04, 0.056, -0.1), 0.0035);
    const c = snap(f, V3(0.072, 0.068, -0.068), 0.0015);
    const browF = mirror(blend(0.006, cap(a.x, a.y, a.z, b.x, b.y, b.z, 0.0105, 0.0098), cap(b.x, b.y, b.z, c.x, c.y, c.z, 0.0098, 0.005)));
    const cb = new THREE.Color(COL.brow);
    const cb2 = new THREE.Color(COL.hairDeep);
    P.add(sculpt(browF, [-0.085, 0.02, -0.125, 0.085, 0.085, -0.055], 0.0028, { color: (_x, _y, _z, n, out) => void out.copy(cb2).lerp(cb, ss(-0.2, 0.7, n.y)), cull: f, cullEps: 0.001 }), M.fur);
  }

  // ---- Mund: Rinne unter der Nase, Lippenlinie um die Schnauze; ein Mundwinkel zieht höher (selbstbewusstes Grinsen) ----
  const lipPath = (sx: number): THREE.Vector3[] => {
    const up = sx > 0 ? 0.009 : 0; // asymmetrisch
    const ctrl = [V3(0, -0.058, -0.19), V3(sx * 0.016, -0.064, -0.184), V3(sx * 0.03, -0.064, -0.16), V3(sx * 0.04, -0.062 + up * 0.5, -0.128), V3(sx * 0.046, -0.055 + up, -0.1)];
    return curve(ctrl, 18).map((p) => snap(f, mzp(p), 0.0006));
  };
  for (const sx of [-1, 1]) P.add(tube(lipPath(sx), (u) => 0.0031 * (1 - 0.55 * u), { radial: 5 }), M.lip);
  P.add(tube(curve([V3(0, -0.028, -0.208), V3(0, -0.044, -0.2), V3(0, -0.058, -0.19)], 8).map((p) => snap(f, mzp(p), 0.0004)), () => 0.0022, { radial: 5 }), M.lip);
  // obere Zahnreihe + dunkler Rachen (sichtbar, sobald der Kiefer aufgeht)
  const arch = (y: number, inset: number): THREE.Vector3[] => curve(([V3(-0.019, y, -0.135), V3(-0.016, y, -0.168), V3(0, y, -0.182 + inset), V3(0.016, y, -0.168), V3(0.019, y, -0.135)]).map(mzp), 20);
  P.add(place(new THREE.SphereGeometry(1, 12, 8), 0, -0.066, -0.12, 0, 0, 0, 0.026, 0.01, 0.04), M.mouth);
  const tris0 = P.build(head);
  const teeth = new THREE.Group();
  head.add(teeth);
  P.add(tube(arch(-0.0575, 0.004), () => 0.0046, { radial: 6 }), M.teeth);
  P.build(teeth);

  // ---- Unterkiefer (klappt um das Kiefergelenk) ----
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.052, -0.03);
  head.add(jaw);
  const JX = 0;
  const JY = 0.052;
  const JZ = 0.03; // Kopf-Raum -> Kiefer-Raum
  const jawF = warp(carve(
    blend(0.012, ell(JX, -0.076 + JY, -0.115 + JZ, 0.035, 0.016, 0.066), ell(JX, -0.077 + JY, -0.168 + JZ, 0.027, 0.015, 0.022)),
    rbox(0, -0.032 + JY, -0.12 + JZ, 0.08, 0.026, 0.11, 0.002),
    0.003,
  ), -JZ);
  const cChin = new THREE.Color(COL.muzzle).lerp(cLight, 0.3);
  P.add(
    sculpt(jawF, [-0.045, -0.045, -0.166, 0.045, -0.006, 0.0], 0.005, {
      color: (_x, y, _z, _n, out) => void out.copy(cChin).lerp(cFace, ss(-0.02, -0.036, y) * 0.7),
    }),
    M.fur,
  );
  // dunkle Unterlippe + untere Zahnreihe
  P.add(tube(curve([V3(-0.03, -0.012, -0.075), V3(-0.024, -0.012, -0.132), V3(0, -0.012, -0.157), V3(0.024, -0.012, -0.132), V3(0.03, -0.012, -0.075)].map((p) => p.setZ(mz(p.z - JZ) + JZ)), 20), () => 0.0026, { radial: 5 }), M.lip);
  P.add(tube(curve([V3(-0.025, -0.0155, -0.085), V3(-0.02, -0.0155, -0.13), V3(0, -0.0155, -0.148), V3(0.02, -0.0155, -0.13), V3(0.025, -0.0155, -0.085)].map((p) => p.setZ(mz(p.z - JZ) + JZ)), 20), () => 0.0045, { radial: 6 }), M.teeth);
  const tris1 = P.build(jaw);

  // ---- Augen ----
  const R = EYE.r;
  const gaze: THREE.Group[] = [];
  const lidUp: THREE.Group[] = [];
  const lidLow: THREE.Group[] = [];
  let tris2 = 0;
  const cWhite = new THREE.Color(0xf7f2ea);
  const cShade = new THREE.Color(0xa9a3ad);
  const lidCol = new THREE.Color(COL.eyeRim).lerp(cFace, 0.45);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(sx * EYE.x, EYE.y, EYE.z);
    eye.rotation.y = -sx * EYE.yaw;
    head.add(eye);

    // Sklera: klares Weiß, oben vom Lid beschattet
    const scl = new THREE.SphereGeometry(R, 20, 12);
    {
      const p = scl.getAttribute('position');
      const a = new Float32Array(p.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        c.copy(cWhite).lerp(cShade, ss(0.1, 0.85, p.getY(i) / R) * 0.75 + ss(0.75, 1.0, Math.abs(p.getX(i)) / R) * 0.25);
        a[i * 3] = c.r;
        a[i * 3 + 1] = c.g;
        a[i * 3 + 2] = c.b;
      }
      scl.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    P.add(scl, M.sclera);
    // feste Glanzlichter (liegen auf der Hornhaut, wandern nicht mit dem Blick)
    P.add(place(new THREE.SphereGeometry(1, 10, 8), -0.0085, 0.0095, -R * 1.06, 0.3, 0.26, 0, 0.0058, 0.0066, 0.0018), M.glint);
    P.add(place(new THREE.SphereGeometry(1, 8, 6), 0.0075, -0.0085, -R * 1.065, -0.26, -0.24, 0, 0.0026, 0.0026, 0.0012), M.glint);
    tris2 += P.build(eye);

    // Iris + Pupille (Textur von vorn) und gewölbte, glänzende Hornhaut
    const g = new THREE.Group();
    eye.add(g);
    const IA = 0.9;
    const irisGeo = new THREE.SphereGeometry(R * 1.008, 28, 8, 0, TAU, 0, IA).rotateX(-Math.PI / 2);
    {
      const ip = irisGeo.getAttribute('position');
      const iu = irisGeo.getAttribute('uv') as THREE.BufferAttribute;
      const k = 0.5 / (R * 1.008 * Math.sin(IA));
      for (let i = 0; i < ip.count; i++) iu.setXY(i, 0.5 + ip.getX(i) * k, 0.5 + ip.getY(i) * k);
    }
    P.add(irisGeo, M.iris);
    const cor = new THREE.SphereGeometry(R * 1.03, 24, 8, 0, TAU, 0, 1.05).rotateX(-Math.PI / 2);
    place(cor, 0, 0, R * 0.05, 0, 0, 0, 1, 1, 1.07);
    P.add(cor, M.cornea);
    tris2 += P.build(g);
    gaze.push(g);

    // Lider: Kugelschalen um das Auge, drehen um die Querachse; dunkle Wimpernlinie am Rand
    const mkLid = (upper: boolean): THREE.Group => {
      const lg = new THREE.Group();
      eye.add(lg);
      const dome = new THREE.SphereGeometry(R * 1.075, 24, 8, 0, TAU, 0, Math.PI / 2);
      if (!upper) dome.rotateZ(Math.PI);
      const p = dome.getAttribute('position');
      const a = new Float32Array(p.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        c.copy(cRim).lerp(lidCol, ss(0.0, 0.5, Math.abs(p.getY(i)) / R));
        a[i * 3] = c.r;
        a[i * 3 + 1] = c.g;
        a[i * 3 + 2] = c.b;
      }
      dome.setAttribute('color', new THREE.BufferAttribute(a, 3));
      P.add(dome, M.fur);
      const lash = new THREE.TorusGeometry(R * 1.075, upper ? 0.003 : 0.002, 5, 22, Math.PI).rotateX(-Math.PI / 2);
      P.add(paint(lash, 0x1c0e07), M.lip);
      tris2 += P.build(lg);
      lg.rotation.order = 'ZXY';
      if (upper) lg.rotation.z = sx * 0.3; // Lid innen tiefer: entschlossener Blick
      lg.rotation.x = upper ? LID.upOpen : LID.lowOpen;
      return lg;
    };
    lidUp.push(mkLid(true));
    lidLow.push(mkLid(false));
  }

  return { gaze, lidUp, lidLow, jaw, teeth, tris: tris0 + tris1 + tris2 };
}
