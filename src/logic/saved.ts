// Saved data comes from a phone's storage or a file someone picked, so nothing in it is trusted:
// only known shapes are kept. This is also where data from version 1 is brought up to date.
import { LIBRARY } from '../data/exercises';
import { QUESTIONS } from '../data/questions';
import { CLASSIC, TEMPLATES } from '../data/workouts';
import { isRegion } from '../data/regions';
import type { AppState, BodyEntry, CustomItem, CustomWorkout, Exercise, Gear, Goal, Muscle, Profile, Session, Tint } from '../types';
import { fromIso, iso, monday } from './dates';
import { SITE_IDS } from './body';
import { countSets, toNumber } from './log';

export const MUSCLES: Muscle[] = ['Chest', 'Serratus', 'Front delts', 'Side delts', 'Rear delts', 'Rotator cuff', 'Back', 'Traps', 'Lower back', 'Biceps', 'Triceps', 'Forearms', 'Abs', 'Core', 'Glutes', 'Outer hips', 'Inner thighs', 'Hip flexors', 'Quads', 'Hamstrings', 'Calves', 'Shins'];
export const KINDS: [gear: Gear, kind: string, label: string][] = [['db', 'Free weight', 'Dumbbell'], ['bar', 'Free weight', 'Barbell'], ['cab', 'Cable machine', 'Cable'], ['mac', 'Machine', 'Machine'], ['bw', 'Bodyweight', 'Bodyweight']];
export const LIMITS = { name: 24, exercise: 40, items: 12, sets: 8, reps: 60, seconds: 300, rest: 300, kg: 1000 };

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {});
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const between = (v: unknown, lo: number, hi: number, or: number) => {
  const n = toNumber(v);
  return n == null ? or : Math.min(hi, Math.max(lo, Math.round(n)));
};
const OWN = /^own-[a-z0-9]{1,24}$/, DATE = /^\d{4}-\d\d-\d\d$/, SESSION = /^(\d{4}-\d\d-\d\d)-(?:([0-6])|x[a-z0-9]{1,12})$/;

export const ownExercise = (id: string, name: string, muscle: Muscle, gear: Gear, compound: boolean, hold: boolean): Exercise => {
  const kind = (KINDS.find((k) => k[0] === gear) ?? KINDS[0])[1];
  return { id, name, muscle, compound, kind, gear, joints: [], cue: '', avoid: '', hold, bodyweight: kind === 'Bodyweight' };
};

export const blankProfile = (): Profile => ({
  a: {}, goal: 'both', style: 'auto', remind: { on: false, time: '18:00', rest: false }, days: [0, 1, 3, 4], put: {}, unit: 'kg', bw: null, start: iso(monday(new Date())), swap: {}, custom: {}, own: {}, u: 0,
});
export const blankState = (): AppState => ({ p: blankProfile(), b: {}, s: {} });

export const cleanDays = (v: unknown): number[] | null => {
  if (!Array.isArray(v)) return null;
  const days = [...new Set(v)].filter((d): d is number => Number.isInteger(d) && d >= 0 && d < 7).sort((a, b) => a - b);
  return days.length >= 2 && days.length <= 6 ? days : null;
};

/** The exercises of a workout someone built. Deleted ones only stay in workouts that were already done, which can also grow a little on the way. */
export function cleanItems(raw: unknown, own: Profile['own'], done = false): CustomItem[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((i) => {
    const e = obj(i), x = String(e.x), known = Object.hasOwn(LIBRARY, x) ? LIBRARY[x] : Object.hasOwn(own, x) ? own[x] : undefined;
    if (!known || (known.gone && !done) || seen.has(x)) return [];
    seen.add(x);
    const max = known.hold ? LIMITS.seconds : LIMITS.reps, lo = between(e.lo, 1, max, 8), w = toNumber(e.w);
    return [{ x, n: between(e.n, 1, LIMITS.sets, 3), lo, hi: between(e.hi, lo, max, Math.max(lo, 12)), r: between(e.r, 0, LIMITS.rest, 90), ...(w != null && w <= LIMITS.kg && { w, at: toNumber(e.at) ?? 0 }) }];
  }).slice(0, done ? LIMITS.items * 2 : LIMITS.items);
}

function cleanProfile(raw: unknown): Profile {
  const p = blankProfile();
  if (!raw || typeof raw !== 'object') return p;
  const o = obj(raw), a = obj(o.a);
  for (const q of QUESTIONS) {
    if (q.k === 'goal' || q.k === 'days') continue;
    const v = a[q.k], ok = (x: unknown) => q.o.some((z) => z[0] === x);
    if (q.multi) { if (Array.isArray(v)) Object.assign(p.a, { [q.k]: v.filter(ok) }); }
    else if (ok(v)) Object.assign(p.a, { [q.k]: v });
  }
  p.a.cleared = !!a.cleared;
  if (['both', 'muscle', 'strength', 'fit'].includes(o.goal as string)) p.goal = o.goal as Goal;
  if (o.style === 'parts') p.style = 'parts';
  const remind = obj(o.remind);
  p.remind = { on: !!remind.on, rest: !!remind.rest, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(remind.time)) ? String(remind.time) : '18:00' };
  // Version 1 had no choice of days: it was always Monday to Saturday.
  p.days = cleanDays(o.days) ?? [0, 1, 2, 3, 4, 5];
  p.unit = o.unit === 'lb' ? 'lb' : 'kg';
  p.bw = toNumber(o.bw);
  if (typeof o.start === 'string' && DATE.test(o.start)) p.start = o.start;
  for (const [id, v] of Object.entries(obj(o.own))) {
    const x = obj(v), name = text(x.name, LIMITS.exercise);
    if (!OWN.test(id) || !name || !MUSCLES.includes(x.muscle as Muscle)) continue;
    p.own[id] = ownExercise(id, name, x.muscle as Muscle, x.gear as Gear, !!x.compound, !!x.hold);
    if (x.gone) p.own[id].gone = true;
  }
  for (const [id, v] of Object.entries(obj(o.custom))) {
    const w = obj(v);
    if (!TEMPLATES[id] && !OWN.test(id)) continue;
    const items = cleanItems(w.items, p.own), muscles = Array.isArray(w.muscles) ? [...new Set(w.muscles)].filter(isRegion) : [];
    if (items.length) p.custom[id] = { id, name: text(w.name, LIMITS.name) || TEMPLATES[id]?.name || 'My workout', items, ...(muscles.length && { muscles }) } satisfies CustomWorkout;
  }
  for (const [day, id] of Object.entries(obj(o.put))) if (/^[0-6]$/.test(day) && typeof id === 'string' && (TEMPLATES[id] || p.custom[id])) p.put[day] = id;
  for (const [key, x] of Object.entries(obj(o.swap))) {
    if (typeof x !== 'string' || !LIBRARY[x]) continue;
    const old = /^([0-5])-(\d)$/.exec(key); // version 1 used the day number
    const now = old ? `${CLASSIC[Number(old[1])]}-${old[2]}` : key;
    if (TEMPLATES[now.split('-')[0]] && /^[a-zA-Z]+-\d$/.test(now)) p.swap[now] = x;
  }
  p.u = toNumber(o.u) ?? 0;
  return p;
}

function cleanSession(raw: unknown, p: Profile): Session | null {
  const o = obj(raw), id = String(o.id), [, d, planned] = SESSION.exec(id) ?? [];
  if (!d) return null;
  const known = (k: string) => Object.hasOwn(LIBRARY, k) || Object.hasOwn(p.own, k);
  const t: Session = { id, d, day: planned ? Number(planned) : (fromIso(d).getDay() + 6) % 7, wk: between(o.wk, 1, 8, 1), ready: o.ready === 'sore' || o.ready === 'pain' ? o.ready : 'ok', sets: {}, rir: {}, u: toNumber(o.u) ?? 0 };
  if (o.del) t.del = true;
  if (text(o.name, 80)) t.name = text(o.name, 80);
  if (['push', 'pull', 'legs', 'full'].includes(o.tint as string)) t.tint = o.tint as Tint;
  for (const [k, rows] of Object.entries(obj(o.sets)))
    if (known(k) && Array.isArray(rows)) t.sets[k] = rows.slice(0, LIMITS.sets).map((r) => ({ w: toNumber(obj(r).w), r: toNumber(obj(r).r), done: !!obj(r).done }));
  for (const [k, v] of Object.entries(obj(o.rir))) { const n = toNumber(v); if (known(k) && n != null) t.rir[k] = n; }
  if (toNumber(o.sec)) t.sec = between(o.sec, 0, 86400, 0);
  if (planned) return t;
  t.items = cleanItems(o.items, p.own, true);
  t.name ??= 'My workout';
  if (OWN.test(String(o.from))) t.from = String(o.from);
  // One that was opened on another day and never used is of no use to anyone.
  return t.del || countSets(t) || (t.items.length && d === iso(new Date())) ? t : null;
}

const real = (d: string) => DATE.test(d) && iso(new Date(`${d}T12:00`)) === d;
function cleanBody(raw: unknown): BodyEntry | null {
  const o = obj(raw), d = String(o.d), m = obj(o.m);
  if (!real(d)) return null;
  const size = (v: unknown, lo: number, hi: number) => { const n = toNumber(v); return n != null && n >= lo && n <= hi ? n : null; };
  const e: BodyEntry = { d, w: size(o.w, 20, 400), m: {}, u: toNumber(o.u) ?? 0 };
  for (const k of SITE_IDS) { const v = size(m[k], 5, 300); if (v != null) e.m[k] = v; }
  if (o.del) e.del = true;
  return e;
}

export function cleanState(raw: unknown): AppState {
  const o = obj(raw), state: AppState = { p: cleanProfile(o.p), b: {}, s: {} };
  for (const v of Object.values(obj(o.b))) { const e = cleanBody(v); if (e) state.b[e.d] = e; }
  for (const v of Object.values(obj(o.s))) { const t = cleanSession(v, state.p); if (t) state.s[t.id] = t; }
  return state;
}

/* ---------- backup file ---------- */

export const backupText = (s: AppState) => JSON.stringify({ app: 'gym-coach', version: 2, saved: new Date().toISOString(), data: s });

/** Reads a backup file. Returns null if it is not one. */
export function readBackup(file: string): AppState | null {
  try {
    const o = obj(JSON.parse(file));
    return o.app === 'gym-coach' && o.data && typeof o.data === 'object' ? cleanState(o.data) : null;
  } catch { return null; }
}
/** Adds the workouts in a backup to this phone. Settings here stay; the newer copy of a workout wins. */
export function mergeBackup(now: AppState, file: AppState): AppState {
  const s = { ...now.s }, b = { ...now.b };
  for (const e of Object.values(file.b)) if (!b[e.d] || e.u > b[e.d].u) b[e.d] = e;
  for (const t of Object.values(file.s)) if (!s[t.id] || t.u > s[t.id].u) s[t.id] = t;
  return { p: { ...now.p, own: { ...file.p.own, ...now.p.own }, custom: { ...file.p.custom, ...now.p.custom } }, b, s };
}
