import { describe, it, expect, beforeEach } from 'vitest';
import { initSave, MemoryStorage, repairSave } from './save';
import { claimDaily, dailyState, dayNumber, DAILY_REWARDS } from './daily';

describe('Tägliche Belohnung', () => {
  beforeEach(() => {
    initSave(new MemoryStorage());
  });

  it('einmal pro Tag, Stufen steigen', () => {
    expect(dailyState(100)).toEqual({ available: true, index: 0 });
    expect(claimDaily(100)).toMatchObject({ ok: true, reward: DAILY_REWARDS[0] });
    expect(claimDaily(100).ok).toBe(false);
    expect(dailyState(100)).toEqual({ available: false, index: 1 });
    expect(claimDaily(101)).toMatchObject({ ok: true, reward: DAILY_REWARDS[1] });
  });

  it('verpasste Tage kosten nichts: die Serie geht weiter', () => {
    claimDaily(100);
    expect(claimDaily(130)).toMatchObject({ ok: true, reward: DAILY_REWARDS[1], index: 1 });
  });

  it('Tag 7 bringt ein Notfall-Schild, danach beginnt es von vorn', () => {
    const s = initSave(new MemoryStorage());
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += claimDaily(200 + i).reward;
    expect(s.data.blitz).toBe(sum);
    expect(s.data.gadgets.emergencyShield).toBe(1);
    expect(claimDaily(207)).toMatchObject({ reward: DAILY_REWARDS[0], index: 0 });
  });

  it('Uhr zurückgestellt: nichts abholbar', () => {
    claimDaily(100);
    expect(claimDaily(99).ok).toBe(false);
  });

  it('Kalendertag in Ortszeit', () => {
    const noonUtc = 86400000 * 10 + 12 * 3600000;
    expect(dayNumber(noonUtc, 0)).toBe(10);
    expect(dayNumber(86400000 * 10 + 23.5 * 3600000, -60)).toBe(11); // UTC+1: schon der nächste Tag
  });

  it('Reparatur: fehlendes oder kaputtes Feld', () => {
    expect(repairSave({ v: 2 }).daily).toEqual({ last: -1, count: 0 });
    expect(repairSave({ v: 2, daily: { last: 'x', count: -4 } }).daily).toEqual({ last: -1, count: 0 });
  });
});
