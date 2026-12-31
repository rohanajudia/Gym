// All app data and screen state. Screens read it with useApp() and useUi(), and change it with the functions below.
// Saving goes through `storage`, so an online account can be added later by writing a second one.
import { useSyncExternalStore } from 'react';
import { iso, today } from './logic/dates';
import { weights } from './logic/body';
import { countSets, freeSession, newSession, sessionOn } from './logic/log';
import { isSetUp } from './logic/plan';
import { blankState, cleanItems, cleanState } from './logic/saved';
import { isRegion, type Region } from './data/regions';
import type { AppState, BodyEntry, CustomItem, Key, Profile, Session } from './types';

const KEY = 'sixday-coach-1'; // unchanged since version 1, so saved workouts carry over
const UI_KEY = `${KEY}-ui`;

function store<T>(value: T) {
  const listeners = new Set<() => void>();
  const get = () => value;
  return {
    get,
    set(next: T) { value = next; listeners.forEach((l) => l()); },
    use: () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, get),
  };
}
const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

const storage = {
  load: (): AppState => { const raw = read(KEY); return raw ? cleanState(raw) : blankState(); },
  save: (s: AppState) => write(KEY, s),
};

/* ---------- saved data ---------- */

let warned = false;
const app = store<AppState>(storage.load());
export const useApp = app.use;
export const getApp = app.get;
export function replaceApp(next: AppState) {
  app.set(next);
  if (storage.save(next)) warned = false;
  else if (!warned) { warned = true; toast('Not saved. This phone’s storage is full or blocked.'); }
}
export function editProfile(change: (p: Profile) => void) {
  const now = app.get(), p = structuredClone(now.p);
  change(p);
  p.u = Math.max(Date.now(), now.p.u + 1);
  replaceApp({ ...now, p });
}
function putSession(t: Session) {
  const now = app.get();
  t.u = Math.max(Date.now(), t.u + 1);
  replaceApp({ ...now, s: { ...now.s, [t.id]: t } });
}
/** Changes a session. One for a day of the plan is started if needed. */
export function editSession(key: Key, change: (t: Session) => void) {
  const now = app.get(), found = sessionOn(now, key) ?? (typeof key === 'number' ? newSession(now, key) : null);
  if (!found) return;
  const t = structuredClone(found);
  change(t);
  putSession(t);
}
/** Starts a workout outside the plan and returns its id. Earlier ones that were never used are dropped. */
export function addSession(name: string, items: CustomItem[], from?: string): string {
  const now = app.get(), t = freeSession(now, name, structuredClone(items), from);
  replaceApp({ ...now, s: Object.fromEntries(Object.entries(now.s).filter(([, z]) => !z.items || z.del || countSets(z))) });
  putSession(t);
  return t.id;
}
export function dropSession(id: string) {
  const now = app.get(), s = { ...now.s };
  delete s[id];
  replaceApp({ ...now, s });
}
export function deleteSession(t: Session) {
  putSession({ ...t, sets: {}, rir: {}, del: true });
  toast('Workout deleted', { label: 'Undo', run: () => putSession({ ...t, u: app.get().s[t.id].u }) });
}
export function saveBody(d: string, change: Pick<BodyEntry, 'w' | 'm'>) {
  const now = app.get(), b = { ...now.b, [d]: { ...change, d, u: Math.max(Date.now(), (now.b[d]?.u ?? 0) + 1) } }, latest = weights({ ...now, b }).pop();
  replaceApp({ ...now, b, p: latest && latest.d === d ? { ...now.p, bw: latest.v, u: Math.max(Date.now(), now.p.u + 1) } : now.p });
}
export function deleteBody(e: BodyEntry) {
  const put = (next: BodyEntry) => { const now = app.get(); replaceApp({ ...now, b: { ...now.b, [e.d]: { ...next, u: Math.max(Date.now(), now.b[e.d].u + 1) } } }); };
  put({ ...e, w: null, m: {}, del: true });
  toast('Entry deleted', { label: 'Undo', run: () => put(e) });
}
// Another tab changed the data.
addEventListener('storage', (e) => { if (e.key === KEY) app.set(storage.load()); });

/* ---------- screen state ---------- */

const VIEWS = ['assess', 'train', 'week', 'custom', 'review', 'progress', 'body', 'guide', 'library', 'workout', 'edit'] as const;
export type View = (typeof VIEWS)[number];

export interface Rest { end: number; len: number; best?: boolean }
export interface Draft { w: number | null; r: number | null }
/** The workout being done. i is -1 for the warm-up, then each exercise, then the cool-down and the summary. */
export interface Work {
  key: Key;
  i: number;
  edit: number | null;
  rest: Rest | null;
  d: Record<string, Draft>;
  t: { w?: number[]; c?: number[] };
  /** When the clock started. Every pause moves it forward, so the time since then is time trained. */
  from: number;
  /** When it was paused, or null. */
  held: number | null;
  /** When something was last done. */
  seen: number;
  /** Exercises left out this time. */
  skip: string[];
}
/** The workout being put together. `id` is set while a saved one is being changed. Once started, it stays until the first set, and `began` is the session it became. */
export interface Make { id: string | null; name: string; on: Region[]; items: CustomItem[]; began?: string }
export const blankMake: Make = { id: null, name: '', on: [], items: [] };
export interface Ui {
  view: View;
  /** The chosen day, 0 is Monday. */
  sel: number;
  work: Work | null;
  /** The setup question on screen, or null. */
  step: number | null;
  editing: boolean;
  welcomed: boolean;
  /** The workout open in the editor. `day` is where a new workout goes. */
  edit: { id: string; day: number; back: View } | null;
  make: Make;
}
export interface ToastState { text: string; action?: { label: string; run: () => void } }

function firstUi(): Ui {
  const base: Ui = { view: 'train', sel: today(), work: null, step: null, editing: false, welcomed: false, edit: null, make: blankMake };
  const saved = read(UI_KEY) as { d?: string; W?: Partial<Work> & { day?: number }; M?: Partial<Make> } | null, w = saved?.W, m = saved?.M, s = app.get(), now = Date.now();
  // A workout that was put together but not started waits until it is, or until it is cleared.
  if (m && Array.isArray(m.on)) base.make = { id: m.id && s.p.custom[m.id] ? m.id : null, name: String(m.name ?? ''), on: m.on.filter(isRegion), items: cleanItems(m.items, s.p.own), ...(typeof m.began === 'string' && { began: m.began }) };
  // Before workouts outside the plan existed, this was called "day".
  const key = w?.key ?? w?.day, ok = typeof key === 'string' ? !!sessionOn(s, key) : Number.isInteger(key) && Number(key) >= 0 && Number(key) < 7;
  // The place in a workout is kept for the day. One that is still going at midnight goes on.
  if (w && key != null && ok && (saved?.d === iso(new Date()) || (now - (w.seen ?? 0) < 4 * 36e5 && sessionOn(s, key))) && Number.isInteger(w.i) && w.d && w.t) {
    base.work = { key, i: w.i!, edit: w.edit ?? null, rest: w.rest ?? null, d: w.d, t: w.t, from: w.from ?? now, held: w.held ?? null, seen: w.seen ?? now, skip: w.skip ?? [] };
    if (location.hash === '#workout' && typeof key === 'number') base.sel = key;
  }
  return base;
}
const ui = store<Ui>(firstUi());
export const useUi = ui.use;
export const getUi = ui.get;
export function setUi(change: Partial<Ui>) {
  ui.set({ ...ui.get(), ...change });
  if ('work' in change || 'make' in change) write(UI_KEY, { d: iso(new Date()), W: ui.get().work, M: ui.get().make });
}
export const setWork = (change: Partial<Work>) => { const { work } = ui.get(); if (work) setUi({ work: { ...work, seen: Date.now(), ...change } }); };
/** Changes the workout being put together. After a change it is no longer the one that was started. */
export const setMake = (change: Partial<Make>) => setUi({ make: { ...ui.get().make, began: undefined, ...change } });

const toastStore = store<ToastState | null>(null);
export const useToast = toastStore.use;
let toastTimer = 0;
export function toast(text: string, action?: ToastState['action']) {
  toastStore.set({ text, action });
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastStore.set(null), 6000);
}
export const hideToast = () => toastStore.set(null);

/* ---------- moving between screens ---------- */

export function route() {
  const { p } = app.get(), was = ui.get(), asked = location.hash.slice(1) as View;
  let view: View = VIEWS.includes(asked) ? asked : isSetUp(p) ? 'train' : 'assess';
  if (view === 'edit' && !was.edit) view = 'week';
  if (view === 'review' && !was.make.items.length) view = 'custom';
  const next: Partial<Ui> = { view };
  if (view === 'assess') { if (!isSetUp(p) && was.step == null) next.step = 0; } else Object.assign(next, { step: null, editing: false });
  if (view !== 'edit') next.edit = null;
  setUi(next);
  if (was.view !== view) scrollTo(0, 0);
}
export function go(view: View) {
  if (location.hash === `#${view}`) { route(); scrollTo(0, 0); } else location.hash = view;
}
/** Moves keyboard focus once the screen has updated. */
export const focusOn = (selector: string) => void setTimeout(() => document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
