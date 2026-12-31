import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { CountUp } from '../components/CountUp';
import { HowTo, Still } from '../components/Demo';
import { newId, PickExercise } from '../components/ItemList';
import { Both } from '../components/Muscles';
import { Alternatives, Big, Choice, NeedsDoctor, NumberBox, Sheet, UnitSwitch, WeightBox } from '../components/bits';
import { DAY_NAMES } from '../data/workouts';
import { clock, today } from '../logic/dates';
import { countSets, doneCount, doneSets, history, LB, nextSet, oneRep, planOn, progressOf, scoreOf, sessionOn, setsText, show, stepOf, stepTo, target, toKg, volume, workoutFor } from '../logic/log';
import { coolList, coolTime, doseFor, isBlocked, nextDay, range, repsLeft, unitOf, warmList, warmTime, weekNo, workoutOn, type Workout as Plan } from '../logic/plan';
import { LIMITS } from '../logic/saved';
import type { AppState, CustomItem, Exercise, Item, Key, Session, Unit } from '../types';
import { burst } from '../components/confetti';
import { chime, useNow } from '../components/timer';
import { addSession, blankMake, dropSession, editProfile, editSession, focusOn, getApp, getUi, go, hideToast, setUi, setWork, toast, useApp, useUi, type Draft, type Work } from '../store';

/* ---------- moving through the workout ---------- */

/** Time trained so far, in seconds. Pauses don't count. */
const secondsOf = (work: Work, now = Date.now()) => Math.max(0, Math.round(((work.held ?? now) - work.from) / 1000));
/** Hours with the app put away are not time trained either. */
const AWAY = 20 * 60e3;
const back = (work: Work) => { const gap = Date.now() - work.seen; return { from: work.held == null && gap > AWAY ? work.from + gap : work.from }; };

/** Opens a workout where it was left, or at the warm-up. */
export function begin(key: Key) {
  const s = getApp(), items = planOn(s, key), { work } = getUi();
  if (work?.key === key && work.i <= items.length) { setWork(back(work)); return; }
  const started = items.some((e) => doneCount(s, key, e)), at = items.findIndex((e) => nextSet(s, key, e) >= 0), now = Date.now();
  // A free workout that is finished opens at its summary, with the clock stopped.
  const over = typeof key === 'string' && at < 0;
  setUi({ work: { key, i: over ? items.length + 1 : started ? Math.max(0, at) : -1, edit: null, rest: null, d: {}, t: {}, from: now - (sessionOn(s, key)?.sec ?? 0) * 1000, held: over ? now : null, seen: now, skip: [] } });
}
/** Starts a workout outside the plan and returns its key. It keeps its own copy of the exercises, so a saved one it came from stays as it is. */
export function beginFree(name: string, items: CustomItem[], from?: string): string {
  hideToast();
  const key = addSession(name, items, from);
  begin(key);
  setUi({ view: 'workout' });
  scrollTo(0, 0);
  go('workout');
  return key;
}
function leave() {
  const { work } = getUi(), s = getApp();
  if (work && work.i > planOn(s, work.key).length) {
    setUi({ work: null, view: 'train' });
    const t = sessionOn(s, work.key);
    if (t?.items && !countSets(t)) dropSession(t.id);
  }
  go('train');
}
function jump(i: number) {
  const s = getApp(), { work } = getUi();
  if (!work) return;
  const items = planOn(s, work.key), any = items.some((e) => doneCount(s, work.key, e)), now = Date.now(), over = i > items.length;
  if (over && any) {
    if (work.i <= items.length) burst(60);
    editSession(work.key, (t) => { t.sec = secondsOf(work); });
  }
  // The clock stops at the summary, and goes on if they return for another set.
  setWork({ i, edit: null, rest: null, ...(over ? { held: work.held ?? now } : work.held != null && { held: null, from: work.from + now - work.held }) });
  scrollTo(0, 0);
  focusOn('#xh');
}
const end = () => { const { work } = getUi(); if (work) jump(planOn(getApp(), work.key).length + 1); };
function pause() {
  const { work } = getUi();
  if (work?.held == null) { setWork({ held: Date.now() }); scrollTo(0, 0); focusOn('#xh'); }
}
function resume() {
  const { work } = getUi();
  if (work?.held == null) return;
  const gap = Date.now() - work.held;
  setWork({ held: null, from: work.from + gap, rest: work.rest && { ...work.rest, end: work.rest.end + gap } });
}
function skip(x: Exercise) {
  const { work } = getUi();
  if (!work) return;
  const { i } = work;
  jump(i + 1);
  setWork({ skip: [...new Set([...work.skip, x.id])] });
  toast(`${x.name} skipped`, { label: 'Undo', run: () => {
    const now = getUi().work;
    if (now?.key !== work.key) return;
    setWork({ skip: now.skip.filter((z) => z !== x.id) });
    jump(i);
  } });
}

const addToEnd = (s: AppState, key: Key, x: Exercise) => editSession(key, (t) => { t.items!.push({ x: x.id, ...doseFor(s.p, x) }); });

/** What the weight and rep boxes show: what was typed, what was logged, or the suggestion. */
function draftOf(s: AppState, work: Work, e: Item, set: number): Draft {
  const typed = work.d[e.x.id + set];
  if (typed) return typed;
  const rows = sessionOn(s, work.key)?.sets[e.x.id] ?? [], row = rows[set], before = rows.slice(0, set).filter((z) => z?.done).pop(), goal = target(s, work.key, e);
  if (row?.done) return { w: row.w, r: row.r };
  return { w: row?.w ?? (before ? before.w : goal.w), r: row?.r ?? (before ? before.r : goal.r) };
}
/** The exercise and set on screen right now, read fresh so held-down buttons never use old values. */
function current() {
  const s = getApp(), { work } = getUi(), e = work && planOn(s, work.key)[work.i];
  if (!work || !e) return null;
  const set = work.edit ?? nextSet(s, work.key, e);
  return set < 0 ? null : { s, work, e, set, draft: draftOf(s, work, e, set), unit: s.p.unit };
}
function type(change: Partial<Draft>) {
  const c = current();
  if (c) setWork({ d: { ...c.work.d, [c.e.x.id + c.set]: { ...c.draft, ...change } } });
}
function stepBy(field: 'w' | 'r', by: 1 | -1) {
  const c = current();
  if (!c) return;
  const { e, draft, unit } = c;
  if (field === 'r') return type({ r: Math.max(0, (draft.r ?? 0) + by * (e.x.hold ? 5 : 1)) });
  const step = stepOf(e.x, unit), next = draft.w == null ? (e.x.gear === 'bar' ? (unit === 'lb' ? 45 : 20) : step) : stepTo(Number(show(draft.w, unit)), step, by);
  type({ w: toKg(String(next), unit) });
}

/** Saves the set. Returns what is missing, if anything. */
function log(): { text: string; field: 'w' | 'r' } | null {
  const c = current();
  if (!c) return null;
  const { s, work, e, set, draft } = c, { x } = e;
  if (draft.w == null && !x.bodyweight) return { text: 'Enter the weight you lifted. Use 0 for none.', field: 'w' };
  if (!draft.r) return { text: `Enter your ${unitOf(e)}.`, field: 'r' };
  const now = sessionOn(s, work.key), old = history(s, x.id).filter((t) => t !== now).flatMap((t) => doneSets(t, x.id));
  const score = scoreOf(x, { w: draft.w, r: draft.r });
  const best = old.length > 0 && score > Math.max(...old.map((r) => scoreOf(x, r)), ...doneSets(now, x.id).map((r) => scoreOf(x, r)));
  const clocked = back(work), sec = secondsOf({ ...work, ...clocked });
  editSession(work.key, (t) => {
    t.sec = sec;
    const rows = (t.sets[x.id] ??= []);
    while (rows.length <= set) rows.push({ w: null, r: null, done: false });
    rows[set] = { w: draft.w, r: draft.r, done: true };
  });
  // From here on it is a workout, not a plan for one.
  if (getUi().make.began === work.key) setUi({ make: blankMake });
  // Later sets start from what was just lifted.
  const d = Object.fromEntries(Object.entries(work.d).filter(([k]) => !(k.startsWith(x.id) && Number(k.slice(x.id.length)) >= set)));
  if (work.edit != null) { setWork({ d, edit: null }); return null; }
  chime.unlock();
  setWork({ ...clocked, d, skip: work.skip.filter((z) => z !== x.id), rest: { end: Date.now() + e.r * 1000, len: Math.max(1, e.r), best } });
  try { navigator.vibrate?.(best ? [60, 60, 60, 60, 200] : 40); } catch { /* not supported */ }
  if (best) burst(24);
  if (innerWidth < 761) scrollTo(0, 0);
  focusOn('main .day.big');
  return null;
}

/* ---------- pieces ---------- */

// Plates for one side of the bar: size, colour, height, thickness
const KG: [number, string, number, number][] = [[25, 'var(--red)', 88, 19], [20, '#5b5c65', 88, 16], [15, '#6c6d76', 78, 14], [10, '#80818a', 66, 12], [5, '#9b9ca3', 50, 10], [2.5, '#b5b6bb', 40, 8], [1.25, '#cfd0d3', 32, 7]];
const POUNDS: typeof KG = [[45, 'var(--red)', 88, 18], [35, '#5b5c65', 78, 15], [25, '#74757e', 70, 13], [10, '#94959c', 52, 11], [5, '#b1b2b7', 42, 9], [2.5, '#cfd0d3', 32, 7]];
const ON_BAR = ['bench', 'squat', 'rdl', 'thrust', 'incbar', 'cgbench', 'ohp', 'barrow', 'deadlift', 'goodmorning', 'frontsq', 'barshrug'];

function LoadedBar({ kg, unit }: { kg: number | null; unit: Unit }) {
  const bar = unit === 'lb' ? 45 : 20, weight = Number(show(kg, unit));
  if (!weight) return null;
  if (weight < bar) return <p className="soft center">Lighter than an empty {bar} {unit} bar.</p>;
  let left = (weight - bar) / 2;
  const plates: typeof KG = [];
  for (const plate of unit === 'lb' ? POUNDS : KG) while (left >= plate[0] - 0.001) { plates.push(plate); left -= plate[0]; }
  return (
    <>
      <div className="plates" aria-hidden="true">{plates.map((p, i) => <i key={`${i}-${p[0]}`} style={{ '--p': p[1], '--h': `${p[2]}px`, '--w': `${p[3]}px` }} />)}</div>
      <p className="soft center">{plates.length ? `Each side: ${plates.map((p) => p[0]).join(' + ')} ${unit}` : 'Empty bar'}{left > 0.01 ? ', nearest match' : ''}. Bar {bar} {unit}.</p>
    </>
  );
}

/** A minus and a plus button around a big number. Holding a button repeats it. */
function Stepper({ field, label, children, beside, onStep }: { field: 'w' | 'r'; label: string; children: React.ReactNode; beside?: React.ReactNode; onStep: (by: 1 | -1) => void }) {
  const timer = useRef(0), held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const button = (by: 1 | -1) => (
    <button data-st={`${field},${by}`} aria-label={`${by < 0 ? 'Less' : 'More'} ${label}`} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={() => { held.current = false; stop(); const repeat = () => { held.current = true; onStep(by); timer.current = window.setTimeout(repeat, 110); }; timer.current = window.setTimeout(repeat, 420); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onClick={() => { if (held.current) held.current = false; else onStep(by); }}>{by < 0 ? '−' : '+'}</button>
  );
  return <div className="step"><div className="named"><label htmlFor={`in-${field}`}>{label}</label>{beside}</div>{button(-1)}{children}{button(1)}</div>;
}

function RestClock({ work }: { work: Work }) {
  const now = useNow(!!work.rest), rest = work.rest;
  if (!rest) return null;
  const left = Math.max(0, Math.ceil((rest.end - now) / 1000));
  const add = (by: number) => { const end = Math.max(Date.now(), rest.end) + by * 1000; setWork({ rest: { ...rest, end, len: Math.max(rest.len, (end - Date.now()) / 1000) } }); };
  return (
    <div className="clock">
      {rest.best && <div className="best">New best!</div>}
      <div className={`ring${left > 0 && left <= 5 ? ' hot' : ''}`} id="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" /><circle id="tb" cx="60" cy="60" r="54" style={{ strokeDashoffset: 339.3 * (1 - Math.min(1, left / rest.len)) }} /></svg>
        <p className="soft flush">{left ? 'Rest' : 'Rest over'}</p>
        <div className="num" id="tl" role="timer">{left ? clock(left) : 'Go'}</div>
      </div>
      <div className="pair"><Button label="−15 s" data-rest="-15" onClick={() => add(-15)} /><Button label="+30 s" data-rest="30" onClick={() => add(30)} /></div>
    </div>
  );
}

/** Another exercise in place of this one. In the plan it takes that place every week. In a free workout it is only for today. */
function Change({ s, work, item, items, plan, onClose }: { s: AppState; work: Work; item: Item; items: Item[]; plan: Plan; onClose: () => void }) {
  const [every, setEvery] = useState(false), [options, setOptions] = useState(item.options), { key } = work, free = typeof key === 'string', used = items.map((e) => e.x.id);
  // The exact muscles come with the custom workout screens. Until they are here, the wider groups will do.
  useEffect(() => { if (free) import('../logic/custom').then((m) => setOptions(m.similar(s.p, item.x, used)), () => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on opening
  const replace = (x: Exercise) => {
    const did = doneCount(s, key, item);
    editSession(key, (t) => {
      const old = t.items![item.q], fresh = { ...(x.hold === item.x.hold && x.compound === item.x.compound ? { n: old.n, lo: old.lo, hi: old.hi, r: old.r } : doseFor(s.p, x)), x: x.id };
      // Sets that are already done stay where they are. The new exercise takes over the rest.
      if (did) { fresh.n = Math.max(1, old.n - did); old.n = did; t.items!.splice(item.q + 1, 0, fresh); } else t.items![item.q] = fresh;
    });
    if (did) jump(work.i + 1); else setWork({ edit: null, rest: null });
    toast(`${x.name} swapped in`);
  };
  return (
    <Sheet label="Change exercise" onClose={onClose} tall={every}>
      {(close) => every ? <PickExercise p={s.p} used={used} title="Choose an exercise" like={item.x.muscle} onPick={replace} onClose={close} /> : (
        <>
          <div className="between"><h1 className="small">Change exercise</h1><Button label="Close" isIconOnly icon={<Icon icon="close" size="md" />} data-a="close" onClick={close} /></div>
          <p className="soft">Instead of {item.x.name.toLowerCase()}:</p>
          <Alternatives p={s.p} item={{ ...item, options }} workoutId={plan.id} all={items} onPick={free ? replace : undefined} onSwap={() => { close(); scrollTo(0, 0); }} />
          {free && <Button className="gap" label="Choose any other exercise" width="100%" data-a="every" onClick={() => setEvery(true)} />}
        </>
      )}
    </Sheet>
  );
}

function Elapsed({ work }: { work: Work }) {
  const now = useNow(work.held == null);
  return <span className="num">{clock(secondsOf(work, now))}</span>;
}

/** Every part of the workout and how far it is, to go to any of them. */
function Contents({ s, work, items, onClose }: { s: AppState; work: Work; items: Item[]; onClose: () => void }) {
  const { key, i } = work, n = items.length, [adding, setAdding] = useState(false);
  const status = (e: Item) => { const did = doneCount(s, key, e); return did >= e.n ? 'Done' : did ? `${did} of ${e.n} sets done` : work.skip.includes(e.x.id) ? 'Skipped' : `${e.n} × ${range(e)} ${unitOf(e)}`; };
  return (
    <Sheet label="This workout" onClose={onClose} tall={adding}>
      {(close) => {
        const part = (to: number, name: string, text: string, x?: Exercise) => (
          <li key={to}><button className={x ? 'row x' : 'row'} data-jump={to} aria-current={to === i ? 'step' : undefined} onClick={() => { close(); jump(to); }}>{x && <Still x={x} />}<span><b>{name}</b><span className="soft">{text}</span></span></button></li>
        );
        return adding ? <PickExercise p={s.p} used={items.map((e) => e.x.id)} title="Add an exercise" onClose={close} onPick={(x) => { addToEnd(s, key, x); toast(`${x.name} added at the end`); }} /> : (
          <>
            <div className="between"><h1 className="small">This workout</h1><Button label="Close" isIconOnly icon={<Icon icon="close" size="md" />} data-a="close" onClick={close} /></div>
            <ol className="jumps">{part(-1, 'Warm-up', warmTime(s.p))}{items.map((e, j) => part(j, e.x.name, status(e), e.x))}{part(n, 'Cool-down', coolTime(s.p))}</ol>
            {typeof key === 'string' && n < LIMITS.items && <Button className="gap" label="Add an exercise" width="100%" data-a="more" onClick={() => setAdding(true)} />}
          </>
        );
      }}
    </Sheet>
  );
}

function Head({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const [all, setAll] = useState(false), { i, key } = work, n = items.length, { done, total } = progressOf(s, key, items);
  const parts = [
    // The ramp-up sets are one more than the list.
    { name: 'Warm-up', done: (work.t.w?.length ?? 0) / (warmList(s.p, plan.kind).length + 1) },
    ...items.map((e) => ({ name: e.x.name, done: Math.min(1, doneCount(s, key, e) / e.n), skipped: work.skip.includes(e.x.id) })),
    { name: 'Cool-down', done: (work.t.c?.length ?? 0) / coolList(s.p, plan.kind).length },
  ] as { name: string; done: number; skipped?: boolean }[];
  return (
    <div className="gymhead glass">
      <Button label="Leave workout" isIconOnly icon={<Icon icon="close" size="md" />} data-a="exit" onClick={leave} />
      <div>
        <div className="steps">{parts.map((part, j) => <button key={j} data-go={j - 1} className={part.skipped ? 'skipped' : ''} aria-label={`${part.name}${part.skipped ? ', skipped' : ''}`} aria-current={j - 1 === i ? 'step' : undefined} onClick={() => jump(j - 1)}><i style={{ '--f': `${part.done * 100}%` }} /></button>)}</div>
        <div className="soft">
          <button className="where" data-a="list" aria-haspopup="dialog" aria-label={`${i < 0 ? 'Warm-up' : i < n ? `Exercise ${i + 1} of ${n}` : 'Cool-down'}. Show the whole workout`} onClick={() => setAll(true)}>{i < 0 ? 'Warm-up' : i < n ? <span><span className="wide">Exercise </span>{i + 1} of {n}</span> : 'Cool-down'}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.5l4 4 4-4" /></svg></button>
          <span id="sofar">{done} of {total} sets</span>
        </div>
      </div>
      <button className="time" data-a={work.held == null ? 'pause' : 'resume'} aria-label={work.held == null ? 'Pause workout' : 'Resume workout'} onClick={work.held == null ? pause : resume}><Elapsed work={work} /><svg viewBox="0 0 12 12" aria-hidden="true"><path d={work.held == null ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z'} /></svg></button>
      {all && <Contents s={s} work={work} items={items} onClose={() => setAll(false)} />}
    </div>
  );
}

function Paused({ work }: { work: Work }) {
  const left = work.rest ? Math.max(0, Math.ceil((work.rest.end - work.held!) / 1000)) : 0;
  return (
    <div className="narrow center paused">
      <h1 id="xh" tabIndex={-1}>Paused</h1>
      <p className="soft">{left ? `The clock and your rest are stopped. ${clock(left)} of rest is left.` : 'The clock is stopped.'}</p>
      <Big label="Resume workout" data-a="resume" onClick={resume} />
      <Big className="gap" variant="secondary" label="End workout" data-a="end" onClick={end} />
      <Button label="Leave and come back later" variant="ghost" data-a="exit" onClick={leave} />
    </div>
  );
}

function Checklist({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const warm = work.i < 0, key = warm ? 'w' : 'c', first = items[0].x, ticked = work.t[key] ?? [], [adding, setAdding] = useState(false);
  const list = warm ? [...warmList(s.p, plan.kind), `Ramp-up sets of ${first.name.toLowerCase()}: ${first.bodyweight ? 'one easy set' : '40% × 8, 60% × 5, 80% × 3 of today’s weight'}`] : coolList(s.p, plan.kind);
  return (
    <div className="narrow">
      <h1 id="xh" tabIndex={-1}>{warm ? 'Warm up' : 'Cool down'}</h1>
      <p className="soft">{warm ? `${warmTime(s.p)}. Get warm, then ramp up to your working weight.` : `${coolTime(s.p)}. Breathe slowly and ease into each stretch.`}</p>
      <div className="card list" style={{ margin: '16px 0' }}>
        {list.map((text, j) => <button key={text} className="tick" data-t={`${key},${j}`} aria-pressed={ticked.includes(j)} onClick={() => setWork({ t: { ...work.t, [key]: ticked.includes(j) ? ticked.filter((z) => z !== j) : [...ticked, j] } })}>{text}</button>)}
      </div>
      <Big label={warm ? `Start ${first.name.toLowerCase()}` : 'Finish workout'} data-go={work.i + 1} onClick={() => jump(work.i + 1)} />
      {!warm && typeof work.key === 'string' && items.length < LIMITS.items && <div className="center"><Button label="Add another exercise" variant="ghost" data-a="more" onClick={() => setAdding(true)} /></div>}
      {adding && <Sheet label="Add an exercise" onClose={() => setAdding(false)} tall>{(close) => <PickExercise p={s.p} used={items.map((e) => e.x.id)} title="Add an exercise" onClose={close} onPick={(x) => { addToEnd(s, work.key, x); jump(items.length); }} />}</Sheet>}
    </div>
  );
}

function Lift({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const { key, i } = work, { unit } = s.p, e = items[i], { x } = e, session = sessionOn(s, key), rows = session?.sets[x.id] ?? [], [changing, setChanging] = useState(false);
  const next = nextSet(s, key, e), set = work.edit ?? next, after = items[i + 1], resting = work.edit == null && work.rest;
  // The message goes away as soon as anything is typed.
  const [problem, setProblem] = useState<{ text: string; when: Work['d'] } | null>(null), error = problem?.when === work.d ? problem.text : '';
  const save = () => { const missing = log(); if (missing) { setProblem({ text: missing.text, when: work.d }); focusOn(`#in-${missing.field}`); } };
  const pickSet = (j: number) => {
    if (rows[j]?.done) { const d = { ...work.d }; delete d[x.id + j]; setWork({ d, edit: j }); } else setWork({ edit: null, rest: null });
  };
  const effort = next < 0 && !x.hold && (
    <>
      <h2 className="gap">How many more reps could you have done?</h2>
      <Choice label="Reps left" options={[['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']]} value={session?.rir[x.id]?.toString()} onPick={(v) => editSession(key, (t) => { t.rir[x.id] = Number(v); })} />
    </>
  );
  const onward = <Big className="gap" label={after ? `Next: ${after.x.name.toLowerCase()}` : 'Go to cool-down'} data-go={i + 1} onClick={() => jump(i + 1)} />;
  const draft = set >= 0 ? draftOf(s, work, e, set) : null;
  return (
    <>
      <div className="title">
        <Still x={x} large />
        <h1 id="xh" tabIndex={-1}>{x.name}</h1>
        <p>{e.n} sets of {range(e)} {unitOf(e)}, stop {repsLeft(s.p, weekNo(s.p))} early</p>
      </div>
      <div className="duo gap">
        <div className="card">
          <div className="sets">
            {Array.from({ length: e.n }, (_, j) => {
              const r = rows[j];
              return <button key={j} data-set={j} className={r?.done ? 'on' : ''} aria-current={j === set && !work.rest ? 'true' : undefined} aria-label={`Set ${j + 1}${r?.done ? ', done, tap to edit' : ''}`} onClick={() => pickSet(j)}><small>Set {j + 1}</small>{r?.done ? `${r.w ? `${show(r.w, unit)} ×\u00a0` : ''}${r.r}` : '–'}</button>;
            })}
          </div>
          {set === 0 && !work.rest && work.edit == null && <p className="tip">{target(s, key, e).why}</p>}
          {resting ? (
            <><RestClock work={work} />{effort}{next < 0 ? onward : <Big className="gap" label={`Start set ${next + 1}`} data-a="lift" onClick={() => { setWork({ rest: null }); focusOn('[data-a=log]'); }} />}</>
          ) : !draft ? (
            <><p className="num" style={{ fontSize: 'var(--t5)', margin: '16px 0 0' }}>All {e.n} sets done</p>{effort}{onward}</>
          ) : (
            <>
              <Stepper field="w" label={x.bodyweight ? 'Added weight' : 'Weight'} beside={<UnitSwitch unit={unit} />} onStep={(by) => stepBy('w', by)}><WeightBox key={`w${set}`} id="in-w" label={`${x.bodyweight ? 'Added weight' : 'Weight'}, ${unit}`} placeholder="0" kg={draft.w} unit={unit} onKg={(w) => type({ w })} onEnter={save} /></Stepper>
              {ON_BAR.includes(x.id) && <div id="load"><LoadedBar kg={draft.w} unit={unit} /></div>}
              <Stepper field="r" label={x.hold ? 'Seconds' : 'Reps'} onStep={(by) => stepBy('r', by)}><NumberBox key={`r${set}`} id="in-r" label={x.hold ? 'Seconds' : 'Reps'} placeholder="0" value={draft.r} onValue={(r) => type({ r })} onEnter={save} /></Stepper>
              <p id="err" role="alert" hidden={!error}>{error}</p>
              <Big className="gap" label={`${work.edit != null ? 'Update' : 'Log'} set ${set + 1}`} data-a="log" onClick={save} />
              {work.edit != null && rows[set]?.done && (
                <div className="center">
                  <Button label="Remove this set" variant="ghost" data-a="unlog" onClick={() => { editSession(key, (t) => { t.sets[x.id][set].done = false; }); setWork({ edit: null }); }} />
                  <Button label="Cancel" variant="ghost" data-a="noedit" onClick={() => setWork({ edit: null })} />
                </div>
              )}
            </>
          )}
          {next >= 0 && work.edit == null && <div className="pair gap"><Button label="Skip exercise" data-a="skip" onClick={() => skip(x)} /><Button label="Change exercise" data-a="change" onClick={() => setChanging(true)} /></div>}
        </div>
        <div className="card"><h2>How to do it</h2><HowTo x={x} /></div>
      </div>
      <div className="center gap"><Button label="End workout" variant="ghost" data-a="end" onClick={end} /></div>
      {changing && <Change s={s} work={work} item={e} items={items} plan={plan} onClose={() => setChanging(false)} />}
    </>
  );
}

/** Offers to keep a free workout for another day, or to bring the saved one it came from up to date. */
function Keep({ s, t }: { s: AppState; t: Session }) {
  const [name, setName] = useState(t.name ?? ''), from = t.from ? s.p.custom[t.from] : undefined;
  // Weights are left out: next time they come from what was lifted.
  const plain = (list: CustomItem[]) => list.slice(0, LIMITS.items).map(({ x, n, lo, hi, r }) => ({ x, n, lo, hi, r })), items = plain(t.items!);
  if (from && JSON.stringify(plain(from.items)) === JSON.stringify(items)) return null;
  const save = () => {
    const id = from?.id ?? newId(), called = from?.name ?? (name.replace(/\s+/g, ' ').trim() || 'My workout');
    editProfile((p) => { p.custom[id] = { ...(from && p.custom[id]), id, name: called, items }; });
    editSession(t.id, (z) => { z.from = id; z.name = called; });
    toast(`${called} ${from ? 'updated' : 'saved. Find it under Train any muscle'}`);
  };
  if (from) return <div className="card between keep"><p className="flush">You changed <b>{from.name}</b> along the way.</p><Button label="Keep the changes" data-a="keep" onClick={save} /></div>;
  return (
    <form className="card keep" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label className="field"><span>Save this workout to use it again</span><input id="keepname" type="text" maxLength={LIMITS.name} value={name} placeholder="My workout" onChange={(e) => setName(e.target.value)} /></label>
      <Button type="submit" label="Save workout" data-a="keep" />
    </form>
  );
}

function Summary({ s, work, items }: { s: AppState; work: Work; items: Item[] }) {
  const { key } = work, t = sessionOn(s, key), did = items.filter((e) => doneCount(s, key, e)), sets = did.reduce((n, e) => n + doneCount(s, key, e), 0), { unit } = s.p;
  const bests = did.filter((e) => {
    const old = history(s, e.x.id).filter((z) => z !== t).flatMap((z) => doneSets(z, e.x.id)), score = (r: { w: number | null; r: number }) => (e.x.bodyweight ? r.r : oneRep(r));
    return old.length > 0 && Math.max(...doneSets(t, e.x.id).map(score)) > Math.max(...old.map(score));
  });
  const day = typeof key === 'number' ? key : today(), next = nextDay(s.p, day), rest = next !== (day + 1) % 7, lifted = t ? volume(t) : 0, time = Math.max(1, Math.round((t?.sec ?? 0) / 60));
  const full = items.every((e) => doneCount(s, key, e) >= e.n), back = Math.max(0, items.findIndex((e) => nextSet(s, key, e) >= 0));
  return (
    <>
      {sets > 0 && <div className="lit"><Both p={s.p} ids={did.map((e) => e.x.id)} /></div>}
      <h1 className="center" id="xh" tabIndex={-1}>{sets ? (full ? 'Workout complete' : 'Session saved') : 'No sets logged'}</h1>
      {sets ? (
        <>
          <div className="nums four center">
            <div className="card"><span className="num">{time}</span>{time === 1 ? 'minute' : 'minutes'}</div>
            <div className="card"><span className="num">{sets}</span>{sets === 1 ? 'set' : 'sets'}</div>
            <div className="card"><span className="num"><CountUp to={Math.round(unit === 'lb' ? lifted * LB : lifted)} /></span>{unit} lifted</div>
            <div className="card"><span className="num">{bests.length}</span>{bests.length === 1 ? 'new best' : 'new bests'}</div>
          </div>
          <ul className="card list results" aria-label="Exercises">
            {items.map((e) => {
              const n = doneCount(s, key, e);
              return <li key={e.x.id} className={n ? '' : 'not'}><span><b>{e.x.name}</b><span className="soft">{t && n ? setsText(t, e.x.id, unit) : work.skip.includes(e.x.id) ? 'Skipped' : 'Not done'}{n && e.x.hold ? ' seconds' : ''}</span></span>{bests.includes(e) ? <span className="new">New best</span> : <span className="num">{n}/{e.n}</span>}</li>;
            })}
          </ul>
          {t?.items && <Keep key={t.from} s={s} t={t} />}
          <p className="center gap">{rest ? `Tomorrow is a rest day. ${workoutOn(s.p, next)?.name} is next, on ${DAY_NAMES[next]}.` : `Eat, sleep, and come back for ${workoutOn(s.p, next)?.name}. Your next weights are set.`}</p>
        </>
      ) : <p className="center">Go back to any exercise to log a set.</p>}
      <Big label="Done" data-a="exit" onClick={leave} />
      <div className="center"><Button label="Back to exercises" variant="ghost" data-go={back} onClick={() => jump(back)} /></div>
    </>
  );
}

/** Keeps the screen on during a workout. A locked phone would stop the rest timer. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null, over = false;
    const ask = async () => {
      if (document.hidden) return;
      try { lock = (await navigator.wakeLock?.request('screen')) ?? null; if (over) void lock?.release(); } catch { /* low battery, or not supported */ }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => { over = true; document.removeEventListener('visibilitychange', ask); void lock?.release(); };
  }, [on]);
}

export function Workout() {
  const s = useApp(), { work, sel } = useUi();
  const key = work?.key ?? sel, plan = workoutFor(s, key), items = plan ? planOn(s, key) : [], n = items.length;
  useAwake(!!work && work.held == null && work.i <= n);
  // Opened from a link or after a reload, with nothing in progress.
  useEffect(() => { if (!n) go('train'); else if (!work) begin(key); }, [n, work, key]);
  if (isBlocked(s.p)) return <section className="wrap" style={{ paddingTop: 16 }}><NeedsDoctor /></section>;
  if (!plan || !n || !work) return null;
  const at = Math.min(work.i, n + 1), now = { ...work, i: at }, held = work.held != null;
  if (at > n) return <div className={`gym ${plan.tint} done`}><Summary s={s} work={now} items={items} /></div>;
  return (
    <div className={`gym ${plan.tint}`} key={held ? 'held' : at}>
      <Head s={s} work={now} items={items} plan={plan} />
      {held ? <Paused work={now} /> : at < 0 || at === n ? <Checklist s={s} work={now} items={items} plan={plan} /> : <Lift s={s} work={now} items={items} plan={plan} />}
    </div>
  );
}
