// Kamera-Rig + Shake (Task 1), Hitstop + einfaches Popup (Task 4). Partikel/Trails/Comic-Popups: Task 6.
import * as THREE from 'three';
import { CFG } from './config';

let cam: THREE.PerspectiveCamera;

// Gedaempfter Kamerazustand (Modul-Scratch, keine Allocations im Update)
let camX = 0;
let camY = 0;
let fov: number = CFG.FOV_BASE;
const _look = new THREE.Vector3();

// Shake
let shakeAmp = 0;
let shakeT = 0;

export function initCamera(aspect: number): THREE.PerspectiveCamera {
  cam = new THREE.PerspectiveCamera(CFG.FOV_BASE, aspect, 0.1, 400);
  camX = 0;
  camY = 0;
  fov = CFG.FOV_BASE;
  cam.position.set(CFG.CAM_POS.x, CFG.CAM_POS.y, CFG.CAM_POS.z);
  cam.lookAt(CFG.CAM_LOOK.x, CFG.CAM_LOOK.y, CFG.CAM_LOOK.z);
  return cam;
}

export function updateCamera(dt: number, targetX: number, jumpY: number, speed01: number, boost: boolean): void {
  const k = 1 - Math.exp(-CFG.CAM_DAMP * dt); // framerate-unabhaengiges Damping

  camX += (targetX * CFG.CAM_X_FOLLOW - camX) * k;
  camY += (jumpY * CFG.CAM_Y_FOLLOW - camY) * k;

  const s = speed01 < 0 ? 0 : speed01 > 1 ? 1 : speed01;
  const fovTarget = CFG.FOV_BASE + (CFG.FOV_MAX - CFG.FOV_BASE) * s + (boost ? CFG.FOV_BOOST : 0);
  fov += (fovTarget - fov) * k;
  if (Math.abs(cam.fov - fov) > 0.001) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }

  // Shake: klingt in SHAKE_DECAY_T quadratisch ab
  let ox = 0;
  let oy = 0;
  if (shakeT > 0) {
    shakeT = Math.max(0, shakeT - dt);
    const f = shakeT / CFG.SHAKE_DECAY_T;
    const a = shakeAmp * f * f;
    ox = (Math.random() * 2 - 1) * a;
    oy = (Math.random() * 2 - 1) * a;
  }

  cam.position.set(CFG.CAM_POS.x + camX + ox, CFG.CAM_POS.y + camY + oy, CFG.CAM_POS.z);
  _look.set(CFG.CAM_LOOK.x + camX, CFG.CAM_LOOK.y + camY, CFG.CAM_LOOK.z);
  cam.lookAt(_look);
}

/** Kamera-Shake mit Amplitude in Metern; staerkerer Shake ueberschreibt schwaecheren. */
export function shake(amp: number): void {
  const cur = shakeT > 0 ? shakeAmp * (shakeT / CFG.SHAKE_DECAY_T) ** 2 : 0;
  if (amp >= cur) {
    shakeAmp = amp;
    shakeT = CFG.SHAKE_DECAY_T;
  }
}

// ---- Hitstop (SPEC §6: dt = 0 fuer HITSTOP_T) ----
let hitstopT = 0;

export function hitstop(t: number = CFG.HITSTOP_T): void {
  if (t > hitstopT) hitstopT = t;
}

/** Liefert das Spiel-dt: 0 solange ein Hitstop laeuft (Echtzeit zaehlt herunter). */
export function stepHitstop(dt: number): number {
  if (hitstopT > 0) {
    hitstopT -= dt;
    return 0;
  }
  return dt;
}

export function resetFx(): void {
  hitstopT = 0;
  shakeT = 0;
  shakeAmp = 0;
}

// ---- Popup: ein einziges DOM-Element, kurz eingeblendet ----
// TEMP(Task 6): Comic-Stil (Zacken-Sprechblase, Farben) kommt mit dem Juice-Pass.
let popEl: HTMLDivElement | null = null;
let popAnim: Animation | null = null;

export function popup(text: string): void {
  if (!popEl) {
    const root = document.getElementById('ui');
    if (!root) return;
    popEl = document.createElement('div');
    const st = popEl.style;
    st.position = 'absolute';
    st.left = '50%';
    st.top = '32%';
    st.transform = 'translate(-50%, -50%)';
    st.font = '900 44px/1 system-ui, sans-serif';
    st.color = '#ffc93c';
    st.webkitTextStroke = '2px #0b0b10';
    st.textShadow = '3px 3px 0 #0b0b10';
    st.pointerEvents = 'none';
    st.opacity = '0';
    root.appendChild(popEl);
  }
  popEl.textContent = text;
  if (popAnim) popAnim.cancel();
  popAnim = popEl.animate(
    [
      { opacity: 0, transform: 'translate(-50%, -50%) scale(0.4) rotate(-8deg)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.15) rotate(-4deg)', offset: 0.15 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(-4deg)', offset: 0.75 },
      { opacity: 0, transform: 'translate(-50%, -60%) scale(1) rotate(-4deg)' },
    ],
    { duration: 700, easing: 'ease-out' },
  );
}
