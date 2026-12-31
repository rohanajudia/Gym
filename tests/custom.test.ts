import { describe, expect, test } from 'vitest';
import { DETAILS } from '../src/data/details';
import { LIBRARY } from '../src/data/exercises';
import { GROUPS, PRESETS, REGION_IDS, REGIONS, type Region } from '../src/data/regions';
import { ALIKE, equipment, exercisesFor, infoOf, nameFor, suggest, surprise, tired, trained } from '../src/logic/custom';
import { iso } from '../src/logic/dates';
import { doseFor, exercise, itemsOf, minutes } from '../src/logic/plan';
import { blankProfile, blankState, LIMITS } from '../src/logic/saved';
import type { AppState, Profile } from '../src/types';

const strong = (change: Partial<Profile['a']> = {}): Profile => ({ ...blankProfile(), a: { exp: '3', gap: 'y', lifts: ['sq', 'rd', 'bp', 'ro'], push: '2', pull: '2', time: '60', sleep: '1', ...change } });
/** Always the same "random" numbers for a seed. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('muscles and exercises', () => {
  test('every muscle is in one group and has at least three exercises of its own', () => {
    expect(GROUPS.flatMap((g) => g[1]).sort()).toEqual([...REGION_IDS].sort());
    for (const r of REGION_IDS) expect(exercisesFor(strong(), r).length, r).toBeGreaterThanOrEqual(3);
    for (const [, list] of PRESETS) for (const r of list) expect(REGIONS[r]).toBeDefined();
  });
  test('every exercise has details and exactly one job', () => {
    expect(Object.keys(DETAILS).sort()).toEqual(Object.keys(LIBRARY).sort());
    expect(ALIKE.flat().sort()).toEqual(Object.keys(LIBRARY).sort());
  });
  test('only exercises that train the muscle directly are recommended', () => {
    for (const r of REGION_IDS) for (const x of exercisesFor(strong(), r)) expect(infoOf(x).main, `${x.id} for ${r}`).toContain(r);
    expect(exercisesFor(strong(), 'triceps').map((x) => x.id)).not.toContain('bench');
    expect(exercisesFor(strong(), 'biceps').map((x) => x.id)).not.toContain('cabrow');
  });
  test('beginners see advanced lifts last, and lifts that hurt come last for everyone', () => {
    const lower = exercisesFor(blankProfile(), 'lower').map((x) => x.id);
    expect(lower.slice(-2).sort()).toEqual(['deadlift', 'goodmorning']);
    const sore = exercisesFor(strong({ inj: ['s'] }), 'chest'), first = sore.findIndex((x) => x.joints.includes('s'));
    expect(first).toBeGreaterThan(0);
    expect(sore.slice(first).every((x) => x.joints.includes('s'))).toBe(true);
  });
  test('an exercise someone added counts for its muscle', () => {
    const p = strong();
    p.own['own-a1'] = { ...LIBRARY.dbcurl, id: 'own-a1', name: 'Spider curl', muscle: 'Biceps' };
    expect(exercisesFor(p, 'biceps').map((x) => x.id)).toContain('own-a1');
    expect(exercisesFor(p, 'triceps').map((x) => x.id)).not.toContain('own-a1');
  });
});

describe('sets, reps and rest', () => {
  test('match the plan where it has the exercise', () => {
    expect(doseFor(strong(), LIBRARY.bench)).toEqual({ n: 4, lo: 6, hi: 8, r: 150 });
    expect(doseFor(strong(), LIBRARY.latdb)).toEqual({ n: 3, lo: 12, hi: 15, r: 60 });
  });
  test('are sensible for every exercise and goal', () => {
    for (const goal of ['both', 'muscle', 'strength', 'fit'] as const) for (const x of Object.values(LIBRARY)) for (const first of [true, false]) {
      const d = doseFor({ ...strong(), goal }, x, first);
      expect(d.n, x.id).toBeGreaterThanOrEqual(2);
      expect(d.n).toBeLessThanOrEqual(4);
      expect(d.lo).toBeLessThanOrEqual(d.hi);
      expect(d.r).toBeGreaterThanOrEqual(45);
      if (!x.hold) expect(d.hi).toBeLessThanOrEqual(20);
    }
  });
});

describe('putting a workout together', () => {
  const sets: Region[][] = [...REGION_IDS.map((r) => [r]), ...PRESETS.map((x) => x[1]), ['chest', 'quads', 'biceps'], ['shins', 'forearms'], [...REGION_IDS]];
  test('every chosen muscle is trained, nothing repeats and it fits the time', () => {
    for (const time of ['30', '45', '60', '75', '90']) for (const on of sets) for (const random of [undefined, dice(7), dice(99)]) {
      const p = strong({ time }), items = suggest(p, on, random), ids = items.map((i) => i.x), hit = trained(p, ids).main;
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeLessThanOrEqual(LIMITS.items);
      if (on.length <= 12) for (const r of on) expect(hit, `${on} in ${time} min: ${ids}`).toContain(r);
      for (const id of ids) expect(infoOf(LIBRARY[id]).main.some((r) => on.includes(r)), `${id} for ${on}`).toBe(true);
      if (on.length <= 5) expect(minutes(p, itemsOf(p, items)), `${on} in ${time} min`).toBeLessThanOrEqual(Number(time) + 14);
    }
  });
  test('missing equipment and sore joints are respected', () => {
    const p = strong({ miss: ['bar', 'cab'], inj: ['k'] });
    for (const on of sets) for (const i of suggest(p, on, dice(5))) {
      const x = exercise(p, i.x)!;
      expect(['bar', 'cab']).not.toContain(x.gear);
      expect(x.joints).not.toContain('k');
    }
  });
  test('a muscle can be left without an exercise, and only then is the list empty', () => {
    // Every exercise for the upper chest that needs no barbell bothers a sore shoulder. The screen says so.
    expect(suggest(strong({ miss: ['bar'], inj: ['s'] }), ['chestU'])).toEqual([]);
    expect(suggest(strong({ miss: ['bar'], inj: ['s'] }), ['chestU', 'biceps']).length).toBeGreaterThan(0);
    for (const r of REGION_IDS) expect(suggest(strong(), [r]).length, r).toBeGreaterThan(0);
  });
  test('random workouts differ, and big lifts come first', () => {
    const p = strong(), seen = new Set(Array.from({ length: 12 }, (_, i) => suggest(p, ['chest', 'triceps'], dice(i + 1)).map((z) => z.x).join()));
    expect(seen.size).toBeGreaterThan(4);
    expect(LIBRARY[suggest(p, ['chest', 'abs', 'calves'])[0].x].muscle).toBe('Chest');
  });
  test('names and equipment', () => {
    expect(nameFor(['biceps', 'triceps', 'forearms'])).toBe('Arms');
    expect(nameFor(['chest', 'triceps'])).toBe('Chest, triceps');
    expect(nameFor([...REGION_IDS]).length).toBeLessThanOrEqual(LIMITS.name);
    for (const r of REGION_IDS) for (const q of REGION_IDS) expect(nameFor(r === q ? [r] : [r, q]).length).toBeLessThanOrEqual(LIMITS.name);
    expect(equipment(strong(), ['bench', 'cgbench', 'pushup'])).toEqual(['Barbell', 'Bench press rack']);
  });
  test('a surprise leaves out muscles trained yesterday', () => {
    const s: AppState = { ...blankState(), p: strong() }, d = new Date();
    d.setDate(d.getDate() - 1);
    const done = { w: 50, r: 8, done: true };
    s.s.a = { id: 'a', d: iso(d), day: 0, wk: 1, ready: 'ok', sets: { bench: [done, done, done], squat: [done, done, done] }, rir: {}, u: 1 };
    expect(tired(s)).toEqual(['chest', 'glutes', 'quads']);
    for (let i = 1; i < 40; i++) {
      const on = surprise(s, dice(i));
      expect(on.length).toBeGreaterThanOrEqual(2);
      expect(on.length).toBeLessThanOrEqual(4);
      for (const r of tired(s)) expect(on).not.toContain(r);
      expect(suggest(s.p, on, dice(i)).length).toBeGreaterThanOrEqual(2);
    }
  });
});
