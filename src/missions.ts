// Missionen (SPEC_V2 §4): Pool, Sets, Fortschritt, Belohnung, Multiplikator.
// Kein Three.js, kein DOM. Arbeitet auf dem aktiven Save (save.ts).
import { getSave, makeSlots, MAX_MULT, MISSION_IDS, type MissionId } from './save';

export type MissionEventType =
  | 'coin' | 'dodge' | 'powerup' | 'dangerSurvived' | 'barrierJump'
  | 'distance' | 'gateRoll' | 'smash' | 'score';

export interface MissionDef {
  id: MissionId;
  text: string; // {n} = Ziel
  base: number;
  kind: 'total' | 'run';
  event: MissionEventType;
}

export interface CompletedMission {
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
};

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

/** Ereignis melden. `distance`/`score` setzen auf den Höchstwert, alle anderen addieren. */
export function missionEvent(type: MissionEventType, amount = 1): CompletedMission[] {
  const s = getSave();
  const m = s.data.missions;
  const out: CompletedMission[] = [];
  for (const slot of m.slots) {
    if (slot.done) continue;
    const def = MISSIONS[slot.id as MissionId];
    if (!def || def.event !== type) continue;
    const target = missionTarget(def.id, m.setIndex);
    const p = type === 'distance' || type === 'score' ? Math.max(slot.progress, amount) : slot.progress + amount;
    slot.progress = Math.min(target, Math.max(0, Math.floor(p)));
    if (slot.progress >= target) {
      slot.done = true;
      s.data.blitz += MISSION_REWARD;
      out.push({ id: def.id, text: missionText(def.id, m.setIndex), target, reward: MISSION_REWARD });
    }
  }
  if (out.length === 0) return out;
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

/** Pool in Spec-Reihenfolge (#0..#8). */
export function missionPool(): MissionDef[] {
  return MISSION_IDS.map((id) => MISSIONS[id]);
}
