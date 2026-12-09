// Bali – Haare, Locken & Fell: Pudel-Lockenkrone aus vielen überlappenden Spiral-Locken auf dunklem Grund,
// lange Hängeohren aus gestaffelten Korkenzieher-Strähnen, Wangen-Büschel, Halskrause, Fellkränze an Hand- und
// Fußgelenken und ein buschiger, spitz zulaufender Lockenschwanz.
import * as THREE from 'three';
import { COL, type BaliMats } from './materials';
import { Parts, place } from './parts';
import { EAR_SEG, TAIL_SEG, DIM, type Skeleton } from './skeleton';
import { headSdf } from './head';
import { V3, blend, ell, getDetail, gradient, mirror, sculpt, snap, tube, type Sdf } from './sculpt';

const TAU = Math.PI * 2;
let seed = 4711;
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const rr = (a: number, b: number): number => a + (b - a) * rnd();

const cBase = new THREE.Color(COL.hair);
const cLight = new THREE.Color(COL.hairLight);
const cDeep = new THREE.Color(COL.hairDeep);
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/**
 * Eine Locke: dicker Strang, der sich als Spirale um `axis` windet (Mitte `c`). `out` = Richtung nach außen
 * (dort fällt Licht hin: Außenseiten kupfern, Innenseiten und Zwischenräume kastanienbraun).
 * @param rh Radius der Spirale, @param rt Strangdicke, @param turns Windungen, @param len Länge entlang der Achse
 * @param tip 0..1: wie stark die Locke zum Ende hin ausläuft (spitze Strähne)
 */
function curl(c: THREE.Vector3, axis: THREE.Vector3, out: THREE.Vector3, rh: number, rt: number, turns: number, len: number, tone: number, tip = 0, base?: THREE.Color): THREE.BufferGeometry {
  const ax = _a.copy(axis).normalize().clone();
  const u = _b.copy(out).addScaledVector(ax, -out.dot(ax)).normalize().clone();
  const w = new THREE.Vector3().crossVectors(ax, u);
  const n = Math.max(6, Math.round((turns * 9 + 3) / getDetail()));
  const pts: THREE.Vector3[] = [];
  const ph = rnd() * TAU;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const a = ph + s * turns * TAU;
    const r = rh * (1 - tip * 0.75 * s);
    pts.push(
      c
        .clone()
        .addScaledVector(ax, (s - 0.5) * len)
        .addScaledVector(u, Math.cos(a) * r)
        .addScaledVector(w, Math.sin(a) * r),
    );
  }
  const col = base ?? cBase;
  return tube(pts, (s) => rt * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, s * (1 - tip * 0.4) + 0.0001))), 0.45) * (1 - tip * 0.55 * s) + 0.0004, {
    radial: getDetail() > 1 ? 5 : 8,
    vScale: 9,
    color: (_s, nn, o) => {
      const d = nn.dot(out); // -1 innen .. +1 außen
      o.copy(col).multiplyScalar(tone);
      if (d < 0) o.lerp(cDeep, Math.min(1, -d * 0.7));
      else o.lerp(cLight, d * d * 0.62 * Math.max(0.3, 0.6 + 0.6 * nn.y));
    },
  });
}

/** Hülle der Lockenkrone im Kopf-Raum (voluminöse Tolle oben, voller Hinterkopf, Ansatz über den Ohren). */
export function crownSdf(): Sdf {
  return blend(
    0.03,
    ell(0, 0.112, 0.0, 0.158, 0.108, 0.13), // Tolle: hoch und nach vorn über die Stirn
    ell(0, 0.035, 0.06, 0.13, 0.12, 0.1), // Hinterkopf
    mirror(ell(0.105, 0.085, 0.01, 0.058, 0.052, 0.07)), // seitliches Volumen über den Ohren
  );
}

export function buildHair(sk: Skeleton, M: BaliMats): number {
  const P = new Parts(M.outline, 0.0015);
  let tris = 0;
  const q = getDetail();
  const thin = (n: number): number => Math.max(2, Math.round(n / (q > 1 ? 1.5 : 1))); // Fernansicht: weniger Strähnen
  seed = 4711;

  // ================= Lockenkrone =================
  {
    const HX = sk.crown.position.x;
    const HY = sk.crown.position.y;
    const HZ = sk.crown.position.z; // Krone hängt an einer eigenen Gruppe (federt): Kopf-Raum -> Kronen-Raum
    const f0 = crownSdf();
    const f: Sdf = (x, y, z) => f0(x + HX, y + HY, z + HZ);
    const hf = headSdf();
    // dunkler Grund: füllt die Zwischenräume der Locken (Tiefe)
    const baseF: Sdf = (x, y, z) => f(x, y, z) + 0.014;
    P.add(sculpt(baseF, [-0.2, -0.15, -0.18, 0.2, 0.24, 0.2], 0.012, { cull: (x, y, z) => hf(x + HX, y + HY, z + HZ), cullEps: 0.004 }), M.hairBase);
    const N = thin(130);
    const EXTRA = thin(30); // zusätzliche Locken für die Tolle (vorn oben am dichtesten)
    const g = new THREE.Vector3();
    for (let i = 0; i < N + EXTRA; i++) {
      // gleichmäßig über die Kugel, dann auf die Hülle gezogen
      const yy = i < N ? 1 - (2 * (i + 0.5)) / N : rr(0.25, 1);
      const rad = Math.sqrt(1 - yy * yy);
      const th = i < N ? i * 2.399963 + rnd() * 0.5 : -Math.PI / 2 + rr(-1.3, 1.3);
      const dir = V3(Math.cos(th) * rad, yy, Math.sin(th) * rad);
      const p = snap(f, dir.clone().multiplyScalar(0.12).add(V3(0, 0.04, 0.015)));
      // Kopf-Raum
      const hx = p.x + HX;
      const hy = p.y + HY;
      const hz = p.z + HZ;
      // Gesicht frei: Haaransatz liegt über den Brauen und läuft seitlich vor den Ohren herab
      if (hz < -0.02 && hy < 0.058 - 0.02 * Math.min(1, Math.abs(hx) / 0.08)) continue;
      if (hy < -0.062) continue; // Nacken
      if (Math.abs(hx) > 0.08 && hy < 0.05 && hz < 0.06) continue; // Platz für die Ohren
      if (hf(hx, hy, hz) < 0.004) continue; // steckt im Kopf
      gradient(f, p.x, p.y, p.z, g);
      const nrm = g.clone();
      // Achse der Locke: liegt auf der Kopfhaut, zufällig gedreht
      const t1 = new THREE.Vector3().crossVectors(nrm, Math.abs(nrm.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)).normalize();
      const t2 = new THREE.Vector3().crossVectors(nrm, t1);
      const a = rnd() * TAU;
      const axis = t1.multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).addScaledVector(nrm, rr(-0.25, 0.35));
      const big = 0.85 + 0.45 * Math.max(0, nrm.y) + rr(-0.12, 0.2); // oben größere Locken (Tolle)
      const rh = 0.02 * big;
      const rt = 0.0195 * big;
      p.addScaledVector(nrm, rh * 0.15);
      P.add(curl(p, axis, nrm, rh, rt, rr(1.0, 1.35), rr(0.03, 0.042) * big, rr(0.92, 1.08)), M.hair);
    }
    // Stirnlocken: eine Reihe kräftiger Locken fällt über den Haaransatz (kein dunkler Rand unter der Tolle)
    for (let k = 0; k < 9; k++) {
      const u = (k - 4) / 4; // -1..1
      const hp = snap(hf, V3(u * 0.085, 0.078 - 0.014 * u * u, -0.08 + 0.045 * u * u), 0.016);
      const out = V3(u * 0.5, 0.25, -1).normalize();
      const c = V3(hp.x - HX, hp.y - HY, hp.z - HZ);
      P.add(curl(c, V3(1, rr(-0.3, 0.3), u * 0.8), out, 0.019, 0.0155, rr(1.3, 1.6), 0.036, rr(0.95, 1.08)), M.hair);
      if (k % 2 === 0) P.add(curl(c.clone().add(V3(0.01, 0.024, 0.012)), V3(rr(-0.4, 0.4), 1, 0.2), out, 0.019, 0.0155, 1.5, 0.034, 1.0), M.hair);
    }
    // Ansatz der Tolle: zwei dichte Reihen schließen die Lücke zwischen Stirnlocken und Krone
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 11; k++) {
        const u = (k - 5) / 5 + (row ? 0.1 : 0);
        const c = snap(f, V3(u * 0.115, 0.074 + row * 0.034 - HY - 0.02 * u * u, -0.14 + 0.06 * u * u - HZ), 0.002);
        const out = V3(u * 0.6, 0.1 + row * 0.3, -1).normalize();
        P.add(curl(c, V3(rr(0.5, 1), rr(-0.5, 0.5), u * 0.6), out, 0.02, 0.019, rr(1.0, 1.3), 0.036, rr(0.95, 1.08)), M.hair);
      }
    }
    tris += P.build(sk.crown);
  }

  // ================= Hängeohren: je 3 Glieder, gestaffelte Korkenzieher-Locken =================
  for (let e = 0; e < 2; e++) {
    const sx = e === 0 ? -1 : 1;
    const W = [0.05, 0.068, 0.062]; // Breite (z) je Glied: unteres Drittel am breitesten
    const T = [0.03, 0.044, 0.04]; // Dicke (x)
    const CNT = [thin(7), thin(9), thin(9)];
    for (let s = 0; s < 3; s++) {
      const seg = sk.ears[e * 3 + s];
      const earBase = new THREE.Color(COL.hair).multiplyScalar(0.92);
      // dunkler Kern
      const core = new THREE.SphereGeometry(1, 10, 8);
      P.add(place(core, sx * 0.012, -EAR_SEG * 0.5, 0, 0, 0, 0, T[s] * 1.0, EAR_SEG * 0.7, W[s] * 1.0), M.hairBase);
      for (let k = 0; k < CNT[s]; k++) {
        const a = (k / CNT[s]) * TAU + s * 0.7 + rnd() * 0.3;
        const ox = Math.cos(a) * T[s];
        const oz = Math.sin(a) * W[s];
        const out = V3(Math.cos(a) * 1.4, 0.15, Math.sin(a)).normalize();
        const last = s === 2;
        const len = EAR_SEG * rr(1.05, 1.3);
        const c = V3(sx * 0.012 + ox, -EAR_SEG * 0.5 - (last ? 0.008 : 0) + rr(-0.008, 0.008), oz);
        P.add(curl(c, V3(rr(-0.12, 0.12), -1, rr(-0.12, 0.12)), out, rr(0.017, 0.02), rr(0.0175, 0.0195), rr(1.3, 1.6), len, rr(0.9, 1.06), last ? 0.2 : 0.05, earBase), M.hair);
      }
      tris += P.build(seg);
    }
  }

  // ================= Wangen-Büschel: struppig, rahmen das Gesicht maskulin ein =================
  {
    const hf = headSdf();
    const cF = new THREE.Color(COL.face);
    const cL = new THREE.Color(COL.faceLight);
    const spike = (from: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, bend: THREE.Vector3): THREE.BufferGeometry => {
      const pts: THREE.Vector3[] = [];
      const n = Math.max(4, Math.round(7 / q));
      for (let i = 0; i <= n; i++) {
        const s = i / n;
        pts.push(from.clone().addScaledVector(dir, s * len).addScaledVector(bend, s * s * len));
      }
      return tube(pts, (s) => r * Math.pow(1 - s, 0.7) * Math.min(1, 0.55 + s * 3) + 0.0003, {
        radial: 5,
        flat: 0.7,
        color: (s, nn, o) => void o.copy(cF).lerp(cL, 0.25 + 0.6 * s).multiplyScalar(0.9 + 0.12 * nn.y),
      });
    };
    for (const sx of [-1, 1]) {
      const rows: [number, number, number, number, number][] = [
        // y, z, Länge, Abwärts-Anteil, Rückwärts-Anteil
        [-0.012, -0.03, 0.04, -0.25, 0.5],
        [-0.03, -0.035, 0.05, -0.5, 0.4],
        [-0.048, -0.034, 0.052, -0.8, 0.3],
        [-0.064, -0.028, 0.046, -1.1, 0.2],
        [-0.04, -0.012, 0.05, -0.6, 0.7],
        [-0.02, -0.008, 0.042, -0.3, 0.8],
        [-0.062, -0.006, 0.044, -1.0, 0.5],
      ];
      for (const [y, z, len, dn, bk] of rows) {
        const p = snap(hf, V3(sx * 0.075, y, z), -0.004);
        const dir = V3(sx * 1, dn, bk).normalize();
        P.add(spike(p, dir, len * rr(0.9, 1.15), rr(0.0085, 0.0105), V3(0, -0.35, 0.25)), M.fur);
      }
    }
    // Kinnbart: kurze Strähnen unter dem Kiefer
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.014;
      const p = snap(hf, V3(x, -0.1, -0.04 - 0.012 * (2 - Math.abs(k - 2))), -0.004);
      P.add(spike(p, V3(x * 6, -1, -0.1).normalize(), rr(0.016, 0.022), 0.0075, V3(0, 0.1, -0.2)), M.fur);
    }
    tris += P.build(sk.head);
  }

  // ================= Halskrause: Fell quillt über den Stehkragen =================
  {
    const n = thin(11);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + 0.3;
      if (Math.abs(a - Math.PI * 1.5) < 0.45) continue; // vorn bleibt der Reißverschluss frei
      const out = V3(Math.cos(a), 0.3, Math.sin(a)).normalize();
      const c = V3(Math.cos(a) * 0.04, 0.318, 0.002 + Math.sin(a) * 0.04);
      P.add(curl(c, V3(-Math.sin(a), rr(-0.2, 0.2), Math.cos(a)), out, 0.008, 0.0066, 1.2, 0.022, rr(0.92, 1.06), 0, new THREE.Color(COL.face)), M.hair);
    }
    tris += P.build(sk.chest);
  }

  // ================= Fellkränze: Handgelenke und Knöchel (klar gegen den Anzug abgesetzt) =================
  const wreath = (parent: THREE.Object3D, y: number, r: number, count: number, size: number, z0 = 0): void => {
    const base = new THREE.Color(COL.hair).lerp(new THREE.Color(COL.face), 0.5);
    const n = thin(count);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + rnd() * 0.3;
      const out = V3(Math.cos(a), 0.1, Math.sin(a)).normalize();
      const c = V3(Math.cos(a) * r, y + rr(-0.004, 0.004), z0 + Math.sin(a) * r);
      P.add(curl(c, V3(-Math.sin(a) + rr(-0.4, 0.4), rr(-0.7, 0.7), Math.cos(a)), out, 0.0085 * size, 0.0068 * size, rr(1.1, 1.5), 0.022 * size, rr(0.9, 1.08), 0, base), M.hair);
    }
    tris += P.build(parent);
  };
  for (let i = 0; i < 2; i++) {
    wreath(sk.elbows[i], -DIM.FOREARM - 0.014, 0.032, 10, 1.3);
    wreath(sk.ankles[i], 0.03, 0.04, 12, 1.9, 0.004);
  }

  // ================= Schwanz: buschig gelockt, läuft spitz zu =================
  {
    const R = [0.04, 0.05, 0.038];
    const CNT = [thin(8), thin(8), thin(6)];
    for (let s = 0; s < 3; s++) {
      const core = new THREE.SphereGeometry(1, 10, 8);
      P.add(place(core, 0, TAIL_SEG * 0.5, 0, 0, 0, 0, R[s] * 0.75, TAIL_SEG * 0.62, R[s] * 0.75), M.hairBase);
      for (let k = 0; k < CNT[s]; k++) {
        const a = (k / CNT[s]) * TAU + s * 0.9 + rnd() * 0.4;
        const out = V3(Math.cos(a), 0.2, Math.sin(a)).normalize();
        const last = s === 2;
        const c = V3(Math.cos(a) * R[s] * 0.8, TAIL_SEG * (last ? 0.55 : 0.5) + rr(-0.008, 0.008), Math.sin(a) * R[s] * 0.8);
        P.add(curl(c, V3(rr(-0.25, 0.25), 1, rr(-0.25, 0.25)), out, 0.016, 0.0125, rr(1.3, 1.7), TAIL_SEG * rr(1.0, 1.25), rr(0.9, 1.08), last ? 0.4 : 0.1), M.hair);
      }
      if (s === 2) P.add(curl(V3(0, TAIL_SEG * 0.95, 0), V3(0, 1, 0), V3(0, 0.3, 1).normalize(), 0.006, 0.0075, 1.2, 0.05, 1.06, 0.9), M.hair); // Spitze
      tris += P.build(sk.tail[s]);
    }
  }
  return tris;
}
