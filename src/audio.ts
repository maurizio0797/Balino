// Prozeduraler Ton (SPEC_V2 §10, Task 11): Web Audio ohne Dateien. Alles synthetisiert (Oszillatoren,
// ein einmal erzeugter Rausch-Buffer, Filter, Hüllkurven). Kontext erst beim ersten Tap/Tastendruck.
// Fehlt Web Audio oder wirft es: stumm weiter, nie crashen. Reine Logik (Combo, Drosselung) ist Node-testbar.

export type SfxId =
  | 'swipe'
  | 'jump'
  | 'slide'
  | 'coin'
  | 'stumble'
  | 'crash'
  | 'smash'
  | 'shieldBreak'
  | 'shieldOn'
  | 'magnet'
  | 'double'
  | 'pickup'
  | 'buy'
  | 'deny'
  | 'mission'
  | 'ui'
  | 'zone'
  | 'start'
  | 'near'
  | 'record'
  | 'reward'
  | 'tick';

// ---- Münz-Combo (reine Logik) ----
/** Dur-Pentatonik in Halbtönen: steigt in Stufen, klingt nie schief. */
export const COIN_SCALE = [0, 2, 4, 7, 9] as const;
export const COIN_BASE_HZ = 659.26; // E5
export const COMBO_MAX = 8; // Deckel: Stufe 8 = +19 Halbtöne
export const COMBO_RESET_T = 0.45; // Pause, nach der die Combo zurückfällt (s)
export const COIN_MIN_GAP = 0.04; // Drosselung: höchstens ein Münz-Ton je 40 ms

export interface CoinCombo {
  step: number;
  lastHit: number;
  lastPlay: number;
}

export function createCombo(): CoinCombo {
  return { step: 0, lastHit: -1e9, lastPlay: -1e9 };
}

/** Münze zum Zeitpunkt `now` (s): Combo-Stufe weiterzählen; -1 = gedrosselt (kein Ton). */
export function coinStep(c: CoinCombo, now: number): number {
  if (now - c.lastHit > COMBO_RESET_T) c.step = 0;
  else if (c.step < COMBO_MAX) c.step++;
  c.lastHit = now;
  if (now - c.lastPlay < COIN_MIN_GAP) return -1;
  c.lastPlay = now;
  return c.step;
}

/** Halbtöne über dem Grundton für Combo-Stufe `step` (Tonleiter, oktavweise). */
export function comboSemis(step: number): number {
  const s = Math.max(0, Math.min(COMBO_MAX, Math.floor(step)));
  return Math.floor(s / COIN_SCALE.length) * 12 + COIN_SCALE[s % COIN_SCALE.length];
}

export function comboHz(step: number): number {
  return COIN_BASE_HZ * Math.pow(2, comboSemis(step) / 12);
}

// ---- Web Audio ----
const VOL = 0.5; // Master-Lautstärke
const MAX_VOICES = 18; // kleine Voice-Begrenzung
const MUTE_RAMP = 0.03;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = false;
let held = false; // vom Spiel angehalten (Tab weg / Fenster ohne Fokus)
let failed = false;
// Zähler je Kontext (Offline-Render zählt getrennt): Voices + lebende Nodes (DEV-Messung)
let st = { voices: 0, live: 0 };
const combo = createCombo();
// Boost-/Turbo-Brummen
let humSrc: OscillatorNode[] | null = null;
let humGain: GainNode | null = null;
let humOn = false;
/** Nur DEV: Auslöse-Zähler je Sound */
const counts: Record<string, number> = {};

type Ctor = new () => AudioContext;

function makeCtx(): void {
  if (ctx || failed) return;
  try {
    const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
    const C = w.AudioContext ?? w.webkitAudioContext;
    if (!C) {
      failed = true;
      return;
    }
    const c = new C();
    attach(c, c.destination);
    ctx = c;
    // iOS: ein stiller Puffer im Gesten-Handler entsperrt die Ausgabe endgültig
    const s = c.createBufferSource();
    s.buffer = c.createBuffer(1, 1, 22050);
    s.connect(c.destination);
    s.onended = () => s.disconnect();
    s.start(0);
  } catch {
    failed = true;
    ctx = null;
  }
}

/** Master + Rausch-Buffer an einem (auch Offline-)Kontext anlegen. */
function attach(c: BaseAudioContext, dest: AudioNode): void {
  master = c.createGain();
  master.gain.value = muted ? 0 : VOL;
  master.connect(dest);
  const len = Math.floor(c.sampleRate * 1.0);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}

/** Erster Tap/Tastendruck (und jeder weitere): Kontext erzeugen bzw. fortsetzen (Autoplay-/iOS-Sperre). */
function unlock(): void {
  makeCtx();
  if (ctx && !held && ctx.state !== 'running') {
    try {
      void ctx.resume().catch(() => undefined);
    } catch {
      /* stumm weiter */
    }
  }
}

export function initAudio(mute: boolean): void {
  muted = mute;
  const o: AddEventListenerOptions = { capture: true, passive: true };
  window.addEventListener('pointerdown', unlock, o);
  window.addEventListener('touchend', unlock, o);
  window.addEventListener('keydown', unlock, o);
}

export function setMuted(m: boolean): void {
  muted = m;
  if (!ctx || !master) return;
  try {
    const t = ctx.currentTime;
    const g = master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(m ? 0 : VOL, t + MUTE_RAMP);
  } catch {
    /* stumm weiter */
  }
}

/** Spiel pausiert (Tab weg, Fenster ohne Fokus): Kontext anhalten. */
export function suspendAudio(): void {
  held = true;
  if (!ctx) return;
  try {
    void ctx.suspend().catch(() => undefined);
  } catch {
    /* stumm weiter */
  }
}

/** Zurück im Vordergrund: Kontext fortsetzen (klappt das ohne Geste nicht, entsperrt der nächste Tap). */
export function resumeAudio(): void {
  held = false;
  unlockIfReady();
}

function unlockIfReady(): void {
  if (ctx && ctx.state !== 'running') {
    try {
      void ctx.resume().catch(() => undefined);
    } catch {
      /* stumm weiter */
    }
  }
}

// ---- Bausteine ----
function done(nodes: AudioNode[], voice = true): () => void {
  const s = st;
  s.live += nodes.length;
  if (voice) s.voices++;
  return () => {
    for (let i = 0; i < nodes.length; i++) nodes[i].disconnect();
    s.live -= nodes.length;
    if (voice) s.voices--;
  };
}

/** Hüllkurve: kurze Attack-Rampe, exponentielles Ausklingen (keine Klicks). */
function env(g: GainNode, t: number, a: number, peak: number, d: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

interface FilterOpt {
  type: BiquadFilterType;
  f0: number;
  f1: number;
  q: number;
}

/** Oszillator mit Tonhöhen-Glide f0 -> f1, optional Filter. */
function tone(
  c: BaseAudioContext,
  type: OscillatorType,
  f0: number,
  f1: number,
  t: number,
  dur: number,
  peak: number,
  a = 0.005,
  flt?: FilterOpt,
): void {
  if (!master || st.voices >= MAX_VOICES) return;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + dur);
  const g = c.createGain();
  env(g, t, a, peak, dur);
  const nodes: AudioNode[] = [o, g];
  if (flt) {
    const f = c.createBiquadFilter();
    f.type = flt.type;
    f.Q.value = flt.q;
    f.frequency.setValueAtTime(flt.f0, t);
    f.frequency.exponentialRampToValueAtTime(flt.f1, t + a + dur);
    o.connect(f).connect(g);
    nodes.push(f);
  } else o.connect(g);
  g.connect(master);
  o.onended = done(nodes);
  o.start(t);
  o.stop(t + a + dur + 0.03);
}

/** Gefiltertes Rauschen (Whoosh, Zischen, Impact). */
function noise(c: BaseAudioContext, t: number, dur: number, peak: number, flt: FilterOpt, a = 0.01): void {
  if (!master || !noiseBuf || st.voices >= MAX_VOICES) return;
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = flt.type;
  f.Q.value = flt.q;
  f.frequency.setValueAtTime(flt.f0, t);
  f.frequency.exponentialRampToValueAtTime(flt.f1, t + a + dur);
  const g = c.createGain();
  env(g, t, a, peak, dur);
  s.connect(f).connect(g).connect(master);
  s.onended = done([s, f, g]);
  s.start(t, Math.random() * 0.5);
  s.stop(t + a + dur + 0.03);
}

const bp = (f0: number, f1: number, q: number): FilterOpt => ({ type: 'bandpass', f0, f1, q });
const lp = (f0: number, f1: number, q = 0.7): FilterOpt => ({ type: 'lowpass', f0, f1, q });

/** Noten-Folge (Hz) im Abstand `gap`, letzte Note länger. */
function notes(c: BaseAudioContext, t: number, hz: readonly number[], gap: number, len: number, last: number, peak: number, type: OscillatorType = 'triangle'): void {
  for (let i = 0; i < hz.length; i++) {
    const end = i === hz.length - 1;
    tone(c, type, hz[i], hz[i], t + i * gap, end ? last : len, peak, 0.006);
  }
}

const NOTE = (semi: number): number => 523.25 * Math.pow(2, semi / 12); // relativ zu C5

/** Klangrezepte. `arg` = Combo-Stufe (Münze). */
function play(c: BaseAudioContext, id: SfxId, t: number, arg: number): void {
  switch (id) {
    case 'swipe':
      noise(c, t, 0.13, 0.32, bp(500, 2600, 1.4), 0.025);
      break;
    case 'jump':
      tone(c, 'triangle', 280, 640, t, 0.15, 0.3, 0.006);
      tone(c, 'sine', 560, 1280, t, 0.1, 0.08, 0.006);
      break;
    case 'slide':
      noise(c, t, 0.26, 0.2, bp(4200, 1300, 0.9), 0.02);
      break;
    case 'coin': {
      const f = comboHz(arg);
      tone(c, 'triangle', f, f, t, 0.05, 0.2, 0.003);
      tone(c, 'triangle', f * 1.335, f * 1.335, t + 0.045, 0.12, 0.18, 0.003);
      tone(c, 'sine', f * 2.67, f * 2.67, t + 0.045, 0.08, 0.04, 0.003);
      break;
    }
    case 'stumble':
      tone(c, 'sine', 170, 55, t, 0.2, 0.5, 0.004);
      noise(c, t, 0.1, 0.3, lp(1600, 300), 0.003);
      break;
    case 'crash':
      noise(c, t, 0.55, 0.42, lp(2400, 120), 0.004);
      tone(c, 'sine', 140, 38, t, 0.45, 0.42, 0.004);
      tone(c, 'square', 440, 110, t + 0.08, 0.5, 0.07, 0.01, lp(2200, 500));
      break;
    case 'smash':
      noise(c, t, 0.16, 0.34, bp(2200, 500, 1.1), 0.003);
      tone(c, 'square', 900, 180, t, 0.12, 0.06, 0.003, lp(3000, 800));
      break;
    case 'shieldBreak':
      noise(c, t, 0.42, 0.38, bp(3200, 260, 1.6), 0.005);
      tone(c, 'sine', 960, 110, t, 0.36, 0.3, 0.005);
      break;
    case 'shieldOn':
      tone(c, 'sine', 320, 960, t, 0.28, 0.24, 0.02);
      tone(c, 'sine', 480, 1440, t + 0.02, 0.26, 0.08, 0.02);
      break;
    case 'magnet':
      tone(c, 'sine', 200, 480, t, 0.1, 0.32, 0.01);
      tone(c, 'sine', 240, 560, t + 0.12, 0.12, 0.32, 0.01);
      break;
    case 'double':
      notes(c, t, [NOTE(7), NOTE(19)], 0.08, 0.07, 0.16, 0.22);
      break;
    case 'pickup':
      notes(c, t, [NOTE(7), NOTE(11), NOTE(14)], 0.05, 0.06, 0.12, 0.18);
      break;
    case 'buy':
      notes(c, t, [NOTE(0), NOTE(4), NOTE(7), NOTE(12)], 0.07, 0.07, 0.3, 0.2);
      break;
    case 'deny':
      tone(c, 'square', 196, 180, t, 0.08, 0.12, 0.004, lp(1400, 1000));
      tone(c, 'square', 165, 150, t + 0.12, 0.12, 0.12, 0.004, lp(1400, 900));
      break;
    case 'mission':
      notes(c, t, [NOTE(7), NOTE(12), NOTE(16), NOTE(19)], 0.09, 0.08, 0.4, 0.17);
      notes(c, t + 0.27, [NOTE(12)], 0, 0, 0.4, 0.1, 'sine');
      break;
    case 'ui':
      tone(c, 'sine', 1300, 800, t, 0.035, 0.18, 0.002);
      break;
    case 'zone':
      tone(c, 'sine', NOTE(0), NOTE(0), t, 0.6, 0.1, 0.02);
      tone(c, 'sine', NOTE(7), NOTE(7), t + 0.1, 0.6, 0.08, 0.02);
      break;
    case 'near':
      noise(c, t, 0.14, 0.26, bp(1800, 5200, 1.6), 0.01);
      tone(c, 'triangle', NOTE(12), NOTE(19), t, 0.11, 0.16, 0.004);
      break;
    case 'record':
      notes(c, t, [NOTE(0), NOTE(4), NOTE(7), NOTE(12), NOTE(16)], 0.07, 0.08, 0.5, 0.18);
      break;
    case 'reward':
      notes(c, t, [NOTE(7), NOTE(12), NOTE(14), NOTE(19), NOTE(24)], 0.08, 0.09, 0.55, 0.17);
      noise(c, t + 0.3, 0.3, 0.08, bp(5000, 9000, 1.2), 0.02);
      break;
    case 'tick':
      tone(c, 'square', 880, 880, t, 0.04, 0.07, 0.002, lp(2400, 1600));
      break;
    case 'start':
      noise(c, t, 0.42, 0.3, bp(300, 3200, 1.2), 0.06);
      tone(c, 'sine', 180, 620, t, 0.35, 0.1, 0.04);
      break;
  }
}

/** Sound auslösen. Münzen: Combo + Drosselung intern. */
export function sfx(id: SfxId): void {
  if (import.meta.env.DEV) counts[id] = (counts[id] ?? 0) + 1;
  const c = ctx;
  if (!c || !master || c.state !== 'running') return;
  try {
    let arg = 0;
    if (id === 'coin') {
      arg = coinStep(combo, c.currentTime);
      if (arg < 0) return;
    }
    play(c, id, c.currentTime + 0.005, arg);
  } catch {
    /* stumm weiter */
  }
}

/** Boost-/Turbo-Brummen: jedes Frame mit dem Soll-Zustand aufrufen; startet/stoppt mit Fade. */
export function hum(on: boolean): void {
  if (on === humOn) return;
  humOn = on;
  if (import.meta.env.DEV && on) counts.boostHum = (counts.boostHum ?? 0) + 1;
  const c = ctx;
  if (!c || !master) {
    humOn = false; // ohne Kontext: beim nächsten Frame erneut versuchen
    return;
  }
  try {
    const t = c.currentTime;
    if (on) {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.2);
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 520;
      f.Q.value = 3;
      const a = c.createOscillator();
      a.type = 'sawtooth';
      a.frequency.value = 72;
      const b = c.createOscillator();
      b.type = 'sawtooth';
      b.frequency.value = 72.9;
      // Wobble: LFO auf die Filterfrequenz
      const lfo = c.createOscillator();
      lfo.frequency.value = 7;
      const lg = c.createGain();
      lg.gain.value = 180;
      lfo.connect(lg).connect(f.frequency);
      a.connect(f);
      b.connect(f);
      f.connect(g).connect(master);
      a.onended = done([a, b, lfo, lg, f, g], false);
      a.start(t);
      b.start(t);
      lfo.start(t);
      humSrc = [a, b, lfo];
      humGain = g;
    } else if (humSrc && humGain) {
      const g = humGain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0.0001, t + 0.18);
      for (let i = 0; i < humSrc.length; i++) humSrc[i].stop(t + 0.2);
      humSrc = null;
      humGain = null;
    }
  } catch {
    humSrc = null;
    humGain = null;
  }
}

// ---- Nur DEV: Messung ----
export function devAudio(): {
  state: string;
  gain: number;
  muted: boolean;
  held: boolean;
  live: number;
  voices: number;
  hum: boolean;
  combo: number;
  counts: Record<string, number>;
} {
  return {
    state: ctx ? ctx.state : 'none',
    gain: master ? master.gain.value : -1,
    muted,
    held,
    live: st.live,
    voices: st.voices,
    hum: humSrc !== null,
    combo: combo.step,
    counts,
  };
}

/** Nur DEV: Sound offline rendern (Stille/Clipping/Ausklingen prüfen). Liefert Peak, Rest-Peak der letzten 20 ms, RMS. */
export async function devRender(id: SfxId, arg = 0, sec = 1.2): Promise<{ peak: number; tail: number; rms: number }> {
  const sr = 44100;
  const oc = new OfflineAudioContext(1, Math.floor(sr * sec), sr);
  const keep = { master, noiseBuf, st };
  st = { voices: 0, live: 0 }; // Zähler gehören zum Offline-Kontext, nicht zum Spiel
  try {
    attach(oc, oc.destination);
    if (master) master.gain.value = VOL;
    play(oc, id, 0.01, arg);
  } finally {
    master = keep.master;
    noiseBuf = keep.noiseBuf;
    st = keep.st;
  }
  const buf = await oc.startRendering();
  const d = buf.getChannelData(0);
  let peak = 0;
  let tail = 0;
  let sum = 0;
  const tailFrom = d.length - Math.floor(sr * 0.02);
  for (let i = 0; i < d.length; i++) {
    const v = Math.abs(d[i]);
    if (v > peak) peak = v;
    if (i >= tailFrom && v > tail) tail = v;
    sum += d[i] * d[i];
  }
  return { peak, tail, rms: Math.sqrt(sum / d.length) };
}
