// Bali – Animation & Sekundärphysik: Posen-Kanäle mit weichem Überblenden, Sprint-Zyklus mit Bein-IK,
// Gegenrotation Schulter/Hüfte, Armarbeit; Feder-Dämpfer für Ohren, Lockenkrone und Schwanz;
// Mimik (Blinzeln, Zusammenkneifen, Blick, Kiefer). Keine Allocations im Update.
import type { RigState } from '../config';
import { SPRING_D, SPRING_K } from '../rigkit';
import { LID, type HeadRig } from './head';
import { DIM, type Skeleton } from './skeleton';
import type { Vfx } from './vfx';

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const damp = (cur: number, target: number, k: number): number => cur + (target - cur) * k;
const smooth = (x: number): number => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

const B_THIGH = DIM.THIGH;
const B_SHIN = DIM.SHIN;
const B_ANKLE = DIM.ANKLE;
const B_REACH = (B_THIGH + B_SHIN) * 0.995;
const B_HIP_X = DIM.HIP_X;
const B_STAND = DIM.STAND;

// Posen-Kanäle (ein Zielwert je Kanal, weich nachgeführt)
let n = 0;
const PEL_Y = n++; // Hüfthöhe
const PEL_Z = n++; // Hüfte vor (+) / zurück
const LEAN = n++; // Oberkörper-Neigung nach vorn (+)
const HIP_TW = n++; // Becken-Drehung um die Hochachse
const CH_TW = n++; // Brustkorb-Drehung (gegen das Becken)
const HIP_RL = n++; // Becken kippt seitlich
const CH_RL = n++;
const HD_X = n++; // Kopf nicken (+ = nach unten)
const HD_Y = n++;
const HD_Z = n++;
const LF = n++; // linker Fuß: vor (+), Höhe, Fußwinkel (+ = Spitze hoch)
const LY = n++;
const LP = n++;
const RF = n++;
const RY = n++;
const RP = n++;
const SW = n++; // halbe Standbreite
const LA_S = n++; // linker Arm: Schwung vor (+), Abspreizen, Einwärtsdrehen, Ellenbogen
const LA_A = n++;
const LA_T = n++;
const LA_E = n++;
const RA_S = n++;
const RA_A = n++;
const RA_T = n++;
const RA_E = n++;
const EAR_X = n++; // Ohren: nach hinten (-) / seitlich abstehen (+)
const EAR_Z = n++;
const TAIL_X = n++; // Schwanz: Ansatzwinkel (0 = senkrecht hoch, + = nach hinten), Krümmung, Wedeln
const TAIL_C = n++;
const TAIL_W = n++;
const PIV_Y = n++;
const PIV_S = n++;
const PITCH = n++; // ganze Figur kippt um die Körpermitte
const SQUINT = n++; // Augen zusammenkneifen 0..1
const JAW = n++; // Kiefer öffnen (rad)
const POSE_N = n;

export interface Animator {
  update(dt: number, state: RigState, speedRatio: number): void;
}

export function createAnimator(sk: Skeleton, face: HeadRig, fx: Vfx): Animator {
  const { root, pivot, hips, chest, head, crown, arms, elbows, pauldrons, legs, knees, ankles, ears, tail } = sk;
  const tg = new Float32Array(POSE_N); // Ziel-Pose
  const cu = new Float32Array(POSE_N); // aktuelle Pose
  let posed = false;
  let phase = 0; // Laufzyklus 0..1 (0 = linker Fuß setzt auf)
  let gait = 0; // 0 = Antritt, 1 = voller Lauf
  let runW = 0; // 0..1: wie lange schon im Lauf (Zyklus wird dann ungedämpft übernommen)
  let spin = 0;
  let t = 0;
  let lastX = 0;
  let lastY = 0;
  let lastPel: number = B_STAND;
  let landT = 0; // Abfedern nach der Landung
  let wasAir = false;
  let blinkT = 2.2; // Zeit bis zum nächsten Blinzeln
  let blinkA = 0; // > 0: Lid in Bewegung
  let gazeT = 1.5; // Zeit bis zum nächsten Blickwechsel
  let gazeX = 0;
  let gazeY = 0;
  let gx = 0;
  let gy = 0;
  let twitchT = 3; // Ohr-Zucken im Stand
  let twitchA = 0;
  let twitchE = 0;
  let lookV = 0; // geglätteter Blick in den Spurwechsel
  const CROWN_Y = crown.position.y;

  // Federn: 0/1 Ohr-Ansatz x, 2/3 Ohr-Ansatz z, 4..11 Ohr-Mitte/-Spitze, 12..17 Schwanz (3 Glieder x/z), 18/19 Krone
  const sp = new Float32Array(20);
  const sv = new Float32Array(20);
  const spring = (i: number, target: number, dt: number, k = SPRING_K, d = SPRING_D): number => {
    sv[i] += (k * (target - sp[i]) - d * sv[i]) * dt;
    sp[i] += sv[i] * dt;
    return sp[i];
  };

  /**
   * Fußbahn im Laufzyklus (u = 0 Aufsetzen ... d Abstoßen ... 1): Standphase läuft gerade nach hinten,
   * der Abdruck rollt über den Fußballen ab, die Schwungphase zieht die Ferse hoch und holt das Knie nach vorn.
   */
  function footPath(o: number, u: number, d: number, L: number, lift: number): void {
    let f: number;
    let y: number;
    let p: number;
    if (u < d) {
      const s = u / d;
      const heel = smooth((s - 0.5) / 0.5); // Ferse löst sich, Fußballen drückt ab
      f = L * (0.5 - s);
      y = 0.075 * heel;
      p = 0.22 * clamp(1 - s * 4, 0, 1) - 0.62 * heel;
    } else {
      const s = (u - d) / (1 - d);
      const v = (-L * (1 - d)) / d / 2; // halbe Stand-Geschwindigkeit an beiden Enden -> weicher Anschluss
      const s2 = s * s;
      const s3 = s2 * s;
      f = (2 * s3 - 3 * s2 + 1) * (-L / 2) + (s3 - 2 * s2 + s) * v + (-2 * s3 + 3 * s2) * (L / 2) + (s3 - s2) * v;
      y = 0.075 * (1 - s) * (1 - s) + lift * Math.sin(Math.PI * Math.pow(s, 0.8));
      p = s < 0.3 ? -0.62 - 0.45 * (s / 0.3) : s < 0.75 ? -1.07 + 1.19 * smooth((s - 0.3) / 0.45) : 0.12 + 0.1 * ((s - 0.75) / 0.25);
    }
    tg[o] = f;
    tg[o + 1] = y;
    tg[o + 2] = p;
  }

  /** Zwei-Gelenk-IK in der Laufebene: Knöchel (ax, ay, az) im Körper-Raum, Knie beugt nach vorn. */
  function solveLeg(i: number, hx: number, hy: number, hz: number, ax: number, ay: number, az: number, footPitch: number): void {
    const leg = legs[i];
    leg.position.set(hx, hy, hz);
    const down = Math.max(0.02, hy - ay);
    const fwd = hz - az;
    const D = clamp(Math.hypot(down, fwd), 0.1, B_REACH);
    const a = Math.atan2(fwd, down);
    const beta = Math.acos(clamp((B_THIGH * B_THIGH + D * D - B_SHIN * B_SHIN) / (2 * B_THIGH * D), -1, 1));
    const bend = Math.PI - Math.acos(clamp((B_THIGH * B_THIGH + B_SHIN * B_SHIN - D * D) / (2 * B_THIGH * B_SHIN), -1, 1));
    leg.rotation.x = a + beta;
    leg.rotation.z = Math.atan2(ax - hx, down);
    knees[i].rotation.x = -bend;
    ankles[i].rotation.x = footPitch - (a + beta - bend);
    ankles[i].rotation.z = -leg.rotation.z; // Sohle bleibt plan
  }

  function update(dt: number, state: RigState, speedRatio: number): void {
    if (dt <= 0) return;
    t += dt;
    const s01 = clamp(speedRatio, 0, 1);
    const boost = state === 'boost';
    const run = state === 'run' || boost;

    // Root-Geschwindigkeit (Spurwechsel/Sprung) -> Pose in der Luft, Fahrtwind für die Federn
    const px = root.position.x;
    const py = root.position.y;
    let vx = (px - lastX) / dt;
    let vy = (py - lastY) / dt;
    if (Math.abs(px - lastX) > 1.5 || Math.abs(py - lastY) > 1.5) vx = vy = 0; // Reset-Sprung
    lastX = px;
    lastY = py;

    // Antritt: aus dem Stand zieht der Lauf über ~0,5 s an (Schrittfrequenz, Schrittlänge, Vorneigung)
    if (run) gait = damp(gait, 1, 1 - Math.exp(-4.5 * dt));
    else if (state === 'idle' || state === 'ready' || state === 'caught') gait = 0;
    runW = run ? Math.min(1, runW + dt * 5) : 0;
    // Landung: kurzer Stoß in die Knie
    const air = state === 'jump';
    if (wasAir && !air && state !== 'roll') {
      landT = 0.22;
      fx.land();
    }
    wasAir = air;
    if (landT > 0) landT -= dt;

    // Schrittfrequenz folgt dem Tempo (zeitbasiert, unabhängig von der Bildrate)
    const hz = run ? (1.75 + 1.3 * gait) * (1 + 0.34 * s01) + (boost ? 0.75 : 0) : 0;
    const prevPhase = phase;
    phase += dt * hz;
    phase -= Math.floor(phase);
    if (run) {
      // Fußaufsatz: links bei Phase 0, rechts bei 0.5
      if (phase < prevPhase) fx.footstrike(0, s01, boost);
      else if (prevPhase < 0.5 && phase >= 0.5) fx.footstrike(1, s01, boost);
    }
    const wind = state === 'idle' || state === 'caught' ? 0.25 : state === 'ready' ? 0.4 : 1.2 + s01 + (boost ? 1 : 0);
    const lat = clamp(vx * 0.035, -0.75, 0.75);

    // Grundhaltung (Stand); jeder Zustand überschreibt nur, was er braucht
    tg[PEL_Y] = B_STAND;
    tg[PEL_Z] = 0;
    tg[LEAN] = 0.02;
    tg[HIP_TW] = tg[CH_TW] = tg[HIP_RL] = tg[CH_RL] = 0;
    tg[HD_X] = tg[HD_Y] = tg[HD_Z] = 0;
    tg[LF] = tg[RF] = 0;
    tg[LY] = tg[RY] = 0;
    tg[LP] = tg[RP] = 0;
    tg[SW] = 0.075;
    tg[LA_S] = tg[RA_S] = 0.06;
    tg[LA_A] = tg[RA_A] = 0.2;
    tg[LA_T] = tg[RA_T] = 0.25;
    tg[LA_E] = tg[RA_E] = 0.32;
    tg[EAR_X] = 0;
    tg[EAR_Z] = 0.1;
    tg[TAIL_X] = 1.25;
    tg[TAIL_C] = -0.42;
    tg[TAIL_W] = 0;
    tg[PIV_Y] = DIM.PIVOT_Y;
    tg[PIV_S] = 1;
    tg[PITCH] = 0;
    tg[SQUINT] = 0;
    tg[JAW] = 0;
    let breathe = 0;
    let rollZ = 0;
    let look = 0; // Kopf und Blick in die neue Spur

    if (run) {
      // Sprint-Zyklus: Stand (Aufsetzen -> Abfedern -> Abdruck über den Ballen), Flugphase, Kniehub
      const d = boost ? 0.3 : 0.4 - 0.07 * gait - 0.03 * s01; // Anteil mit Bodenkontakt; < 0.5 = Flugphase
      const L = (0.25 + 0.15 * gait) * (1 + 0.28 * s01) + (boost ? 0.04 : 0);
      const lift = 0.12 + 0.09 * gait + 0.05 * s01 + (boost ? 0.03 : 0);
      const uL = phase;
      const uR = phase + 0.5 - Math.floor(phase + 0.5);
      footPath(LF, uL, d, L, lift);
      footPath(RF, uR, d, L, lift);
      const c = Math.cos(TAU * uL); // +1: linkes Bein vorn
      const sn = Math.sin(TAU * uL);
      // Schwerpunkt: am tiefsten kurz nach dem Aufsetzen, am höchsten in der Flugphase
      tg[PEL_Y] = B_STAND - 0.016 - 0.012 * s01 - 0.008 * gait - (boost ? 0.01 : 0) - 0.03 * Math.cos(2 * TAU * (uL - d / 2));
      const accel = (1 - gait) * 0.22; // Beschleunigen: stärkere Vorneigung
      tg[LEAN] = 0.17 + 0.13 * s01 + accel + (boost ? 0.17 : 0) + 0.025 * Math.cos(2 * TAU * uL);
      tg[PEL_Z] = 0.035;
      tg[HIP_TW] = -0.16 * c; // linke Hüfte geht mit dem linken Bein nach vorn
      tg[CH_TW] = 0.32 * c; // Schultergürtel dreht dagegen
      tg[HIP_RL] = 0.055 * sn;
      tg[CH_RL] = -0.045 * sn;
      // Kopf bleibt ruhig: gleicht Neigung und Drehung des Brustkorbs aus, Blick nach vorn
      tg[HD_X] = -tg[LEAN] * 0.8 - 0.02;
      tg[HD_Y] = -0.2 * c;
      tg[SW] = 0.046;
      // Arme gegengleich, angewinkelt, Fäuste ziehen kräftig durch: linkes Bein vorn -> rechter Arm vorn
      const aa = 0.72 + 0.22 * gait + 0.1 * s01 + (boost ? 0.12 : 0);
      const ca = Math.cos(TAU * uL - 0.25);
      tg[RA_S] = 0.1 + aa * ca;
      tg[LA_S] = 0.1 - aa * ca;
      tg[RA_E] = 1.5 + 0.42 * ca;
      tg[LA_E] = 1.5 - 0.42 * ca;
      tg[RA_A] = tg[LA_A] = 0.26;
      tg[RA_T] = 0.3 + 0.28 * ca;
      tg[LA_T] = 0.3 - 0.28 * ca;
      // Ohren wehen im Fahrtwind nach hinten, wippen zeitversetzt zu jedem Schritt
      tg[EAR_X] = (boost ? -1.25 : -0.55 - 0.45 * s01 - 0.2 * gait) - 0.14 * Math.cos(2 * TAU * uL + 0.9);
      tg[EAR_Z] = 0.22 + 0.1 * s01 + 0.07 * Math.cos(2 * TAU * uL + 1.6);
      tg[TAIL_X] = 1.3 + 0.15 * s01 + 0.12 * Math.cos(2 * TAU * uL + 0.8);
      tg[TAIL_C] = -0.4 + 0.1 * s01;
      tg[TAIL_W] = 0.34 * c; // Schwanz balanciert gegen die Hüfte
      tg[SQUINT] = 0.18 + 0.32 * s01 + (boost ? 0.2 : 0);
      tg[JAW] = (0.05 + 0.07 * s01 + (boost ? 0.05 : 0)) * (0.8 + 0.2 * Math.cos(2 * TAU * uL));
      rollZ = clamp(-vx * 0.02, -0.3, 0.3); // legt sich kraftvoll in den Spurwechsel
      look = clamp(vx * 0.09, -0.55, 0.55);
    } else if (state === 'idle') {
      // Ruhig stehen: atmen, Gewicht verlagern, ab und zu den Kopf neigen
      const shift = Math.sin(t * 0.7);
      breathe = Math.sin(t * 2.1);
      tg[PEL_Y] = B_STAND - 0.004 - 0.004 * Math.abs(shift);
      tg[HIP_RL] = 0.045 * shift;
      tg[CH_RL] = -0.035 * shift;
      tg[LEAN] = 0.02 + 0.012 * breathe;
      const ht = t % 5;
      tg[HD_Z] = ht < 1.1 ? Math.sin((ht / 1.1) * Math.PI) * 0.18 : 0;
      tg[HD_Y] = Math.sin(t * 0.45) * 0.16;
      tg[HD_X] = -0.02 + Math.sin(t * 0.9) * 0.03;
      tg[LA_A] = tg[RA_A] = 0.2 + 0.015 * breathe;
      tg[LA_E] = tg[RA_E] = 0.32 + 0.03 * breathe;
      tg[TAIL_W] = Math.sin(t * 3.2) * 0.22;
    } else if (state === 'ready') {
      // Menü/Shop: Heldenpose – breiter Stand, Brust raus, Fäuste in die Hüften, jederzeit bereit loszustürmen
      breathe = Math.sin(t * 2.3);
      const shift = Math.sin(t * 0.8);
      tg[SW] = 0.105;
      tg[PEL_Y] = B_STAND - 0.014 + 0.003 * breathe - 0.003 * Math.abs(shift);
      tg[LEAN] = -0.05 + 0.014 * breathe;
      tg[HIP_RL] = 0.03 * shift;
      tg[CH_RL] = -0.022 * shift;
      tg[CH_TW] = 0.03 * Math.sin(t * 0.55);
      const ht = t % 6;
      tg[HD_Z] = ht < 1 ? Math.sin(ht * Math.PI) * 0.12 : 0;
      tg[HD_X] = -0.05 + Math.sin(t * 1.1) * 0.022;
      tg[HD_Y] = Math.sin(t * 0.5) * 0.1;
      tg[LA_S] = tg[RA_S] = -0.28;
      tg[LA_A] = tg[RA_A] = 0.72 + 0.02 * breathe;
      tg[LA_T] = tg[RA_T] = 1.25;
      tg[LA_E] = tg[RA_E] = 1.55;
      tg[TAIL_X] = 1.2;
      tg[TAIL_W] = Math.sin(t * 6) * 0.3;
    } else if (state === 'jump') {
      // Steigen: gestreckt, ein Knie angezogen, Gegenarm nach vorn; Fallen: Beine suchen den Boden, Arme stabilisieren
      const up = smooth(vy / 16 + 0.5); // 1 = steigt, 0 = fällt
      tg[PEL_Y] = B_STAND;
      tg[LEAN] = 0.22 * up - 0.02;
      tg[LF] = 0.2 * up + 0.05;
      tg[LY] = 0.3 * up + 0.04;
      tg[LP] = -0.25 - 0.25 * up;
      tg[RF] = -0.27 * up - 0.02;
      tg[RY] = 0.1 * up + 0.02;
      tg[RP] = -0.85 * up - 0.15;
      tg[RA_S] = 1.75 * up + 0.2;
      tg[RA_E] = 0.95 - 0.3 * up;
      tg[RA_A] = 0.2 + 0.75 * (1 - up);
      tg[LA_S] = -0.8 * up + 0.2;
      tg[LA_E] = 0.8;
      tg[LA_A] = 0.3 + 0.65 * (1 - up);
      tg[CH_TW] = -0.2 * up;
      tg[HD_X] = -0.14 * up + 0.12 * (1 - up);
      tg[HD_Y] = 0.2 * up;
      tg[EAR_X] = -0.5 - 0.5 * up;
      tg[EAR_Z] = 0.3 + 0.65 * (1 - up); // im Fallen stellen sich die Ohren auf
      tg[TAIL_X] = 1.5 - 1.0 * (1 - up);
      tg[TAIL_C] = -0.2 - 0.3 * (1 - up);
      tg[PITCH] = 0.1 * up;
      tg[SQUINT] = 0.15;
      tg[JAW] = 0.06;
      rollZ = clamp(-vx * 0.014, -0.22, 0.22);
      look = clamp(vx * 0.07, -0.45, 0.45);
    } else if (state === 'roll') {
      // Rolle: Knie an die Brust, Kopf eingezogen, Arme um die Knie
      // (Becken nach hinten/unten versetzt: die Kugel dreht um ihre eigene Mitte, nicht um die Hüfte)
      tg[PIV_Y] = 0.3;
      tg[PIV_S] = 0.74;
      tg[PEL_Y] = B_STAND - 0.1;
      tg[PEL_Z] = -0.22;
      tg[LEAN] = 0.95;
      tg[HD_X] = 0.55;
      tg[LF] = tg[RF] = -0.04;
      tg[LY] = tg[RY] = 0.32;
      tg[LP] = tg[RP] = 0.3;
      tg[LA_S] = tg[RA_S] = 0.8;
      tg[LA_A] = tg[RA_A] = 0.1;
      tg[LA_T] = tg[RA_T] = 0.7;
      tg[LA_E] = tg[RA_E] = 1.5;
      tg[EAR_X] = -0.1;
      tg[TAIL_X] = 0.5;
      tg[TAIL_C] = -0.8;
      tg[SQUINT] = 0.5;
    } else if (state === 'caught') {
      // Schreck: zurückgelehnt, Fäuste hoch, Ohren stehen ab, zittert
      tg[PEL_Y] = B_STAND - 0.03;
      tg[LEAN] = -0.16;
      tg[SW] = 0.095;
      tg[LF] = 0.03;
      tg[RF] = -0.04;
      tg[LA_S] = 2.2;
      tg[RA_S] = 2.0;
      tg[LA_A] = tg[RA_A] = 0.5;
      tg[LA_E] = tg[RA_E] = 0.9;
      tg[HD_X] = -0.22;
      tg[EAR_X] = -0.3;
      tg[EAR_Z] = 0.95;
      tg[TAIL_X] = 2.4;
      tg[TAIL_C] = 0.2;
      tg[JAW] = 0.22;
      rollZ = Math.sin(t * 45) * 0.025;
    } else {
      // stumble: Oberkörper zurückgeworfen, Arme rudern, kurze Stolperschritte, Kopfschütteln
      const w = t * 24;
      tg[PEL_Y] = B_STAND - 0.04;
      tg[LEAN] = -0.22;
      tg[LF] = 0.11 * Math.sin(w);
      tg[RF] = -0.11 * Math.sin(w);
      tg[LY] = 0.05 * Math.max(0, Math.cos(w));
      tg[RY] = 0.05 * Math.max(0, -Math.cos(w));
      tg[LA_S] = 0.9 + 0.8 * Math.sin(w * 0.8);
      tg[RA_S] = 0.9 - 0.8 * Math.sin(w * 0.8);
      tg[LA_A] = tg[RA_A] = 0.85;
      tg[LA_E] = tg[RA_E] = 0.7;
      tg[HD_X] = -0.12;
      tg[HD_Z] = Math.sin(t * 30) * 0.25;
      tg[EAR_X] = -0.8;
      tg[EAR_Z] = 0.6 + 0.2 * Math.sin(t * 28);
      tg[TAIL_W] = Math.sin(t * 30) * 0.5;
      tg[SQUINT] = 0.7;
      tg[JAW] = 0.16;
      rollZ = Math.sin(t * 26) * 0.12;
    }
    // Landung: Becken sackt kurz ab, die Knie fangen den Stoß ab (IK beugt mit), Arme federn nach
    if (landT > 0) {
      const e = Math.sin((landT / 0.22) * Math.PI);
      tg[PEL_Y] -= 0.09 * e;
      tg[LEAN] += 0.14 * e;
      tg[LA_A] += 0.25 * e;
      tg[RA_A] += 0.25 * e;
    }

    // Pose nachführen: im eingeschwungenen Lauf direkt (exakter Fußkontakt), sonst weich überblenden
    const kPose = posed ? Math.max(1 - Math.exp(-(state === 'jump' || state === 'roll' ? 22 : 15) * dt), runW * runW) : 1;
    posed = true;
    for (let i = 0; i < POSE_N; i++) cu[i] += (tg[i] - cu[i]) * kPose;

    // Rolle: Drehung nach vorn; danach auf nächstes Vielfaches von 2π zurück
    const kMid = 1 - Math.exp(-14 * dt);
    if (state === 'roll') {
      spin -= dt * TAU * 2.4;
    } else {
      spin -= Math.round(spin / TAU) * TAU;
      spin = damp(spin, 0, kMid);
    }
    pivot.position.y = cu[PIV_Y];
    pivot.scale.setScalar(cu[PIV_S]);
    pivot.rotation.x = spin - cu[PITCH];
    pivot.rotation.z = damp(pivot.rotation.z, rollZ, 1 - Math.exp(-18 * dt));

    // Becken, Brustkorb, Kopf (Kopf dreht schon in die neue Spur, bevor der Körper dort ist)
    lookV = damp(lookV, look, 1 - Math.exp(-16 * dt));
    hips.position.set(0, cu[PEL_Y], -cu[PEL_Z]);
    hips.rotation.set(0, cu[HIP_TW], cu[HIP_RL]);
    chest.rotation.set(-cu[LEAN], cu[CH_TW] - cu[HIP_TW], cu[CH_RL] - cu[HIP_RL]);
    chest.scale.set(1 + 0.014 * breathe, 1 + 0.006 * breathe, 1 + 0.035 * breathe);
    head.rotation.set(cu[HD_X], cu[HD_Y] - cu[CH_TW] - lookV, cu[HD_Z] - lookV * 0.25);

    // Beine: Fußziele -> Gelenkwinkel
    const tw = Math.sin(cu[HIP_TW]) * B_HIP_X;
    const hy = cu[PEL_Y];
    const hpz = -cu[PEL_Z];
    solveLeg(0, -B_HIP_X, hy - cu[HIP_RL] * B_HIP_X, hpz - tw, -cu[SW], B_ANKLE + cu[LY], -cu[LF], cu[LP]);
    solveLeg(1, B_HIP_X, hy + cu[HIP_RL] * B_HIP_X, hpz + tw, cu[SW], B_ANKLE + cu[RY], -cu[RF], cu[RP]);

    // Arme; Schulterpolster folgen dem Arm nur zum Teil (und heben sich beim Atmen)
    arms[0].rotation.set(cu[LA_S], -cu[LA_T], -cu[LA_A]);
    arms[1].rotation.set(cu[RA_S], cu[RA_T], cu[RA_A]);
    elbows[0].rotation.x = cu[LA_E];
    elbows[1].rotation.x = cu[RA_E];
    pauldrons[0].rotation.set(cu[LA_S] * 0.3, 0, -0.12 - cu[LA_A] * 0.35);
    pauldrons[1].rotation.set(cu[RA_S] * 0.3, 0, 0.12 + cu[RA_A] * 0.35);
    pauldrons[0].position.y = pauldrons[1].position.y = DIM.SHOULDER_Y + 0.003 * breathe;

    // ---- Mimik: Blinzeln (gelegentlich doppelt), Zusammenkneifen im Tempo, wandernder Blick, Kiefer ----
    blinkT -= dt;
    if (blinkT <= 0) {
      blinkA = 0.15;
      blinkT = Math.random() < 0.2 ? 0.3 : 2.2 + Math.random() * 3.2;
    }
    let shut = state === 'caught' ? -0.25 : cu[SQUINT] * 0.55; // caught: Augen weit auf
    if (blinkA > 0) {
      blinkA -= dt;
      shut = Math.max(shut, Math.sin(clamp(1 - blinkA / 0.15, 0, 1) * Math.PI));
    }
    const up = LID.upOpen + (LID.upShut - LID.upOpen) * clamp(shut, -0.3, 1);
    const low = LID.lowOpen + (LID.lowShut - LID.lowOpen) * clamp(shut * 0.85 + cu[SQUINT] * 0.25, -0.2, 1);
    gazeT -= dt;
    if (gazeT <= 0) {
      const calm = state === 'idle' || state === 'ready';
      gazeT = calm ? 0.9 + Math.random() * 2.2 : 0.5 + Math.random();
      gazeX = calm ? (Math.random() - 0.5) * 0.5 : 0;
      gazeY = calm ? (Math.random() - 0.5) * 0.22 : 0;
    }
    const kg = 1 - Math.exp(-22 * dt);
    gx = damp(gx, gazeX - lookV * 0.8, kg);
    gy = damp(gy, gazeY, kg);
    for (let i = 0; i < 2; i++) {
      face.lidUp[i].rotation.x = up + gy * 0.4; // Lid folgt dem Blick
      face.lidLow[i].rotation.x = low + gy * 0.25;
      face.gaze[i].rotation.set(gy, gx, 0);
    }
    face.jaw.rotation.x = cu[JAW];
    face.teeth.position.y = -Math.min(0.2, cu[JAW]) * 0.055;

    // ---- Ohren: drei Glieder je Ohr; Mitte und Spitze hinken nach und peitschen gegen den Ansatz ----
    // Stand: gelegentliches Zucken eines Ohrs
    twitchT -= dt;
    if (twitchT <= 0) {
      twitchT = 2.5 + Math.random() * 4;
      twitchA = 0.3;
      twitchE = Math.random() < 0.5 ? 0 : 1;
    }
    if (twitchA > 0) twitchA -= dt;
    const calm = state === 'idle' || state === 'ready';
    const liftE = clamp(-vy * 0.045, -0.3, 0.6);
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      const tw2 = calm && twitchA > 0 && twitchE === i ? Math.sin((1 - twitchA / 0.3) * Math.PI * 2) * 0.22 : 0;
      const ex = cu[EAR_X];
      const ez = sx * (cu[EAR_Z] + liftE + tw2) - lat * 1.1;
      const fl = Math.sin(t * 7.5 + i * 1.7) * wind;
      const e0 = ears[i * 3];
      const e1 = ears[i * 3 + 1];
      const e2 = ears[i * 3 + 2];
      e0.rotation.x = spring(i, ex * 0.5 + 0.035 * fl - tw2 * 0.4, dt);
      e0.rotation.z = spring(2 + i, ez * 0.6, dt);
      e1.rotation.x = spring(4 + i * 4, ex * 0.32 - 0.05 * sv[i] + 0.06 * Math.sin(t * 7.5 + i * 1.7 - 0.9) * wind, dt, SPRING_K * 0.45, SPRING_D * 0.5);
      e1.rotation.z = spring(5 + i * 4, ez * 0.25 - 0.04 * sv[2 + i], dt, SPRING_K * 0.45, SPRING_D * 0.5);
      e2.rotation.x = spring(6 + i * 4, ex * 0.1 - 0.09 * sv[i] + 0.1 * Math.sin(t * 7.5 + i * 1.7 - 1.8) * wind, dt, SPRING_K * 0.24, SPRING_D * 0.32);
      e2.rotation.z = spring(7 + i * 4, ez * -0.1 - 0.07 * sv[2 + i], dt, SPRING_K * 0.24, SPRING_D * 0.32);
    }

    // ---- Schwanz: balanciert Kurven und Sprünge aus; die Spitze schwingt weich nach ----
    const tx = cu[TAIL_X] + clamp(-vy * 0.04, -0.5, 0.5);
    const tz = cu[TAIL_W] + lat * 1.2;
    tail[0].rotation.x = spring(12, tx, dt);
    tail[0].rotation.z = spring(13, tz * 0.6, dt);
    tail[1].rotation.x = spring(14, cu[TAIL_C] - 0.04 * sv[12], dt, SPRING_K * 0.5, SPRING_D * 0.55);
    tail[1].rotation.z = spring(15, tz * 0.5 - 0.05 * sv[13], dt, SPRING_K * 0.5, SPRING_D * 0.55);
    tail[2].rotation.x = spring(16, cu[TAIL_C] * 0.8 - 0.07 * sv[12], dt, SPRING_K * 0.28, SPRING_D * 0.36);
    tail[2].rotation.z = spring(17, tz * 0.4 - 0.08 * sv[13], dt, SPRING_K * 0.28, SPRING_D * 0.36);

    // ---- Lockenkrone: federt bei jedem Aufprall und Abdruck elastisch mit (Masse hinkt dem Kopf nach) ----
    const pelV = clamp((cu[PEL_Y] - lastPel) / dt, -3, 3) + clamp(vy, -12, 12) * 0.25;
    lastPel = cu[PEL_Y];
    const cb = spring(18, clamp(-pelV * 0.03, -0.09, 0.09), dt, 160, 11);
    crown.scale.set(1 - cb * 0.35, 1 + cb, 1 - cb * 0.35);
    crown.position.y = CROWN_Y + cb * 0.012;
    crown.rotation.x = spring(19, clamp(vy * 0.01, -0.1, 0.1) - (run ? 0.04 + 0.04 * s01 : 0), dt, 120, 10);
    crown.rotation.z = -lat * 0.14;
  }

  return { update };
}
