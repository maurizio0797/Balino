// Bali – Zusammenbau: Skelett, Kopf & Gesicht, Haare, Körper & Kostüm, Schuhe, Effekte, Animation.
// Nur Optik: Hitbox, Tempo und Steuerung liegen in player.ts und bleiben unberührt.
import * as THREE from 'three';
import { CFG, type RigState } from '../config';
import { SUITS } from '../economy';
import type { VisualRig } from '../rigs';
import { shared } from '../rigkit';
import type { SuitId } from '../save';
import { createAnimator } from './anim';
import { buildBody } from './body';
import { buildHair } from './hair';
import { buildHead } from './head';
import { COL, baliMaterials } from './materials';
import { buildShoes } from './shoes';
import { Parts } from './parts';
import { setDetail } from './sculpt';
import { buildSkeleton } from './skeleton';
import { createVfx } from './vfx';

// Anzug-Optik je Shop-Anzug: Stoff, Paspel, Leder, Leuchtfarbe der Blitze
const SUIT_LOOK: Record<SuitId, { leather: number; trail: number; bolt: number; glow: number }> = {
  classic: { leather: COL.leather, trail: 0xffc93c, bolt: COL.bolt, glow: 0.3 },
  solar: { leather: 0x4a3a1c, trail: 0xa3e635, bolt: 0xfde047, glow: 0.3 },
  shadow: { leather: 0x1b1f2a, trail: 0x22d3ee, bolt: 0x22e6ff, glow: 0.7 },
  nova: { leather: 0x6b4a2c, trail: 0xffa31a, bolt: 0xffb020, glow: 0.3 },
};

/** Vergröberung der sparsamen Detailstufe (Zellen und Segmente) */
const LITE = 1.9;

export function buildBali(): VisualRig {
  const sk = buildSkeleton();
  const M = baliMaterials();
  const root = sk.root;

  // weicher Kontakt-Schatten (bleibt per Kompensation flach am Boden)
  const sh = shared();
  const shadowMesh = new THREE.Mesh(sh.shadow, sh.shadowMat);
  shadowMesh.renderOrder = -1;
  root.add(shadowMesh);

  // Gesicht einmal (bewegliche Teile); Haare, Körper und Schuhe in zwei Detailstufen:
  // fein für Menü und Shop, sparsam für den Lauf (Kamera weiter weg, viel Bewegung)
  const face = buildHead(sk.head, M);
  for (const [level, q] of [[0, 1], [1, LITE]] as const) {
    Parts.level = level;
    setDetail(q);
    buildHair(sk, M);
    buildBody(sk, M);
    buildShoes(sk, M);
  }
  Parts.level = -1;
  setDetail(1);
  const fx = createVfx(sk, M);
  const anim = createAnimator(sk, face, fx);

  function update(dt: number, state: RigState, speedRatio: number): void {
    if (dt <= 0) return;
    anim.update(dt, state, speedRatio);
    fx.update(dt, state, Math.min(1, Math.max(0, speedRatio)));
    // Kontakt-Schatten: Root-Transform (Höhe, Banking, Squash) kompensieren
    const rz = root.rotation.z;
    const h = root.position.y - ((root.userData.groundY as number | undefined) ?? 0);
    const oy = -h + 0.024;
    shadowMesh.position.set((oy * Math.sin(rz)) / root.scale.x, (oy * Math.cos(rz)) / root.scale.y, 0);
    shadowMesh.rotation.set(0, 0, -rz);
    const shrink = 0.8 * (1 - Math.min(0.6, (h / CFG.JUMP_H) * 0.6));
    shadowMesh.scale.set(shrink / root.scale.x, 1, shrink / root.scale.z);
  }

  function setSuit(id: SuitId): void {
    const def = SUITS[id] ?? SUITS.classic;
    const look = SUIT_LOOK[def.id];
    M.suit.color.set(def.main);
    M.suit.emissive.set(def.main);
    M.mesh.color.set(def.main);
    M.mesh.emissive.set(def.main);
    M.piping.color.set(def.accent);
    M.piping.emissive.set(def.accent);
    M.piping.emissiveIntensity = look.glow;
    M.leather.color.setHex(look.leather);
    M.leather.emissive.setHex(look.leather);
    M.bolt.color.setHex(look.bolt);
    fx.setColor(look.trail);
  }
  setSuit('classic');
  update(1 / 60, 'idle', 0); // Grundpose setzen (Schatten-Erfassung, erster Frame)

  return { root, update, setSuit };
}
