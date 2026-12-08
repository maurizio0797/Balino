// Logik-Tests Task 9: Power-Up-Timer, Schild, Score, Doppel-Tap, Headstart.
import { describe, expect, it } from 'vitest';
import {
  absorbHit, activateEmergency, activatePower, calcScore, coinValue, createHeadstart, createPowers, createTap,
  EMERGENCY_T, HEADSTART_DIST, headstartAvailable, isActive, power01, resetTap, scoreMult, SHIELD_INVULN_T,
  smashBonusFor, startHeadstart, stepHeadstart, tapEnd, tapMove, tapStart, tickPowers,
} from './powerups';
import { upgradeValue } from './economy';

describe('Timer', () => {
  it('laufen unabhängig und enden bei 0', () => {
    const p = createPowers();
    activatePower(p, 'boost', 5);
    activatePower(p, 'magnet', 9);
    tickPowers(p, 5.01);
    expect(isActive(p, 'boost')).toBe(false);
    expect(isActive(p, 'magnet')).toBe(true);
    expect(p.t.magnet).toBeCloseTo(3.99, 5);
    tickPowers(p, 4);
    expect(isActive(p, 'magnet')).toBe(false);
  });

  it('erneutes Einsammeln setzt den Timer neu', () => {
    const p = createPowers();
    activatePower(p, 'double', 6);
    tickPowers(p, 4);
    expect(power01(p, 'double')).toBeCloseTo(2 / 6, 5);
    activatePower(p, 'double', 6);
    expect(p.t.double).toBe(6);
    expect(power01(p, 'double')).toBe(1);
  });

  it('Dauer aus upgradeValue (Level 1 vs. 5)', () => {
    const p = createPowers();
    activatePower(p, 'shield', upgradeValue('shield', 1));
    expect(p.t.shield).toBe(8);
    activatePower(p, 'shield', upgradeValue('shield', 5));
    expect(p.t.shield).toBe(15);
  });
});

describe('Schild', () => {
  it('schluckt genau einen Treffer, danach 1.2 s Schutz', () => {
    const p = createPowers();
    expect(absorbHit(p)).toBe(false);
    activatePower(p, 'shield', 8);
    expect(absorbHit(p)).toBe(true);
    expect(isActive(p, 'shield')).toBe(false);
    expect(p.invulnT).toBe(SHIELD_INVULN_T);
    expect(absorbHit(p)).toBe(false); // zweiter Treffer zählt wieder
    tickPowers(p, 1.25);
    expect(p.invulnT).toBe(0);
  });

  it('Notfall-Schild: 10 s, nicht bei aktivem Schild', () => {
    const p = createPowers();
    expect(activateEmergency(p)).toBe(true);
    expect(p.t.shield).toBe(EMERGENCY_T);
    expect(p.emergency).toBe(true);
    expect(activateEmergency(p)).toBe(false);
    expect(absorbHit(p)).toBe(true);
    expect(p.emergency).toBe(false);
    activatePower(p, 'shield', 8);
    expect(activateEmergency(p)).toBe(false);
  });

  it('Schild-Pickup ersetzt kein längeres Notfall-Schild', () => {
    const p = createPowers();
    activateEmergency(p);
    activatePower(p, 'shield', 8);
    expect(p.t.shield).toBe(10);
    expect(p.emergency).toBe(true);
    tickPowers(p, 5);
    activatePower(p, 'shield', 8);
    expect(p.t.shield).toBe(8);
    expect(p.emergency).toBe(false);
  });

  it('Notfall-Schild endet nach Ablauf', () => {
    const p = createPowers();
    activateEmergency(p);
    tickPowers(p, 10.01);
    expect(isActive(p, 'shield')).toBe(false);
    expect(p.emergency).toBe(false);
  });
});

describe('Score', () => {
  it('floor((dist + coins·10) × mult) + smashBonus', () => {
    expect(calcScore(123.9, 5, 1, 0)).toBe(173);
    expect(calcScore(100.5, 3, 3, 50)).toBe(Math.floor(130.5 * 3) + 50);
    expect(calcScore(0, 0, 4, 75)).toBe(75);
  });

  it('Multiplikator: Missionen + Nova', () => {
    expect(scoreMult(1, 0)).toBe(1);
    expect(scoreMult(3, 1)).toBe(4);
  });

  it('2x und Boost-Bonus', () => {
    const p = createPowers();
    expect(coinValue(p)).toBe(1);
    activatePower(p, 'double', 6);
    expect(coinValue(p)).toBe(2);
    expect(smashBonusFor(1)).toBe(25);
    expect(smashBonusFor(5)).toBe(125);
  });
});

describe('Doppel-Tap', () => {
  const tap = (s: ReturnType<typeof createTap>, t: number, dur = 60, move = 0): string => {
    tapStart(s, 100, 300, t);
    if (move) tapMove(s, 100 + move, 300);
    return tapEnd(s, 100 + move, 300, t + dur);
  };

  it('zwei kurze Taps < 280 ms = double', () => {
    const s = createTap();
    expect(tap(s, 0)).toBe('tap');
    expect(tap(s, 200)).toBe('double');
    expect(tap(s, 400)).toBe('tap'); // neue Folge
  });

  it('zu großer Abstand, zu langer Tap, Bewegung', () => {
    const s = createTap();
    expect(tap(s, 0)).toBe('tap');
    expect(tap(s, 60 + 290)).toBe('tap'); // Abstand 290 ms
    const s2 = createTap();
    expect(tap(s2, 0, 200)).toBe('none'); // 200 ms gehalten
    expect(tap(s2, 250)).toBe('tap');
    const s3 = createTap();
    expect(tap(s3, 0, 60, 12)).toBe('none'); // 12 px
    expect(tap(s3, 100, 60, 11)).toBe('tap');
  });

  it('Swipe ist nie ein Tap und bricht die Folge ab', () => {
    const s = createTap();
    expect(tap(s, 0)).toBe('tap');
    // schneller Swipe (40 ms, 60 px) direkt danach
    tapStart(s, 100, 300, 90);
    tapMove(s, 130, 300);
    expect(tapEnd(s, 160, 300, 130)).toBe('none');
    expect(tap(s, 160)).toBe('tap'); // kein double
    // Swipe, der zum Startpunkt zurückkehrt, bleibt ein Swipe
    const s2 = createTap();
    tapStart(s2, 100, 300, 0);
    tapMove(s2, 140, 300);
    expect(tapEnd(s2, 100, 300, 80)).toBe('none');
  });

  it('resetTap: laufender Finger zählt nicht', () => {
    const s = createTap();
    expect(tap(s, 0)).toBe('tap');
    tapStart(s, 100, 300, 100);
    resetTap(s);
    expect(tapEnd(s, 100, 300, 150)).toBe('none');
    expect(tap(s, 200)).toBe('tap');
  });
});

describe('Headstart', () => {
  it('Fenster: erste 3.5 s, Bestand, einmal', () => {
    expect(headstartAvailable(0, 1, false)).toBe(true);
    expect(headstartAvailable(3.49, 1, false)).toBe(true);
    expect(headstartAvailable(3.5, 1, false)).toBe(false);
    expect(headstartAvailable(1, 0, false)).toBe(false);
    expect(headstartAvailable(1, 5, true)).toBe(false);
  });

  it('genau 350 m mit 70 m/s', () => {
    const h = createHeadstart();
    startHeadstart(h);
    let d = 0;
    let t = 0;
    while (h.active) {
      d += stepHeadstart(h, 1 / 60);
      t += 1 / 60;
    }
    expect(d).toBeCloseTo(HEADSTART_DIST, 6);
    expect(t).toBeCloseTo(5, 1);
    expect(stepHeadstart(h, 1 / 60)).toBe(0);
  });
});
