import { beforeEach, describe, expect, it } from 'vitest';
import { MISSION_IDS, MemoryStorage, SAVE_KEY, initSave, type SaveSystem } from './save';
import {
  MISSION_REWARD, activeMissions, missionEvent, missionPool, missionTarget,
  missionsEndRun, setMissionIds, dailyMissions, dailySet, ensureDailyMission, DAILY_REWARDS_M,
} from './missions';

let st: MemoryStorage;
let s: SaveSystem;
const stored = () => JSON.parse(st.getItem(SAVE_KEY) as string);

beforeEach(() => {
  st = new MemoryStorage();
  s = initSave(st);
});

/** Erledigt alle Missionen des aktuellen Sets. */
function finishSet(): void {
  for (const m of activeMissions()) {
    const ev = missionPool().find((d) => d.id === m.id)!.event;
    missionEvent(ev, m.target);
  }
}

describe('Pool und Sets', () => {
  it('Pool-Reihenfolge passt zu save.ts', () => {
    expect(missionPool().map((d) => d.id)).toEqual([...MISSION_IDS]);
  });

  it('Set n nimmt 3n..3n+2 modulo Pool-Größe (13): Sets mischen sich', () => {
    expect(setMissionIds(0)).toEqual(['collect', 'dodge', 'powerups']);
    expect(setMissionIds(2)).toEqual(['rolls', 'smash', 'score']);
    expect(setMissionIds(3)).toEqual(['near', 'coinsRun', 'runs']);
    expect(setMissionIds(4)).toEqual(['zones', 'collect', 'dodge']);
    expect(setMissionIds(13)).toEqual(['collect', 'dodge', 'powerups']);
  });

  it('Ziel-Skalierung alle 3 Sets +25 %', () => {
    expect(missionTarget('collect', 0)).toBe(120);
    expect(missionTarget('collect', 2)).toBe(120);
    expect(missionTarget('collect', 3)).toBe(150);
    expect(missionTarget('collect', 6)).toBe(180);
    expect(missionTarget('powerups', 3)).toBe(3); // round(2.5)
    expect(missionTarget('danger', 3)).toBe(1); // round(1.25)
    expect(missionTarget('score', 9)).toBe(2625);
  });
});

describe('Fortschritt', () => {
  it('Mission fertig -> +50 Blitze, gespeichert', () => {
    expect(missionEvent('coin', 119)).toEqual([]);
    expect(activeMissions()[0]).toMatchObject({ id: 'collect', progress: 119, target: 120, done: false });
    const done = missionEvent('coin');
    expect(done).toEqual([{ id: 'collect', text: 'Sammle 120 Blitze', target: 120, reward: MISSION_REWARD }]);
    expect(s.data.blitz).toBe(50);
    expect(stored().blitz).toBe(50);
    expect(stored().missions.slots[0].done).toBe(true);
    // erledigt bleibt erledigt, keine zweite Belohnung
    expect(missionEvent('coin', 500)).toEqual([]);
    expect(s.data.blitz).toBe(50);
  });

  it('fremde Ereignisse ändern nichts', () => {
    missionEvent('smash', 3);
    expect(activeMissions().every((m) => m.progress === 0)).toBe(true);
  });

  it('Set komplett -> Multiplikator +1, nächstes Set', () => {
    finishSet();
    expect(s.data.blitz).toBe(150);
    expect(s.data.missions.multiplier).toBe(2);
    expect(s.data.missions.setIndex).toBe(1);
    expect(activeMissions().map((m) => [m.id, m.progress, m.done])).toEqual([
      ['danger', 0, false], ['jumps', 0, false], ['distance', 0, false],
    ]);
    expect(stored().missions.setIndex).toBe(1);
  });

  it('Multiplikator-Deckel 10, Sets laufen weiter', () => {
    for (let i = 0; i < 12; i++) finishSet();
    expect(s.data.missions.multiplier).toBe(10);
    expect(s.data.missions.setIndex).toBe(12);
    expect(s.data.blitz).toBe(12 * 3 * MISSION_REWARD);
    expect(activeMissions()[0].id).toBe('coinsRun');
    expect(activeMissions()[0].target).toBe(missionTarget('coinsRun', 12)); // 60 × 2 = 120
    expect(activeMissions()[0].target).toBe(120);
  });

  it('run-Missionen: Höchstwert, fallen am Run-Ende auf 0; total bleibt', () => {
    s.data.missions.setIndex = 1;
    s.data.missions.slots = [
      { id: 'danger', progress: 0, done: false },
      { id: 'jumps', progress: 0, done: false },
      { id: 'distance', progress: 0, done: false },
    ];
    missionEvent('distance', 300);
    missionEvent('distance', 200); // max, nicht addieren
    missionEvent('barrierJump', 4);
    expect(activeMissions()[2].progress).toBe(300);
    missionsEndRun();
    expect(activeMissions()[2].progress).toBe(0);
    expect(activeMissions()[1].progress).toBe(4);
    expect(stored().missions.slots[2].progress).toBe(0);
    expect(stored().missions.slots[1].progress).toBe(4);
  });

  it('erledigte run-Mission bleibt beim Run-Ende erledigt', () => {
    s.data.missions.setIndex = 2;
    s.data.missions.slots = [
      { id: 'rolls', progress: 0, done: false },
      { id: 'smash', progress: 0, done: false },
      { id: 'score', progress: 0, done: false },
    ];
    expect(missionEvent('score', 1600)).toHaveLength(1);
    missionsEndRun();
    expect(activeMissions()[2]).toMatchObject({ progress: 1500, done: true });
  });
});

describe('Tagesaufgaben', () => {
  it('3 Stück je Tag (leicht, mittel, schwer), ohne doppelte Art, jeden Tag neu', () => {
    expect(dailyMissions()).toEqual([]);
    expect(ensureDailyMission(40)).toBe(true);
    expect(ensureDailyMission(40)).toBe(false);
    const a = dailyMissions();
    expect(a).toHaveLength(3);
    expect(a.map((m) => m.reward)).toEqual([...DAILY_REWARDS_M]);
    for (let day = 0; day < 60; day++) expect(new Set(dailySet(day).map((d) => d.id)).size).toBe(3);
    expect(ensureDailyMission(41)).toBe(true);
    expect(dailyMissions().map((m) => m.id)).not.toEqual(a.map((m) => m.id));
    expect(dailyMissions().every((m) => m.progress === 0 && !m.done)).toBe(true);
  });

  it('zahlt die Belohnung der Stufe genau einmal', () => {
    ensureDailyMission(40); // leicht: runs 2
    expect(dailyMissions()[0]).toMatchObject({ id: 'runs', target: 2 });
    const before = s.data.blitz;
    missionEvent('run', 1);
    const done = missionEvent('run', 1).filter((d) => d.daily);
    expect(done).toEqual([{ daily: true, id: 'runs', text: 'Spiele 2 Runs', target: 2, reward: DAILY_REWARDS_M[0] }]);
    expect(s.data.blitz).toBe(before + DAILY_REWARDS_M[0]);
    expect(missionEvent('run', 1).filter((d) => d.daily)).toEqual([]);
  });

  it('Run-Art fällt am Run-Ende zurück', () => {
    ensureDailyMission(1); // mittel: distance 600
    expect(dailyMissions()[1].id).toBe('distance');
    missionEvent('distance', 300);
    expect(dailyMissions()[1].progress).toBe(300);
    missionsEndRun();
    expect(dailyMissions()[1].progress).toBe(0);
  });
});
