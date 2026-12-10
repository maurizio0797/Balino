// HUD + Highscore (Task 5), Multiplikator, Power-Up-Timer, Gadgets, Headstart-Button (Task 9),
// Comic-UI (Task 10): Menü, Shop (3 Tabs), Missionen, finales HUD, Pause, Game Over, Wipe-Übergang.
// Ton (Task 11): Klick, Kauf/Fehlkauf, Mute sofort an den Synth.
// Bildschirme werden nur beim Betreten bzw. nach Käufen neu aufgebaut, das HUD schreibt nur Änderungen.
import { getSave, UPGRADE_IDS, SUIT_IDS, GADGET_IDS, MAX_LEVEL, MAX_MULT, type SuitId, type UpgradeId, type GadgetId } from './save';
import { POWER_IDS, EMERGENCY_T, HEADSTART_DIST, type PowerId } from './powerups';
import type { GameState } from './config';
import * as economy from './economy';
import * as missions from './missions';
import { sfx, setMuted } from './audio';
import { buzz, canBuzz } from './haptics';
import { claimDaily, dailyState, DAILY_REWARDS, DAILY_BONUS_DAY } from './daily';

export interface UiHandlers {
  play(): void;
  shop(): void;
  missions(): void;
  /** Shop/Missionen -> Menü */
  back(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  /** Pause/Game Over -> Menü */
  menu(): void;
  shield(): void;
  headstart(): void;
  /** Zweite Chance annehmen / ablehnen */
  revive(): void;
  giveUp(): void;
  again(): void;
  /** Anzug am Modell zeigen (null = aktiver Anzug) */
  preview(id: SuitId | null): void;
  /** Start-Welt gewechselt */
  world(id: number): void;
}

export interface OverInfo {
  /** Highscore vor diesem Run */
  prevBest: number;
  /** Glückskiste dieses Runs (null = keine) */
  chest: economy.Chest | null;
  /** Knapp-vorbei in diesem Run */
  near: number;
  score: number;
  dist: number;
  coins: number;
  payout: number;
  newBest: boolean;
  best: number;
}

// ---- Kleine DOM-Helfer (nur beim Aufbau, nie pro Frame) ----
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** Button mit Klick (Menüs) – `data-ui`: kein Spiel-Input, Klick/Scroll bleiben erhalten. `click` = UI-Ton. */
function btn(cls: string, label: string, onClick: () => void, click = true): HTMLButtonElement {
  const b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.dataset.ui = '1';
  b.innerHTML = label;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (click) sfx('ui');
    onClick();
  });
  return b;
}

/** HUD-Button: reagiert sofort auf pointerdown (im Run zählt jede ms). */
function hudBtn(cls: string, label: string, on: () => void): HTMLButtonElement {
  const b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.dataset.ui = '1';
  b.innerHTML = label;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    on();
  });
  return b;
}

const BOLT =
  '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 1.5 4 13.5h6.5L8.5 22.5 20 9.5h-6.5z"/></svg>';
const STAR =
  '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg>';
const SND_ON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M3 9h4l5-4v14l-5-4H3z"/><path class="s" d="M16 8.5a5 5 0 0 1 0 7M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>';
const SND_OFF =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M3 9h4l5-4v14l-5-4H3z"/><path class="s" d="m16 9 6 6m0-6-6 6"/></svg>';
const PLAY_ICO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const BAG_ICO =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V6a4 4 0 0 1 8 0v1h2.2a1 1 0 0 1 1 .9l1 11A2 2 0 0 1 18.2 21H5.8a2 2 0 0 1-2-2.1l1-11a1 1 0 0 1 1-.9zm2 0h4V6a2 2 0 0 0-4 0z"/></svg>';
const TARGET_ICO =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6zm0 3.3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>';
const RESTART_ICO =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 7.75 10h-2.6A5.5 5.5 0 1 1 12 6.5c1.5 0 2.87.6 3.87 1.6L13 11h8V3l-3.35 3.35A7.97 7.97 0 0 0 12 4z"/></svg>';
const HOME_ICO =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 11.2h2.7V20a1 1 0 0 0 1 1h4.3v-6h3v6h4.3a1 1 0 0 0 1-1v-8.8h2.7z"/></svg>';
const VIB_ICO =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z"/><path class="s" d="M3 9v6M21 9v6"/></svg>';
const PAUSE_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const SHIELD_ICO =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/></svg>';

const POW_LABEL: Record<PowerId, string> = { boost: 'BOOST', magnet: 'MAGNET', shield: 'SCHILD', double: '2x' };
const POW_COLOR: Record<PowerId, string> = { boost: '#e0562b', magnet: '#5b8fd6', shield: '#45b8b0', double: '#b57fd0' };
const EMERGENCY_COLOR = '#3b82f6';

const UPG_TEXT: Record<UpgradeId, string> = {
  boost: 'Sprengt Hindernisse, +25 Punkte je Stufe',
  magnet: 'Zieht Blitze aller 3 Spuren an',
  shield: 'Fängt einen Crash ab',
  double: 'Jeder Blitz zählt doppelt',
};
const SUIT_TEXT: Record<SuitId, string> = {
  classic: 'Der Klassiker. Kein Bonus.',
  solar: '+20 % Blitze am Run-Ende',
  shadow: 'Danger nur 4 s, schnellere Spurwechsel',
  nova: 'Mehr Power-Ups, Multiplikator +1',
  aqua: '+10 % Blitze, flinkere Spurwechsel',
  royal: '+40 % Blitze am Run-Ende',
  neon: 'Multiplikator +2, Danger nur 5 s',
};
const GADGET_TEXT: Record<GadgetId, string> = {
  emergencyShield: EMERGENCY_T + ' s Schutzkuppel, fängt einen Crash ab.',
  headstart: HEADSTART_DIST + ' m Turbo-Sprint, unverwundbar.',
};
/** Touch-Gerät: keine Tastatur-Hinweise anzeigen. */
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const GADGET_KEY: Record<GadgetId, string> = {
  emergencyShield: TOUCH ? 'Im Run: Doppel-Tap oder Button' : 'Im Run: Doppel-Tap / E / Button',
  headstart: TOUCH ? 'Erste 3,5 s: Button' : 'Erste 3,5 s: Button / Q',
};

let H: UiHandlers;
let rootEl: HTMLElement;

// =====================================================================
// HUD (Task 9 umgestaltet): DOM nur bei Änderung
// =====================================================================
let hud: HTMLDivElement | null = null;
let scoreEl: HTMLDivElement | null = null;
let distEl: HTMLSpanElement | null = null;
let coinEl: HTMLSpanElement | null = null;
let multEl: HTMLSpanElement | null = null;
let recEl: HTMLDivElement | null = null;
let lastRec = -2;
let gadgetEl: HTMLButtonElement | null = null;
let gadgetNum: HTMLSpanElement | null = null;
let hsBtn: HTMLButtonElement | null = null;
let hsNum: HTMLSpanElement | null = null;
let hsAnim: Animation | null = null;
const bars: HTMLDivElement[] = [];
const fills: HTMLDivElement[] = [];
const lastPow = new Int16Array(POWER_IDS.length).fill(-1);
let lastEmergency = false;

let lastScore = -1;
let lastDist = -1;
let lastCoins = -1;
let lastMult = -1;
let lastGadget = -2; // -2 unbekannt; -1 = Schild aktiv (Button gesperrt)
let lastHs = -1;
let hudVisible = true;

function buildHud(root: HTMLElement): void {
  hud = el('div', 'hud');

  const card = el('div', 'hud-score');
  const top = el('div', 'hud-top');
  scoreEl = el('div', 'hud-num');
  multEl = el('span', 'mult-badge');
  top.append(scoreEl, multEl);
  const row = el('div', 'hud-row');
  distEl = el('span');
  const coinWrap = el('span', 'hud-coins');
  coinWrap.innerHTML = BOLT;
  coinEl = el('span');
  coinWrap.append(coinEl);
  row.append(distEl, coinWrap);
  recEl = el('div', 'hud-rec');
  card.append(top, row, recEl);

  // Timer-Balken (nur aktive sichtbar)
  const barBox = el('div', 'hud-bars');
  for (let i = 0; i < POWER_IDS.length; i++) {
    const id = POWER_IDS[i];
    const bar = el('div', 'pbar');
    bar.style.setProperty('--c', POW_COLOR[id]);
    const lab = el('span', 'pbar-l', POW_LABEL[id]);
    const track = el('div', 'pbar-t');
    const fill = el('div', 'pbar-f');
    track.appendChild(fill);
    bar.append(lab, track);
    barBox.appendChild(bar);
    bars.push(bar);
    fills.push(fill);
  }

  const side = el('div', 'hud-side');
  side.append(
    hudBtn('btn-ico', PAUSE_ICO, () => {
      sfx('ui');
      H.pause();
    }),
    muteBtn(true),
  );

  // Notfall-Schild (unten links, antippbar)
  gadgetEl = hudBtn('hud-shield', '', () => H.shield());
  gadgetEl.innerHTML = SHIELD_ICO;
  gadgetNum = el('span', 'hud-shield-n');
  const hint = el('span', 'hud-shield-h', TOUCH ? 'Doppel-Tap' : 'Doppel-Tap / E');
  gadgetEl.append(gadgetNum, hint);

  // Turbo-Headstart (erste 3.5 s eines Runs)
  hsBtn = hudBtn('hud-hs', TOUCH ? 'TURBO-START' : 'TURBO-START <small>(Q)</small>', () => H.headstart());
  hsNum = el('span', 'hud-hs-n');
  hsBtn.append(hsNum);

  hud.append(card, barBox, side, gadgetEl, hsBtn);
  root.appendChild(hud);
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
    bars[2].style.setProperty('--c', emergency ? EMERGENCY_COLOR : POW_COLOR.shield);
    (bars[2].firstChild as HTMLSpanElement).textContent = emergency ? 'NOTFALL' : POW_LABEL.shield;
  }
}

/** Bestand Notfall-Schild; `active` = Schild läuft (Button gesperrt). */
export function setGadgets(shieldStock: number, active = false): void {
  if (!gadgetEl || !gadgetNum) return;
  const v = active ? -1 : shieldStock;
  if (v === lastGadget) return;
  lastGadget = v;
  gadgetEl.classList.toggle('off', shieldStock <= 0 || active);
  gadgetNum.textContent = 'x' + shieldStock;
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
            { transform: 'translateX(-50%) rotate(-2deg) scale(1.1)' },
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
  hud.style.display = v ? 'block' : 'none';
}

/** Schreibt nur geänderte Werte ins DOM. */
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

/** Rekord-Zeile im HUD: `left` > 0 = Punkte bis zum Rekord, 0 = Rekord gebrochen, -1 = aus (noch kein Rekord). */
export function setRecord(left: number): void {
  if (!recEl) return;
  const v = left > 0 ? Math.ceil(left / 10) * 10 : left; // 10er-Schritte: wenig DOM-Arbeit
  if (v === lastRec) return;
  lastRec = v;
  recEl.style.display = v < 0 ? 'none' : '';
  recEl.classList.toggle('on', v === 0);
  recEl.textContent = v === 0 ? 'NEUER REKORD!' : 'Rekord in ' + v + ' m';
}

// ---- Einführung: ein Hinweis mit Wisch-Geste (erster Run) ----
let hintEl: HTMLDivElement | null = null;
let hintTxt: HTMLDivElement | null = null;
let hintHand: HTMLDivElement | null = null;
let lastHint = -1;
const HINT_TEXT = TOUCH
  ? ['', '', '', 'Super!']
  : ['← →', '↑', '↓', 'Super!'];
const HINT_CLS = ['hint-lr', 'hint-up', 'hint-down', 'hint-ok'];

/** Schritt 0..3 zeigen, -1 = ausblenden. */
export function setHint(step: number): void {
  if (step === lastHint) return;
  lastHint = step;
  if (!hintEl) {
    if (step < 0 || !hud) return;
    hintEl = el('div', 'hint');
    hintHand = el('div', 'hint-hand', '👆');
    hintTxt = el('div', 'hint-txt');
    hintEl.append(hintHand, hintTxt);
    hud.appendChild(hintEl);
  }
  hintEl.style.display = step < 0 ? 'none' : '';
  if (step < 0 || !hintTxt) return;
  hintEl.className = 'hint ' + HINT_CLS[step];
  hintTxt.textContent = HINT_TEXT[step];
  hintTxt.style.display = HINT_TEXT[step] ? '' : 'none';
}

/** Highscore aus dem Save (alter Key wird dort migriert). */
export function loadBest(): number {
  return getSave().data.best;
}

// =====================================================================
// Gemeinsame Bausteine: Mute, Blitz-Konto
// =====================================================================
const muteBtns: HTMLButtonElement[] = [];

function muteBtn(hudStyle: boolean): HTMLButtonElement {
  const toggle = (): void => {
    const s = getSave();
    s.data.settings.mute = !s.data.settings.mute;
    s.save();
    setMuted(s.data.settings.mute);
    syncMute();
    sfx('ui');
  };
  const b = hudStyle ? hudBtn('btn-ico btn-mute', '', toggle) : btn('btn-ico btn-mute', '', toggle, false);
  b.setAttribute('aria-label', 'Ton an/aus');
  muteBtns.push(b);
  return b;
}

const vibBtns: HTMLButtonElement[] = [];

/** Vibration an/aus (nur auf Geräten, die vibrieren können). */
function vibBtn(): HTMLButtonElement | null {
  if (!canBuzz()) return null;
  const b = btn('btn-ico btn-mute btn-vib', VIB_ICO, () => {
    const s = getSave();
    s.data.settings.vibrate = !s.data.settings.vibrate;
    s.save();
    syncMute();
    buzz('pickup');
  });
  b.setAttribute('aria-label', 'Vibration an/aus');
  vibBtns.push(b);
  return b;
}

function syncMute(): void {
  const vOff = !getSave().data.settings.vibrate;
  for (const b of vibBtns) b.classList.toggle('muted', vOff);
  const m = getSave().data.settings.mute;
  for (const b of muteBtns) {
    b.innerHTML = m ? SND_OFF : SND_ON;
    b.classList.toggle('muted', m);
  }
}

const walletEls: HTMLSpanElement[] = [];

function wallet(): HTMLDivElement {
  const w = el('div', 'chip chip-blitz');
  w.innerHTML = BOLT;
  const n = el('span');
  w.append(n);
  walletEls.push(n);
  return w;
}

function syncWallet(bump = false): void {
  const v = String(getSave().data.blitz);
  for (const n of walletEls) {
    n.textContent = v;
    if (bump && n.parentElement) pulse(n.parentElement, 'bump');
  }
}

/** Kurze Feedback-Animation per Klasse (neu starten, wenn noch aktiv). */
function pulse(e: HTMLElement, cls: string): void {
  e.classList.remove(cls);
  void e.offsetWidth;
  e.classList.add(cls);
}

function screen(cls: string): HTMLDivElement {
  const s = el('div', 'scr ' + cls);
  s.style.display = 'none';
  rootEl.appendChild(s);
  return s;
}

/** Panel mit geschertem Comic-Hintergrund (Text bleibt gerade und scharf). */
function panel(cls: string): HTMLDivElement {
  const p = el('div', 'panel ' + cls);
  p.dataset.ui = '1';
  return p;
}

// =====================================================================
// Menü
// =====================================================================
let menuScr: HTMLDivElement;
let menuMult: HTMLSpanElement;
let menuBest: HTMLSpanElement;
let menuDot: HTMLSpanElement;
let menuMis: HTMLButtonElement;

function buildMenu(): void {
  menuScr = screen('scr-menu');
  const bar = el('div', 'topbar');
  bar.dataset.ui = '1';
  const mult = el('div', 'chip chip-mult');
  menuMult = el('span');
  mult.append(menuMult);
  const best = el('div', 'chip chip-best');
  best.innerHTML = STAR;
  menuBest = el('span');
  best.append(menuBest);
  bar.append(wallet(), mult, best, el('div', 'grow'));
  const vb = vibBtn();
  if (vb) bar.append(vb);
  bar.append(muteBtn(false));

  const logo = el('div', 'logo');
  logo.innerHTML =
    '<span class="logo-glow"></span><span class="logo-a">BALI</span><span class="logo-b"><i></i>RUN<i></i></span>';
  logo.append(el('div', 'logo-tag', 'Sprinte · Sammle · Entkomme'));

  const dock = el('div', 'menu-dock');
  menuMis = btn('menu-mis', '', () => H.missions());
  const play = btn('btn-play', PLAY_ICO + '<span>SPIELEN</span>', () => H.play());
  const tiles = el('div', 'menu-tiles');
  const shop = btn('menu-tile tile-shop', '<i>' + BAG_ICO + '</i><span>SHOP</span>', () => H.shop());
  const mis = btn('menu-tile tile-mis', '<i>' + TARGET_ICO + '</i><span>MISSIONEN</span>', () => H.missions());
  menuDot = el('span', 'dot');
  mis.append(menuDot);
  tiles.append(shop, mis);
  dock.append(menuMis, play, tiles);
  menuScr.append(el('div', 'menu-shade'), bar, logo, dock);
}

function renderMenu(): void {
  missions.ensureDailyMission();
  const d = getSave().data;
  menuMult.textContent = 'x' + d.missions.multiplier;
  menuBest.textContent = String(d.best);
  const dailies = missions.dailyMissions();
  const open = d.missions.slots.filter((s) => !s.done).length + dailies.filter((x) => !x.done).length;
  menuDot.textContent = String(open);
  menuDot.style.display = open > 0 ? '' : 'none';
  // Vorschau der nächsten offenen Mission
  const list = missions.activeMissions();
  const dm = dailies.find((x) => !x.done);
  const isDaily = !!dm;
  const m = dm ?? list.find((x) => !x.done) ?? list[0];
  if (m) {
    const pct = Math.round((100 * Math.min(m.progress, m.target)) / Math.max(1, m.target));
    menuMis.innerHTML =
      '<span class="mm-main"><small>' + (isDaily ? 'TAGESAUFGABE' : 'NÄCHSTE MISSION') + '</small><b></b><span class="mm-track"><span style="width:' +
      pct +
      '%"></span></span></span><span class="mm-rew">+' +
      (dm ? dm.reward : missions.MISSION_REWARD) +
      BOLT +
      '</span>';
    (menuMis.querySelector('b') as HTMLElement).textContent = m.text;
    menuMis.style.display = '';
  } else menuMis.style.display = 'none';
  syncWallet();
  showDailyIfDue();
}

// =====================================================================
// Tägliche Belohnung (Fenster über dem Menü)
// =====================================================================
let dailyScr: HTMLDivElement;
let dailyBox: HTMLDivElement;
let dailyOpen = false;

/** Ein Fenster liegt über dem Menü: Start per Taste ist gesperrt. */
export function modalOpen(): boolean {
  return dailyOpen;
}

function buildDaily(): void {
  dailyScr = screen('scr-daily');
  dailyScr.dataset.ui = '1';
  dailyBox = panel('daily-panel');
  dailyScr.append(dailyBox);
}

function closeDaily(): void {
  dailyOpen = false;
  dailyScr.style.display = 'none';
}

/** Zeigt das Fenster, wenn heute noch nichts abgeholt wurde. */
function showDailyIfDue(): void {
  if (getSave().data.stats.runs < 1) return; // erster Start: sofort spielen, Bonus kommt nach dem ersten Lauf
  const st = dailyState();
  if (!st.available || dailyOpen) return;
  dailyOpen = true;
  dailyBox.textContent = '';
  const grid = el('div', 'daily-grid');
  const tiles: HTMLDivElement[] = [];
  for (let i = 0; i < DAILY_REWARDS.length; i++) {
    const t = el('div', 'daily-tile' + (i < st.index ? ' got' : i === st.index ? ' now' : ''));
    t.append(el('small', '', 'TAG ' + (i + 1)));
    const v = el('b');
    v.innerHTML = (i < st.index ? '&#10003;' : '+' + DAILY_REWARDS[i]) + (i < st.index ? '' : BOLT);
    t.append(v);
    if (i === DAILY_BONUS_DAY) t.append(el('span', 'daily-extra', '+ Schild'));
    tiles.push(t);
    grid.append(t);
  }
  const go = btn('btn-play daily-go', '<span>ABHOLEN</span>', () => {
    const r = claimDaily();
    if (!r.ok) return closeDaily();
    sfx('reward');
    buzz('reward');
    pulse(tiles[r.index], 'flash');
    tiles[r.index].classList.add('got');
    syncWallet(true);
    go.style.visibility = 'hidden';
    note.textContent = 'Bis morgen – dann wartet Tag ' + (((r.index + 1) % DAILY_REWARDS.length) + 1) + '!';
    setTimeout(closeDaily, 1100);
  }, false);
  const note = el('div', 'daily-note', 'Jeden Tag ein Geschenk. Verpasst du einen Tag, geht es einfach weiter.');
  dailyBox.append(el('div', 'big-title daily-title', 'TAGES-BONUS'), grid, note, go);
  dailyScr.style.display = '';
}

// =====================================================================
// Shop
// =====================================================================
type Tab = 'upg' | 'suit' | 'welt' | 'gad';
let shopScr: HTMLDivElement;
let shopList: HTMLDivElement;
const tabBtns: Record<Tab, HTMLButtonElement> = {} as Record<Tab, HTMLButtonElement>;
let tab: Tab = 'upg';
let previewId: SuitId | null = null;

function buildShop(): void {
  shopScr = screen('scr-shop');
  const bar = el('div', 'topbar');
  bar.dataset.ui = '1';
  bar.append(btn('btn-back', '&#8249; ZURÜCK', () => H.back()), el('div', 'title', 'SHOP'), el('div', 'grow'), wallet());

  const hint = el('div', 'drag-hint');
  hint.innerHTML = '&#8592; Ziehen zum Drehen &#8594;';

  const p = panel('shop-panel');
  const tabs = el('div', 'tabs');
  const mk = (t: Tab, label: string): void => {
    const b = btn('tab', label, () => setTab(t));
    tabBtns[t] = b;
    tabs.append(b);
  };
  mk('upg', 'UPGRADES');
  mk('suit', 'ANZÜGE');
  mk('welt', 'WELTEN');
  mk('gad', 'GADGETS');
  shopList = el('div', 'list');
  shopList.dataset.ui = '1';
  p.append(tabs, shopList);
  shopScr.append(bar, hint, p);
}

function setTab(t: Tab): void {
  if (t !== tab) clearPreview(); // Tab-Wechsel ohne Kauf/Anlegen: aktiver Anzug zurück
  tab = t;
  shopList.scrollTop = 0;
  renderShop();
}

function clearPreview(): void {
  if (previewId !== null) {
    previewId = null;
    H.preview(null);
  }
}

function priceBtn(price: number, on: () => void, label?: string): HTMLButtonElement {
  const poor = getSave().data.blitz < price;
  const b = btn('btn-price' + (poor ? ' poor' : ''), label ?? BOLT + '<span>' + price + '</span>', on, false);
  if (poor) b.setAttribute('aria-disabled', 'true');
  return b;
}

function stamp(card: HTMLElement, text: string): void {
  const s = el('div', 'stamp', text);
  card.append(s);
  pulse(card, 'flash');
  setTimeout(() => s.remove(), 900);
}

/** Kauf-Ergebnis anzeigen: Erfolg -> Liste neu + Aufblitzen, zu wenig Blitze -> Wackeln. */
function afterBuy(r: economy.BuyResult, key: string, okText = 'GEKAUFT!'): void {
  sfx(r.ok ? (okText === 'ANGELEGT!' ? 'ui' : 'buy') : 'deny');
  buzz(r.ok ? (okText === 'ANGELEGT!' ? 'ui' : 'reward') : 'ui');
  if (r.ok) {
    renderShop();
    syncWallet(true);
    const card = shopList.querySelector<HTMLElement>('[data-key="' + key + '"]');
    if (card) stamp(card, okText);
  } else {
    const card = shopList.querySelector<HTMLElement>('[data-key="' + key + '"]');
    if (card) pulse(card, 'shake');
    if (r.reason === 'funds') for (const n of walletEls) if (n.parentElement) pulse(n.parentElement, 'shake');
  }
}

function fmtS(v: number): string {
  return (Math.round(v * 10) / 10).toString().replace('.', ',') + ' s';
}

function renderShop(): void {
  for (const t of ['upg', 'suit', 'welt', 'gad'] as Tab[]) tabBtns[t].classList.toggle('on', t === tab);
  shopList.textContent = '';
  const d = getSave().data;
  if (tab === 'upg') {
    for (const id of UPGRADE_IDS) {
      const lvl = d.upgrades[id];
      const max = lvl >= MAX_LEVEL;
      const card = el('div', 'card');
      card.dataset.key = id;
      card.style.setProperty('--c', POW_COLOR[id]);
      const info = el('div', 'card-info');
      info.append(el('div', 'card-name', economy.UPGRADES[id].name));
      const val = el('div', 'card-val');
      val.textContent = max
        ? fmtS(economy.upgradeValue(id, lvl)) + ' – MAX'
        : fmtS(economy.upgradeValue(id, lvl)) + ' → ' + fmtS(economy.upgradeValue(id, lvl + 1));
      info.append(val, el('div', 'card-txt', UPG_TEXT[id]));
      const lv = el('div', 'lvl');
      for (let i = 1; i <= MAX_LEVEL; i++) lv.append(el('i', i <= lvl ? 'on' : ''));
      info.append(lv);
      const act = max
        ? btn('btn-price maxed', 'MAX', () => afterBuy(economy.buyUpgrade(id), id), false)
        : priceBtn(economy.upgradeCost(lvl), () => afterBuy(economy.buyUpgrade(id), id));
      card.append(info, act);
      shopList.append(card);
    }
  } else if (tab === 'suit') {
    for (const id of SUIT_IDS) {
      const s = economy.SUITS[id];
      const owned = d.suits.owned.includes(id);
      const active = d.suits.active === id;
      const shown = (previewId ?? d.suits.active) === id;
      const card = el('div', 'card card-suit' + (shown ? ' sel' : ''));
      card.dataset.key = id;
      card.dataset.ui = '1';
      card.style.setProperty('--c', s.main);
      const sw = el('div', 'swatch');
      sw.innerHTML = '<i style="background:' + s.main + '"></i><i style="background:' + s.accent + '"></i>';
      const info = el('div', 'card-info');
      info.append(el('div', 'card-name', s.name), el('div', 'card-txt', SUIT_TEXT[id]));
      // Karte antippen = Live-Vorschau am Modell
      card.addEventListener('click', () => {
        if (previewId === id || (previewId === null && active)) return;
        sfx('ui');
        previewId = active ? null : id;
        H.preview(previewId);
        renderShop();
      });
      let act: HTMLButtonElement;
      if (active) {
        act = btn('btn-price done', 'AKTIV', () => {
          clearPreview();
          renderShop();
        });
      } else if (owned) {
        act = btn('btn-price equip', 'ANLEGEN', () => {
          const r = economy.equipSuit(id);
          if (r.ok) {
            previewId = null;
            H.preview(null);
          }
          afterBuy(r, id, 'ANGELEGT!');
        }, false);
      } else {
        act = priceBtn(s.price, () => {
          if (previewId !== id) {
            previewId = id;
            H.preview(id);
          }
          const r = economy.buySuit(id);
          // Gekauft = sofort angelegt (trägt ihn im nächsten Run)
          if (r.ok && economy.equipSuit(id).ok) {
            previewId = null;
            H.preview(null);
          }
          if (!r.ok) renderShop();
          afterBuy(r, id);
        }, 'KAUFEN ' + BOLT + '<span>' + s.price + '</span>');
      }
      card.append(sw, info, act);
      shopList.append(card);
    }
  } else if (tab === 'welt') {
    for (const w of economy.WORLDS) {
      const owned = d.worlds.owned.includes(w.id);
      const active = d.worlds.active === w.id;
      const card = el('div', 'card card-suit' + (active ? ' sel' : ''));
      card.dataset.key = 'w' + w.id;
      card.style.setProperty('--c', w.color);
      const sw = el('div', 'swatch');
      sw.innerHTML = '<i style="background:' + w.color + '"></i>';
      const info = el('div', 'card-info');
      info.append(el('div', 'card-name', w.name), el('div', 'card-txt', w.text));
      const pick = (bought: boolean): void => {
        const r = bought ? economy.buyWorld(w.id) : economy.selectWorld(w.id);
        if (r.ok && (!bought || economy.selectWorld(w.id).ok)) H.world(w.id);
        if (!r.ok) renderShop();
        afterBuy(r, 'w' + w.id, bought ? 'GEKAUFT!' : 'ANGELEGT!');
      };
      const act = active
        ? btn('btn-price done', 'AKTIV', () => {}, false)
        : owned
          ? btn('btn-price equip', 'WÄHLEN', () => pick(false), false)
          : priceBtn(w.price, () => pick(true), 'KAUFEN ' + BOLT + '<span>' + w.price + '</span>');
      card.append(sw, info, act);
      shopList.append(card);
    }
  } else {
    for (const id of GADGET_IDS) {
      const g = economy.GADGETS[id];
      const n = d.gadgets[id];
      const card = el('div', 'card');
      card.dataset.key = id;
      card.style.setProperty('--c', id === 'emergencyShield' ? EMERGENCY_COLOR : '#ff6a1a');
      const info = el('div', 'card-info');
      const name = el('div', 'card-name', g.name);
      name.append(el('span', 'stock', 'x' + n));
      info.append(name, el('div', 'card-txt', GADGET_TEXT[id]), el('div', 'card-key', GADGET_KEY[id]));
      if (n >= g.max) info.append(el('div', 'card-val', 'Lager voll (' + g.max + ')'));
      const act =
        n >= g.max
          ? btn('btn-price maxed', 'MAX', () => afterBuy(economy.buyGadget(id), id), false)
          : priceBtn(g.price, () => afterBuy(economy.buyGadget(id), id, '+1!'));
      card.append(info, act);
      shopList.append(card);
    }
  }
  syncWallet();
}

// =====================================================================
// Missionen
// =====================================================================
let misScr: HTMLDivElement;
let misBody: HTMLDivElement;

function buildMissions(): void {
  misScr = screen('scr-missions');
  const bar = el('div', 'topbar');
  bar.dataset.ui = '1';
  bar.append(btn('btn-back', '&#8249; ZURÜCK', () => H.back()), el('div', 'title', 'MISSIONEN'), el('div', 'grow'), wallet());
  const p = panel('mis-panel');
  misBody = el('div', 'list');
  misBody.dataset.ui = '1';
  p.append(misBody);
  misScr.append(bar, p);
}

function missionRows(box: HTMLElement, compact: boolean): void {
  // erst die 3 Tagesaufgaben, dann das Missions-Set; im Ergebnis-Bild nur die nächste offene Set-Mission (Platz)
  const set = missions.activeMissions();
  const list: (missions.ActiveMission & { reward?: number; tier?: number; daily?: boolean })[] = missions.dailyMissions().map((x) => ({ ...x, daily: true }));
  if (compact) list.push(set.find((x) => !x.done) ?? set[0]);
  else list.push(...set);
  for (const m of list) {
    const row = el('div', 'mis' + (m.done ? ' done' : '') + (compact ? ' mis-c' : '') + (m.daily ? ' mis-daily' : ''));
    const chk = el('div', 'mis-chk');
    chk.innerHTML = m.done ? '&#10003;' : '';
    const body = el('div', 'mis-body');
    if (m.daily) body.append(el('div', 'mis-tag', 'HEUTE · ' + missions.DAILY_TIERS[m.tier ?? 0]));
    body.append(el('div', 'mis-txt', m.text));
    const track = el('div', 'mis-track');
    const fill = el('div', 'mis-fill');
    fill.style.width = Math.round((100 * Math.min(m.progress, m.target)) / Math.max(1, m.target)) + '%';
    track.append(fill);
    const num = el('div', 'mis-num', Math.min(m.progress, m.target) + ' / ' + m.target);
    const prog = el('div', 'mis-prog');
    prog.append(track, num);
    body.append(prog);
    const rew = el('div', 'mis-rew');
    rew.innerHTML = '+' + (m.reward ?? missions.MISSION_REWARD) + BOLT;
    row.append(chk, body, rew);
    box.append(row);
  }
}

function renderMissions(): void {
  misBody.textContent = '';
  const mult = missions.missionMultiplier();
  const head = el('div', 'mis-head');
  const big = el('div', 'mult-big', 'x' + mult);
  const txt = el('div', 'mis-hint');
  txt.innerHTML =
    mult >= MAX_MULT
      ? '<b>Maximaler Multiplikator!</b><br>Neue Sets bringen weiter Blitze.'
      : 'Dein Score-Multiplikator.<br><b>Alle 3 erledigt</b> = <b>+1</b> (max. x' + MAX_MULT + ')';
  head.append(big, txt);
  misBody.append(head);
  missionRows(misBody, false);
  syncWallet();
}

// =====================================================================
// Pause & Game Over
// =====================================================================
let pauseScr: HTMLDivElement;
let overScr: HTMLDivElement;
let overBox: HTMLDivElement;

let pauseStats: HTMLDivElement;

function buildPause(): void {
  pauseScr = screen('scr-pause');
  const p = panel('pause-panel');
  const head = el('div', 'pause-head');
  head.innerHTML = '<i>' + PAUSE_ICO + '</i><span>PAUSE</span>';
  pauseStats = el('div', 'pause-stats');
  const row = el('div', 'pause-row');
  row.append(
    btn('pause-sec', RESTART_ICO + '<span>NEUSTART</span>', () => H.restart()),
    btn('pause-sec', HOME_ICO + '<span>MENÜ</span>', () => H.menu()),
  );
  p.append(head, pauseStats, btn('btn-play pause-go', PLAY_ICO + '<span>WEITER</span>', () => H.resume()), row);
  pauseScr.append(p);
}

function renderPause(): void {
  pauseStats.innerHTML =
    '<div><small>SCORE</small><b>' +
    Math.max(0, lastScore) +
    '</b></div><div><small>DISTANZ</small><b>' +
    Math.max(0, lastDist) +
    ' m</b></div><div><small>BLITZE</small><b>' +
    Math.max(0, lastCoins) +
    '</b></div>';
}

function buildOver(): void {
  overScr = screen('scr-over');
  overBox = panel('over-panel');
  overScr.append(overBox);
}

type Nav = { share?: (d: { text: string }) => Promise<void>; clipboard?: { writeText?: (t: string) => Promise<void> } };

function canShare(): boolean {
  const n = navigator as Nav;
  return typeof n.share === 'function' || typeof n.clipboard?.writeText === 'function';
}

/** Ergebnis teilen: Teilen-Menü des Geräts, sonst in die Zwischenablage. Nur der Punktestand, keine Daten. */
async function share(score: number, dist: number): Promise<'shared' | 'copied' | 'none'> {
  const text = 'Ich habe in BALI RUN ' + score + ' Punkte und ' + dist + ' m geschafft. Schaffst du mehr?';
  const n = navigator as Nav;
  try {
    if (typeof n.share === 'function') {
      await n.share({ text });
      return 'shared';
    }
    if (n.clipboard?.writeText) {
      await n.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    /* abgebrochen: nichts tun */
  }
  return 'none';
}

/** Game-Over-Panel mit Ergebnis, Bonus, Bestwert und Missions-Stand füllen. */
export function showGameOver(r: OverInfo): void {
  overBox.textContent = '';
  const title = el('div', 'big-title over-title', 'GESCHNAPPT!');
  if (r.newBest) {
    const nb = el('div', 'new-best');
    nb.innerHTML = STAR + 'NEW BEST!';
    title.append(nb);
  }
  const score = el('div', 'over-score');
  score.append(el('small', '', 'SCORE'), el('b', '', String(r.score)));
  const stats = el('div', 'over-stats');
  const dist = el('div', 'stat');
  dist.append(el('small', '', 'DISTANZ'), el('b', '', Math.floor(r.dist) + ' m'));
  const bl = el('div', 'stat stat-blitz');
  const bonus = r.payout - r.coins;
  bl.append(el('small', '', 'BLITZE'));
  const bv = el('b');
  bv.innerHTML = '+' + r.payout + BOLT;
  bl.append(bv);
  if (bonus > 0) bl.append(el('span', 'bonus', r.coins + ' + ' + bonus + ' Anzug-Bonus'));
  const best = el('div', 'stat');
  best.append(el('small', '', 'BEST'), el('b', '', String(r.best)));
  stats.append(dist, bl, best);

  // Ansporn: wie knapp war der Rekord, was ist das nächste Ziel im Shop?
  const hints = el('div', 'over-hints');
  if (!r.newBest && r.prevBest > 0) {
    const gap = r.prevBest - r.score;
    const h = el('div', 'over-hint' + (gap <= r.prevBest * 0.15 ? ' hot' : ''));
    h.innerHTML = gap <= r.prevBest * 0.15 ? 'So knapp! Nur <b>' + gap + '</b> Punkte bis zum Rekord' : 'Noch <b>' + gap + '</b> Punkte bis zum Rekord';
    hints.append(h);
  } else if (r.newBest && r.prevBest > 0) {
    const h = el('div', 'over-hint hot');
    h.innerHTML = 'Alter Rekord um <b>' + (r.score - r.prevBest) + '</b> Punkte geschlagen!';
    hints.append(h);
  }
  if (r.near > 0) {
    const h = el('div', 'over-hint');
    h.innerHTML = '<b>' + r.near + 'x</b> knapp vorbei – stark!';
    hints.append(h);
  }
  if (r.chest) {
    const h = el('div', 'over-chest');
    h.innerHTML =
      '<small>GLÜCKSKISTE!</small><b>' +
      (r.chest.gadget ? '+1 ' + economy.GADGETS[r.chest.gadget].name : '+' + r.chest.blitz + BOLT) +
      '</b>';
    hints.append(h);
  }
  const goal = economy.nextGoal();
  if (goal) {
    const g = el('div', 'over-goal' + (goal.missing === 0 ? ' ready' : ''));
    const t = el('div', 'over-goal-t');
    t.innerHTML = goal.missing === 0 ? 'Jetzt im Shop: <b></b>' : 'Noch <i>' + goal.missing + '</i>' + BOLT + ' bis <b></b>';
    (t.querySelector('b') as HTMLElement).textContent = goal.name;
    const track = el('div', 'mis-track');
    const fill = el('div', 'mis-fill');
    fill.style.width = Math.round((100 * (goal.price - goal.missing)) / Math.max(1, goal.price)) + '%';
    track.append(fill);
    g.append(t, track);
    hints.append(g);
  }

  const mis = el('div', 'over-mis');
  mis.append(el('div', 'over-mis-h', 'MISSIONEN  x' + missions.missionMultiplier()));
  missionRows(mis, true);

  const again = btn('btn-wide btn-yellow btn-again', TOUCH ? 'NOCHMAL' : 'NOCHMAL <small>(R)</small>', () => H.restart());
  const row = el('div', 'over-row');
  const shopB = btn('btn-half btn-blue' + (goal && goal.missing === 0 ? ' glow' : ''), 'SHOP', () => H.shop());
  row.append(shopB, btn('btn-half btn-white', 'MENÜ', () => H.menu()));
  if (canShare()) {
    const sh = btn('btn-half btn-white btn-share', 'TEILEN', () => {
      void share(r.score, Math.floor(r.dist)).then((how) => {
        if (how === 'copied') sh.textContent = 'KOPIERT!';
      });
    });
    row.append(sh);
  }
  overBox.append(title, score, stats, hints, mis, again, row);
}

// =====================================================================
// Zweite Chance (nach dem Crash, einmal pro Run)
// =====================================================================
let reviveScr: HTMLDivElement;
let reviveBox: HTMLDivElement;
let reviveFill: HTMLDivElement | null = null;
let lastReviveQ = -1;

function buildRevive(): void {
  reviveScr = screen('scr-revive');
  reviveBox = panel('revive-panel');
  reviveScr.append(reviveBox);
}

/** Angebot füllen: `toBest` > 0 = Punkte, die noch zum Rekord fehlen. */
export function showRevive(cost: number, toBest: number, score: number, dist: number): void {
  reviveBox.textContent = '';
  const sub = el('div', 'revive-sub');
  if (toBest > 0) sub.innerHTML = (toBest <= 150 ? 'Nur noch <b>' : 'Noch <b>') + toBest + '</b> Punkte bis zum Rekord!';
  else if (toBest === 0) sub.innerHTML = 'Du bist auf <b>Rekordkurs</b> – lauf weiter!';
  else sub.textContent = 'Reiß dich los und lauf weiter!';
  const track = el('div', 'revive-track');
  reviveFill = el('div', 'revive-fill');
  track.append(reviveFill);
  lastReviveQ = -1;
  const go = btn('btn-play revive-go', '<span>WEITER</span><em>' + BOLT + cost + '</em>', () => H.revive(), false);
  const w = el('div', 'revive-wallet');
  w.innerHTML = 'Du hast ' + BOLT + '<b>' + getSave().data.blitz + '</b>';
  // Ergebnis steht sofort da, Neustart mit einem Tipp
  const res = el('div', 'revive-res');
  res.innerHTML = '<b>' + score + '</b> Punkte · ' + Math.floor(dist) + ' m';
  const again = btn('btn-wide btn-white revive-again', 'NOCHMAL', () => H.again());
  reviveBox.append(el('div', 'big-title revive-title', 'ZWEITE CHANCE'), res, sub, go, track, w, again, btn('revive-no', 'Ergebnis ansehen', () => H.giveUp()));
}

/** Countdown-Balken 0..1 (DOM nur bei Änderung). */
export function setReviveBar(f: number): void {
  if (!reviveFill) return;
  const q = Math.max(0, Math.round(f * 100));
  if (q === lastReviveQ) return;
  lastReviveQ = q;
  reviveFill.style.transform = 'scaleX(' + q / 100 + ')';
}

// =====================================================================
// Wipe-Übergang (Comic-Raster), Bildschirm-Umschaltung
// =====================================================================
let wipeEl: HTMLDivElement;
let wipeBusy = false;

/** Deckt kurz ab, ruft `mid` bei voller Deckung auf und gibt das Bild wieder frei. */
export function wipe(mid: () => void): void {
  if (wipeBusy) return;
  wipeBusy = true;
  wipeEl.style.display = 'block';
  const a = wipeEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => {
    mid();
    const b = wipeEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    b.onfinish = () => {
      wipeEl.style.display = 'none';
      wipeBusy = false;
    };
  };
}

export function wiping(): boolean {
  return wipeBusy;
}

let shown: GameState | null = null;

/** Sichtbare Ebenen für den neuen State; Inhalte werden beim Betreten frisch aufgebaut. */
export function showScreen(s: GameState): void {
  const prev = shown;
  shown = s;
  menuScr.style.display = s === 'MENU' ? '' : 'none';
  if (s !== 'MENU' && dailyOpen) closeDaily();
  shopScr.style.display = s === 'SHOP' ? '' : 'none';
  misScr.style.display = s === 'MISSIONS' ? '' : 'none';
  pauseScr.style.display = s === 'PAUSED' ? '' : 'none';
  if (s === 'PAUSED') renderPause();
  overScr.style.display = s === 'GAME_OVER' ? '' : 'none';
  reviveScr.style.display = s === 'REVIVE' ? '' : 'none';
  setHudVisible(s === 'PLAYING' || s === 'PAUSED' || s === 'REVIVE');
  if (s !== 'PLAYING') setHeadstart(0);
  if (prev === 'SHOP' && s !== 'SHOP') clearPreview(); // Shop verlassen: aktiver Anzug zurück
  if (s === 'MENU') renderMenu();
  else if (s === 'SHOP') {
    if (prev !== 'SHOP') tab = 'upg';
    shopList.scrollTop = 0;
    renderShop();
  } else if (s === 'MISSIONS') renderMissions();
  // Fokus nie auf einem Button lassen (Space/Enter würden ihn sonst auslösen)
  const a = document.activeElement as HTMLElement | null;
  if (a && a.blur) a.blur();
}

export function initUI(root: HTMLElement, handlers: UiHandlers): void {
  H = handlers;
  rootEl = root;
  buildHud(root);
  buildMenu();
  buildShop();
  buildMissions();
  buildPause();
  buildOver();
  buildRevive();
  buildDaily();
  wipeEl = el('div', 'wipe');
  wipeEl.style.display = 'none';
  wipeEl.dataset.ui = '1';
  root.appendChild(wipeEl);
  syncMute();
  // Klick auf Buttons nimmt keinen Fokus (Space/Enter lösen sonst den Button erneut aus)
  root.addEventListener('mousedown', (e) => {
    if ((e.target as Element).closest('button')) e.preventDefault();
  });
}
