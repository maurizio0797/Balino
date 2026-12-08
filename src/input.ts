// Eingabe: Swipe (touchmove), Tastatur, Input-Buffer (SPEC §7)
import { CFG, type Action } from './config';

type MetaKey = 'pause' | 'restart' | 'start';

// ---- Buffer: genau eine gepufferte Aktion mit Zeitstempel ----
let buffered: Action | null = null;
let bufferedAt = 0;

function push(a: Action): void {
  buffered = a;
  bufferedAt = performance.now();
}

/** Liefert die gepufferte Aktion, wenn `can` sie erlaubt; sonst bleibt sie (bis BUFFER_T) liegen. */
export function consume(can: (a: Action) => boolean): Action | null {
  if (buffered === null) return null;
  if ((performance.now() - bufferedAt) / 1000 > CFG.BUFFER_T) {
    buffered = null;
    return null;
  }
  const a = buffered;
  if (!can(a)) return null;
  buffered = null;
  return a;
}

export function clearInput(): void {
  buffered = null;
}

// ---- Touch-Swipe ----
let touchId = -1;
let ox = 0; // Ursprung
let oy = 0;
let locked = false;
let lockAxis = 0; // 0 = x, 1 = y
let lockSign = 0; // +1 / -1
let peak = 0; // weitester Punkt in Swipe-Richtung (Projektion)

function findTouch(list: TouchList): Touch | null {
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (t.identifier === touchId) return t;
  }
  return null;
}

function onTouchStart(e: TouchEvent, onMeta: (k: MetaKey) => void): void {
  if (e.cancelable) e.preventDefault();
  onMeta('start');
  if (touchId !== -1) return; // nur ein Finger zählt
  const t = e.changedTouches[0];
  if (!t) return;
  touchId = t.identifier;
  ox = t.clientX;
  oy = t.clientY;
  locked = false;
}

function onTouchMove(e: TouchEvent): void {
  if (e.cancelable) e.preventDefault();
  if (touchId === -1) return;
  const t = findTouch(e.changedTouches);
  if (!t) return;
  const x = t.clientX;
  const y = t.clientY;

  if (locked) {
    // Projektion auf die gesperrte Richtung; Gegenbewegung ab Peak -> Re-Arm mit neuem Ursprung
    const proj = lockSign * (lockAxis === 0 ? x : y);
    if (proj > peak) peak = proj;
    else if (peak - proj >= CFG.SWIPE_REARM_PX) {
      locked = false;
      ox = x;
      oy = y;
    }
    return;
  }

  const dx = x - ox;
  const dy = y - oy;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < CFG.SWIPE_PX && ay < CFG.SWIPE_PX) return;

  if (ax >= ay) {
    push(dx < 0 ? 'left' : 'right');
    lockAxis = 0;
    lockSign = dx < 0 ? -1 : 1;
    peak = lockSign * x;
  } else {
    push(dy < 0 ? 'up' : 'down');
    lockAxis = 1;
    lockSign = dy < 0 ? -1 : 1;
    peak = lockSign * y;
  }
  locked = true;
}

function onTouchEnd(e: TouchEvent): void {
  if (touchId === -1) return;
  if (findTouch(e.changedTouches)) {
    touchId = -1;
    locked = false;
  }
}

// ---- Tastatur ----
function onKey(e: KeyboardEvent, onMeta: (k: MetaKey) => void): void {
  if (e.repeat) return;
  let a: Action | null = null;
  switch (e.code) {
    case 'ArrowLeft':
    case 'KeyA':
      a = 'left';
      break;
    case 'ArrowRight':
    case 'KeyD':
      a = 'right';
      break;
    case 'ArrowUp':
    case 'KeyW':
    case 'Space':
      a = 'up';
      break;
    case 'ArrowDown':
    case 'KeyS':
      a = 'down';
      break;
    case 'KeyP':
    case 'Escape':
      e.preventDefault();
      onMeta('pause');
      return;
    case 'KeyR':
      onMeta('restart');
      return;
    case 'Enter':
      onMeta('start');
      return;
    default:
      return;
  }
  e.preventDefault();
  if (e.code === 'Space') onMeta('start');
  push(a);
}

export function initInput(el: HTMLElement, onMeta: (k: MetaKey) => void): void {
  const opts: AddEventListenerOptions = { passive: false };
  el.addEventListener('touchstart', (e) => onTouchStart(e, onMeta), opts);
  el.addEventListener('touchmove', onTouchMove, opts);
  el.addEventListener('touchend', onTouchEnd, opts);
  el.addEventListener('touchcancel', onTouchEnd, opts);
  window.addEventListener('keydown', (e) => onKey(e, onMeta));
}
