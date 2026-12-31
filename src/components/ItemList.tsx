import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { LIBRARY } from '../data/exercises';
import { TEMPLATES } from '../data/workouts';
import { history, planned, show, target } from '../logic/log';
import { about, exercise, irritates, irritatesText, itemsOf, range } from '../logic/plan';
import { KINDS, LIMITS, MUSCLES, ownExercise } from '../logic/saved';
import type { AppState, CustomItem, Exercise, Gear, Muscle, Profile } from '../types';
import { editProfile, getApp, toast } from '../store';
import { Big, Choice, NumberBox, Sheet, UnitSwitch, WeightBox } from './bits';
import { Still } from './Demo';

export const newId = () => `own-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
/** Ready to save: numbers typed the wrong way round, such as 12 to 8, are turned around. */
export const tidy = (items: CustomItem[]) => items.map((i) => ({ ...i, lo: Math.min(i.lo, i.hi), hi: Math.max(i.lo, i.hi) }));

/* ---------- choosing or creating an exercise ---------- */

function CreateExercise({ name: typed, like = 'Chest', onCreate, onBack }: { name: string; like?: Muscle; onCreate: (x: Exercise) => void; onBack: () => void }) {
  const [name, setName] = useState(typed), [muscle, setMuscle] = useState<Muscle>(like), [gear, setGear] = useState<Gear>('db'), [how, setHow] = useState<'one' | 'many' | 'hold'>('many');
  const clean = name.replace(/\s+/g, ' ').trim();
  const p = getApp().p, taken = [...Object.values(LIBRARY), ...Object.values(p.own).filter((x) => !x.gone)].some((x) => x.name.toLowerCase() === clean.toLowerCase());
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (clean && !taken) onCreate(ownExercise(newId(), clean, muscle, gear, how === 'many', how === 'hold')); }}>
      <h1 className="small">New exercise</h1>
      <label className="field"><span>Name</span><input id="xname" type="text" maxLength={LIMITS.exercise} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
      {taken && <p role="alert" className="flush">You already have an exercise with this name.</p>}
      <label className="field"><span>Main muscle</span><select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label className="field"><span>Equipment</span><select value={gear} onChange={(e) => setGear(e.target.value as Gear)}>{KINDS.map(([g, , label]) => <option key={g} value={g}>{label}</option>)}</select></label>
      <div><p className="label">Type</p><Choice label="Type" options={[['many', 'Several joints'], ['one', 'One joint'], ['hold', 'Timed hold']]} value={how} onPick={setHow} /></div>
      <Big type="submit" label="Add to workout" data-a="create" isDisabled={!clean || taken} />
      <div className="center"><Button label="Back to the list" variant="ghost" onClick={onBack} /></div>
    </form>
  );
}

/** Every exercise there is, with a search, and a form to add one that is missing. `like` is the muscle the workout is about. */
export function PickExercise({ p, used, title, like, onPick, onClose }: { p: Profile; used: string[]; title: string; like?: Muscle; onPick: (x: Exercise) => void; onClose: () => void }) {
  const [find, setFind] = useState(''), [muscle, setMuscle] = useState(''), [making, setMaking] = useState(false);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const own = Object.values(p.own).filter((x) => !x.gone);
  const list = [...own, ...Object.values(LIBRARY)].filter((x) => (!muscle || x.muscle === muscle) && words.every((w) => `${x.name} ${x.muscle} ${x.kind}`.toLowerCase().includes(w)));
  const remove = (x: Exercise) => {
    const before = p;
    editProfile((d) => {
      d.own[x.id].gone = true;
      for (const c of Object.values(d.custom)) { c.items = c.items.filter((i) => i.x !== x.id); if (!c.items.length) { delete d.custom[c.id]; for (const k in d.put) if (d.put[k] === c.id && !TEMPLATES[c.id]) delete d.put[k]; } }
    });
    toast(`${x.name} deleted. Logged sets are kept.`, { label: 'Undo', run: () => editProfile((d) => { d.own = before.own; d.custom = before.custom; d.put = before.put; }) });
  };
  if (making) return <CreateExercise name={find} like={like} onCreate={(x) => { editProfile((d) => { d.own[x.id] = x; }); onPick(x); onClose(); }} onBack={() => setMaking(false)} />;
  return (
    <>
      <div className="between"><h1 className="small">{title}</h1><Button label="Close" isIconOnly icon={<Icon icon="close" size="md" />} data-a="close" onClick={onClose} /></div>
      <div className="find">
        <input id="find" type="search" aria-label="Search exercises" placeholder="Search" value={find} onChange={(e) => setFind(e.target.value)} />
        <select aria-label="Muscle" value={muscle} onChange={(e) => setMuscle(e.target.value)}><option value="">All muscles</option>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select>
      </div>
      <Button label="Create your own exercise" width="100%" data-a="make" onClick={() => setMaking(true)} />
      <div className="picks">
        {list.map((x) => {
          const hurts = irritates(p, x), has = used.includes(x.id);
          return (
            <div className="pick" key={x.id}>
              <button className="row" data-add={x.id} disabled={has} onClick={() => { onPick(x); onClose(); }}><span><b>{x.name}</b><span className="soft">{has ? 'Already in this workout' : hurts.length ? irritatesText(hurts) : about(x)}</span></span>{!has && <span className="num" aria-hidden="true">+</span>}</button>
              {p.own[x.id] && !has && <Button label={`Delete ${x.name}`} variant="ghost" onClick={() => remove(x)}>Delete</Button>}
            </div>
          );
        })}
        {!list.length && <p className="soft" style={{ padding: '16px 0' }}>No exercise matches. You can create it above.</p>}
      </div>
    </>
  );
}
export const Picker = ({ p, used, like, onPick, onClose }: { p: Profile; used: string[]; like?: Muscle; onPick: (x: Exercise) => void; onClose: () => void }) => (
  <Sheet label="Add an exercise" onClose={onClose} tall>{(close) => <PickExercise p={p} used={used} title="Add an exercise" like={like} onPick={onPick} onClose={close} />}</Sheet>
);

/* ---------- the exercises of a workout, in order ---------- */

function Line({ s, item, at, count, open, grip, onOpen, onChange, onMove, onRemove, onInfo }: {
  s: AppState; item: CustomItem; at: number; count: number; open: boolean; grip: (e: React.PointerEvent<HTMLElement>) => void;
  onOpen: () => void; onChange: (c: Partial<CustomItem>) => void; onMove: (to: number, focus?: string) => void; onRemove: () => void; onInfo?: () => void;
}) {
  const { p } = s, x = exercise(p, item.x);
  if (!x) return null;
  const { unit } = p, hurts = irritates(p, x), max = x.hold ? LIMITS.seconds : LIMITS.reps, unitName = x.hold ? 's' : 'reps', kg = planned(item, history(s, x.id));
  const hint = open ? target(s, '', { ...itemsOf(p, [item])[0], w: undefined }).w : null, weight = x.bodyweight ? 'Added weight' : 'Weight';
  const box = (label: string, value: number, top: number, set: (v: number) => void) => <label className="mini"><span>{label}</span><NumberBox label={`${x.name}: ${label}`} value={value} onValue={(v) => { if (v) set(Math.min(top, Math.round(v))); }} /></label>;
  return (
    <li className="item">
      <div className="itemhead">
        <button className="grip" data-grip={x.id} aria-label={`Move ${x.name}, number ${at + 1} of ${count}. Drag it, or use the arrow keys.`} onPointerDown={grip}
          onKeyDown={(e) => { const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (by) { e.preventDefault(); onMove(at + by, `[data-grip="${x.id}"]`); } }}><Icon icon="drag" size="md" /></button>
        <button className="name" aria-expanded={open} data-item={x.id} onClick={onOpen}>
          <Still x={x} />
          <span><b>{x.name}</b><span className="soft">{item.n} × {range({ lo: Math.min(item.lo, item.hi), hi: Math.max(item.lo, item.hi) })} {unitName}{kg ? ` with ${show(kg, unit)} ${unit}` : ''}, rest {item.r} s</span></span>
          <Icon icon="chevronDown" size="md" />
        </button>
      </div>
      {hurts.length > 0 && <p className="soft warn">{irritatesText(hurts)}.</p>}
      {open && (
        <div className="itembody">
          <div className="minis">
            {box('Sets', item.n, LIMITS.sets, (n) => onChange({ n }))}
            {box(x.hold ? 'From, seconds' : 'Reps from', item.lo, max, (lo) => onChange({ lo }))}
            {box(x.hold ? 'To, seconds' : 'Reps to', item.hi, max, (hi) => onChange({ hi }))}
            <label className="mini"><span>{weight}</span><WeightBox label={`${x.name}: ${weight}, ${unit}`} kg={kg} unit={unit} placeholder={hint ? show(hint, unit) : '–'} onKg={(w) => onChange(w == null ? { w: undefined, at: undefined } : { w: Math.min(LIMITS.kg, w), at: Date.now() })} /></label>
            {box('Rest, seconds', item.r, LIMITS.rest, (r) => onChange({ r }))}
          </div>
          <div className="unitline"><span className="soft">Weight in</span><UnitSwitch unit={unit} />{kg == null && <p className="soft">{hint ? 'Leave the weight empty and the app uses the one shown, from your last workout.' : 'Leave the weight empty to choose it when you get there.'}</p>}</div>
          <div className="itemacts">
            <Button label={`Move ${x.name} up`} isIconOnly icon={<Icon icon="arrowUp" size="md" />} data-up={x.id} isDisabled={!at} onClick={() => onMove(at - 1, `[data-up="${x.id}"]`)} />
            <Button label={`Move ${x.name} down`} isIconOnly icon={<Icon icon="arrowDown" size="md" />} data-down={x.id} isDisabled={at === count - 1} onClick={() => onMove(at + 1, `[data-down="${x.id}"]`)} />
            {onInfo && <Button label={`How to do ${x.name}`} variant="ghost" data-how={x.id} onClick={onInfo}>How to do it</Button>}
            <Button label={`Remove ${x.name}`} variant="ghost" data-remove={x.id} onClick={onRemove}>Remove</Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Exercises that can be dragged into another order by their handle, and opened to change the numbers. */
export function ItemList({ s, items, onChange, start = null, onInfo }: { s: AppState; items: CustomItem[]; onChange: (items: CustomItem[]) => void; start?: string | null; onInfo?: (x: Exercise) => void }) {
  const list = useRef<HTMLOListElement>(null), [open, setOpen] = useState(start), [said, setSaid] = useState('');
  const [shown, setShown] = useState(start);
  // A newly added exercise arrives open.
  if (shown !== start) { setShown(start); setOpen(start); }
  const move = (from: number, to: number, focus?: string) => {
    if (to < 0 || to >= items.length || to === from) return;
    const next = [...items], [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
    setSaid(`${exercise(s.p, it.x)?.name} is now number ${to + 1} of ${items.length}`);
    if (focus) setTimeout(() => { const el = list.current?.querySelector<HTMLButtonElement>(focus); (el?.disabled ? el.parentElement?.querySelector<HTMLElement>('button:not(:disabled)') : el)?.focus(); });
  };
  const grab = (at: number) => (e: React.PointerEvent<HTMLElement>) => {
    const box = list.current;
    if (!box || e.button) return;
    const handle = e.currentTarget, rows = [...box.children] as HTMLElement[], row = rows[at], top = rows.map((r) => r.offsetTop), high = rows.map((r) => r.offsetHeight), start = e.clientY + scrollY;
    let y = e.clientY, to = at, by = 0, frame = 0;
    try { handle.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ }
    box.classList.add('sorting');
    row.classList.add('held');
    const place = () => {
      const last = rows.length - 1;
      by = Math.min(top[last] + high[last] - top[at] - high[at], Math.max(top[0] - top[at], y + scrollY - start));
      const middle = top[at] + high[at] / 2 + by;
      to = at;
      // It takes a neighbour's place once its edge has passed the neighbour's middle.
      if (by < 0) while (to > 0 && middle - high[at] / 2 < top[to - 1] + high[to - 1] / 2) to--;
      else while (to < last && middle + high[at] / 2 > top[to + 1] + high[to + 1] / 2) to++;
      rows.forEach((r, i) => { r.style.transform = i === at ? `translateY(${by}px)` : i >= to && i < at ? `translateY(${high[at]}px)` : i > at && i <= to ? `translateY(${-high[at]}px)` : ''; });
    };
    // Near the top or bottom of the screen the page scrolls along.
    const scroll = () => { const edge = 96, speed = y < edge ? (y - edge) / 7 : y > innerHeight - edge ? (y - innerHeight + edge) / 7 : 0; if (speed) { scrollBy(0, speed); place(); } frame = requestAnimationFrame(scroll); };
    frame = requestAnimationFrame(scroll);
    const drag = (ev: PointerEvent) => { y = ev.clientY; place(); };
    const end = (ev: Event) => {
      cancelAnimationFrame(frame);
      handle.removeEventListener('pointermove', drag);
      for (const type of ['pointerup', 'pointercancel']) handle.removeEventListener(type, end);
      removeEventListener('keydown', escape);
      const before = row.getBoundingClientRect().top;
      box.classList.remove('sorting');
      rows.forEach((r) => { r.style.transform = ''; });
      if (ev.type === 'pointerup' && to !== at) { flushSync(() => move(at, to)); try { navigator.vibrate?.(15); } catch { /* not supported */ } }
      row.classList.remove('held');
      const left = before - row.getBoundingClientRect().top;
      if (Math.abs(left) > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) row.animate([{ transform: `translateY(${left}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    const escape = (ev: KeyboardEvent) => { if (ev.key === 'Escape') end(ev); };
    handle.addEventListener('pointermove', drag);
    for (const type of ['pointerup', 'pointercancel']) handle.addEventListener(type, end);
    addEventListener('keydown', escape);
  };
  return (
    <>
      <ol className="card list items" ref={list}>
        {items.map((i, at) => (
          <Line key={i.x} s={s} item={i} at={at} count={items.length} open={open === i.x} grip={grab(at)} onOpen={() => setOpen(open === i.x ? null : i.x)} onMove={(to, focus) => move(at, to, focus)}
            onChange={(c) => onChange(items.map((z) => (z.x === i.x ? { ...z, ...c } : z)))} onInfo={onInfo && (() => { const x = exercise(s.p, i.x); if (x) onInfo(x); })}
            onRemove={() => { onChange(items.filter((z) => z.x !== i.x)); toast('Exercise removed', { label: 'Undo', run: () => onChange(items) }); }} />
        ))}
      </ol>
      <p className="sr" role="status">{said}</p>
    </>
  );
}
