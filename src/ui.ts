// Minimal-HUD + Highscore (Task 5), Multiplikator, Power-Up-Timer, Gadgets, Headstart-Button (Task 9).
// Finales Comic-HUD folgt in Task 10.
import { getSave } from './save';
import { POWER_IDS, type PowerId } from './powerups';

let hud: HTMLDivElement | null = null;
let scoreEl: HTMLDivElement | null = null;
let distEl: HTMLSpanElement | null = null;
let coinEl: HTMLSpanElement | null = null;
let multEl: HTMLSpanElement | null = null;
let gadgetEl: HTMLDivElement | null = null;
let gadgetNum: HTMLSpanElement | null = null;
let hsBtn: HTMLButtonElement | null = null;
let hsNum: HTMLSpanElement | null = null;
let hsAnim: Animation | null = null;
// Timer-Balken je Power-Up (Reihenfolge POWER_IDS)
const bars: HTMLDivElement[] = [];
const fills: HTMLDivElement[] = [];
const lastPow = new Int16Array(POWER_IDS.length).fill(-1);
let lastEmergency = false;

// Zuletzt geschriebene Werte: DOM nur bei Änderung anfassen
let lastScore = -1;
let lastDist = -1;
let lastCoins = -1;
let lastMult = -1;
let lastGadget = -1;
let lastHs = -1; // -1 unbekannt, 0 aus, sonst Bestand
let hudVisible = true;

const POW_LABEL: Record<PowerId, string> = { boost: 'BOOST', magnet: 'MAGNET', shield: 'SCHILD', double: '2x' };
const POW_COLOR: Record<PowerId, string> = { boost: '#ff6a1a', magnet: '#ef233c', shield: '#22d3ee', double: '#d946ef' };
const EMERGENCY_COLOR = '#3b82f6';

const TEXT_STYLE =
  'color:#fff;font-family:system-ui,sans-serif;font-weight:900;' +
  '-webkit-text-stroke:1px #0b0b10;text-shadow:2px 2px 0 #0b0b10,-1px -1px 0 #0b0b10,1px -1px 0 #0b0b10,-1px 1px 0 #0b0b10';

export function initUI(root: HTMLElement, onHeadstart?: () => void): void {
  hud = document.createElement('div');
  hud.style.cssText =
    'position:absolute;left:0;right:0;top:0;padding:max(10px,env(safe-area-inset-top)) 14px 0;' +
    'display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none;' +
    TEXT_STYLE;

  const top = document.createElement('div');
  top.style.cssText = 'display:flex;align-items:center;gap:8px';
  scoreEl = document.createElement('div');
  scoreEl.style.cssText = 'font-size:34px;line-height:1;letter-spacing:1px';
  multEl = document.createElement('span');
  multEl.style.cssText =
    'font-size:16px;line-height:1;padding:3px 6px;background:#fde047;color:#111;-webkit-text-stroke:0;' +
    'text-shadow:none;border:2px solid #111;box-shadow:2px 2px 0 #111;transform:rotate(-4deg)';
  top.append(scoreEl, multEl);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:16px;font-size:17px;line-height:1.2';
  distEl = document.createElement('span');
  const coinWrap = document.createElement('span');
  const dot = document.createElement('span');
  dot.textContent = '● ';
  dot.style.color = '#ffc93c';
  coinEl = document.createElement('span');
  coinWrap.append(dot, coinEl);
  row.append(distEl, coinWrap);

  // Timer-Balken (nur aktive sichtbar)
  const barBox = document.createElement('div');
  barBox.style.cssText = 'width:52%;margin-top:6px;display:flex;flex-direction:column;gap:4px';
  for (let i = 0; i < POWER_IDS.length; i++) {
    const id = POWER_IDS[i];
    const bar = document.createElement('div');
    bar.style.cssText = 'display:none;align-items:center;gap:6px;font-size:11px;letter-spacing:1px';
    const lab = document.createElement('span');
    lab.textContent = POW_LABEL[id];
    lab.style.cssText = 'width:62px;text-align:right;color:' + POW_COLOR[id];
    const track = document.createElement('div');
    track.style.cssText =
      'flex:1;height:9px;border:2px solid #0b0b10;border-radius:6px;background:rgba(11,11,16,0.45);overflow:hidden';
    const fill = document.createElement('div');
    fill.style.cssText =
      'width:100%;height:100%;transform-origin:0 50%;transform:scaleX(1);background:' + POW_COLOR[id];
    track.appendChild(fill);
    bar.append(lab, track);
    barBox.appendChild(bar);
    bars.push(bar);
    fills.push(fill);
  }

  hud.append(top, row, barBox);
  root.appendChild(hud);

  // Notfall-Schild-Bestand (unten links)
  gadgetEl = document.createElement('div');
  gadgetEl.style.cssText =
    'position:absolute;left:10px;bottom:max(12px,env(safe-area-inset-bottom));pointer-events:none;' +
    'padding:4px 8px;background:' + EMERGENCY_COLOR + ';border:2px solid #111;box-shadow:3px 3px 0 #111;' +
    'font:900 13px/1.15 system-ui,sans-serif;color:#fff;display:none';
  gadgetNum = document.createElement('span');
  const hint = document.createElement('div');
  hint.textContent = 'Doppel-Tap / E';
  hint.style.cssText = 'font-size:10px;letter-spacing:1px;opacity:0.9';
  const gl = document.createElement('div');
  gl.append('SCHILD x', gadgetNum);
  gadgetEl.append(gl, hint);
  root.appendChild(gadgetEl);

  // Turbo-Headstart-Button (erste 3.5 s eines Runs)
  hsBtn = document.createElement('button');
  hsBtn.dataset.btn = '1';
  hsBtn.style.cssText =
    'position:absolute;left:50%;bottom:13%;transform:translateX(-50%);pointer-events:auto;display:none;' +
    'padding:10px 18px;background:#ff6a1a;color:#fff;border:3px solid #111;box-shadow:4px 4px 0 #111;' +
    'font:900 20px/1 system-ui,sans-serif;letter-spacing:1px;cursor:pointer;-webkit-text-stroke:1px #111;' +
    'touch-action:none;white-space:nowrap';
  hsNum = document.createElement('span');
  hsNum.style.cssText = 'font-size:13px;margin-left:6px';
  hsBtn.append('TURBO-START (Q)', hsNum);
  hsBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onHeadstart) onHeadstart();
  });
  root.appendChild(hsBtn);

  setHud(0, 0, 0, 1);
}

/** Timer-Balken: Restanteil 0..1 je Typ; `emergency` färbt den Schild-Balken blau. DOM nur bei Änderung. */
export function setPowers(boost: number, magnet: number, shield: number, double: number, emergency: boolean): void {
  if (!hud) return;
  for (let i = 0; i < POWER_IDS.length; i++) {
    const v = i === 0 ? boost : i === 1 ? magnet : i === 2 ? shield : double;
    const q = v <= 0 ? 0 : Math.max(1, Math.round(v * 100)); // 1 %-Schritte
    const lp = lastPow[i];
    if (q === lp) continue;
    if (lp < 0 || (q === 0) !== (lp === 0)) bars[i].style.display = q === 0 ? 'none' : 'flex';
    lastPow[i] = q;
    if (q > 0) fills[i].style.transform = 'scaleX(' + q / 100 + ')';
  }
  if (emergency !== lastEmergency) {
    lastEmergency = emergency;
    fills[2].style.background = emergency ? EMERGENCY_COLOR : POW_COLOR.shield;
    (bars[2].firstChild as HTMLSpanElement).textContent = emergency ? 'NOTFALL' : POW_LABEL.shield;
  }
}

/** Bestand Notfall-Schild (0 = ausblenden). */
export function setGadgets(shieldStock: number): void {
  if (!gadgetEl || !gadgetNum || shieldStock === lastGadget) return;
  if ((shieldStock > 0) !== (lastGadget > 0) || lastGadget < 0) gadgetEl.style.display = shieldStock > 0 ? 'block' : 'none';
  lastGadget = shieldStock;
  gadgetNum.textContent = String(shieldStock);
}

/** Headstart-Button: 0 = aus, sonst sichtbar mit Bestand (pulsiert). */
export function setHeadstart(stock: number): void {
  if (!hsBtn || !hsNum || stock === lastHs) return;
  const on = stock > 0;
  if (on !== lastHs > 0 || lastHs < 0) {
    hsBtn.style.display = on ? 'block' : 'none';
    if (hsAnim) hsAnim.cancel();
    hsAnim = on
      ? hsBtn.animate(
          [
            { transform: 'translateX(-50%) rotate(-2deg) scale(1)' },
            { transform: 'translateX(-50%) rotate(-2deg) scale(1.12)' },
          ],
          { duration: 380, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' },
        )
      : null;
  }
  lastHs = stock;
  if (on) hsNum.textContent = 'x' + stock;
}

export function setHudVisible(v: boolean): void {
  if (!hud || v === hudVisible) return;
  hudVisible = v;
  hud.style.display = v ? 'flex' : 'none';
}

/** Schreibt nur geänderte Werte ins DOM (keine Strings/Layout-Arbeit, wenn sich nichts ändert). */
export function setHud(score: number, dist: number, coins: number, mult: number): void {
  if (!hud) return;
  if (score !== lastScore && scoreEl) {
    lastScore = score;
    scoreEl.textContent = String(score);
  }
  const d = Math.floor(dist);
  if (d !== lastDist && distEl) {
    lastDist = d;
    distEl.textContent = d + ' m';
  }
  if (coins !== lastCoins && coinEl) {
    lastCoins = coins;
    coinEl.textContent = String(coins);
  }
  if (mult !== lastMult && multEl) {
    lastMult = mult;
    multEl.textContent = 'x' + mult;
  }
}

/** Highscore aus dem Save (alter Key wird dort migriert). */
export function loadBest(): number {
  return getSave().data.best;
}
