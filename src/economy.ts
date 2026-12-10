// Economy (SPEC_V2 §3): Kataloge, Preise, Käufe, Run-Auszahlung, Effektwerte.
// Kein Three.js, kein DOM. Arbeitet auf dem aktiven Save (save.ts).
import { CFG } from './config';
import {
  getSave, MAX_GADGETS, MAX_LEVEL,
  type GadgetId, type SuitId, type UpgradeId,
} from './save';

export type BuyResult = { ok: true } | { ok: false; reason: 'funds' | 'max' | 'owned' | 'locked' };

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  values: readonly number[]; // Dauer in s für Level 1..5
}

export interface SuitDef {
  id: SuitId;
  name: string;
  price: number;
  main: string;
  accent: string;
}

export interface GadgetDef {
  id: GadgetId;
  name: string;
  price: number;
  max: number;
}

export interface SuitEffects {
  payoutMult: number;
  dangerT: number;
  laneTimeMult: number;
  powerupSpawnMult: number; // Faktor auf den Power-Up-Abstand
  multBonus: number;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  boost: { id: 'boost', name: 'Hyper-Speed-Boost', values: [5, 6, 7, 8, 9] },
  magnet: { id: 'magnet', name: 'Blitz-Magnet', values: [6, 7.5, 9, 10.5, 12] },
  shield: { id: 'shield', name: 'Energie-Schild', values: [8, 10, 11.5, 13, 15] },
  double: { id: 'double', name: '2x-Blitze', values: [6, 7.5, 9, 10.5, 12] },
};

export const SUITS: Record<SuitId, SuitDef> = {
  classic: { id: 'classic', name: 'Classic Speedster', price: 0, main: '#B94336', accent: '#CFA04C' },
  solar: { id: 'solar', name: 'Solar Leaf Suit', price: 450, main: '#10B981', accent: '#FACC15' },
  aqua: { id: 'aqua', name: 'Aqua Dash Suit', price: 650, main: '#0E9AA7', accent: '#FDE68A' },
  shadow: { id: 'shadow', name: 'Shadow Volt Suit', price: 900, main: '#1E293B', accent: '#06B6D4' },
  nova: { id: 'nova', name: 'Hyper Nova Suit', price: 1600, main: '#F8FAFC', accent: '#F59E0B' },
  royal: { id: 'royal', name: 'Royal Thunder Suit', price: 2400, main: '#6D28D9', accent: '#FBBF24' },
  neon: { id: 'neon', name: 'Neon Pulse Suit', price: 3200, main: '#151A2E', accent: '#F472B6' },
};

export interface WorldDef {
  id: number;
  name: string;
  text: string;
  price: number;
  color: string;
}

/** Start-Welten: Stadtteil + Tageszeit, in denen der Lauf beginnt. */
export const WORLDS: readonly WorldDef[] = [
  { id: 0, name: 'Promenade am Tag', text: 'Sonne, Sandstein, Meerluft.', price: 0, color: '#4d8fc4' },
  { id: 1, name: 'Boulevard am Abend', text: 'Start im Stadtboulevard bei Abendlicht.', price: 600, color: '#e08a4a' },
  { id: 2, name: 'Gartenquartier zur blauen Stunde', text: 'Start im Grünen, die Laternen leuchten.', price: 1200, color: '#5b6fd0' },
];

export function buyWorld(id: number): BuyResult {
  const s = getSave();
  const w = WORLDS[id];
  if (!w) return { ok: false, reason: 'locked' };
  if (s.data.worlds.owned.includes(id)) return { ok: false, reason: 'owned' };
  if (s.data.blitz < w.price) return { ok: false, reason: 'funds' };
  s.data.blitz -= w.price;
  s.data.worlds.owned.push(id);
  s.save();
  return { ok: true };
}

/** Start-Welt wählen; nur gekaufte (sonst `locked`). */
export function selectWorld(id: number): BuyResult {
  const s = getSave();
  if (!s.data.worlds.owned.includes(id)) return { ok: false, reason: 'locked' };
  if (s.data.worlds.active !== id) {
    s.data.worlds.active = id;
    s.save();
  }
  return { ok: true };
}

export const GADGETS: Record<GadgetId, GadgetDef> = {
  emergencyShield: { id: 'emergencyShield', name: 'Notfall-Schild', price: 80, max: MAX_GADGETS },
  headstart: { id: 'headstart', name: 'Turbo-Headstart', price: 120, max: MAX_GADGETS },
};

// Kosten Level n -> n+1 (Index = aktuelles Level - 1)
const UPGRADE_COSTS = [100, 220, 400, 650] as const;

/** Preis für den Schritt von `level` auf `level + 1`; Infinity bei Max-Level. */
export function upgradeCost(level: number): number {
  return level >= 1 && level < MAX_LEVEL ? UPGRADE_COSTS[level - 1] : Infinity;
}

/** Effektdauer in s für `id` auf `level` (auf 1..5 geklemmt). */
export function upgradeValue(id: UpgradeId, level: number): number {
  const v = UPGRADES[id].values;
  return v[Math.min(MAX_LEVEL, Math.max(1, Math.floor(level))) - 1];
}

export function suitEffects(id: SuitId): SuitEffects {
  const e: SuitEffects = {
    payoutMult: 1,
    dangerT: CFG.DANGER_T,
    laneTimeMult: 1,
    powerupSpawnMult: 1,
    multBonus: 0,
  };
  if (id === 'solar') e.payoutMult = 1.2;
  else if (id === 'shadow') {
    e.dangerT = 4.0;
    e.laneTimeMult = 0.85;
  } else if (id === 'nova') {
    e.powerupSpawnMult = 1 / 1.25;
    e.multBonus = 1;
  } else if (id === 'aqua') {
    e.payoutMult = 1.1;
    e.laneTimeMult = 0.92;
  } else if (id === 'royal') e.payoutMult = 1.4;
  else if (id === 'neon') {
    e.multBonus = 2;
    e.dangerT = 5.0;
  }
  return e;
}

export function buyUpgrade(id: UpgradeId): BuyResult {
  const s = getSave();
  const lvl = s.data.upgrades[id];
  if (lvl >= MAX_LEVEL) return { ok: false, reason: 'max' };
  const cost = upgradeCost(lvl);
  if (s.data.blitz < cost) return { ok: false, reason: 'funds' };
  s.data.blitz -= cost;
  s.data.upgrades[id] = lvl + 1;
  s.save();
  return { ok: true };
}

export function buySuit(id: SuitId): BuyResult {
  const s = getSave();
  if (s.data.suits.owned.includes(id)) return { ok: false, reason: 'owned' };
  const price = SUITS[id].price;
  if (s.data.blitz < price) return { ok: false, reason: 'funds' };
  s.data.blitz -= price;
  s.data.suits.owned.push(id);
  s.save();
  return { ok: true };
}

/** Anzug anlegen; nur gekaufte (sonst `locked`). */
export function equipSuit(id: SuitId): BuyResult {
  const s = getSave();
  if (!s.data.suits.owned.includes(id)) return { ok: false, reason: 'locked' };
  if (s.data.suits.active !== id) {
    s.data.suits.active = id;
    s.save();
  }
  return { ok: true };
}

export function buyGadget(id: GadgetId): BuyResult {
  const s = getSave();
  const g = GADGETS[id];
  if (s.data.gadgets[id] >= g.max) return { ok: false, reason: 'max' };
  if (s.data.blitz < g.price) return { ok: false, reason: 'funds' };
  s.data.blitz -= g.price;
  s.data.gadgets[id]++;
  s.save();
  return { ok: true };
}

/** Verbraucht 1 Gadget. false = keins vorhanden. */
export function useGadget(id: GadgetId): boolean {
  const s = getSave();
  if (s.data.gadgets[id] <= 0) return false;
  s.data.gadgets[id]--;
  s.save();
  return true;
}

export interface RunResult {
  payout: number;
  newBest: boolean;
  /** Highscore vor diesem Run */
  prevBest: number;
}

/** Run-Ende: Blitze auszahlen (Solar-Bonus, aufgerundet), Highscore und Statistik. */
export function creditRun(runBlitz: number, score: number, dist: number): RunResult {
  const s = getSave();
  const d = s.data;
  const raw = Math.max(0, runBlitz) * suitEffects(d.suits.active).payoutMult;
  // -1e-9: Float-Rauschen (10 × 1.2 = 12.000000000000002) nicht aufrunden
  const payout = Math.max(0, Math.ceil(raw - 1e-9));
  d.blitz += payout;
  const sc = Math.max(0, Math.floor(score));
  const prevBest = d.best;
  const newBest = sc > d.best;
  if (newBest) d.best = sc;
  d.bestDist = Math.max(d.bestDist, Math.max(0, Math.floor(dist)));
  d.stats.runs++;
  d.stats.totalDist += Math.max(0, Math.floor(dist));
  d.stats.totalBlitz += payout;
  s.save();
  return { payout, newBest, prevBest };
}

/**
 * Blitze eines laufenden Laufs schon vor dem Ende sichern (App geht in den Hintergrund).
 * Gibt die Auszahlung zurück; `creditRun` bekommt später nur noch den Rest.
 */
export function bankBlitz(runBlitz: number): number {
  const s = getSave();
  const d = s.data;
  const payout = Math.max(0, Math.ceil(Math.max(0, runBlitz) * suitEffects(d.suits.active).payoutMult - 1e-9));
  d.blitz += payout;
  d.stats.totalBlitz += payout;
  s.save();
  return payout;
}

export interface Goal {
  name: string;
  price: number;
  /** fehlende Blitze (0 = jetzt kaufbar) */
  missing: number;
}

/**
 * Nächstes Kaufziel für die Game-Over-Anzeige: das günstigste, was noch offen ist
 * (nächste Upgrade-Stufe oder Anzug). null = alles gekauft.
 */
export function nextGoal(): Goal | null {
  const d = getSave().data;
  let best: Goal | null = null;
  const take = (name: string, price: number): void => {
    if (!best || price < best.price) best = { name, price, missing: Math.max(0, price - d.blitz) };
  };
  for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
    const lvl = d.upgrades[id];
    if (lvl < MAX_LEVEL) take(UPGRADES[id].name + ' Stufe ' + (lvl + 1), upgradeCost(lvl));
  }
  for (const id of Object.keys(SUITS) as SuitId[]) {
    if (!d.suits.owned.includes(id)) take(SUITS[id].name, SUITS[id].price);
  }
  for (const w of WORLDS) if (!d.worlds.owned.includes(w.id)) take(w.name, w.price);
  return best;
}

// ---- Zweite Chance: einmal pro Run nach einem Crash weiterlaufen ----
export const REVIVE_COST = 100;
/** Erst ab dieser Strecke (m) lohnt sich das Angebot. */
export const REVIVE_MIN_DIST = 120;

export function canRevive(used: boolean, dist: number): boolean {
  return !used && dist >= REVIVE_MIN_DIST && getSave().data.blitz >= REVIVE_COST;
}

export function buyRevive(): BuyResult {
  const s = getSave();
  if (s.data.blitz < REVIVE_COST) return { ok: false, reason: 'funds' };
  s.data.blitz -= REVIVE_COST;
  s.save();
  return { ok: true };
}

// ---- Glückskiste: kleine Überraschung am Run-Ende (kostet nichts, kein Kauf) ----
export const CHEST_MIN_DIST = 250; // erst ab dieser Strecke
export const CHEST_P = 0.25;
export const CHEST_PITY = 4; // nach so vielen Nieten kommt sicher eine

export interface Chest {
  blitz: number;
  gadget: GadgetId | null;
}

/** Am Run-Ende aufrufen. `rnd` liefert 0..1 (Tests: fest). null = diesmal keine Kiste. */
export function rollChest(dist: number, rnd: () => number = Math.random): Chest | null {
  if (dist < CHEST_MIN_DIST) return null;
  const s = getSave();
  const d = s.data;
  if (d.chestMiss < CHEST_PITY && rnd() >= CHEST_P) {
    d.chestMiss++;
    s.save();
    return null;
  }
  d.chestMiss = 0;
  const r = rnd();
  const chest: Chest = { blitz: 0, gadget: null };
  if (r < 0.2 && d.gadgets.emergencyShield < MAX_GADGETS) chest.gadget = 'emergencyShield';
  else if (r < 0.3 && d.gadgets.headstart < MAX_GADGETS) chest.gadget = 'headstart';
  else chest.blitz = 30 + Math.floor(rnd() * 8) * 10; // 30..100
  if (chest.gadget) d.gadgets[chest.gadget]++;
  d.blitz += chest.blitz;
  s.save();
  return chest;
}
