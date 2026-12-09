import { describe, expect, it } from 'vitest';
import {
  CORRUPT_KEY, MemoryStorage, OLD_BEST_KEY, SAVE_KEY, SaveSystem,
  defaultSave, makeSlots, repairSave, type StorageLike,
} from './save';

const stored = (st: MemoryStorage) => JSON.parse(st.getItem(SAVE_KEY) as string);

describe('SaveSystem laden', () => {
  it('leerer Speicher -> Standard-Save wird geschrieben', () => {
    const st = new MemoryStorage();
    const s = new SaveSystem(st);
    expect(s.data).toEqual(defaultSave());
    expect(stored(st)).toEqual(defaultSave());
  });

  it('migriert alten Highscore und löscht den alten Key', () => {
    const st = new MemoryStorage();
    st.setItem(OLD_BEST_KEY, '4321');
    const s = new SaveSystem(st);
    expect(s.data.best).toBe(4321);
    expect(stored(st).best).toBe(4321);
    expect(st.getItem(OLD_BEST_KEY)).toBeNull();
  });

  it('ignoriert ungültigen alten Highscore', () => {
    for (const bad of ['abc', '-5', '', 'NaN']) {
      const st = new MemoryStorage();
      st.setItem(OLD_BEST_KEY, bad);
      expect(new SaveSystem(st).data.best).toBe(0);
    }
  });

  it('vorhandener v2 gewinnt gegen alten Key', () => {
    const st = new MemoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({ ...defaultSave(), best: 50, blitz: 7 }));
    st.setItem(OLD_BEST_KEY, '999');
    const s = new SaveSystem(st);
    expect(s.data.best).toBe(50);
    expect(s.data.blitz).toBe(7);
  });

  it('defekter Save wird gesichert, dann Neustart mit Migration', () => {
    for (const raw of ['{kaputt', '42', '[1,2]', 'null', JSON.stringify({ v: 1, best: 9 })]) {
      const st = new MemoryStorage();
      st.setItem(SAVE_KEY, raw);
      st.setItem(OLD_BEST_KEY, '77');
      const s = new SaveSystem(st);
      expect(st.getItem(CORRUPT_KEY)).toBe(raw);
      expect(s.data.best).toBe(77);
      expect(s.data.blitz).toBe(0);
      expect(stored(st).v).toBe(2);
      expect(st.getItem(OLD_BEST_KEY)).toBeNull();
    }
  });

  it('RAM-Fallback ohne Speicher und bei werfendem Speicher', () => {
    const a = new SaveSystem(null);
    a.data.blitz = 5;
    a.save();
    expect(a.storage.getItem(SAVE_KEY)).toContain('"blitz":5');

    const throwing: StorageLike = {
      getItem() { throw new Error('gesperrt'); },
      setItem() { throw new Error('quota'); },
      removeItem() { throw new Error('gesperrt'); },
    };
    const b = new SaveSystem(throwing);
    expect(b.data).toEqual(defaultSave());
    b.data.best = 12;
    expect(() => b.save()).not.toThrow();
    expect(JSON.parse(b.storage.getItem(SAVE_KEY) as string).best).toBe(12);
  });
});

describe('Reparatur', () => {
  it('nie werfen, beliebiger Müll ergibt Standard', () => {
    for (const x of [undefined, null, 3, 'x', [], { v: 2 }]) {
      expect(repairSave(x)).toEqual(defaultSave());
    }
  });

  it('Zahlen endlich, ganzzahlig, in Grenzen', () => {
    const d = repairSave({
      v: 2,
      best: 12.9,
      blitz: -40,
      upgrades: { boost: 9, magnet: 0, shield: 2.7, double: 'x' },
      gadgets: { emergencyShield: 500, headstart: -1 },
      missions: { setIndex: 2.5, multiplier: 99, slots: null },
      settings: { mute: 'ja' },
      stats: { runs: Infinity, totalDist: 10.5, totalBlitz: NaN },
    });
    expect(d.best).toBe(12);
    expect(d.blitz).toBe(0);
    expect(d.upgrades).toEqual({ boost: 5, magnet: 1, shield: 2, double: 1 });
    expect(d.gadgets).toEqual({ emergencyShield: 99, headstart: 0 });
    expect(d.missions.setIndex).toBe(2);
    expect(d.missions.multiplier).toBe(10);
    expect(d.missions.slots).toEqual(makeSlots(2));
    expect(d.settings.mute).toBe(false);
    expect(d.settings.cam).toBe(0);
    expect(d.stats).toEqual({ runs: 0, totalDist: 10, totalBlitz: 0 });
  });

  it('Anzüge: classic immer, nur bekannte, keine Doppelten, active gültig', () => {
    let d = repairSave({ v: 2, suits: { owned: ['nova', 'nova', 'gold', 3], active: 'solar' } });
    expect(d.suits.owned).toEqual(['classic', 'nova']);
    expect(d.suits.active).toBe('classic');
    d = repairSave({ v: 2, suits: { owned: ['shadow'], active: 'shadow' } });
    expect(d.suits).toEqual({ owned: ['classic', 'shadow'], active: 'shadow' });
  });

  it('Slots: gültige bleiben, ungültige -> Set neu', () => {
    const ok = makeSlots(1);
    ok[0].progress = 3;
    ok[1].done = true;
    expect(repairSave({ v: 2, missions: { setIndex: 1, slots: ok } }).missions.slots).toEqual(ok);
    // falsche IDs fürs Set, falsche Länge, kaputter Slot
    const bad = [makeSlots(0), makeSlots(1).slice(0, 2), [{ id: 'danger' }, ok[1], ok[2]]];
    for (const slots of bad) {
      expect(repairSave({ v: 2, missions: { setIndex: 1, slots } }).missions.slots).toEqual(makeSlots(1));
    }
  });

  it('Reparatur greift beim Laden und wird geschrieben', () => {
    const st = new MemoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({ v: 2, blitz: 30.7, upgrades: { boost: 3 } }));
    const s = new SaveSystem(st);
    expect(s.data.blitz).toBe(30);
    expect(s.data.upgrades.boost).toBe(3);
    expect(st.getItem(CORRUPT_KEY)).toBeNull();
    s.save();
    expect(stored(st)).toEqual(s.data);
  });
});
