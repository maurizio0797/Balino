// Bali – athletischer Körper & Kostüm „British Gentleman Speedster":
// maßgeschneiderter Navy-Anzug (V-Nähte, Stehkragen, Reißverschluss), Sattelleder-Protektoren,
// Paspeln in British Racing Green, Brust-Wappen mit leuchtendem Blitz, Gürtel mit Messingschnalle.
import * as THREE from 'three';
import { COL, type BaliMats } from './materials';
import { Parts, place } from './parts';
import { DIM, type Skeleton } from './skeleton';
import { V3, blend, cap, carve, curve, ell, getDetail, gradient, grow, mirror, rbox, sculpt, shell, smax, snap, tube, type Sdf } from './sculpt';

const OW = 0.0035;
const PIPE = 0.0032;

const ss = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Paspel: Schlauch entlang der Stützpunkte, auf die Oberfläche `f` gezogen. */
function pipe(f: Sdf, ctrl: THREE.Vector3[], n = 24, r0 = PIPE, lift = 0.0012): THREE.BufferGeometry {
  const r = r0 * (getDetail() > 1 ? 1.5 : 1); // Fernansicht: kräftigere Linien bleiben lesbar
  return tube(
    curve(ctrl, n).map((p) => snap(f, p, lift)),
    () => r,
    { radial: 4 },
  );
}
/** Ring um eine Gliedmaße (Achse y) in Höhe y, auf die Oberfläche gezogen. */
function ringPipe(f: Sdf, y: number, r0: number, r = PIPE, lift = 0.0012, cx = 0, cz = 0): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const p = snap(f, V3(cx + Math.cos(a) * r0, y, cz + Math.sin(a) * r0), lift);
    p.y = y;
    pts.push(p);
  }
  return tube(pts, () => r, { radial: 4 });
}
/** Scheibe/Region zwischen zwei Höhen (für Bänder). */
const slab = (y0: number, y1: number): Sdf => (_x, y) => Math.max(y0 - y, y - y1);

// ---- Körperformen (je Knochen-Raum) ----
export function pelvisSdf(): Sdf {
  return blend(0.03, ell(0, 0, 0, 0.08, 0.072, 0.07), mirror(ell(0.036, -0.018, 0.02, 0.04, 0.05, 0.04)), ell(0, 0.05, 0, 0.082, 0.045, 0.064));
}
export function torsoSdf(): Sdf {
  return blend(
    0.036,
    ell(0, 0.0, 0, 0.084, 0.06, 0.064), // Taille
    ell(0, 0.07, -0.002, 0.092, 0.07, 0.066), // Bauch
    ell(0, 0.158, 0.004, 0.124, 0.1, 0.082), // Brustkorb
    mirror(ell(0.052, 0.18, -0.044, 0.064, 0.046, 0.034)), // Brustmuskeln: flach und breit
    ell(0, 0.176, -0.05, 0.05, 0.046, 0.03), // Brustbein: ebene Fläche für das Wappen
    cap(-0.124, 0.226, 0.004, 0.124, 0.226, 0.004, 0.048), // Schulterlinie
    mirror(ell(0.1, 0.135, 0.03, 0.042, 0.09, 0.052)), // Rückenmuskeln -> V-Form
    cap(0, 0.24, 0.004, 0, 0.285, 0.0, 0.046, 0.042), // Halsansatz
  );
}
const upperArmSdf = (): Sdf => blend(0.02, ell(0, -0.012, 0, 0.052, 0.058, 0.054), cap(0, -0.03, 0, 0, -DIM.UPPER_ARM, 0, 0.044, 0.037), ell(0, -0.075, -0.012, 0.038, 0.052, 0.036));
const forearmSdf = (): Sdf => blend(0.018, cap(0, 0, 0, 0, -DIM.FOREARM, 0, 0.038, 0.029), ell(0, -0.045, 0.004, 0.043, 0.054, 0.043));
const thighSdf = (): Sdf =>
  blend(0.025, cap(0, 0, 0, 0, -DIM.THIGH, 0, 0.06, 0.047), ell(0, -0.095, -0.022, 0.056, 0.095, 0.05), ell(0, -0.085, 0.02, 0.05, 0.085, 0.04));
const shinSdf = (): Sdf => blend(0.02, cap(0, 0, 0, 0, -DIM.SHIN + 0.03, 0, 0.049, 0.033), ell(0, -0.075, 0.02, 0.045, 0.075, 0.044));

/** Wappen: Messingrahmen, grüner Ring, dunkles Feld, erhabener Blitz. Liegt in XY, Vorderseite nach -z. */
function emblem(P: Parts, M: BaliMats, at: THREE.Vector3, n: THREE.Vector3, R: number): void {
  const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  const put = (g: THREE.BufferGeometry, mat: THREE.Material, outline = false): void => {
    g.applyQuaternion(q);
    g.translate(at.x, at.y, at.z);
    P.add(g, mat, outline);
  };
  // Profile um die Achse (y = Höhe über dem Stoff)
  put(new THREE.LatheGeometry([V(R * 0.8, 0), V(R * 0.8, R * 0.16), V(R * 0.86, R * 0.24), V(R * 0.96, R * 0.24), V(R, R * 0.14), V(R, -0.004)], 36), M.brass, true);
  put(new THREE.LatheGeometry([V(R * 0.6, 0), V(R * 0.6, R * 0.13), V(R * 0.66, R * 0.19), V(R * 0.76, R * 0.19), V(R * 0.8, R * 0.13), V(R * 0.8, 0)], 36), M.piping);
  put(new THREE.LatheGeometry([V(0, R * 0.07), V(R * 0.6, R * 0.07)], 36), M.leather);
  // Blitz: scharfkantig, mit Fase, selbstleuchtend
  const s = new THREE.Shape();
  const k = R * 0.5;
  s.moveTo(0.42 * k, 1.0 * k);
  s.lineTo(-0.5 * k, -0.08 * k);
  s.lineTo(0.02 * k, -0.08 * k);
  s.lineTo(-0.42 * k, -1.0 * k);
  s.lineTo(0.5 * k, 0.16 * k);
  s.lineTo(-0.02 * k, 0.16 * k);
  s.closePath();
  const bolt = new THREE.ExtrudeGeometry(s, { depth: R * 0.1, bevelEnabled: true, bevelThickness: R * 0.05, bevelSize: R * 0.04, bevelSegments: 1 });
  bolt.deleteAttribute('uv');
  // Shape liegt in XY mit Tiefe +z -> auf die Scheibe legen (y = Höhe); Kopf des Blitzes zeigt im Wappen nach oben
  bolt.rotateX(-Math.PI / 2);
  bolt.rotateY(Math.PI);
  bolt.translate(0, R * 0.09, 0);
  // um die Flächen-Normale so drehen, dass „oben" im Wappen zur Welt-Hochachse zeigt
  const up = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  const want = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const ang = Math.atan2(new THREE.Vector3().crossVectors(up, want).dot(n), up.dot(want));
  bolt.rotateY(ang);
  put(bolt, M.bolt);
}

export function buildBody(sk: Skeleton, M: BaliMats): number {
  const P = new Parts(M.outline, OW);
  let tris = 0;
  const g = new THREE.Vector3();

  // ================= Becken: Hose, Gürtel mit Messingschnalle =================
  {
    const f = pelvisSdf();
    P.add(sculpt(f, [-0.115, -0.09, -0.095, 0.115, 0.1, 0.1], 0.01), M.suit, true);
    // Gürtel: Sattelleder, rundum durchgezogen; Kanten mit Ziernaht-Rille
    const belt = shell(f, 0.0055, slab(0.036, 0.066), 0.003);
    P.add(sculpt(belt, [-0.11, 0.028, -0.09, 0.11, 0.074, 0.09], 0.006, { cull: grow(f, 0.001) }), M.leather, true);
    for (const y of [0.0405, 0.0615]) P.add(ringPipe(f, y, 0.09, 0.0011, 0.0058), M.brass); // Ziernähte
    for (const a of [-2.3, -0.85, 0.85, 2.3]) {
      // Gürtelschlaufen
      const p = snap(f, V3(Math.sin(a) * 0.09, 0.051, Math.cos(a) * 0.08), 0.006);
      gradient(f, p.x, p.y, p.z, g);
      const loop = sculpt(rbox(0, 0, 0, 0.005, 0.019, 0.0025, 0.002), [-0.008, -0.022, -0.005, 0.008, 0.022, 0.005], 0.003);
      loop.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), g));
      P.add(loop.translate(p.x, p.y, p.z), M.leather);
    }
    // Schnalle: Messingrahmen mit Dorn
    const bz = snap(f, V3(0, 0.051, -0.09), 0.006).z;
    const frame = carve(rbox(0, 0.051, bz, 0.023, 0.0185, 0.0045, 0.004), rbox(0, 0.051, bz, 0.0145, 0.0105, 0.02, 0.003), 0.002);
    P.add(sculpt(frame, [-0.028, 0.028, bz - 0.008, 0.028, 0.074, bz + 0.008], 0.0026), M.brass, true);
    P.add(tube([V3(-0.016, 0.051, bz - 0.003), V3(0.006, 0.051, bz - 0.005), V3(0.02, 0.051, bz - 0.004)], () => 0.0026, { radial: 4 }), M.brass);
    // Seitenstreifen (grün) über die Hüfte
    for (const sx of [-1, 1]) P.add(pipe(f, [V3(sx * 0.097, 0.03, -0.012), V3(sx * 0.1, -0.02, -0.012), V3(sx * 0.094, -0.06, -0.012)], 10), M.piping);
    tris += P.build(sk.hips);
  }

  // ================= Brustkorb =================
  {
    const f = torsoSdf();
    P.add(sculpt(f, [-0.19, -0.07, -0.11, 0.19, 0.3, 0.11], 0.01), M.suit, true);
    // Hals: Fell-Übergang zwischen Kragen und Kopf
    const cNeck = new THREE.Color(COL.face);
    const cNeck2 = new THREE.Color(COL.faceLight);
    P.add(
      sculpt(cap(0, 0.262, 0.004, 0, 0.345, -0.004, 0.039, 0.042), [-0.05, 0.255, -0.05, 0.05, 0.39, 0.055], 0.006, {
        color: (_x, _y, z, _n, out) => void out.copy(cNeck).lerp(cNeck2, ss(0.0, -0.04, z) * 0.6),
      }),
      M.fur,
    );
    // Stehkragen: scharf, vorn mit V-Schlitz für den Reißverschluss
    const collarOut = cap(0, 0.25, 0.004, 0, 0.305, 0.001, 0.0505, 0.0475);
    const collar = carve(
      carve(
        (x, y, z) => smax(collarOut(x, y, z), y - 0.302 - (z > 0 ? 0.006 * Math.min(1, z / 0.04) : 0), 0.002),
        cap(0, 0.2, 0.004, 0, 0.36, 0.001, 0.0445, 0.0415),
        0.002,
      ),
      (x, y, z) => smax(Math.abs(x) - 0.005 - (y - 0.262) * 0.5, -z - 0.0, 0.002), // V-Schlitz vorn
      0.002,
    );
    P.add(sculpt(collar, [-0.06, 0.262, -0.055, 0.06, 0.315, 0.06], 0.0026, { cull: grow(f, 0.0015) }), M.suit, true);
    {
      // grüne Kante am Kragen (vorn offen)
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 30; i++) {
        const a = 0.34 + (i / 30) * (Math.PI * 2 - 0.68); // 0 = vorn (-z)
        const r = 0.0462;
        const z = 0.001 - Math.cos(a) * r;
        pts.push(V3(Math.sin(a) * r, 0.3025 + (z > 0 ? 0.006 * Math.min(1, z / 0.04) : 0), z));
      }
      P.add(tube(pts, () => 0.0028, { radial: 4 }), M.piping);
    }
    // Reißverschluss: feine Metallschiene vom Kragen bis unter das Wappen, kleiner Zipper am Hals
    P.add(pipe(f, [V3(0, 0.268, -0.06), V3(0, 0.232, -0.085), V3(0, 0.2, -0.095)], 10, 0.0026, 0.0008), M.steel);
    P.add(pipe(f, [V3(0, 0.13, -0.095), V3(0, 0.08, -0.08), V3(0, 0.02, -0.07)], 12, 0.0016, 0.0006), M.leather);
    {
      const zp = snap(f, V3(0, 0.256, -0.07), 0.003);
      const pull = sculpt(blend(0.002, rbox(0, 0, 0, 0.0042, 0.0085, 0.002, 0.0018), ell(0, 0.0095, 0, 0.0036, 0.0036, 0.003)), [-0.007, -0.012, -0.005, 0.007, 0.016, 0.005], 0.0013);
      P.add(place(pull, zp.x, zp.y - 0.004, zp.z - 0.001, -0.5, 0, 0), M.steel);
    }

    // ---- Maßgeschneiderte V-Nähte (Paspeln) ----
    for (const sx of [-1, 1]) {
      // Brust: von der Schulter über den Brustmuskel hinab zur Taille (Wiener Naht) -> betont die V-Form
      P.add(pipe(f, [V3(sx * 0.1, 0.262, -0.02), V3(sx * 0.078, 0.2, -0.075), V3(sx * 0.052, 0.125, -0.085), V3(sx * 0.04, 0.06, -0.075), V3(sx * 0.036, 0.0, -0.07)], 30), M.piping);
      // Raglan: vom Kragen zur Achsel
      P.add(pipe(f, [V3(sx * 0.03, 0.27, -0.04), V3(sx * 0.024, 0.235, -0.07), V3(sx * 0.03, 0.208, -0.085)], 10, PIPE * 0.85), M.piping); // Blende neben dem Reißverschluss
      // Seitenstreifen unter dem Arm
      P.add(pipe(f, [V3(sx * 0.113, 0.13, 0.0), V3(sx * 0.096, 0.07, -0.004), V3(sx * 0.085, 0.0, -0.008)], 14), M.piping);
      // Rücken: V von den Schulterblättern zur Lendenmitte
      P.add(pipe(f, [V3(sx * 0.07, 0.262, 0.04), V3(sx * 0.088, 0.2, 0.08), V3(sx * 0.066, 0.12, 0.085), V3(sx * 0.03, 0.04, 0.07), V3(sx * 0.014, -0.01, 0.066)], 30), M.piping);
      P.add(pipe(f, [V3(sx * 0.048, 0.262, 0.045), V3(sx * 0.085, 0.238, 0.062), V3(sx * 0.12, 0.175, 0.055)], 14, PIPE * 0.85), M.piping);
    }
    // Rückennaht (dezent, Ton in Ton)
    P.add(pipe(f, [V3(0, 0.255, 0.06), V3(0, 0.16, 0.088), V3(0, 0.05, 0.07)], 14, 0.0015, 0.0005), M.leather);

    // ---- Brust-Wappen ----
    const ep = snap(f, V3(0, 0.168, -0.11), 0.002);
    gradient(f, ep.x, ep.y, ep.z, g);
    emblem(P, M, ep, g.clone(), 0.034);
    tris += P.build(sk.chest);
  }

  // ================= Arme =================
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    // ---- Schulterpolster (eigene Gruppe: folgt dem Arm nur teilweise) ----
    {
      const dome = ell(sx * 0.006, 0.004, 0, 0.062, 0.05, 0.064);
      const region: Sdf = (x, y, z) => smax(-(y + 0.022 + x * sx * 0.25), Math.abs(z) - 0.07, 0.004);
      const pad: Sdf = (x, y, z) => smax(dome(x, y, z), region(x, y, z), 0.004);
      P.add(sculpt(pad, [-0.07, -0.04, -0.07, 0.07, 0.06, 0.07], 0.0065), M.leather, true);
      // abgesetzter Rand + Ziernaht
      const rim: THREE.Vector3[] = [];
      for (let k = 0; k <= 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        const p = V3(sx * 0.006 + Math.cos(a) * 0.058, 0, Math.sin(a) * 0.06);
        p.y = -0.022 - (p.x * sx) * 0.25;
        rim.push(snap(dome, p, 0.0005));
      }
      P.add(tube(rim, () => 0.0036, { radial: 4 }), M.leather);
      const st = rim.map((p) => p.clone().add(V3(0, 0.0085, 0))).map((p) => snap(dome, p, 0.0006));
      P.add(tube(st, () => 0.0011, { radial: 4 }), M.brass);
      // Mittelgrat: zweite, kleinere Lage -> plastische Kontur
      const top = ell(sx * 0.004, 0.012, 0, 0.044, 0.044, 0.046);
      const top2: Sdf = (x, y, z) => smax(top(x, y, z), -(y - 0.002 + x * sx * 0.3), 0.004);
      P.add(sculpt(top2, [-0.05, -0.01, -0.05, 0.05, 0.06, 0.05], 0.0065, { cull: dome }), M.leather, true);
      tris += P.build(sk.pauldrons[i]);
    }
    // ---- Oberarm ----
    {
      const f = upperArmSdf();
      P.add(sculpt(f, [-0.065, -0.2, -0.065, 0.065, 0.055, 0.065], 0.01), M.suit, true);
      P.add(pipe(f, [V3(sx * 0.05, -0.02, 0), V3(sx * 0.044, -0.08, 0), V3(sx * 0.036, -0.15, 0)], 12), M.piping); // Ärmelstreifen außen
      // Lederriemen am Bizeps
      P.add(sculpt(shell(f, 0.0055, slab(-0.118, -0.094), 0.002), [-0.055, -0.125, -0.055, 0.055, -0.087, 0.055], 0.006, { cull: grow(f, 0.001) }), M.leather, true);
      tris += P.build(sk.arms[i]);
    }
    // ---- Unterarm: Leder-Stulpe, grünes Rippbündchen, Faust ----
    {
      const f = forearmSdf();
      P.add(sculpt(f, [-0.055, -0.15, -0.055, 0.055, 0.045, 0.055], 0.01), M.suit, true);
      const bracer = shell(f, 0.0055, (x, y, z) => smax(slab(-0.108, -0.03)(x, y, z), -(z - 0.012 - 0.6 * Math.abs(y + 0.07)) - 0.03, 0.003), 0.003);
      P.add(sculpt(bracer, [-0.055, -0.115, -0.055, 0.055, -0.022, 0.055], 0.006, { cull: grow(f, 0.001) }), M.leather, true);
      P.add(ringPipe(f, -0.034, 0.04, 0.0011, 0.0065), M.brass);
      P.add(ringPipe(f, -0.104, 0.034, 0.0011, 0.0065), M.brass);
      P.add(pipe(f, [V3(sx * 0.042, -0.03, 0), V3(sx * 0.038, -0.07, 0), V3(sx * 0.032, -0.108, 0)], 8, PIPE, 0.005), M.piping);
      // Ellenbogen: Lederbesatz hinten
      P.add(sculpt(shell(f, 0.0055, ell(0, -0.002, 0.03, 0.03, 0.034, 0.03), 0.004), [-0.04, -0.04, 0.0, 0.04, 0.04, 0.05], 0.006, { cull: grow(f, 0.001) }), M.leather, true);
      // Bündchen: gerippt (Rippen laufen längs)
      const cuff = new THREE.CylinderGeometry(0.0335, 0.0315, 0.026, 40, 2, true);
      {
        const p = cuff.getAttribute('position');
        for (let k = 0; k < p.count; k++) {
          const a = Math.atan2(p.getZ(k), p.getX(k));
          const s = 1 + 0.035 * Math.cos(a * 20);
          p.setX(k, p.getX(k) * s);
          p.setZ(k, p.getZ(k) * s);
        }
        cuff.computeVertexNormals();
      }
      P.add(cuff.translate(0, -DIM.FOREARM + 0.004, 0), M.piping, true);
      // Faust: entschlossen geballt (Knöchel unten vorn, Daumen quer davor)
      const fy = -DIM.FOREARM - 0.05;
      const fist = carve(
        blend(
          0.012,
          rbox(0, fy, -0.004, 0.036, 0.034, 0.038, 0.022),
          ell(0, fy - 0.022, -0.022, 0.034, 0.022, 0.024),
          cap(-sx * 0.035, fy + 0.006, -0.014, -sx * 0.008, fy - 0.016, -0.042, 0.014, 0.012), // Daumen
          cap(0, -DIM.FOREARM + 0.01, 0, 0, fy + 0.01, 0, 0.026, 0.028), // Handgelenk
        ),
        (x, y, z) => {
          // Rillen zwischen den Fingern
          const gx = Math.abs(((x + 0.051) % 0.017) - 0.0085) - 0.0013;
          return smax(gx, smax(y - (fy - 0.014), z + 0.014, 0.004), 0.002);
        },
        0.003,
      );
      const cF = new THREE.Color(COL.face);
      const cL = new THREE.Color(COL.faceLight);
      P.add(sculpt(fist, [-0.055, fy - 0.05, -0.06, 0.055, -DIM.FOREARM + 0.02, 0.045], 0.0055, { color: (_x, y, z, _n, out) => void out.copy(cF).lerp(cL, ss(fy, fy - 0.03, y) * ss(0.0, -0.03, z) * 0.6) }), M.fur);
      tris += P.build(sk.elbows[i]);
    }
  }

  // ================= Beine =================
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    // ---- Oberschenkel: seitliches Leder-Panel, grüne Naht ----
    {
      const f = thighSdf();
      P.add(sculpt(f, [-0.085, -0.29, -0.085, 0.085, 0.08, 0.085], 0.011), M.suit, true);
      const region: Sdf = (x, y, z) => {
        const side = 0.022 - x * sx; // nur die Außenseite
        const taper = 0.034 - 0.012 * ss(-0.06, -0.2, y);
        return smax(smax(side, Math.abs(z + 0.004) - taper, 0.006), Math.max(-0.205 - y, y + 0.045), 0.012);
      };
      P.add(sculpt(shell(f, 0.0055, region, 0.003), [-0.085, -0.215, -0.05, 0.085, -0.035, 0.05], 0.0065, { cull: grow(f, 0.001) }), M.leather, true);
      // Ziernaht um das Panel
      const loop: THREE.Vector3[] = [];
      for (let k = 0; k <= 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        const yy = -0.125 + Math.cos(a) * 0.066;
        const tp = 0.026 - 0.011 * ss(-0.06, -0.2, yy);
        loop.push(snap(f, V3(sx * 0.07, yy, -0.004 + Math.sin(a) * tp), 0.0046));
      }
      P.add(tube(loop, () => 0.001, { radial: 4 }), M.brass);
      // Paspeln: vorn über den Oberschenkel zum Knie, hinten an der Beinnaht
      P.add(pipe(f, [V3(sx * 0.02, -0.01, -0.07), V3(sx * 0.03, -0.09, -0.07), V3(sx * 0.018, -0.16, -0.06), V3(0, -0.215, -0.05)], 20), M.piping);
      P.add(pipe(f, [V3(-sx * 0.03, -0.03, -0.06), V3(-sx * 0.034, -0.11, -0.055), V3(-sx * 0.022, -0.2, -0.045)], 16, PIPE * 0.8), M.piping);
      P.add(pipe(f, [V3(sx * 0.025, -0.02, 0.07), V3(sx * 0.02, -0.11, 0.07), V3(sx * 0.008, -0.21, 0.05)], 16, PIPE * 0.8), M.piping);
      tris += P.build(sk.legs[i]);
    }
    // ---- Unterschenkel: Knieschützer, Schienbein-Protektor ----
    {
      const f = shinSdf();
      P.add(sculpt(f, [-0.06, -0.22, -0.06, 0.06, 0.06, 0.075], 0.01), M.suit, true);
      // Knieschützer: anatomisch gewölbte Schale mit Mittelgrat
      const knee = blend(0.01, ell(0, 0.004, -0.04, 0.041, 0.05, 0.03), ell(0, 0.002, -0.056, 0.022, 0.036, 0.02));
      P.add(sculpt((x, y, z) => smax(knee(x, y, z), z + 0.018, 0.006), [-0.05, -0.055, -0.085, 0.05, 0.062, -0.008], 0.0065), M.leather, true);
      {
        const rimK: THREE.Vector3[] = [];
        for (let k = 0; k <= 26; k++) {
          const a = (k / 26) * Math.PI * 2;
          rimK.push(snap(knee, V3(Math.cos(a) * 0.03, 0.004 + Math.sin(a) * 0.038, -0.08), 0.0006));
        }
        P.add(tube(rimK, () => 0.0011, { radial: 4 }), M.brass);
      }
      // Schienbein-Protektor: schlanke, aerodynamische Schale vorn
      const guard = shell(
        f,
        0.0065,
        (x, y, z) => {
          const w = 0.03 - 0.012 * ss(-0.07, -0.19, y);
          return smax(smax(Math.abs(x) - w, z + 0.004, 0.008), Math.max(-0.19 - y, y + 0.058), 0.014);
        },
        0.004,
      );
      P.add(sculpt(guard, [-0.045, -0.2, -0.07, 0.045, -0.045, 0.005], 0.0065, { cull: grow(f, 0.001) }), M.leather, true);
      P.add(pipe(f, [V3(0, -0.07, -0.06), V3(0, -0.13, -0.05), V3(0, -0.182, -0.04)], 10, 0.002, 0.0072), M.piping); // grüner Mittelgrat
      // Riemen hinter dem Protektor + Seitenstreifen an der Wade
      P.add(sculpt(shell(f, 0.005, slab(-0.092, -0.074), 0.002), [-0.06, -0.098, -0.06, 0.06, -0.068, 0.075], 0.006, { cull: grow(f, 0.001) }), M.leather, true);
      P.add(pipe(f, [V3(sx * 0.046, -0.02, 0.012), V3(sx * 0.046, -0.1, 0.02), V3(sx * 0.032, -0.2, 0.006)], 16), M.piping);
      // Hosensaum: grünes Band
      P.add(ringPipe(f, -0.2, 0.034, 0.0042, 0.0012), M.piping);
      tris += P.build(sk.knees[i]);
    }
  }
  return tris;
}
