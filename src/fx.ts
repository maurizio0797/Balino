// Kamera-Rig + Shake (Task 1), Hitstop (Task 4), Comic-Popups, Zonen-Banner, Speedlines (Task 8),
// Missions-Toast + Turbo-FOV (Task 9), Kamera-States Menü/Start/Shop/Game Over (Task 10).
import * as THREE from 'three';
import { CFG } from './config';

let cam: THREE.PerspectiveCamera;

// Gedaempfter Kamerazustand (Modul-Scratch, keine Allocations im Update)
let camX = 0;
let camY = 0;
let fov: number = CFG.FOV_BASE;
const _look = new THREE.Vector3();

// Kamera-States (SPEC_V2 §8): Ziel-Pose je Modus, Übergänge als Bogen um Bali (Zylinderkoordinaten)
export type CamMode = 'menu' | 'run' | 'shop' | 'over';
let mode: CamMode = 'run';
let blendT = 1;
let blendDur = 1;
let fromFov: number = CFG.FOV_BASE;
let fromShift = 0;
let shift = 0; // Bildversatz (Anteil der Höhe): Bali im Shop nach oben über die Panels
const _from = new THREE.Vector3();
const _fromLook = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _curLook = new THREE.Vector3(CFG.CAM_LOOK.x, CFG.CAM_LOOK.y, CFG.CAM_LOOK.z);
const SHOP_SHIFT = 0.27;
const OVER_SHIFT = 0.3;
const SHOP_FOV = 30; // lange Brennweite: Bali ohne Weitwinkel-Verzerrung
let aspectK = 1; // < 1 auf Bildschirmen schmaler als 9:16
let viewAspect = 9 / 16; // echtes Seitenverhältnis des Bilds

/** Hochformat schmaler als 9:16: vertikalen Bildwinkel öffnen, damit die Breite (drei Spuren) gleich bleibt. */
export function setCamAspect(aspect: number): void {
  aspectK = Math.sqrt(Math.min(1, aspect / (9 / 16))); // halb ausgleichen: Spuren bleiben im Bild, Bali wird nicht zu klein
  viewAspect = aspect;
  shiftApplied = -1; // Bildversatz mit dem neuen Seitenverhältnis neu setzen
  if (cam) lastF = -1;
}
let lastF = -1;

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

/** Kamera-State wechseln; `dur` = Übergangszeit (0 = harter Schnitt). Start der Fahrt = aktuelle Pose. */
export function setCamMode(m: CamMode, dur: number): void {
  _from.copy(cam.position);
  _fromLook.copy(_curLook);
  fromFov = lastF > 0 ? lastF : cam.fov;
  fromShift = shift;
  mode = m;
  blendDur = dur > 0 ? dur : 1;
  blendT = dur > 0 ? 0 : 1;
  if (m !== 'run' && m !== 'over') {
    camX = 0;
    camY = 0;
  }
}

export function camMode(): CamMode {
  return mode;
}

/** Fortschritt des laufenden Übergangs, geglättet 0..1 (1 = fertig). */
export function camBlend(): number {
  return ease3(blendT);
}

function ease3(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) * (-2 * t + 2) * (-2 * t + 2)) / 2;
}

/** `groundY` = Bodenhöhe unter Bali (Rampe/Dach): wird stärker verfolgt als die Sprunghöhe darüber. */
export function updateCamera(
  dt: number,
  targetX: number,
  jumpY: number,
  speed01: number,
  boost: boolean,
  groundY = 0,
  extraFov = 0,
): void {
  const k = 1 - Math.exp(-CFG.CAM_DAMP * dt); // framerate-unabhaengiges Damping

  // Ziel-Pose des aktuellen Modus
  let fovTarget: number;
  let shiftTarget = 0;
  if (mode === 'run' || mode === 'over') {
    camX += (targetX * CFG.CAM_X_FOLLOW - camX) * k;
    const ty = groundY * CFG.CAM_GROUND_FOLLOW + (jumpY - groundY) * CFG.CAM_Y_FOLLOW;
    camY += (ty - camY) * k;
    const s = speed01 < 0 ? 0 : speed01 > 1 ? 1 : speed01;
    fovTarget = CFG.FOV_BASE + (CFG.FOV_MAX - CFG.FOV_BASE) * s + (boost ? CFG.FOV_BOOST : 0) + extraFov;
    _pos.set(CFG.CAM_POS.x + camX, CFG.CAM_POS.y + camY, CFG.CAM_POS.z);
    _look.set(CFG.CAM_LOOK.x + camX, CFG.CAM_LOOK.y + camY, CFG.CAM_LOOK.z);
    if (mode === 'over') {
      shiftTarget = OVER_SHIFT; // Bild nach oben: die Fang-Szene bleibt über dem Ergebnis-Panel sichtbar
      // 15 % näher an Bali
      const n = CFG.CAM_OVER_NEAR;
      _pos.x += (targetX - _pos.x) * n;
      _pos.y += (groundY + 0.6 - _pos.y) * n;
      _pos.z -= _pos.z * n;
    }
  } else if (mode === 'menu') {
    fovTarget = CFG.CAM_MENU_FOV;
    _pos.set(CFG.CAM_MENU_POS.x, CFG.CAM_MENU_POS.y, CFG.CAM_MENU_POS.z);
    _look.set(CFG.CAM_MENU_LOOK.x, CFG.CAM_MENU_LOOK.y, CFG.CAM_MENU_LOOK.z);
  } else {
    // Shop: fester Blick schräg von vorn auf Radius/Höhe; Bali dreht sich per Drag (main)
    fovTarget = SHOP_FOV;
    shiftTarget = SHOP_SHIFT;
    const a = CFG.CAM_SHOP_YAW;
    _pos.set(Math.sin(a) * CFG.CAM_SHOP_R, CFG.CAM_SHOP_H, -Math.cos(a) * CFG.CAM_SHOP_R);
    _look.set(0, 0.67, 0);
  }
  fov += (fovTarget - fov) * k;
  if (mode !== 'run' && mode !== 'over') fov = fovTarget;

  // Übergang: Bogen um Bali (Winkel/Radius/Höhe), Blickpunkt linear, Cubic-Ease-In-Out
  let f = fov;
  shift = shiftTarget;
  if (blendT < 1) {
    blendT = Math.min(1, blendT + dt / blendDur);
    const e = ease3(blendT);
    const a0 = Math.atan2(_from.x, _from.z);
    let da = Math.atan2(_pos.x, _pos.z) - a0;
    if (da > Math.PI) da -= Math.PI * 2;
    else if (da < -Math.PI) da += Math.PI * 2;
    const r0 = Math.sqrt(_from.x * _from.x + _from.z * _from.z);
    const r1 = Math.sqrt(_pos.x * _pos.x + _pos.z * _pos.z);
    const a = a0 + da * e;
    const r = r0 + (r1 - r0) * e;
    _pos.set(Math.sin(a) * r, _from.y + (_pos.y - _from.y) * e, Math.cos(a) * r);
    // großer Schwenk (Menü -> Run): Blick bleibt länger auf Bali, damit er nie aus dem Bild fällt
    const el = Math.abs(da) > 1 ? e * e * e : e;
    _look.lerpVectors(_fromLook, _look, el);
    f = fromFov + (fov - fromFov) * e;
    shift = fromShift + (shiftTarget - fromShift) * e;
  }
  if (Math.abs(lastF - f) > 0.001) {
    lastF = f;
    cam.fov = aspectK < 1 ? (2 * Math.atan(Math.tan((f * Math.PI) / 360) / aspectK) * 180) / Math.PI : f;
    cam.updateProjectionMatrix();
  }
  applyShift();

  // Shake: klingt in SHAKE_DECAY_T quadratisch ab
  let ox = 0;
  let oy = 0;
  if (shakeT > 0) {
    shakeT = Math.max(0, shakeT - dt);
    const sf = shakeT / CFG.SHAKE_DECAY_T;
    const sa = shakeAmp * sf * sf;
    ox = (Math.random() * 2 - 1) * sa;
    oy = (Math.random() * 2 - 1) * sa;
  }

  cam.position.set(_pos.x + ox, _pos.y + oy, _pos.z);
  _curLook.copy(_look);
  cam.lookAt(_look);
}

let shiftApplied = 0;
/** Bildversatz per View-Offset (kein Kippen der Kamera); nur bei Änderung neu rechnen. */
function applyShift(): void {
  if (Math.abs(shift - shiftApplied) < 0.0005) return;
  shiftApplied = shift;
  // setViewOffset setzt das Seitenverhältnis auf fullWidth / fullHeight -> das echte Verhältnis mitgeben,
  // sonst wird das Bild im Shop quer gestaucht
  if (shift < 0.0005) {
    shiftApplied = 0;
    cam.clearViewOffset();
    cam.aspect = viewAspect;
    cam.updateProjectionMatrix();
  } else cam.setViewOffset(viewAspect, 1, 0, shift, viewAspect, 1);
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

// ---- Comic-Popups (SPEC_V2 §6.6): gepoolte DOM-Elemente, Stil je Wort in style.css ----
export type PopWord = 'ZAP!' | 'WHOOSH!' | 'BOOST!' | 'SHIELD!' | 'CRASH!' | 'MAGNET!' | '2X!';
const POP_POOL = 4;
const pops: HTMLDivElement[] = [];
const popAnims: (Animation | null)[] = [];
let popHead = 0;
const POP_CLASS: Record<PopWord, string> = {
  'ZAP!': 'pop pop-zap',
  'WHOOSH!': 'pop pop-whoosh',
  'BOOST!': 'pop pop-boost',
  'SHIELD!': 'pop pop-shield',
  'CRASH!': 'pop pop-crash',
  'MAGNET!': 'pop pop-magnet',
  '2X!': 'pop pop-double',
};
// Keyframes einmalig (keine Allocations pro Popup); --r/--dx variieren über CSS-Variablen
const POP_KF: Keyframe[] = [
  { opacity: 0, transform: 'translate(-50%, -50%) translateX(var(--dx)) scale(0.3) rotate(calc(var(--r) - 10deg))' },
  { opacity: 1, transform: 'translate(-50%, -50%) translateX(var(--dx)) scale(1.2) rotate(var(--r))', offset: 0.14 },
  { opacity: 1, transform: 'translate(-50%, -50%) translateX(var(--dx)) scale(1) rotate(var(--r))', offset: 0.7 },
  { opacity: 0, transform: 'translate(-50%, -75%) translateX(var(--dx)) scale(0.95) rotate(var(--r))' },
];
const POP_OPTS: KeyframeAnimationOptions = { duration: 720, easing: 'ease-out' };
const POP_ROT = ['-6deg', '5deg', '-3deg', '7deg'];
const POP_DX = ['0px', '-34px', '30px', '-12px'];

function uiRoot(): HTMLElement | null {
  return document.getElementById('ui');
}

export function popup(text: PopWord): void {
  if (!pops.length) {
    const root = uiRoot();
    if (!root) return;
    for (let i = 0; i < POP_POOL; i++) {
      const el = document.createElement('div');
      el.className = 'pop';
      root.appendChild(el);
      pops.push(el);
      popAnims.push(null);
    }
  }
  const i = popHead;
  popHead = (popHead + 1) % POP_POOL;
  const el = pops[i];
  el.textContent = text;
  el.className = POP_CLASS[text];
  el.style.setProperty('--r', POP_ROT[i]);
  el.style.setProperty('--dx', POP_DX[i]);
  const a = popAnims[i];
  if (a) a.cancel();
  popAnims[i] = el.animate(POP_KF, POP_OPTS);
}

// ---- Zonen-Banner (Comic-Schild, einmal pro Zonenwechsel) ----
let bannerEl: HTMLDivElement | null = null;
let bannerName: HTMLDivElement | null = null;
let bannerNum: HTMLDivElement | null = null;
let bannerAnim: Animation | null = null;
const BANNER_KF: Keyframe[] = [
  { opacity: 0, transform: 'translateX(-50%) translateY(-30px) rotate(-2deg) scale(0.6)' },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1.08)', offset: 0.1 },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1)', offset: 0.18 },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1)', offset: 0.85 },
  { opacity: 0, transform: 'translateX(-50%) translateY(-20px) rotate(-2deg) scale(0.9)' },
];
const BANNER_OPTS: KeyframeAnimationOptions = { duration: 2600, easing: 'ease-out' };

export function banner(name: string, zone: number): void {
  if (!bannerEl) {
    const root = uiRoot();
    if (!root) return;
    bannerEl = document.createElement('div');
    bannerEl.className = 'zone-banner';
    bannerNum = document.createElement('div');
    bannerNum.className = 'zone-num';
    bannerName = document.createElement('div');
    bannerName.className = 'zone-name';
    bannerEl.append(bannerNum, bannerName);
    root.appendChild(bannerEl);
  }
  if (bannerNum) bannerNum.textContent = 'ZONE ' + zone;
  if (bannerName) bannerName.textContent = name;
  bannerEl.dataset.zone = String(zone);
  if (bannerAnim) bannerAnim.cancel();
  bannerAnim = bannerEl.animate(BANNER_KF, BANNER_OPTS);
}

// ---- Speedlines am Bildrand: Stärke clamp((speed01 − 0.5)·2, 0, 1), im Boost 1 ----
let speedEl: HTMLDivElement | null = null;
let speedLast = -1;

export function updateSpeedlines(speed01: number, boost: boolean, turbo = false): void {
  if (!speedEl) {
    const root = uiRoot();
    if (!root) return;
    speedEl = document.createElement('div');
    speedEl.className = 'speedlines';
    root.prepend(speedEl);
  }
  let a = boost ? 1 : (speed01 - 0.5) * 2;
  if (turbo) a = 1.6; // Headstart: dichter und kräftiger
  a = a > 1.6 ? 1.6 : a;
  a = a < 0 ? 0 : a;
  const q = Math.round(a * 20) / 20; // DOM nur bei Änderung anfassen
  if (q !== speedLast) {
    speedLast = q;
    speedEl.style.opacity = q === 0 ? '0' : Math.min(1, 0.25 + 0.75 * q).toFixed(2);
    // Turbo: freie Mitte kleiner -> Linien reichen weit ins Bild
    const mask = q > 1 ? 'radial-gradient(ellipse 48% 44% at 50% 46%, transparent 30%, #000 100%)' : '';
    speedEl.style.maskImage = mask;
    speedEl.style.setProperty('-webkit-mask-image', mask);
    speedEl.classList.toggle('on', q > 0);
  }
}

// ---- Missions-Toast (Task 9, finales Design in Task 10): gepoolt, stapelt bis zu 3 ----
const TOAST_POOL = 3;
const toasts: HTMLDivElement[] = [];
const toastAnims: (Animation | null)[] = [];
let toastHead = 0;
const TOAST_KF: Keyframe[] = [
  { opacity: 0, transform: 'translateX(-50%) translateY(-24px) rotate(-2deg) scale(0.7)' },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1.06)', offset: 0.08 },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1)', offset: 0.14 },
  { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-2deg) scale(1)', offset: 0.86 },
  { opacity: 0, transform: 'translateX(-50%) translateY(-14px) rotate(-2deg) scale(0.95)' },
];
const TOAST_OPTS: KeyframeAnimationOptions = { duration: 2400, easing: 'ease-out' };

/** Comic-Toast oben: `title` klein (z. B. MISSION!), `text` groß, `reward` rechts (leer = keiner). */
export function toast(title: string, text: string, reward: string, color = '#fde047'): void {
  if (!toasts.length) {
    const root = uiRoot();
    if (!root) return;
    for (let i = 0; i < TOAST_POOL; i++) {
      const el = document.createElement('div');
      el.style.cssText =
        'position:absolute;left:50%;opacity:0;pointer-events:none;white-space:nowrap;' +
        'padding:6px 12px 7px;border:3px solid #111;box-shadow:4px 4px 0 #111;color:#111;' +
        'font:900 15px/1.15 system-ui,sans-serif;display:flex;align-items:center;gap:10px;z-index:5';
      const l = document.createElement('div');
      const t = document.createElement('div');
      t.style.cssText = 'font-size:11px;letter-spacing:2px;color:#fff;background:#111;padding:0 6px;display:inline-block';
      const m = document.createElement('div');
      l.append(t, m);
      const r = document.createElement('div');
      r.style.cssText =
        'font-size:22px;color:#ffc93c;-webkit-text-stroke:1.5px #111;paint-order:stroke fill;text-shadow:2px 2px 0 #111';
      el.append(l, r);
      root.appendChild(el);
      toasts.push(el);
      toastAnims.push(null);
    }
  }
  // freien Platz suchen (sonst ältesten ersetzen)
  let i = toastHead;
  for (let k = 0; k < TOAST_POOL; k++) {
    const a = toastAnims[k];
    if (!a || a.playState !== 'running') {
      i = k;
      break;
    }
  }
  toastHead = (i + 1) % TOAST_POOL;
  const el = toasts[i];
  el.style.top = 22 + i * 7.5 + '%';
  el.style.background = color;
  const l = el.firstChild as HTMLDivElement;
  (l.firstChild as HTMLDivElement).textContent = title;
  (l.lastChild as HTMLDivElement).textContent = text;
  (el.lastChild as HTMLDivElement).textContent = reward;
  const a = toastAnims[i];
  if (a) a.cancel();
  toastAnims[i] = el.animate(TOAST_KF, TOAST_OPTS);
}

export function clearToasts(): void {
  for (let i = 0; i < toastAnims.length; i++) {
    const a = toastAnims[i];
    if (a) a.cancel();
    toastAnims[i] = null;
  }
}
