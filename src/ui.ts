// Minimal-HUD + Highscore (Task 5). Overlays/Buttons/Comic-Styling folgen in Task 7 (`showState`).
const BEST_KEY = 'bali-run-best';

let hud: HTMLDivElement | null = null;
let scoreEl: HTMLDivElement | null = null;
let distEl: HTMLSpanElement | null = null;
let coinEl: HTMLSpanElement | null = null;
let boostBar: HTMLDivElement | null = null;
let boostFill: HTMLDivElement | null = null;

// Zuletzt geschriebene Werte: DOM nur bei Änderung anfassen
let lastScore = -1;
let lastDist = -1;
let lastCoins = -1;
let lastBoost = -1;
let hudVisible = true;

// Fallback, falls localStorage fehlt/gesperrt ist: Rekord gilt dann für die Sitzung
let memBest = 0;

const TEXT_STYLE =
  'color:#fff;font-family:system-ui,sans-serif;font-weight:900;' +
  '-webkit-text-stroke:1px #0b0b10;text-shadow:2px 2px 0 #0b0b10,-1px -1px 0 #0b0b10,1px -1px 0 #0b0b10,-1px 1px 0 #0b0b10';

export function initUI(root: HTMLElement): void {
  hud = document.createElement('div');
  hud.style.cssText =
    'position:absolute;left:0;right:0;top:0;padding:max(10px,env(safe-area-inset-top)) 14px 0;' +
    'display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none;' +
    TEXT_STYLE;

  scoreEl = document.createElement('div');
  scoreEl.style.cssText = 'font-size:34px;line-height:1;letter-spacing:1px';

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

  boostBar = document.createElement('div');
  boostBar.style.cssText =
    'width:46%;height:9px;margin-top:6px;border:2px solid #0b0b10;border-radius:6px;' +
    'background:rgba(11,11,16,0.45);overflow:hidden;display:none';
  boostFill = document.createElement('div');
  boostFill.style.cssText =
    'width:100%;height:100%;background:#ffc93c;transform-origin:0 50%;transform:scaleX(1)';
  boostBar.appendChild(boostFill);

  hud.append(scoreEl, row, boostBar);
  root.appendChild(hud);
  setHud(0, 0, 0, 0);
}

export function setHudVisible(v: boolean): void {
  if (!hud || v === hudVisible) return;
  hudVisible = v;
  hud.style.display = v ? 'flex' : 'none';
}

/** Schreibt nur geänderte Werte ins DOM (keine Strings/Layout-Arbeit, wenn sich nichts ändert). */
export function setHud(score: number, dist: number, coins: number, boost01: number): void {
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
  const b = boost01 <= 0 ? 0 : Math.max(1, Math.round(boost01 * 100)); // 1 %-Schritte
  if (b !== lastBoost && boostBar && boostFill) {
    if ((b === 0) !== (lastBoost === 0) || lastBoost < 0) boostBar.style.display = b === 0 ? 'none' : 'block';
    lastBoost = b;
    if (b > 0) boostFill.style.transform = 'scaleX(' + b / 100 + ')';
  }
}

/** Highscore lesen (localStorage in try/catch, sonst Sitzungswert). */
export function loadBest(): number {
  try {
    const v = window.localStorage.getItem(BEST_KEY);
    const n = v === null ? 0 : parseInt(v, 10);
    if (Number.isFinite(n) && n > memBest) memBest = n;
  } catch {
    // kein Speicher verfügbar -> Sitzungswert
  }
  return memBest;
}

/** Speichert `score`, falls neuer Rekord. true = NEW BEST. */
export function saveBest(score: number): boolean {
  if (score <= loadBest()) return false;
  memBest = score;
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Speichern nicht möglich (Privatmodus/Quota) -> nur Sitzung
  }
  return true;
}
