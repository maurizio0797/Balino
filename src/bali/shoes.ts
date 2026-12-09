// Bali – Laufschuhe: Navy-Mesh, Leder-Kappen an Spitze und Ferse, Schnürung und Seitenstreifen in British Racing Green,
// helle Zwischensohle und profilierte Laufsohle. Knöchel-Raum: Gelenk im Ursprung, Sohle bei y = -ANKLE, Spitze nach -z.
import * as THREE from 'three';
import type { BaliMats } from './materials';
import { Parts } from './parts';
import { DIM, type Skeleton } from './skeleton';
import { V3, blend, cap, curve, ell, grow, sculpt, shell, smax, snap, tube, type Sdf } from './sculpt';

export function buildShoes(sk: Skeleton, M: BaliMats): number {
  const P = new Parts(M.outline, 0.0035);
  let tris = 0;
  const S = -DIM.ANKLE; // Sohlen-Unterkante
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -1 : 1;
    // Schaft: Vorfuß, Ferse, Knöchelkragen; unten plan (sitzt auf der Sohle)
    const soft = blend(
      0.022,
      ell(sx * 0.002, S + 0.036, -0.05, 0.04, 0.03, 0.068),
      ell(0, S + 0.045, 0.024, 0.035, 0.04, 0.04),
      cap(0, S + 0.05, 0.006, 0, 0.012, 0.008, 0.034, 0.033),
      cap(0, S + 0.05, -0.03, 0, S + 0.068, -0.004, 0.026, 0.028), // Rist
    );
    const upper: Sdf = (x, y, z) => smax(smax(soft(x, y, z), S + 0.016 - y, 0.004), y - 0.016, 0.003);
    P.add(sculpt(upper, [-0.05, S + 0.01, -0.13, 0.05, 0.022, 0.07], 0.0065), M.mesh, true);
    // Leder: Zehenkappe, Fersenkappe, Ösenleiste
    P.add(sculpt(shell(upper, 0.004, (_x, y, z) => Math.max(z + 0.082 + (y - S - 0.02) * 0.5, -1), 0.004), [-0.05, S + 0.01, -0.13, 0.05, S + 0.07, -0.06], 0.006, { cull: grow(upper, 0.001) }), M.leather, true);
    P.add(sculpt(shell(upper, 0.004, (_x, y, z) => smax(0.03 - z - (S + 0.07 - y) * 0.25, y - (S + 0.075), 0.006), 0.004), [-0.045, S + 0.01, 0.01, 0.045, S + 0.085, 0.075], 0.006, { cull: grow(upper, 0.001) }), M.leather, true);
    const lace0 = -0.082;
    const lace1 = -0.012;
    const ridge = (t: number, side: number): THREE.Vector3 => {
      const z = lace0 + (lace1 - lace0) * t;
      return snap(upper, V3(side * (0.012 + 0.004 * t), S + 0.08, z), 0.0026);
    };
    for (const side of [-1, 1]) P.add(tube(curve([0, 0.25, 0.5, 0.75, 1].map((t) => ridge(t, side)), 12), () => 0.0036, { radial: 5, flat: 0.6 }), M.leather);
    // Schnürung (grün): gekreuzt, oben eine Schleife
    for (let k = 0; k < 4; k++) {
      const t0 = k / 4 + 0.04;
      const t1 = (k + 1) / 4 - 0.02;
      for (const side of [-1, 1]) {
        const a = ridge(t0, side);
        const b = ridge(t1, -side);
        const mid = a.clone().lerp(b, 0.5);
        mid.y += 0.003;
        P.add(tube(curve([a, mid, b], 6), () => 0.0019, { radial: 4 }), M.piping);
      }
    }
    for (const side of [-1, 1]) {
      const a = ridge(1, 0);
      P.add(tube(curve([a, a.clone().add(V3(side * 0.014, 0.007, -0.004)), a.clone().add(V3(side * 0.02, -0.002, 0.004)), a.clone().add(V3(side * 0.006, 0.001, 0.002))], 10), () => 0.0017, { radial: 4 }), M.piping);
    }
    // Seitenstreifen: sportlicher Schwung von der Sohle zur Ösenleiste (beide Seiten)
    for (const side of [-1, 1]) {
      for (const [dz, w] of [[0, 0.0048], [0.016, 0.0036]] as const) {
        const pts = curve([V3(side * 0.05, S + 0.022, 0.012 + dz), V3(side * 0.05, S + 0.04, -0.012 + dz), V3(side * 0.04, S + 0.062, -0.034 + dz)], 10).map((p) => snap(upper, p, 0.001));
        P.add(tube(pts, (u) => w * (0.6 + 0.4 * Math.sin(Math.PI * u)), { radial: 5, flat: 0.45 }), M.piping);
      }
    }
    // Schaftrand: grüne Paspel
    {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        pts.push(V3(Math.cos(a) * 0.0335, 0.0155, 0.008 + Math.sin(a) * 0.0335));
      }
      P.add(tube(pts, () => 0.003, { radial: 5 }), M.piping);
    }
    // Zwischensohle (hell, federnd): folgt dem Umriss, vorn Zehensprengung
    const outline = blend(0.03, ell(sx * 0.002, 0, -0.05, 0.044, 1, 0.074), ell(0, 0, 0.026, 0.039, 1, 0.045));
    const rocker = (z: number): number => (z < -0.07 ? (z + 0.07) * (z + 0.07) * 3.2 : 0) + (z > 0.04 ? (z - 0.04) * (z - 0.04) * 2 : 0);
    const mid: Sdf = (x, y, z) => smax(outline(x, 0, z), Math.max(S + 0.008 + rocker(z) - y, y - (S + 0.024 + rocker(z) * 0.6 + (z > 0 ? 0.006 * Math.min(1, z / 0.04) : 0))), 0.004);
    P.add(sculpt(mid, [-0.055, S, -0.135, 0.055, S + 0.045, 0.08], 0.006), M.sole, true);
    // Laufsohle: dunkles Gummi mit Querprofil
    const out: Sdf = (x, y, z) => {
      const base = smax(outline(x, 0, z) + 0.001, Math.max(S + rocker(z) - y, y - (S + 0.01 + rocker(z))), 0.002);
      const groove = Math.abs(((z + 0.2) % 0.024) - 0.012) - 0.0042;
      return smax(base, -smax(groove, y - (S + 0.005 + rocker(z)), 0.001), 0.001);
    };
    P.add(sculpt(out, [-0.055, S - 0.002, -0.135, 0.055, S + 0.03, 0.08], 0.0052), M.rubber, true);
    tris += P.build(sk.ankles[i]);
  }
  return tris;
}
