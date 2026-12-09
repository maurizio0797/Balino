// Missionen (SPEC_V2 §4): Pool, Sets, Fortschritt, Belohnung, Multiplikator.
// Kein Three.js, kein DOM. Arbeitet auf dem aktiven Save (save.ts).
import { getSave, makeSlots, MAX_MULT, MISSION_IDS, type MissionId } from './save';
import { dayNumber } from './daily';

export type MissionEventType =
  | 'coin' | 'dodge' | 'powerup' | 'dangerSurvived' | 'barrierJump'
  | 'distance' | 'gateRoll' | 'smash' | 'score'
  | 'near' | 'coinRun' | 'run' | 'zone';

export interface MissionDef {
  id: MissionId;
  text: string; // {n} = Ziel
  base: number;
  kind: 'total' | 'run';
  event: MissionEventType;
}

export interface CompletedMission {
  /** Tages-Mission (größere Belohnung) */
  daily?: boolean;
  id: MissionId;
  text: string;
  target: number;
  reward: number;
}

export interface ActiveMission {
  id: MissionId;
  text: string;
  progress: number;
  target: number;
  done: boolean;
}

export const MISSION_REWARD = 50;

// Reihenfolge = MISSION_IDS (Pool #0..#8)
export const MISSIONS: Record<MissionId, MissionDef> = {
  collect: { id: 'collect', text: 'Sammle {n} Blitze', base: 120, kind: 'total', event: 'coin' },
  dodge: { id: 'dodge', text: 'Weiche {n} Hindernissen aus', base: 20, kind: 'total', event: 'dodge' },
  powerups: { id: 'powerups', text: 'Nutze {n} Power-Ups', base: 2, kind: 'total', event: 'powerup' },
  danger: { id: 'danger', text: 'Überlebe {n}x den Danger-State', base: 1, kind: 'total', event: 'dangerSurvived' },
  jumps: { id: 'jumps', text: 'Springe {n}x über Barrieren', base: 15, kind: 'total', event: 'barrierJump' },
  distance: { id: 'distance', text: 'Laufe {n} m in einem Run', base: 500, kind: 'run', event: 'distance' },
  rolls: { id: 'rolls', text: 'Rolle {n}x unter Toren durch', base: 10, kind: 'total', event: 'gateRoll' },
  smash: { id: 'smash', text: 'Sprenge {n} Hindernisse im Boost', base: 5, kind: 'total', event: 'smash' },
  score: { id: 'score', text: 'Erreiche {n} Punkte in einem Run', base: 1500, kind: 'run', event: 'score' },
  near: { id: 'near', text: 'Weiche {n}x im letzten Moment aus', base: 4, kind: 'total', event: 'near' },
  coinsRun: { id: 'coinsRun', text: 'Sammle {n} Blitze in einem Run', base: 60, kind: 'run', event: 'coinRun' },
  runs: { id: 'runs', text: 'Spiele {n} Runs', base: 3, kind: 'total', event: 'run' },
  zones: { id: 'zones', text: 'Erreiche {n}x einen neuen Stadtteil', base: 3, kind: 'total', event: 'zone' },
};

/** Ereignisse, die den Höchstwert eines Runs melden (statt zu addieren). */
const MAX_EVENTS: readonly MissionEventType[] = ['distance', 'score', 'coinRun'];

// ---- Tages-Mission: jeden Tag eine andere, etwas größer, mit dicker Belohnung ----
export const DAILY_MISSION_REWARD = 150;
const DAILY_FACTOR = 1.5;
/** Nur Missionen, die jeder an einem Tag schaffen kann. */
const DAILY_POOL: readonly MissionId[] = ['collect', 'dodge', 'jumps', 'rolls', 'near', 'runs', 'powerups', 'distance', 'coinsRun', 'zones'];

export function dailyMissionId(day: number): MissionId {
  return DAILY_POOL[((day % DAILY_POOL.length) + DAILY_POOL.length) % DAILY_POOL.length];
}

export function dailyTarget(id: MissionId): number {
  return Math.round(MISSIONS[id].base * DAILY_FACTOR);
}

/** Neuer Kalendertag -> neue Tages-Mission. Gibt true zurück, wenn gewechselt wurde. */
export function ensureDailyMission(today: number = dayNumber()): boolean {
  const s = getSave();
  if (s.data.dailyMission.day === today) return false;
  s.data.dailyMission = { day: today, id: dailyMissionId(today), progress: 0, done: false };
  s.save();
  return true;
}

/** Tages-Mission für die Anzeige (null = noch keine gesetzt). */
export function dailyMission(): ActiveMission | null {
  const dm = getSave().data.dailyMission;
  if (dm.day < 0) return null;
  const id = dm.id as MissionId;
  const target = dailyTarget(id);
  return { id, text: MISSIONS[id].text.replace('{n}', String(target)), progress: dm.progress, target, done: dm.done };
}

/** Ziel einer Mission im Set `setIndex`: alle 3 Sets +25 %. */
export function missionTarget(id: MissionId, setIndex: number): number {
  return Math.round(MISSIONS[id].base * (1 + 0.25 * Math.floor(setIndex / 3)));
}

export function missionText(id: MissionId, setIndex: number): string {
  return MISSIONS[id].text.replace('{n}', String(missionTarget(id, setIndex)));
}

/** IDs des Sets `n` (Pool 3n..3n+2 modulo 9). */
export function setMissionIds(setIndex: number): MissionId[] {
  return makeSlots(setIndex).map((s) => s.id as MissionId);
}

/** Ereignis melden. `distance`/`score`/`coinRun` setzen auf den Höchstwert, alle anderen addieren. */
export function missionEvent(type: MissionEventType, amount = 1): CompletedMission[] {
  const s = getSave();
  const m = s.data.missions;
  const out: CompletedMission[] = [];
  for (const slot of m.slots) {
    if (slot.done) continue;
    const def = MISSIONS[slot.id as MissionId];
    if (!def || def.event !== type) continue;
    const target = missionTarget(def.id, m.setIndex);
    const p = MAX_EVENTS.includes(type) ? Math.max(slot.progress, amount) : slot.progress + amount;
    slot.progress = Math.min(target, Math.max(0, Math.floor(p)));
    if (slot.progress >= target) {
      slot.done = true;
      s.data.blitz += MISSION_REWARD;
      out.push({ id: def.id, text: missionText(def.id, m.setIndex), target, reward: MISSION_REWARD });
    }
  }
  // Tages-Mission läuft nebenher mit
  const dm = s.data.dailyMission;
  let dailyMoved = false;
  if (dm.day >= 0 && !dm.done) {
    const def = MISSIONS[dm.id as MissionId];
    if (def && def.event === type) {
      const target = dailyTarget(def.id);
      const p = MAX_EVENTS.includes(type) ? Math.max(dm.progress, amount) : dm.progress + amount;
      dm.progress = Math.min(target, Math.max(0, Math.floor(p)));
      dailyMoved = true;
      if (dm.progress >= target) {
        dm.done = true;
        s.data.blitz += DAILY_MISSION_REWARD;
        out.push({ daily: true, id: def.id, text: def.text.replace('{n}', String(target)), target, reward: DAILY_MISSION_REWARD });
      }
    }
  }
  if (out.length === 0) {
    void dailyMoved; // Fortschritt wird am Run-Ende gespeichert (missionsEndRun)
    return out;
  }
  // Set komplett -> Multiplikator +1 (max 10), nächstes Set
  if (m.slots.every((x) => x.done)) {
    m.multiplier = Math.min(MAX_MULT, m.multiplier + 1);
    m.setIndex++;
    m.slots = makeSlots(m.setIndex);
  }
  s.save();
  return out;
}

/** Run-Ende: offene `run`-Missionen fallen auf 0; Fortschritt wird gespeichert. */
export function missionsEndRun(): void {
  const s = getSave();
  for (const slot of s.data.missions.slots) {
    const def = MISSIONS[slot.id as MissionId];
    if (!slot.done && def && def.kind === 'run') slot.progress = 0;
  }
  const dm = s.data.dailyMission;
  if (!dm.done && MISSIONS[dm.id as MissionId]?.kind === 'run') dm.progress = 0;
  s.save();
}

export function activeMissions(): ActiveMission[] {
  const m = getSave().data.missions;
  return m.slots.map((slot) => {
    const id = slot.id as MissionId;
    return {
      id,
      text: missionText(id, m.setIndex),
      progress: slot.progress,
      target: missionTarget(id, m.setIndex),
      done: slot.done,
    };
  });
}

export function missionMultiplier(): number {
  return getSave().data.missions.multiplier;
}

/** Pool in Reihenfolge von MISSION_IDS. */
export function missionPool(): MissionDef[] {
  return MISSION_IDS.map((id) => MISSIONS[id]);
}
