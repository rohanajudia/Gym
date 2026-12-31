import { afterEach, describe, expect, test, vi } from 'vitest';
import { DETAILS } from '../src/data/details';
import { LIBRARY } from '../src/data/exercises';
import { REGION_IDS, REGIONS } from '../src/data/regions';
import { inWords, listed, similar, targets } from '../src/logic/custom';
import { fromIso, iso } from '../src/logic/dates';
import { doneCount, freeSession, history, live, nextSet, planned, planOn, progressOf, sessionName, sessionOn, streak, target, workoutFor } from '../src/logic/log';
import { hasGear, irritates } from '../src/logic/plan';
import { backupText, blankState, cleanState, LIMITS, mergeBackup, MUSCLES, readBackup } from '../src/logic/saved';
import type { AppState, CustomItem, Session } from '../src/types';

const a = { exp: '3', gap: 'y', lifts: ['sq', 'bp', 'rd', 'ro'], push: '2', pull: '2', inj: [], flag: [], miss: [], time: '75', sleep: '2' };
const state = (p: object = {}, s: object = {}): AppState => cleanState({ p: { a, ...p }, s });
const item = (x: string, more: Partial<CustomItem> = {}): CustomItem => ({ x, n: 3, lo: 8, hi: 12, r: 90, ...more });
const set = (w: number, r = 8) => ({ w, r, done: true });
const ago = (days: number) => { const d = new Date(); d.setDate(d.getDate() - days); return iso(d); };
const done = (d: string, sets: Session['sets'], more: Partial<Session> = {}): Session => ({ id: `${d}-x1`, d, day: (fromIso(d).getDay() + 6) % 7, wk: 1, ready: 'ok', sets, rir: {}, u: 5, name: 'Arms', items: Object.keys(sets).map((x) => item(x)), ...more });

describe('a workout outside the plan', () => {
  test('has its own exercises and never counts as a day of the plan', () => {
    const s = state(), t = freeSession(s, 'Chest and arms', [item('bench'), item('ezcurl', { n: 2 })], 'own-a');
    t.sets.bench = [set(60), set(60)];
    s.s[t.id] = t;
    expect(planOn(s, t.id).map((e) => [e.x.id, e.n])).toEqual([['bench', 3], ['ezcurl', 2]]);
    expect(progressOf(s, t.id, planOn(s, t.id))).toEqual({ done: 2, total: 5 });
    expect(nextSet(s, t.id, planOn(s, t.id)[0])).toBe(2);
    expect(workoutFor(s, t.id)?.name).toBe('Chest and arms');
    for (let day = 0; day < 7; day++) expect(sessionOn(s, day)).toBeUndefined();
  });
  test('shares its log with the plan', () => {
    const s = state(), d = ago(3);
    s.s[`${d}-x1`] = done(d, { bench: [set(60, 8), set(60, 8), set(60, 8), set(60, 8)] });
    const e = planOn(s, 0).find((z) => z.x.id === 'bench')!;
    expect(target(s, 0, e)).toMatchObject({ w: 62.5, r: 6 });
    expect(history(s, 'bench')).toHaveLength(1);
  });
  test('extra sets of one exercise do not hide missing sets of another', () => {
    const s = state(), t = done(ago(0), { bench: [set(60), set(60), set(60)], ezcurl: [] });
    t.items = [item('bench', { n: 1 }), item('ezcurl')];
    s.s[t.id] = t;
    expect(doneCount(s, t.id, planOn(s, t.id)[0])).toBe(3);
    expect(progressOf(s, t.id, planOn(s, t.id))).toEqual({ done: 1, total: 4 });
  });
  test('counts for the streak once a day', () => {
    const s = state({ days: [0, 2, 4] }), monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 7);
    const on = (n: number, id: string) => { const d = new Date(monday); d.setDate(d.getDate() + n); s.s[`${iso(d)}-${id}`] = done(iso(d), { bench: [set(60)] }, { id: `${iso(d)}-${id}` }); };
    on(0, 'x1'); on(0, 'x2'); on(0, 'x3');
    expect(streak(s)).toBe(0);
    on(2, 'x1'); on(4, 'x1');
    expect(streak(s)).toBe(1);
  });
});

describe('planned weights', () => {
  test('apply until the exercise has been trained since', () => {
    const past = [done(ago(2), { bench: [set(60)] }, { u: 100 })];
    expect(planned({ w: 70, at: 200 }, past)).toBe(70);
    expect(planned({ w: 70, at: 50 }, past)).toBeNull();
    expect(planned({}, past)).toBeNull();
    const s = state(), t = freeSession(s, 'Chest', [item('bench', { w: 70, at: 200 })]);
    s.s[past[0].id] = past[0];
    s.s[t.id] = t;
    expect(target(s, t.id, planOn(s, t.id)[0])).toMatchObject({ w: 70, r: 8 });
  });
});

describe('saved data', () => {
  test('survives saving, a backup and a merge', () => {
    const s = state({ custom: { 'own-a': { name: 'Arms', items: [item('ezcurl', { w: 30, at: 7 }), item('pushdown')], muscles: ['biceps', 'triceps', 'nose', 'biceps'] } } }), d = ago(4);
    expect(s.p.custom['own-a']).toEqual({ id: 'own-a', name: 'Arms', items: [item('ezcurl', { w: 30, at: 7 }), item('pushdown')], muscles: ['biceps', 'triceps'] });
    s.s[`${d}-x1`] = done(d, { ezcurl: [set(30)] }, { from: 'own-a', sec: 1800 });
    expect(cleanState(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(readBackup(backupText(s))).toEqual(s);
    expect(live(mergeBackup(blankState(), s)).map((t) => t.id)).toEqual([`${d}-x1`]);
  });
  test('drops free workouts from earlier days that were never used', () => {
    const used = done(ago(1), { bench: [set(60)] }), empty = done(ago(1), {}, { id: `${ago(1)}-x2`, items: [item('bench')] }), now = done(ago(0), {}, { id: `${ago(0)}-x3`, items: [item('bench')] });
    const s = state({}, { [used.id]: used, [empty.id]: empty, [now.id]: now });
    expect(Object.keys(s.s).sort()).toEqual([used.id, now.id].sort());
  });
  test('ignores what it does not know', () => {
    const odd = { ...done(ago(1), { bench: [set(60)], nope: [set(1)] }), items: [item('bench'), item('nope'), item('bench'), 5], from: '../x', tint: 'pink', name: `  ${'x'.repeat(200)}` };
    const t = Object.values(state({}, { odd, b: { ...odd, id: `${ago(1)}-x<b>` } }).s);
    expect(t).toHaveLength(1);
    expect(t[0].items).toEqual([item('bench')]);
    expect(Object.keys(t[0].sets)).toEqual(['bench']);
    expect([t[0].from, t[0].tint, sessionName(t[0]).length]).toEqual([undefined, undefined, 80]);
  });
  test('a workout that grew on the way is kept whole, a saved one has a limit', () => {
    const many = Object.keys(LIBRARY).slice(0, 15).map((x) => item(x)), t = done(ago(1), { bench: [set(60)] }, { items: many });
    expect(state({}, { [t.id]: t }).s[t.id].items).toHaveLength(15);
    expect(state({ custom: { 'own-a': { name: 'Long', items: many } } }).p.custom['own-a'].items).toHaveLength(LIMITS.items);
  });
});

describe('other exercises', () => {
  test('train the same muscle, are at the gym and spare sore joints', () => {
    const { p } = state({ a: { ...a, miss: ['cab'], inj: ['s'] } });
    for (const x of Object.values(LIBRARY)) for (const o of similar(p, x, ['bench', 'ezcurl'])) {
      expect(DETAILS[o.id].main[0], `${o.id} for ${x.id}`).toBe(DETAILS[x.id].main[0]);
      expect(hasGear(p, o) && !irritates(p, o).length && o.id !== x.id && !['bench', 'ezcurl'].includes(o.id)).toBe(true);
    }
    const lonely = Object.values(LIBRARY).filter((x) => !similar(state().p, x, []).length);
    expect(lonely.map((x) => x.id)).toEqual([]);
  });
  test('every muscle of the older lists has a place on the body', () => expect(MUSCLES.filter((m) => !REGION_IDS.some((r) => REGIONS[r].muscle === m))).toEqual([]));
});

describe('words', () => {
  test('lists read like sentences', () => {
    expect([inWords([]), inWords(['a']), inWords(['a', 'b']), inWords(['a', 'b', 'c'])]).toEqual(['', 'a', 'a and b', 'a, b and c']);
    expect(listed(['Barbell', 'Bench press rack', 'Smith machine', 'EZ bar'])).toBe('Barbell, bench press rack, Smith machine and EZ bar');
  });
  test('the target is what was chosen, and what else the workout is about', () => {
    const { p } = state();
    expect(targets(p, ['bench', 'legpress'], ['chest', 'biceps'])).toEqual(['chest', 'quads']);
    expect(targets(p, ['bench'], [])).toEqual(['chest']);
  });
});

describe('after a reload', () => {
  const KEY = 'sixday-coach-1', now = Date.now();
  /** Loads the app's store with this in the phone's storage. */
  async function load(data: AppState, ui: object) {
    const kept: Record<string, string> = { [KEY]: JSON.stringify(data), [`${KEY}-ui`]: JSON.stringify(ui) };
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } });
    vi.stubGlobal('location', { hash: '#workout' });
    vi.stubGlobal('addEventListener', () => {});
    return (await import('../src/store')).getUi();
  }
  afterEach(() => vi.unstubAllGlobals());
  const place = (more: object = {}) => ({ i: 1, edit: null, rest: null, d: {}, t: {}, from: now - 6e5, held: null, seen: now - 6e4, skip: [], ...more });

  test('an unsaved workout is still there, also the next day', async () => {
    const ui = await load(state(), { d: ago(1), W: null, M: { id: 'own-gone', name: 'Arms', on: ['biceps', 'nose'], items: [item('ezcurl'), item('nope')] } });
    expect(ui.make).toEqual({ id: null, name: 'Arms', on: ['biceps'], items: [item('ezcurl')] });
    expect(ui.work).toBeNull();
  });
  test('a workout goes on where it was, and one begun before midnight too', async () => {
    const s = state(), late = done(ago(1), { bench: [set(60)] }), today = done(ago(0), {}, { id: `${ago(0)}-x2`, items: [item('bench')] });
    s.s = { [late.id]: late, [today.id]: today };
    expect((await load(s, { d: ago(0), W: place({ key: today.id }) })).work).toMatchObject({ key: today.id, i: 1 });
    expect((await load(s, { d: ago(1), W: place({ key: late.id }) })).work).toMatchObject({ key: late.id, i: 1 });
    expect((await load(s, { d: ago(1), W: place({ key: late.id, seen: now - 9 * 36e5 }) })).work).toBeNull();
    expect((await load(s, { d: ago(0), W: place({ key: 'gone' }) })).work).toBeNull();
  });
  test('the place saved by the version before this one still counts', async () => {
    const ui = await load(state(), { d: ago(0), W: { day: 2, i: 3, edit: null, rest: null, d: {}, t: { w: [0] }, from: now } });
    expect(ui.work).toMatchObject({ key: 2, i: 3, held: null, skip: [], t: { w: [0] } });
    expect(ui.sel).toBe(2);
    expect(ui.make).toEqual({ id: null, name: '', on: [], items: [] });
  });
});
