// Tägliche Belohnung: 7 Stufen, die sich wiederholen. Ein verpasster Tag kostet nichts –
// die Serie macht einfach beim nächsten Besuch weiter (Freude statt Druck).
// Kein Three.js, kein DOM. Arbeitet auf dem aktiven Save (save.ts).
import { getSave, MAX_GADGETS } from './save';

/** Blitze für Tag 1..7 */
export const DAILY_REWARDS: readonly number[] = [20, 30, 40, 50, 60, 80, 150];
/** Tag 7 legt ein Notfall-Schild obendrauf. */
export const DAILY_BONUS_DAY = 6;

/** Kalendertag in Ortszeit als fortlaufende Zahl. */
export function dayNumber(nowMs: number = Date.now(), tzOffsetMin: number = new Date(nowMs).getTimezoneOffset()): number {
  return Math.floor((nowMs - tzOffsetMin * 60000) / 86400000);
}

export interface DailyState {
  /** heute noch nicht abgeholt */
  available: boolean;
  /** Stufe 0..6, die heute dran ist (bzw. morgen, wenn schon abgeholt) */
  index: number;
}

export function dailyState(today: number = dayNumber()): DailyState {
  const d = getSave().data.daily;
  return { available: today > d.last, index: d.count % DAILY_REWARDS.length };
}

export interface DailyClaim {
  ok: boolean;
  reward: number;
  /** Tag 7: zusätzlich 1 Notfall-Schild */
  shield: boolean;
  index: number;
}

/** Belohnung des Tages abholen. Höchstens einmal je Kalendertag. */
export function claimDaily(today: number = dayNumber()): DailyClaim {
  const s = getSave();
  const d = s.data.daily;
  const index = d.count % DAILY_REWARDS.length;
  if (today <= d.last) return { ok: false, reward: 0, shield: false, index };
  const reward = DAILY_REWARDS[index];
  const shield = index === DAILY_BONUS_DAY;
  s.data.blitz += reward;
  if (shield) s.data.gadgets.emergencyShield = Math.min(MAX_GADGETS, s.data.gadgets.emergencyShield + 1);
  d.last = today;
  d.count++;
  s.save();
  return { ok: true, reward, shield, index };
}
