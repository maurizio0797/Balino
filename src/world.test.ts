// Logik-Tests Task 8: Solvability mit Rampen/Dächern, Bodenhöhe, Dach-Lauf, Kollision. Kein WebGL nötig.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { Action } from './config';

// Eingaben direkt steuern (statt Tastatur/Touch)
const queue: Action[] = [];
vi.mock('./input', () => ({
  consume: (can: (a: Action) => boolean): Action | null => {
    const a = queue[0];
    if (a === undefined || !can(a)) return null;
    queue.shift();
    return a;
  },
  clearInput: (): void => {
    queue.length = 0;
  },
}));

import { CFG } from './config';
import { PATTERNS, validatePattern, validateAllPatterns, getGroundHeight, groundIsRamp, obstacles, type Pattern, type Obstacle } from './world';
import { createPlayer, updatePlayer, type Player } from './player';
import { checkCollision, resetChaser, trackPasses, passes } from './collision';
import type { VisualRig } from './rigs';

const SPEEDS = [CFG.BASE_SPEED, 16, 20, 25, CFG.MAX_SPEED];
const H = CFG.TRAIN.hit;

function pat(name: string, rows: [number, string, number?][]): Pattern {
  return {
    name,
    level: 0,
    rows: rows.map(([dz, c, dm]) => ({ dz, cells: c.split('') as never, ...(dm !== undefined ? { dm } : {}) })),
    need: { barrier: 0, gate: 0, train: 0, pylon: 0, field: 0 },
    ok: true,
  };
}

/** Stehender Zug (Hitbox wie world.ts): Front bei Welt-z `front`. */
function train(lane: number, front: number, ramp = false, oncoming = false): Obstacle {
  const x = lane * CFG.LANE_W;
  return {
    type: 'train',
    lane,
    z: front - H.d / 2,
    vz: 0,
    oncoming,
    box: new THREE.Box3(new THREE.Vector3(x - H.w / 2, 0, front - H.d), new THREE.Vector3(x + H.w / 2, H.h, front)),
    s: 0,
    travel: 0,
    halfD: H.d / 2,
    phase: 0,
    ramp,
    flags: 0,
  };
}

function move(dz: number): void {
  for (const o of obstacles) {
    o.box.min.z += dz;
    o.box.max.z += dz;
    o.z += dz;
  }
}

const rig: VisualRig = { root: new THREE.Object3D(), update: () => {}, setSuit: () => {} };

describe('validatePattern (Rampen & Dächer)', () => {
  it('alle kuratierten Muster sind bei jedem Tempo lösbar', () => {
    for (const p of PATTERNS) for (const v of SPEEDS) expect(validatePattern(p, v), `${p.name} @ ${v}`).toBeNull();
    expect(validateAllPatterns()).toEqual([]);
  });

  it('mindestens 3 Muster mit Rampe', () => {
    const n = PATTERNS.filter((p) => p.rows.some((r) => r.cells.includes('R'))).length;
    expect(n).toBeGreaterThanOrEqual(3);
  });

  it('R zählt als passierbar, T/O nicht', () => {
    expect(validatePattern(pat('trt', [[0, 'TRT']]), 20)).toBeNull();
    expect(validatePattern(pat('ttt', [[0, 'TTT']]), 20)).toMatch(/Regel 1/);
    expect(validatePattern(pat('tot', [[0, 'TOT']]), 20)).toMatch(/Regel 1/);
  });

  it('keine B/G auf Dach oder Rampe', () => {
    // B 5 m hinter der Zugfront = auf dem Dach
    expect(validatePattern(pat('b-dach', [[0, 'R..'], [1, 'B..']]), 13)).toMatch(/Regel 5/);
    // G auf der Rampe einer späteren R
    expect(validatePattern(pat('g-rampe', [[0, 'G..'], [0, 'R..', 3]]), 13)).not.toBeNull();
  });

  it('Zugende frei für speed·0.75 (nur wenn Dächer erreichbar)', () => {
    // Zug ohne Rampe direkt hinter einem Rampen-Zug -> Lande-Falle
    expect(validatePattern(pat('falle', [[0, 'R..'], [1, 'T..', 16]]), 20)).toMatch(/Zugende/);
    // Rampe direkt am Zugende ist erlaubt (weich auf der Rampe landen)
    expect(validatePattern(pat('kette', [[0, '.R.'], [1, '.R.', 18]]), 20)).toBeNull();
    // B kurz hinter dem Zugende
    expect(validatePattern(pat('b-ende', [[0, 'R..'], [1.5, 'B..']]), 13)).toMatch(/Zugende|Regel 5/);
  });

  it('Rampen-Treppe nur über Dächer lösbar, ohne Rampe nicht', () => {
    expect(validatePattern(pat('treppe', [[0, 'R..'], [1, '.T.', 4], [1, '..T', 4]]), 25)).toBeNull();
    expect(validatePattern(pat('treppe-ohne', [[0, 'T..'], [1, '.T.', 4], [1, '..T', 4]]), 25)).toMatch(/Regel 5/);
  });

  it('Dach-Sprung seitlich braucht genug Überlappung', () => {
    // nur 1 m gemeinsames Dach bei 30 m/s: Weg führt nicht übers Dach; Straße R bleibt frei -> trotzdem lösbar
    expect(validatePattern(pat('knapp', [[0, 'R..'], [1, '.T.', 11]]), 30)).toBeNull();
    // gleiche Lage, aber rechte Spur zu -> nur noch über das zu kurze Dach-Fenster
    expect(validatePattern(pat('knapp-zu', [[0, 'RTT'], [1, '.T.', 11]]), 30)).not.toBeNull();
  });
});

describe('getGroundHeight', () => {
  beforeEach(() => {
    obstacles.length = 0;
  });

  it('Straße 0, Rampe linear, Dach ROOF_H', () => {
    obstacles.push(train(0, -10, true));
    expect(getGroundHeight(0, 0)).toBe(0); // vor der Rampe
    expect(getGroundHeight(0, -10 + CFG.RAMP_LEN / 2)).toBeCloseTo(CFG.ROOF_H / 2);
    expect(groundIsRamp()).toBe(true);
    expect(getGroundHeight(0, -12)).toBe(CFG.ROOF_H);
    expect(groundIsRamp()).toBe(false);
    expect(getGroundHeight(1, -12)).toBe(0); // andere Spur
    expect(getGroundHeight(0, -10 - H.d - 0.1)).toBe(0); // hinter dem Zug
  });

  it('stehender Zug ohne Rampe hat Dach, Gegenzug nie', () => {
    obstacles.push(train(-1, 2), train(1, 2, false, true));
    expect(getGroundHeight(-1, 0)).toBe(CFG.ROOF_H);
    expect(getGroundHeight(-1, 3)).toBe(0); // keine Rampe davor
    expect(getGroundHeight(1, 0)).toBe(0);
  });
});

describe('Bali auf Rampe und Dach (player + collision)', () => {
  let p: Player;
  const dt = 1 / 60;
  const v = 20;
  /** Ein Frame wie in main: Welt bewegen, Spieler, Kollision. */
  const step = (): string => {
    move(v * dt);
    updatePlayer(p, dt);
    return checkCollision(p, false, false);
  };
  const run = (frames: number, onFrame?: (i: number) => void): string[] => {
    const hits: string[] = [];
    for (let i = 0; i < frames; i++) {
      onFrame?.(i);
      const h = step();
      if (h !== 'none') hits.push(h);
    }
    return hits;
  };

  beforeEach(() => {
    obstacles.length = 0;
    queue.length = 0;
    resetChaser();
    p = createPlayer(rig);
  });

  it('Rampe hoch, Dach entlang, am Ende weich auf die Straße (kein Crash, kein Stumble)', () => {
    obstacles.push(train(0, -8, true));
    let maxY = 0;
    let fell = false;
    const hits = run(150, () => {
      maxY = Math.max(maxY, p.y);
      if (maxY >= CFG.ROOF_H && p.y < CFG.ROOF_H - 0.5) fell = true;
    });
    expect(hits).toEqual([]);
    expect(maxY).toBeCloseTo(CFG.ROOF_H, 5);
    expect(fell).toBe(true);
    expect(p.y).toBe(0);
    expect(p.state).toBe('run');
  });

  it('frontal in Zug ohne Rampe = Crash', () => {
    obstacles.push(train(0, -5));
    expect(run(30)[0]).toBe('crash');
  });

  it('Gegenzug mit Rampe-Lage bleibt nicht begehbar', () => {
    const o = train(0, -5, true, true);
    obstacles.push(o);
    expect(run(30)[0]).toBe('crash');
  });

  it('Dach-zu-Dach-Sprung nach vorn über eine Lücke', () => {
    obstacles.push(train(0, -2, true), train(0, -2 - CFG.RAMP_LEN - H.d - 4)); // 4 m Lücke, zweiter Zug ohne Rampe
    let jumped = false;
    const hits = run(140, () => {
      // kurz vor dem Ende des ersten Dachs abspringen
      const first = obstacles[0];
      if (!jumped && p.y >= CFG.ROOF_H && first.box.min.z > -1.5) {
        queue.push('up');
        jumped = true;
      }
    });
    expect(jumped).toBe(true);
    expect(hits).toEqual([]);
  });

  it('ohne Sprung in die Lücke -> Crash am zweiten Zug', () => {
    obstacles.push(train(0, -2, true), train(0, -2 - CFG.RAMP_LEN - H.d - 4));
    expect(run(140)).toContain('crash');
  });

  it('seitlich von Dach zu Dach (gleiche Höhe) und seitlich herunter auf die Straße', () => {
    obstacles.push(train(0, -2, true), train(1, -6));
    const hits = run(170, (i) => {
      if (i === 30) queue.push('right'); // auf dem Dach von Spur 0 nach Spur 1
    });
    expect(hits).toEqual([]);
    expect(p.lane).toBe(1);
    expect(p.y).toBe(0); // am Ende des zweiten Zugs gelandet
  });

  it('Spurwechsel vom Dach auf freie Straße: fällt, kein Stumble', () => {
    obstacles.push(train(0, -2, true));
    const hits = run(90, (i) => {
      if (i === 40) queue.push('left');
    });
    expect(hits).toEqual([]);
    expect(p.lane).toBe(-1);
    expect(p.y).toBe(0);
  });

  it('Spurwechsel von der Straße gegen Zugwand = Side-Clip (Stumble)', () => {
    obstacles.push(train(-1, 3));
    const hits = run(10, (i) => {
      if (i === 0) queue.push('left');
    });
    expect(hits[0]).toBe('stumble');
  });

  it('Spurwechsel auf hohe Rampenstelle = Side-Clip, auf flache Rampenstelle = hochsteigen', () => {
    obstacles.push(train(-1, -2, true)); // Rampe auf Spur -1 von z -2 bis +4 (bei z 0: Höhe 2)
    let hits = run(10, (i) => {
      if (i === 0) queue.push('left');
    });
    expect(hits[0]).toBe('stumble');

    obstacles.length = 0;
    resetChaser();
    p = createPlayer(rig);
    obstacles.push(train(-1, -CFG.RAMP_LEN + 0.3, true)); // Rampenfuß gerade unter Bali (Höhe < STEP_MAX)
    hits = run(25, (i) => {
      if (i === 0) queue.push('left');
    });
    expect(hits).toEqual([]);
    expect(p.y).toBeGreaterThan(0.4);
  });

  it('Sprung startet vom Dach, Fast-Fall landet auf dem Dach in der Rolle', () => {
    obstacles.push(train(0, -9, true));
    run(30); // oben
    expect(p.y).toBeCloseTo(CFG.ROOF_H, 5);
    queue.push('up');
    run(8);
    expect(p.y).toBeGreaterThan(CFG.ROOF_H + 0.5);
    queue.push('down');
    const hits = run(20);
    expect(hits).toEqual([]);
    expect(p.y).toBeCloseTo(CFG.ROOF_H, 5);
    expect(p.state).toBe('roll');
  });
});

// Späte Hindernisse (ab LATE_DIST): Sperrgitter W, Störfeld F
describe('Späte Muster: Sperrgitter und Störfeld', () => {
  it('es gibt späte Muster mit beiden neuen Hindernissen, alle lösbar', () => {
    const late = PATTERNS.filter((p) => p.level === 3);
    expect(late.length).toBeGreaterThanOrEqual(5);
    expect(late.some((p) => p.need.pylon > 0)).toBe(true);
    expect(late.some((p) => p.need.field > 0)).toBe(true);
    for (const p of late) for (const v of SPEEDS) expect(validatePattern(p, v), `${p.name} @ ${v}`).toBeNull();
  });

  it('Sperrgitter zählt wie eine Wand: volle Reihe ist unlösbar', () => {
    for (const v of SPEEDS) expect(validatePattern(pat('x', [[0, 'WWW']]), v)).toMatch(/Regel 1/);
    for (const v of SPEEDS) expect(validatePattern(pat('x', [[0, 'W.W'], [1, '.W.']]), v)).toBeNull();
    // zwei Spuren Versatz ohne Platz dafür
    for (const v of SPEEDS) expect(validatePattern(pat('x', [[0, 'WW.'], [1, '.WW']]), v)).toMatch(/Regel 2/);
  });

  it('Störfeld: Lande-Falle rechnet die Feldlänge mit', () => {
    const v = CFG.MAX_SPEED;
    expect(validatePattern(pat('x', [[0, 'F..'], [1.5, 'B..']]), v)).toBeNull(); // 24,75 m - 1,8 m >= 22,5 m
    expect(validatePattern(pat('x', [[0, 'F..'], [1.4, 'F..']]), v)).toMatch(/Regel 4/);
  });

  it('Störfeld ist bei jedem Tempo mit einem Sprung zu schaffen, ohne Sprung ein Crash', () => {
    const F = CFG.FIELD.hit;
    for (const v of SPEEDS) {
      for (const jump of [true, false]) {
        obstacles.length = 0;
        queue.length = 0;
        resetChaser();
        const p = createPlayer(rig);
        obstacles.push({
          type: 'field', lane: 0, z: -20, vz: 0, oncoming: false,
          box: new THREE.Box3(new THREE.Vector3(-F.w / 2, 0, -20 - F.d / 2), new THREE.Vector3(F.w / 2, F.h, -20 + F.d / 2)),
          s: 0, travel: 0, halfD: F.d / 2, phase: 0, ramp: false, flags: 0,
        });
        let hit = 'none';
        let jumped = false;
        const dt = 1 / 60;
        for (let i = 0; i < 240 && hit === 'none'; i++) {
          move(v * dt);
          // Absprung kurz vor der Vorderkante
          if (jump && !jumped && obstacles[0].box.max.z > -1.2) {
            queue.push('up');
            jumped = true;
          }
          updatePlayer(p, dt);
          hit = checkCollision(p, false, false);
        }
        expect(hit, `v=${v} jump=${jump}`).toBe(jump ? 'none' : 'crash');
      }
    }
  });
});

// Task 9: Missions-Ereignisse beim Passieren (collision.trackPasses)
describe('Passieren: dodge / barrierJump / gateRoll', () => {
  const dt = 1 / 60;
  const v = 15;
  let p: Player;

  function block(type: 'barrier' | 'gate', lane: number, front: number): Obstacle {
    const x = lane * CFG.LANE_W;
    const d = type === 'barrier' ? CFG.BARRIER.hit.d : CFG.GATE.d;
    const y0 = type === 'barrier' ? 0 : CFG.GATE.hitMinY;
    const y1 = type === 'barrier' ? CFG.BARRIER.hit.h : CFG.GATE.top;
    return {
      type, lane, z: front - d / 2, vz: 0, oncoming: false,
      box: new THREE.Box3(new THREE.Vector3(x - 0.85, y0, front - d), new THREE.Vector3(x + 0.85, y1, front)),
      s: 0, travel: 0, halfD: d / 2, phase: 0, ramp: false, flags: 0,
    };
  }
  /** Läuft, bis alles hinter Bali liegt; `act` gibt bei Front-Abstand die Aktion vor. */
  function runPast(act?: (front: number) => Action | null, speed = 0): string[] {
    const hits: string[] = [];
    let done = false;
    for (let i = 0; i < 240; i++) {
      move(v * dt);
      const front = obstacles.length ? obstacles[0].box.max.z : 0;
      const a = act ? act(front) : null;
      if (a && !done) {
        queue.push(a);
        done = true;
      }
      updatePlayer(p, dt);
      const h = checkCollision(p, false, false);
      if (h !== 'none') hits.push(h);
      trackPasses(p, speed);
    }
    return hits;
  }

  beforeEach(() => {
    obstacles.length = 0;
    queue.length = 0;
    resetChaser();
    passes.dodge = passes.barrierJump = passes.gateRoll = passes.near = 0;
    p = createPlayer(rig);
  });

  it('Sprung über Barriere in der eigenen Spur: dodge + barrierJump', () => {
    obstacles.push(block('barrier', 0, -12));
    expect(runPast((f) => (f > -3.5 ? 'up' : null))).toEqual([]);
    expect(passes).toEqual({ dodge: 1, barrierJump: 1, gateRoll: 0, near: 0 });
  });

  it('Rolle unter Tor: dodge + gateRoll', () => {
    obstacles.push(block('gate', 0, -12));
    expect(runPast((f) => (f > -3 ? 'down' : null))).toEqual([]);
    expect(passes).toEqual({ dodge: 1, barrierJump: 0, gateRoll: 1, near: 0 });
  });

  it('Hindernis auf anderer Spur zählt nicht, getroffenes auch nicht', () => {
    obstacles.push(block('barrier', 1, -12));
    runPast();
    expect(passes.dodge).toBe(0);
    obstacles.length = 0;
    obstacles.push(block('barrier', 0, -12));
    const hits = runPast();
    expect(hits[0]).toBe('crash');
    expect(passes).toEqual({ dodge: 0, barrierJump: 0, gateRoll: 0, near: 0 });
  });

  it('Knapp vorbei: später Spurwechsel zählt, früher nicht', () => {
    obstacles.push(block('barrier', 0, -12));
    expect(runPast((f) => (f > -3.5 ? 'left' : null), v)).toEqual([]);
    expect(passes.near).toBe(1);
    obstacles.length = 0;
    passes.near = 0;
    p = createPlayer(rig);
    obstacles.push(block('barrier', 0, -12));
    expect(runPast((f) => (f > -9 ? 'left' : null), v)).toEqual([]);
    expect(passes.near).toBe(0);
  });
});
