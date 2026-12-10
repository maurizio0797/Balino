// Vibration (Handy): kurze Stöße bei Treffer, Blitz, Power-Up. Fehlt die Funktion im Gerät: still weiter.
import { getSave } from './save';

export type BuzzId = 'land' | 'coin' | 'near' | 'pickup' | 'stumble' | 'crash' | 'smash' | 'reward' | 'ui';

const PATTERN: Record<BuzzId, number | number[]> = {
  land: 10,
  coin: 8,
  near: 18,
  pickup: 25,
  smash: 22,
  stumble: 60,
  crash: [90, 50, 140],
  reward: [25, 40, 25, 40, 60],
  ui: 10,
};
const COIN_GAP_MS = 90; // Blitz-Reihen: nicht dauernd brummen
let lastCoin = 0;

type Vib = { vibrate?: (p: number | number[]) => boolean };

export function canBuzz(): boolean {
  return typeof navigator !== 'undefined' && typeof (navigator as Vib).vibrate === 'function';
}

export function buzz(id: BuzzId): void {
  if (!canBuzz() || !getSave().data.settings.vibrate) return;
  if (id === 'coin') {
    const now = Date.now();
    if (now - lastCoin < COIN_GAP_MS) return;
    lastCoin = now;
  }
  try {
    (navigator as Vib).vibrate?.(PATTERN[id]);
  } catch {
    /* still weiter */
  }
}
