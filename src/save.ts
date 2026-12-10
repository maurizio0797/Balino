// SaveSystem v2 (SPEC_V2 §2): Schema, Laden, Migration, Reparatur, Schreiben.
// Kein Three.js, kein DOM außer localStorage (über StorageLike injizierbar).

export type UpgradeId = 'boost' | 'magnet' | 'shield' | 'double';
export type SuitId = 'classic' | 'solar' | 'aqua' | 'shadow' | 'nova' | 'royal' | 'neon';
export type GadgetId = 'emergencyShield' | 'headstart';

export const UPGRADE_IDS: readonly UpgradeId[] = ['boost', 'magnet', 'shield', 'double'];
export const SUIT_IDS: readonly SuitId[] = ['classic', 'solar', 'aqua', 'shadow', 'nova', 'royal', 'neon'];
export const GADGET_IDS: readonly GadgetId[] = ['emergencyShield', 'headstart'];

// Reihenfolge = Missions-Pool #0..#12 (Details in missions.ts). 13 Einträge, je Set 3:
// so mischen sich die Sets von selbst immer neu.
export const MISSION_IDS = [
  'collect', 'dodge', 'powerups', 'danger', 'jumps', 'distance', 'rolls', 'smash', 'score',
  'near', 'coinsRun', 'runs', 'zones',
] as const;
export type MissionId = (typeof MISSION_IDS)[number];

export interface MissionSlot {
  id: string;
  progress: number;
  done: boolean;
}

export interface SaveV2 {
  v: 2;
  best: number;
  /** weiteste Strecke (m) – Rekord-Marke auf der Straße */
  bestDist: number;
  blitz: number;
  upgrades: Record<UpgradeId, number>;
  suits: { owned: SuitId[]; active: SuitId };
  gadgets: Record<GadgetId, number>;
  missions: { setIndex: number; slots: MissionSlot[]; multiplier: number };
  settings: { mute: boolean; vibrate: boolean };
  /** Tägliche Belohnung: letzter abgeholter Kalendertag (-1 = nie), Zahl der Abholungen */
  daily: { last: number; count: number };
  /** 3 Tagesaufgaben (leicht, mittel, schwer): Kalendertag (-1 = keine) und Fortschritt je Aufgabe */
  dailyMissions: { day: number; slots: MissionSlot[] };
  /** Welten: gekaufte (0 = Promenade ist immer dabei) und die gewählte Start-Welt */
  worlds: { owned: number[]; active: number };
  /** Glückskiste: Runs seit der letzten Kiste (nach 4 Nieten kommt sicher eine) */
  chestMiss: number;
  /** Vorgeschichte gezeigt */
  storySeen: boolean;
  /** Einführung im ersten Run abgeschlossen */
  tutorialDone: boolean;
  stats: { runs: number; totalDist: number; totalBlitz: number };
}

export const SAVE_KEY = 'bali_run_save_v2';
export const OLD_BEST_KEY = 'bali-run-best';
export const CORRUPT_KEY = 'bali_run_save_v2_corrupt';

export const MAX_LEVEL = 5;
export const MAX_GADGETS = 99;
export const MAX_MULT = 10;

/** Minimales Speicher-Interface (localStorage-kompatibel). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Reiner RAM-Speicher (Tests, Fallback). */
export class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

/** Wrapper: wirft der echte Speicher, wird dauerhaft auf RAM umgeschaltet. */
class SafeStorage implements StorageLike {
  private ram: MemoryStorage | null = null;
  constructor(private inner: StorageLike | null) {
    if (!inner) this.ram = new MemoryStorage();
  }
  private fallback(): MemoryStorage {
    if (!this.ram) this.ram = new MemoryStorage();
    this.inner = null;
    return this.ram;
  }
  getItem(key: string): string | null {
    if (this.inner) {
      try {
        return this.inner.getItem(key);
      } catch {
        // gesperrt -> RAM
      }
    }
    return this.fallback().getItem(key);
  }
  setItem(key: string, value: string): void {
    if (this.inner) {
      try {
        this.inner.setItem(key, value);
        return;
      } catch {
        // Quota/Privatmodus -> RAM
      }
    }
    this.fallback().setItem(key, value);
  }
  removeItem(key: string): void {
    if (this.inner) {
      try {
        this.inner.removeItem(key);
        return;
      } catch {
        // ignorieren
      }
    }
    this.fallback().removeItem(key);
  }
}

/** localStorage, falls vorhanden und erreichbar, sonst null. */
function browserStorage(): StorageLike | null {
  try {
    const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
    return ls ?? null;
  } catch {
    return null;
  }
}

/** Slots für Set `n`: Pool-Einträge 3n, 3n+1, 3n+2 (modulo Pool-Größe). */
export function makeSlots(setIndex: number): MissionSlot[] {
  const out: MissionSlot[] = [];
  for (let i = 0; i < 3; i++) {
    out.push({ id: MISSION_IDS[(setIndex * 3 + i) % MISSION_IDS.length], progress: 0, done: false });
  }
  return out;
}

export function defaultSave(): SaveV2 {
  return {
    v: 2,
    best: 0,
    bestDist: 0,
    blitz: 0,
    upgrades: { boost: 1, magnet: 1, shield: 1, double: 1 },
    suits: { owned: ['classic'], active: 'classic' },
    gadgets: { emergencyShield: 0, headstart: 0 },
    missions: { setIndex: 0, slots: makeSlots(0), multiplier: 1 },
    settings: { mute: false, vibrate: true },
    daily: { last: -1, count: 0 },
    dailyMissions: { day: -1, slots: [] },
    worlds: { owned: [0], active: 0 },
    chestMiss: 0,
    storySeen: false,
    tutorialDone: false,
    stats: { runs: 0, totalDist: 0, totalBlitz: 0 },
  };
}

// --- Reparatur ---

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const sub = (o: Obj, k: string): Obj => (isObj(o[k]) ? (o[k] as Obj) : {});

/** Endliche Zahl -> ganzzahlig (abgerundet) und in [min, max], sonst `def`. */
function int(x: unknown, def: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return def;
  return Math.min(max, Math.max(min, Math.floor(x)));
}

function repairSlots(raw: unknown, setIndex: number): MissionSlot[] {
  const want = makeSlots(setIndex);
  if (!Array.isArray(raw) || raw.length !== 3) return want;
  const out: MissionSlot[] = [];
  for (let i = 0; i < 3; i++) {
    const s = raw[i];
    // Slot muss zum Set passen, sonst ganzes Set neu
    if (!isObj(s) || s.id !== want[i].id || typeof s.done !== 'boolean') return want;
    if (typeof s.progress !== 'number' || !Number.isFinite(s.progress)) return want;
    out.push({ id: want[i].id, progress: Math.max(0, Math.floor(s.progress)), done: s.done });
  }
  return out;
}

/** Repariert beliebige Daten Feld für Feld zu einem gültigen SaveV2. Wirft nie. */
export function repairSave(raw: unknown): SaveV2 {
  const d = defaultSave();
  const o = isObj(raw) ? raw : {};

  d.best = int(o.best, 0, 0);
  d.bestDist = int(o.bestDist, 0, 0);
  d.blitz = int(o.blitz, 0, 0);

  const up = sub(o, 'upgrades');
  for (const id of UPGRADE_IDS) d.upgrades[id] = int(up[id], 1, 1, MAX_LEVEL);

  const su = sub(o, 'suits');
  const owned: SuitId[] = ['classic'];
  if (Array.isArray(su.owned)) {
    for (const s of su.owned) {
      if (SUIT_IDS.includes(s as SuitId) && !owned.includes(s as SuitId)) owned.push(s as SuitId);
    }
  }
  d.suits.owned = owned;
  d.suits.active = owned.includes(su.active as SuitId) ? (su.active as SuitId) : 'classic';

  const ga = sub(o, 'gadgets');
  for (const id of GADGET_IDS) d.gadgets[id] = int(ga[id], 0, 0, MAX_GADGETS);

  const mi = sub(o, 'missions');
  d.missions.setIndex = int(mi.setIndex, 0, 0);
  d.missions.multiplier = int(mi.multiplier, 1, 1, MAX_MULT);
  d.missions.slots = repairSlots(mi.slots, d.missions.setIndex);

  const se = sub(o, 'settings');
  d.settings.mute = typeof se.mute === 'boolean' ? se.mute : false;
  d.settings.vibrate = typeof se.vibrate === 'boolean' ? se.vibrate : true;

  const da = sub(o, 'daily');
  d.daily.last = int(da.last, -1, -1);
  d.daily.count = int(da.count, 0, 0);

  // Tagesaufgaben: nur übernehmen, wenn alle 3 gültig sind (sonst legt missions.ts sie neu an)
  const dm = sub(o, 'dailyMissions');
  if (Array.isArray(dm.slots) && dm.slots.length === 3 && dm.slots.every((x) => isObj(x) && MISSION_IDS.includes(x.id as MissionId) && typeof x.done === 'boolean')) {
    d.dailyMissions = {
      day: int(dm.day, -1, -1),
      slots: (dm.slots as Obj[]).map((x) => ({ id: x.id as string, progress: int(x.progress, 0, 0), done: x.done as boolean })),
    };
  }

  const wo = sub(o, 'worlds');
  const worlds: number[] = [0];
  if (Array.isArray(wo.owned)) for (const w of wo.owned) if ((w === 1 || w === 2) && !worlds.includes(w)) worlds.push(w);
  d.worlds.owned = worlds;
  d.worlds.active = worlds.includes(wo.active as number) ? (wo.active as number) : 0;

  const st = sub(o, 'stats');
  d.chestMiss = int(o.chestMiss, 0, 0, 99);
  d.storySeen = typeof o.storySeen === 'boolean' ? o.storySeen : int(st.runs, 0, 0) > 0;
  // alte Spielstände ohne das Feld: wer schon gelaufen ist, braucht keine Einführung
  d.tutorialDone = typeof o.tutorialDone === 'boolean' ? o.tutorialDone : int(st.runs, 0, 0) > 0;
  d.stats.runs = int(st.runs, 0, 0);
  d.stats.totalDist = int(st.totalDist, 0, 0);
  d.stats.totalBlitz = int(st.totalBlitz, 0, 0);
  return d;
}

// --- SaveSystem ---

export class SaveSystem {
  readonly storage: StorageLike;
  data: SaveV2;

  constructor(storage?: StorageLike | null) {
    this.storage = new SafeStorage(storage === undefined ? browserStorage() : storage);
    this.data = this.load();
  }

  /** Laden laut §2: v2 -> reparieren; fehlt -> Standard + Migration; defekt -> sichern + neu. */
  private load(): SaveV2 {
    const txt = this.storage.getItem(SAVE_KEY);
    if (txt !== null) {
      let parsed: unknown = undefined;
      try {
        parsed = JSON.parse(txt);
      } catch {
        // kein JSON -> defekt
      }
      if (isObj(parsed) && parsed.v === 2) {
        const d = repairSave(parsed);
        this.data = d;
        return d;
      }
      this.storage.setItem(CORRUPT_KEY, txt);
    }
    const d = defaultSave();
    const old = this.storage.getItem(OLD_BEST_KEY);
    if (old !== null) {
      const n = Number(old.trim());
      if (old.trim() !== '' && Number.isFinite(n) && n >= 0) d.best = Math.floor(n);
    }
    this.data = d;
    this.save();
    this.storage.removeItem(OLD_BEST_KEY);
    return d;
  }

  /** Nach jeder Änderung aufrufen, nie im Frame-Update. */
  save(): void {
    this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
  }

  /** Alles zurück auf Standard (Konsole/Tests). */
  reset(): void {
    this.data = defaultSave();
    this.save();
  }
}

// Aktiver Save für economy.ts / missions.ts / ui.ts
let current: SaveSystem | null = null;

/** Neuen Save mit optionalem Speicher anlegen und aktiv setzen (Tests: Fake-Storage). */
export function initSave(storage?: StorageLike | null): SaveSystem {
  current = new SaveSystem(storage);
  return current;
}

/** Aktiver Save, beim ersten Zugriff aus localStorage geladen. */
export function getSave(): SaveSystem {
  return current ?? initSave();
}
