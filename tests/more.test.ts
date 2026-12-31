import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { LIBRARY } from '../src/data/exercises';
import { PART_IDS, splitFor, TEMPLATES } from '../src/data/workouts';
import { MOVES } from '../src/demo/poses';
import { drawMove } from '../src/demo/draw';
import { change, smooth, weights } from '../src/logic/body';
import { minutes, musclesOf, planFor, weeklySets, workoutOn } from '../src/logic/plan';
import { calendar, dueReminder, googleLink } from '../src/logic/reminders';
import { backupText, cleanState, mergeBackup, readBackup } from '../src/logic/saved';
import type { Goal } from '../src/types';

const a = { exp: '3', gap: 'y', lifts: ['sq', 'bp', 'rd', 'ro'], push: '2', pull: '2', inj: [], flag: [], miss: [], time: '75', sleep: '2' };
const state = (p: object = {}, rest: object = {}) => cleanState({ p: { a, start: '2026-12-07', ...p }, ...rest });
const weeks = Array.from({ length: 128 }, (_, n) => [0, 1, 2, 3, 4, 5, 6].filter((d) => n & (1 << d))).filter((d) => d.length > 1 && d.length < 7);

describe('body-part schedule', () => {
  test('covers every large muscle on any 3 to 6 days, and never repeats a main lift muscle the next day', () => {
    for (const days of weeks.filter((d) => d.length > 2)) {
      const { p } = state({ days, style: 'parts' }), plan = days.map((d) => planFor(p, d, 4)), worked = new Set(plan.flat().flatMap((e) => musclesOf(e.x)));
      for (const m of ['Chest', 'Back', 'Quads', 'Hamstrings', 'Glutes', 'Side delts', 'Rear delts', 'Biceps', 'Triceps']) expect(worked, `${m} on ${days}`).toContain(m);
      for (const d of days) if (days.includes((d + 1) % 7)) {
        const heavy = (day: number) => planFor(p, day, 4).filter((e) => e.x.compound && e.x.muscle !== 'Abs').map((e) => musclesOf(e.x)[0]);
        expect(heavy(d).filter((m) => heavy((d + 1) % 7).includes(m)), `days ${days}, day ${d}`).toEqual([]);
      }
    }
  });
  test('two days fall back to the suggested split', () => expect(splitFor([0, 3], 'parts')).toEqual(splitFor([0, 3])));
  test('fits the session length, has real exercises and gives each part enough sets', () => {
    for (const id of PART_IDS) for (const slot of TEMPLATES[id].slots) for (const x of slot.options) expect(LIBRARY[x], x).toBeTruthy();
    for (const days of [[0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]])
      for (const time of ['30', '45', '60', '75', '90']) for (const goal of ['both', 'muscle', 'strength', 'fit'] as Goal[]) {
        const { p } = state({ days, style: 'parts', goal, a: { ...a, time } });
        for (const d of days) { const items = planFor(p, d, 4); expect(items.length).toBeGreaterThanOrEqual(3); expect(minutes(p, items), `${days} ${d} ${time} ${goal}`).toBeLessThanOrEqual(Number(time) + 8); }
      }
    const sets = weeklySets(state({ days: [0, 1, 2, 3, 4], style: 'parts' }).p, 4);
    for (const m of ['Chest', 'Back', 'Quads', 'Shoulders']) expect(sets[m], m).toBeGreaterThanOrEqual(9);
  });
  test('any part can go on any day, whatever the style', () => expect(workoutOn(state({ days: [0, 2], put: { 2: 'partArms' } }).p, 2)?.name).toBe('Arm day'));
  test('older data keeps the suggested split', () => expect(state().p).toMatchObject({ style: 'auto', remind: { on: false, time: '18:00' } }));
});

describe('body tracking', () => {
  const b = { '2026-12-01': { d: '2026-12-01', w: 82, m: { waist: 90 }, u: 1 }, '2026-12-15': { d: '2026-12-15', w: 81, m: {}, u: 1 }, '2026-12-29': { d: '2026-12-29', w: 80, m: { waist: 88 }, u: 1 } };
  test('shows the change over four weeks, and nothing before a week has passed', () => {
    expect(change(weights(state({}, { b })))).toEqual({ by: -2, days: 28 });
    expect(change([{ d: '2026-12-01', v: 80 }, { d: '2026-12-04', v: 78 }])).toBeNull();
    expect(smooth([{ d: '2026-12-01', v: 80 }, { d: '2026-12-03', v: 82 }]).map((p) => p.v)).toEqual([80, 81]);
  });
  test('rejects nonsense and survives a backup', () => {
    const s = state({}, { b: { ...b, x: { d: '2026-02-31', w: 80 }, y: { d: '2026-12-30', w: 9999, m: { waist: 'x', nose: 4, hips: 95 } }, z: 4 } });
    expect(Object.keys(s.b)).toHaveLength(4);
    expect(s.b['2026-12-30']).toMatchObject({ w: null, m: { hips: 95 } });
    expect(readBackup(backupText(s))!.b).toEqual(s.b);
    const newer = state({}, { b: { '2026-12-01': { d: '2026-12-01', w: 70, m: {}, u: 9 }, '2026-12-02': { d: '2026-12-02', w: 71, m: {}, u: 1 } } });
    expect(mergeBackup(s, newer).b).toMatchObject({ '2026-12-01': { w: 70 }, '2026-12-02': { w: 71 }, '2026-12-29': { w: 80 } });
  });
});

describe('reminders', () => {
  const s = state({ days: [0, 2, 4], remind: { on: true, time: '07:30' } }), at = (h: number, m: number, d = 28) => new Date(2026, 11, d, h, m);
  test('come half an hour before, then stop two hours after the start, with a logged set or on rest days', () => {
    expect(dueReminder(s, at(6, 59))).toBeNull();
    expect(dueReminder(s, at(7, 0))?.title).toMatch(/^Full A at 7:30/);
    expect(dueReminder(s, at(7, 30))?.title).toBe('Time to train: Full A');
    expect(dueReminder(s, at(9, 31))).toBeNull();
    expect(dueReminder({ ...s, p: { ...s.p, a: { ...s.p.a, flag: ['chest'] } } }, at(7, 30))).toBeNull();
    expect(dueReminder(s, at(8, 0, 29))).toBeNull();
    expect(dueReminder({ ...s, s: { x: { id: '2026-12-28-0', d: '2026-12-28', day: 0, wk: 1, ready: 'ok', rir: {}, u: 1, sets: { bench: [{ w: 60, r: 8, done: true }] } } } }, at(8, 0))).toBeNull();
    expect(dueReminder({ ...s, p: { ...s.p, remind: { ...s.p.remind, on: false } } }, at(8, 0))).toBeNull();
  });
  test('calendar has one weekly alert per training day, from the next one due', () => {
    const text = calendar(s, 'https://example.com/gym/', at(12, 0)), lines = text.split('\r\n');
    expect(lines.filter((l) => l.startsWith('RRULE'))).toEqual(['RRULE:FREQ=WEEKLY;BYDAY=MO', 'RRULE:FREQ=WEEKLY;BYDAY=WE', 'RRULE:FREQ=WEEKLY;BYDAY=FR']);
    expect(lines.filter((l) => l.startsWith('DTSTART'))).toEqual(['DTSTART:20270104T073000', 'DTSTART:20261230T073000', 'DTSTART:20270101T073000']);
    expect(lines.filter((l) => l === 'TRIGGER:-PT30M')).toHaveLength(3);
    expect(lines).toContain('SUMMARY:Gym: Full A');
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
  test('Google Calendar gets one weekly event covering every training day', () => {
    const q = new URL(googleLink(s, 'https://example.com/gym/', at(12, 0))).searchParams;
    expect(q.get('recur')).toBe('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
    expect(q.get('dates')).toMatch(/^20261230T073000\/20261230T0[89]\d{4}$/);
    expect(q.get('details')).toMatch(/^Monday: Full A.*\nWednesday: .*\nFriday: .*\n\nhttps:\/\/example\.com\/gym\/$/);
  });
});

test('the landing page names the right number of exercises', () => {
  const page = readFileSync('about/index.html', 'utf8'), all = String(Object.keys(LIBRARY).length);
  expect([/All (\d+) exercises/.exec(page)?.[1], /class="fig">(\d+)<\/div><p>Exercises/.exec(page)?.[1]]).toEqual([all, all]);
});

test('every exercise has a demonstration that stays on the stage', () => {
  expect(Object.keys(MOVES).sort()).toEqual(Object.keys(LIBRARY).sort());
  for (const id of Object.keys(MOVES)) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const svg = drawMove(id, t);
    expect(svg, id).not.toMatch(/NaN|undefined|Infinity/);
    for (const [, points] of svg.matchAll(/class="near[^"]*" stroke-width="[\d.]+" points="([^"]+)"/g)) for (const p of points.split(' ')) {
      const [x, y] = p.split(',').map(Number);
      expect(x > 0 && x < 240 && y > -14 && y < 192, `${id} at ${t}: ${p}`).toBe(true);
    }
  }
});
