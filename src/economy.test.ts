import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryStorage, SAVE_KEY, initSave, type SaveSystem } from './save';
import {
  buyGadget, buySuit, buyUpgrade, creditRun, equipSuit, suitEffects, rollChest, nextGoal, canRevive, buyRevive,
  upgradeCost, upgradeValue, useGadget,
} from './economy';

let st: MemoryStorage;
let s: SaveSystem;
const stored = () => JSON.parse(st.getItem(SAVE_KEY) as string);

beforeEach(() => {
  st = new MemoryStorage();
  s = initSave(st);
});

describe('Upgrades', () => {
  it('Kostenkurve und Werte', () => {
    expect([1, 2, 3, 4].map(upgradeCost)).toEqual([100, 220, 400, 650]);
    expect(upgradeCost(5)).toBe(Infinity);
    expect(upgradeValue('boost', 1)).toBe(5);
    expect(upgradeValue('magnet', 4)).toBe(10.5);
    expect(upgradeValue('shield', 5)).toBe(15);
    expect(upgradeValue('double', 9)).toBe(12);
  });

  it('ok / funds / max', () => {
    s.data.blitz = 99;
    expect(buyUpgrade('boost')).toEqual({ ok: false, reason: 'funds' });
    expect(s.data.upgrades.boost).toBe(1);
    s.data.blitz = 1370;
    for (let i = 0; i < 4; i++) expect(buyUpgrade('boost')).toEqual({ ok: true });
    expect(s.data.blitz).toBe(0);
    expect(s.data.upgrades.boost).toBe(5);
    expect(stored().upgrades.boost).toBe(5);
    s.data.blitz = 10000;
    expect(buyUpgrade('boost')).toEqual({ ok: false, reason: 'max' });
    expect(s.data.blitz).toBe(10000);
  });
});

describe('Anzüge', () => {
  it('ok / funds / owned / locked', () => {
    s.data.blitz = 449;
    expect(buySuit('solar')).toEqual({ ok: false, reason: 'funds' });
    expect(equipSuit('solar')).toEqual({ ok: false, reason: 'locked' });
    expect(buySuit('classic')).toEqual({ ok: false, reason: 'owned' });
    s.data.blitz = 450;
    expect(buySuit('solar')).toEqual({ ok: true });
    expect(s.data.blitz).toBe(0);
    expect(buySuit('solar')).toEqual({ ok: false, reason: 'owned' });
    expect(s.data.suits.active).toBe('classic');
    expect(equipSuit('solar')).toEqual({ ok: true });
    expect(stored().suits).toEqual({ owned: ['classic', 'solar'], active: 'solar' });
  });

  it('suitEffects', () => {
    expect(suitEffects('classic')).toEqual({
      payoutMult: 1, dangerT: 6, laneTimeMult: 1, powerupSpawnMult: 1, multBonus: 0,
    });
    expect(suitEffects('solar').payoutMult).toBe(1.2);
    expect(suitEffects('shadow')).toMatchObject({ dangerT: 4, laneTimeMult: 0.85 });
    expect(suitEffects('nova')).toMatchObject({ powerupSpawnMult: 0.8, multBonus: 1 });
  });
});

describe('Gadgets', () => {
  it('ok / funds / max und Verbrauch', () => {
    s.data.blitz = 79;
    expect(buyGadget('emergencyShield')).toEqual({ ok: false, reason: 'funds' });
    s.data.blitz = 200;
    expect(buyGadget('headstart')).toEqual({ ok: true });
    expect(s.data.blitz).toBe(80);
    expect(s.data.gadgets.headstart).toBe(1);
    s.data.gadgets.emergencyShield = 99;
    expect(buyGadget('emergencyShield')).toEqual({ ok: false, reason: 'max' });
    expect(useGadget('headstart')).toBe(true);
    expect(useGadget('headstart')).toBe(false);
    expect(stored().gadgets).toEqual({ emergencyShield: 99, headstart: 0 });
  });
});

describe('creditRun', () => {
  it('zahlt aus, setzt Highscore und Statistik', () => {
    s.data.best = 100;
    expect(creditRun(37, 90, 420.6)).toMatchObject({ payout: 37, newBest: false });
    expect(creditRun(3, 250, 100)).toMatchObject({ payout: 3, newBest: true });
    expect(s.data.blitz).toBe(40);
    expect(s.data.best).toBe(250);
    expect(s.data.stats).toEqual({ runs: 2, totalDist: 520, totalBlitz: 40 });
    expect(stored().blitz).toBe(40);
  });

  it('Solar-Bonus wird aufgerundet, ohne Float-Rauschen', () => {
    s.data.suits = { owned: ['classic', 'solar'], active: 'solar' };
    expect(creditRun(11, 0, 0).payout).toBe(14); // 13.2 -> 14
    expect(creditRun(10, 0, 0).payout).toBe(12); // 12.000000000000002 -> 12
    expect(creditRun(0, 0, 0).payout).toBe(0);
    expect(s.data.blitz).toBe(26);
  });
});

describe('Glückskiste, Kaufziel, Zweite Chance', () => {
  it('Kiste erst ab 250 m, nach 4 Nieten sicher', () => {
    expect(rollChest(100, () => 0)).toBeNull();
    for (let i = 0; i < 4; i++) expect(rollChest(300, () => 0.9)).toBeNull();
    const c = rollChest(300, () => 0.9);
    expect(c).toEqual({ blitz: 100, gadget: null });
    expect(s.data.blitz).toBe(100);
    expect(s.data.chestMiss).toBe(0);
  });

  it('Kiste kann ein Gadget enthalten', () => {
    expect(rollChest(300, () => 0.1)).toEqual({ blitz: 0, gadget: 'emergencyShield' });
    expect(s.data.gadgets.emergencyShield).toBe(1);
  });

  it('nächstes Kaufziel ist das günstigste', () => {
    expect(nextGoal()).toMatchObject({ price: 100, missing: 100 });
    s.data.blitz = 150;
    expect(nextGoal()).toMatchObject({ price: 100, missing: 0 });
  });

  it('Zweite Chance: einmal, ab 120 m, kostet 100', () => {
    expect(canRevive(false, 500)).toBe(false); // zu wenig Blitze
    s.data.blitz = 130;
    expect(canRevive(false, 50)).toBe(false);
    expect(canRevive(true, 500)).toBe(false);
    expect(canRevive(false, 500)).toBe(true);
    expect(buyRevive()).toEqual({ ok: true });
    expect(s.data.blitz).toBe(30);
    expect(buyRevive()).toEqual({ ok: false, reason: 'funds' });
  });
});

describe('Blitze vorab sichern und Welten', () => {
  it('bankBlitz + creditRun zahlen zusammen genau einmal', async () => {
    const { bankBlitz } = await import('./economy');
    expect(bankBlitz(17)).toBe(17);
    expect(creditRun(27 - 17, 100, 50).payout).toBe(10);
    expect(s.data.blitz).toBe(27);
    expect(stored().blitz).toBe(27);
    expect(bankBlitz(-5)).toBe(0);
  });

  it('Welt kaufen und wählen: nur mit genug Blitzen, nie doppelt', async () => {
    const { buyWorld, selectWorld } = await import('./economy');
    expect(buyWorld(1)).toEqual({ ok: false, reason: 'funds' });
    expect(selectWorld(1)).toEqual({ ok: false, reason: 'locked' });
    s.data.blitz = 700;
    expect(buyWorld(1)).toEqual({ ok: true });
    expect(buyWorld(1)).toEqual({ ok: false, reason: 'owned' });
    expect(s.data.blitz).toBe(100);
    expect(selectWorld(1)).toEqual({ ok: true });
    expect(stored().worlds).toEqual({ owned: [0, 1], active: 1 });
    expect(buyWorld(9)).toEqual({ ok: false, reason: 'locked' });
  });
});
