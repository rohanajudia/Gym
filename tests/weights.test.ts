import { describe, expect, test } from 'vitest';
import { LIBRARY } from '../src/data/exercises';
import { LB, show, stepOf, stepTo, target, toKg } from '../src/logic/log';
import { cleanState } from '../src/logic/saved';
import type { AppState, Unit } from '../src/types';

const a = { exp: '3', gap: 'y', lifts: ['sq', 'bp', 'rd', 'ro'], push: '2', pull: '2', inj: [], flag: [], miss: [], time: '75', sleep: '2' };
const after = (unit: Unit, x: string, w: number, reps: number[]): AppState => cleanState({ p: { a, unit }, s: { '2026-12-01-0': { id: '2026-12-01-0', d: '2026-12-01', day: 0, wk: 2, ready: 'ok', sets: { [x]: reps.map((r) => ({ w, r, done: true })) }, rir: {}, u: 1 } } });
const next = (unit: Unit, x: string, w: number, reps = [12, 12, 12]) => {
  const s = after(unit, x, w, reps), t = target(s, 2, { x: LIBRARY[x], n: 3, lo: 8, hi: 12, r: 90, rir: 2, q: 0, options: [] } as unknown as Parameters<typeof target>[2]);
  return `${show(t.w, unit)} ${unit}`;
};

describe('kg and pounds', () => {
  test('a number typed in either unit comes back as it was typed', () => {
    for (const unit of ['kg', 'lb'] as const) for (let n = 0; n <= 700; n += 0.25) {
      const typed = String(n), back = show(toKg(typed, unit), unit);
      expect(Math.abs(Number(back) - n), `${typed} ${unit}`).toBeLessThan(0.051);
      if (Number.isInteger(n * 2)) expect(back, `${typed} ${unit}`).toBe(typed);
    }
    expect(show(toKg('41.25', 'kg'), 'kg')).toBe('41.25');
  });
  test('everything logged is converted', () => {
    expect(show(100, 'lb')).toBe('220.5');
    expect(show(toKg('225', 'lb'), 'kg')).toBe('102.1');
    expect(show(null, 'lb')).toBe('');
    expect(LB).toBeCloseTo(1 / 0.45359237, 6);
  });
  test('minus and plus go to the next full step', () => {
    expect([stepTo(132.3, 5, 1), stepTo(132.3, 5, -1), stepTo(135, 5, 1), stepTo(135, 5, -1)]).toEqual([135, 130, 140, 130]);
    expect([stepTo(41.25, 2.5, 1), stepTo(41.25, 2.5, -1), stepTo(1, 2.5, -1), stepTo(0, 2.5, -1)]).toEqual([42.5, 40, 0, 0]);
    // What a conversion leaves behind doesn't cost a step.
    expect(stepTo(Number(show(toKg('150', 'lb'), 'lb')), 5, 1)).toBe(155);
  });
  test('a barbell moves in steps that plates can make', () => {
    expect([stepOf(LIBRARY.bench, 'kg'), stepOf(LIBRARY.bench, 'lb'), stepOf(LIBRARY.ezcurl, 'kg'), stepOf(LIBRARY.ezcurl, 'lb')]).toEqual([2.5, 5, 2.5, 5]);
    expect([stepOf(LIBRARY.latdb, 'kg'), stepOf(LIBRARY.latdb, 'lb')]).toEqual([1, 2.5]);
    for (const x of Object.values(LIBRARY).filter((x) => x.gear === 'bar' && !x.bodyweight)) for (const unit of ['kg', 'lb'] as const) {
      const from = unit === 'lb' ? 95 : 40, up = Number(next(unit, x.id, toKg(String(from), unit)!).split(' ')[0]);
      expect(up, `${x.id} ${unit}`).toBeGreaterThan(from);
      expect(up % (unit === 'lb' ? 5 : 2.5), `${x.id} ${unit}`).toBe(0);
    }
  });
  test('the next weight is a round number in the unit it is shown in', () => {
    expect([next('kg', 'bench', 65), next('lb', 'bench', 65), next('kg', 'ezcurl', 30), next('lb', 'ezcurl', toKg('65', 'lb')!)]).toEqual(['67.5 kg', '150 lb', '32.5 kg', '70 lb']);
    expect([next('kg', 'latdb', 8), next('lb', 'latdb', toKg('15', 'lb')!)]).toEqual(['9 kg', '17.5 lb']);
  });
});
