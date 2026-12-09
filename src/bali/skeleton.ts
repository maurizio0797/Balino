// Bali – Skelett: Maße und Knochen-Gruppen. Blick nach -z, Sohlen bei y = 0, Figur rund 1,2 m (ca. 3,8 Kopfhöhen).
import * as THREE from 'three';

export const DIM = {
  THIGH: 0.235, // Hüfte -> Knie
  SHIN: 0.235, // Knie -> Knöchel
  ANKLE: 0.076, // Knöchel über der Sohle
  HIP_X: 0.058,
  STAND: 0.54, // Hüfthöhe im Stand (Knie minimal gebeugt)
  CHEST_Y: 0.06, // Taille über der Hüfte
  SHOULDER_X: 0.156,
  SHOULDER_Y: 0.226,
  UPPER_ARM: 0.16,
  FOREARM: 0.145,
  HEAD_Y: 0.418, // Schädelmitte über der Taille
  HEAD_Z: -0.01,
  PIVOT_Y: 0.6, // Körpermitte (Drehpunkt der Rolle)
} as const;

export interface Skeleton {
  root: THREE.Group;
  fig: THREE.Group;
  pivot: THREE.Group;
  body: THREE.Group;
  hips: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  crown: THREE.Group; // Lockenkrone (federt nach)
  arms: THREE.Group[];
  pauldrons: THREE.Group[];
  elbows: THREE.Group[];
  legs: THREE.Group[];
  knees: THREE.Group[];
  ankles: THREE.Group[];
  ears: THREE.Group[]; // je Ohr 3 Glieder: [L0, L1, L2, R0, R1, R2]
  tail: THREE.Group[]; // 3 Glieder
}

function group(parent: THREE.Object3D, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export const EAR_SEG = 0.066; // Länge eines Ohr-Glieds
export const TAIL_SEG = 0.07;

export function buildSkeleton(): Skeleton {
  const root = new THREE.Group();
  root.name = 'bali';
  const fig = group(root, 0, 0, 0);
  const pivot = group(fig, 0, DIM.PIVOT_Y, 0);
  const body = group(pivot, 0, -DIM.PIVOT_Y, 0);
  const hips = group(body, 0, DIM.STAND, 0);
  const chest = group(hips, 0, DIM.CHEST_Y, 0);
  const head = group(chest, 0, DIM.HEAD_Y, DIM.HEAD_Z);
  head.scale.setScalar(1.2); // großer Kopf wie im Referenzbild (rund 1:4)
  const crown = group(head, 0, 0.05, 0.02);
  const arms: THREE.Group[] = [];
  const pauldrons: THREE.Group[] = [];
  const elbows: THREE.Group[] = [];
  const legs: THREE.Group[] = [];
  const knees: THREE.Group[] = [];
  const ankles: THREE.Group[] = [];
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = group(chest, sx * DIM.SHOULDER_X, DIM.SHOULDER_Y, 0);
    arm.rotation.order = 'XZY'; // erst um die eigene Achse drehen, dann abspreizen, dann schwingen
    arms.push(arm);
    pauldrons.push(group(chest, sx * DIM.SHOULDER_X, DIM.SHOULDER_Y, 0));
    elbows.push(group(arm, 0, -DIM.UPPER_ARM, 0));
    const leg = group(body, sx * DIM.HIP_X, DIM.STAND, 0);
    legs.push(leg);
    const knee = group(leg, 0, -DIM.THIGH, 0);
    knees.push(knee);
    ankles.push(group(knee, 0, -DIM.SHIN, 0));
    let p: THREE.Object3D = head;
    for (let s = 0; s < 3; s++) {
      const seg: THREE.Group = s === 0 ? group(p, sx * 0.108, 0.05, 0.03) : group(p, 0, -EAR_SEG, 0);
      ears.push(seg);
      p = seg;
    }
  }
  const tail: THREE.Group[] = [];
  let tp: THREE.Object3D = hips;
  for (let s = 0; s < 3; s++) {
    const seg: THREE.Group = s === 0 ? group(tp, 0, 0.0, 0.072) : group(tp, 0, TAIL_SEG, 0);
    tail.push(seg);
    tp = seg;
  }
  return { root, fig, pivot, body, hips, chest, head, crown, arms, pauldrons, elbows, legs, knees, ankles, ears, tail };
}
