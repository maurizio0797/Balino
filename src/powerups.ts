// Power-Up-Timer, Schild, Score-Formel, Doppel-Tap, Headstart (SPEC_V2 §3, §7) als reine Logik.
// Kein Three.js, kein DOM. Keine Allocations in den Update-Funktionen.

export type PowerId = 'boost' | 'magnet' | 'shield' | 'double';
export const POWER_IDS: readonly PowerId[] = ['boost', 'magnet', 'shield', 'double'];

export const SHIELD_INVULN_T = 1.2; // Schutz nach geschlucktem Treffer
export const EMERGENCY_T = 10; // Notfall-Schild
export const BOOST_SMASH_BONUS = 25; // × Boost-Level je gesprengtem Hindernis

// Doppel-Tap (SPEC_V2 §7)
export const TAP_MAX_MS = 180;
export const TAP_MAX_PX = 12;
export const DOUBLE_TAP_MS = 280;

// Turbo-Headstart (SPEC_V2 §7)
export const HEADSTART_WINDOW = 3.5;
export const HEADSTART_DIST = 350;
export const HEADSTART_V = 70;
export const HEADSTART_CLEAR = 40;
export const HEADSTART_INV_T = 1.5;

export interface Powers {
  /** Restzeit je Typ (s), 0 = aus */
  t: Record<PowerId, number>;
  /** Volle Dauer der letzten Aktivierung (für Timer-Balken) */
  dur: Record<PowerId, number>;
  /** Aktives Schild stammt vom Notfall-Schild (blaue Kuppel) */
  emergency: boolean;
  /** Unverwundbar nach geschlucktem Treffer */
  invulnT: number;
}

export function createPowers(): Powers {
  return {
    t: { boost: 0, magnet: 0, shield: 0, double: 0 },
    dur: { boost: 1, magnet: 1, shield: 1, double: 1 },
    emergency: false,
    invulnT: 0,
  };
}

export function resetPowers(p: Powers): void {
  for (let i = 0; i < POWER_IDS.length; i++) {
    const id = POWER_IDS[i];
    p.t[id] = 0;
    p.dur[id] = 1;
  }
  p.emergency = false;
  p.invulnT = 0;
}

/** Pickup: Timer (neu) setzen. Läuft ein längeres Notfall-Schild, bleibt es. */
export function activatePower(p: Powers, id: PowerId, dur: number): void {
  if (id === 'shield' && p.emergency && p.t.shield >= dur) return;
  p.t[id] = dur;
  p.dur[id] = dur;
  if (id === 'shield') p.emergency = false;
}

/** Notfall-Schild: nur ohne aktives Schild. false = nichts passiert (kein Verbrauch). */
export function activateEmergency(p: Powers, dur = EMERGENCY_T): boolean {
  if (p.t.shield > 0) return false;
  p.t.shield = dur;
  p.dur.shield = dur;
  p.emergency = true;
  return true;
}

export function tickPowers(p: Powers, dt: number): void {
  for (let i = 0; i < POWER_IDS.length; i++) {
    const id = POWER_IDS[i];
    if (p.t[id] > 0) p.t[id] = Math.max(0, p.t[id] - dt);
  }
  if (p.t.shield <= 0) p.emergency = false;
  if (p.invulnT > 0) p.invulnT = Math.max(0, p.invulnT - dt);
}

export function isActive(p: Powers, id: PowerId): boolean {
  return p.t[id] > 0;
}

/** Restanteil 0..1 für den Timer-Balken. */
export function power01(p: Powers, id: PowerId): number {
  const t = p.t[id];
  return t <= 0 ? 0 : Math.min(1, t / Math.max(1e-6, p.dur[id]));
}

/** Schild schluckt genau einen Crash/Stumble: Schild endet, danach SHIELD_INVULN_T Schutz. */
export function absorbHit(p: Powers): boolean {
  if (p.t.shield <= 0) return false;
  p.t.shield = 0;
  p.emergency = false;
  p.invulnT = SHIELD_INVULN_T;
  return true;
}

/** Blitze pro Münze (2x-Power-Up: 2). */
export function coinValue(p: Powers): number {
  return p.t.double > 0 ? 2 : 1;
}

/** Bonus-Score je im Boost gesprengtem Hindernis. */
export function smashBonusFor(boostLevel: number): number {
  return BOOST_SMASH_BONUS * boostLevel;
}

/** mult = missions.multiplier + Anzug-Bonus (Nova +1). */
export function scoreMult(missionMult: number, suitBonus: number): number {
  return missionMult + suitBonus;
}

/** Score (SPEC_V2 §3): floor((distanz + münzen·10) × mult) + smashBonus. */
export function calcScore(dist: number, coins: number, mult: number, smashBonus: number): number {
  return Math.floor((Math.max(0, dist) + coins * 10) * mult) + smashBonus;
}

// ---- Turbo-Headstart ----
/** Button/`Q` nur in den ersten 3.5 s eines Runs, mit Bestand, einmal pro Run. */
export function headstartAvailable(runT: number, stock: number, used: boolean): boolean {
  return !used && stock > 0 && runT < HEADSTART_WINDOW;
}

export interface Headstart {
  active: boolean;
  /** Restweg der 70-m/s-Phase */
  left: number;
}

export function createHeadstart(): Headstart {
  return { active: false, left: 0 };
}

export function startHeadstart(h: Headstart): void {
  h.active = true;
  h.left = HEADSTART_DIST;
}

/** Weg dieses Frames (m). Letzter Frame nur bis genau 350 m; danach `active = false`. */
export function stepHeadstart(h: Headstart, dt: number): number {
  if (!h.active) return 0;
  const d = Math.min(h.left, HEADSTART_V * dt);
  h.left -= d;
  if (h.left <= 1e-6) {
    h.left = 0;
    h.active = false;
  }
  return d;
}

// ---- Doppel-Tap-Erkennung ----
export type TapResult = 'none' | 'tap' | 'double';

export interface TapState {
  down: boolean;
  t0: number;
  x0: number;
  y0: number;
  moved: number; // größte Entfernung vom Startpunkt (px)
  lastTapEnd: number; // Ende des letzten gültigen Einzel-Taps (ms), -1 = keiner
}

export function createTap(): TapState {
  return { down: false, t0: 0, x0: 0, y0: 0, moved: 0, lastTapEnd: -1 };
}

/** Alles vergessen (Run-Start, Resume): ein laufender Finger zählt nicht mehr als Tap. */
export function resetTap(s: TapState): void {
  s.down = false;
  s.lastTapEnd = -1;
}

export function tapStart(s: TapState, x: number, y: number, tMs: number): void {
  s.down = true;
  s.t0 = tMs;
  s.x0 = x;
  s.y0 = y;
  s.moved = 0;
}

export function tapMove(s: TapState, x: number, y: number): void {
  if (!s.down) return;
  const dx = x - s.x0;
  const dy = y - s.y0;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d > s.moved) s.moved = d;
}

/** Finger hoch. Ein Swipe (Bewegung ≥ 12 px) oder langes Halten ist nie ein Tap und bricht die Folge ab. */
export function tapEnd(s: TapState, x: number, y: number, tMs: number): TapResult {
  if (!s.down) return 'none';
  tapMove(s, x, y);
  s.down = false;
  const isTap = tMs - s.t0 < TAP_MAX_MS && s.moved < TAP_MAX_PX;
  if (!isTap) {
    s.lastTapEnd = -1;
    return 'none';
  }
  if (s.lastTapEnd >= 0 && s.t0 - s.lastTapEnd < DOUBLE_TAP_MS) {
    s.lastTapEnd = -1; // dritter Tap startet eine neue Folge
    return 'double';
  }
  s.lastTapEnd = tMs;
  return 'tap';
}
