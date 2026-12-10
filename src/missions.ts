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

// ---- 3 Tagesaufgaben: leicht, mittel, schwer. Jeden Tag neu. ----
export const DAILY_REWARDS_M = [40, 80, 150] as const;
export const DAILY_TIERS = ['LEICHT', 'MITTEL', 'SCHWER'] as const;
interface DailyDef {
  id: MissionId;
  n: number;
}
/** Je Stufe ein Pool. Leicht: in 1–2 Läufen. Mittel: ein guter Lauf. Schwer: ein sehr guter Lauf oder viele Läufe. */
const DAILY_POOLS: readonly (readonly DailyDef[])[] = [
  [{ id: 'runs', n: 2 }, { id: 'collect', n: 50 }, { id: 'dodge', n: 12 }, { id: 'jumps', n: 6 }, { id: 'rolls', n: 5 }],
  [{ id: 'distance', n: 600 }, { id: 'coinsRun', n: 60 }, { id: 'powerups', n: 3 }, { id: 'zones', n: 3 }, { id: 'near', n: 4 }, { id: 'collect', n: 150 }],
  [{ id: 'distance', n: 1500 }, { id: 'coinsRun', n: 150 }, { id: 'dodge', n: 80 }, { id: 'near', n: 10 }, { id: 'jumps', n: 40 }],
];

const DAILY_STEP = [1, 5, 3] as const; // teilerfremd zur Pool-Größe: jede Aufgabe kommt dran
/** Die 3 Aufgaben eines Kalendertags (fest je Tag, keine doppelte Art). */
export function dailySet(day: number): DailyDef[] {
  const out: DailyDef[] = [];
  for (let t = 0; t < 3; t++) {
    const pool = DAILY_POOLS[t];
    let i = (((day * DAILY_STEP[t] + t) % pool.length) + pool.length) % pool.length;
    while (out.some((o) => o.id === pool[i].id)) i = (i + 1) % pool.length;
    out.push(pool[i]);
  }
  return out;
}

/** Neuer Kalendertag -> 3 neue Tagesaufgaben. Gibt true zurück, wenn gewechselt wurde. */
export function ensureDailyMission(today: number = dayNumber()): boolean {
  const s = getSave();
  const dm = s.data.dailyMissions;
  const set = dailySet(today);
  if (dm.day === today && dm.slots.length === 3 && dm.slots.every((x, i) => x.id === set[i].id)) return false;
  s.data.dailyMissions = { day: today, slots: set.map((d) => ({ id: d.id, progress: 0, done: false })) };
  s.save();
  return true;
}

export interface DailyMission extends ActiveMission {
  reward: number;
  /** 0 leicht, 1 mittel, 2 schwer */
  tier: number;
}

/** Tagesaufgaben für die Anzeige (leer = noch keine gesetzt). */
export function dailyMissions(): DailyMission[] {
  const dm = getSave().data.dailyMissions;
  if (dm.day < 0 || dm.slots.length !== 3) return [];
  const set = dailySet(dm.day);
  return dm.slots.map((slot, i) => ({
    id: slot.id as MissionId,
    text: MISSIONS[slot.id as MissionId].text.replace('{n}', String(set[i].n)),
    progress: slot.progress,
    target: set[i].n,
    done: slot.done,
    reward: DAILY_REWARDS_M[i],
    tier: i,
  }));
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
  // Tagesaufgaben laufen nebenher mit
  const dm = s.data.dailyMissions;
  if (dm.day >= 0 && dm.slots.length === 3) {
    const set = dailySet(dm.day);
    for (let i = 0; i < 3; i++) {
      const slot = dm.slots[i];
      const def = MISSIONS[slot.id as MissionId];
      if (slot.done || !def || def.event !== type) continue;
      const target = set[i].n;
      const p = MAX_EVENTS.includes(type) ? Math.max(slot.progress, amount) : slot.progress + amount;
      slot.progress = Math.min(target, Math.max(0, Math.floor(p)));
      if (slot.progress >= target) {
        slot.done = true;
        s.data.blitz += DAILY_REWARDS_M[i];
        out.push({ daily: true, id: def.id, text: def.text.replace('{n}', String(target)), target, reward: DAILY_REWARDS_M[i] });
      }
    }
  }
  if (out.length === 0) return out; // Fortschritt wird am Run-Ende gespeichert (missionsEndRun)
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
  for (const slot of s.data.dailyMissions.slots) {
    if (!slot.done && MISSIONS[slot.id as MissionId]?.kind === 'run') slot.progress = 0;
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

/** Pool in Reihenfolge von MISSION_IDS. */
export function missionPool(): MissionDef[] {
  return MISSION_IDS.map((id) => MISSIONS[id]);
}
