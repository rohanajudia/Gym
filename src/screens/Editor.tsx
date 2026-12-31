import { useEffect, useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ItemList, newId, Picker, tidy } from '../components/ItemList';
import { Big } from '../components/bits';
import { TEMPLATES } from '../data/workouts';
import { buildWorkout, doseFor, minutes, workoutIdOn } from '../logic/plan';
import { LIMITS } from '../logic/saved';
import type { CustomItem, CustomWorkout, Profile } from '../types';
import { blankMake, editProfile, getUi, go, hideToast, setUi, toast, useApp, useUi, type View } from '../store';

export function openEditor(id: string, day: number, back: View) { hideToast(); setUi({ edit: { id, day, back } }); go('edit'); }
/** A new workout for a day is a plain list. One for later starts on the body, where there is room to choose. */
export function newWorkout(day: number | null) {
  if (day != null) return openEditor(newId(), day, 'week');
  if (getUi().make.id) setUi({ make: blankMake });
  go('custom');
}

/** The workout as it stands today, as an editable list. */
function load(p: Profile, id: string): CustomWorkout {
  if (p.custom[id]) return structuredClone(p.custom[id]);
  const t = TEMPLATES[id];
  // Week 4 has the full number of sets, so edits do not start from a lighter first or deload week.
  return { id, name: t?.name ?? '', items: t ? buildWorkout(p, id, 4).map((e) => ({ x: e.x.id, n: e.n, lo: e.lo, hi: e.hi, r: e.r })) : [] };
}

function EditWorkout({ id, day, back }: { id: string; day: number; back: View }) {
  const s = useApp(), { p } = s, first = useMemo(() => load(p, id), [id]); // eslint-disable-line react-hooks/exhaustive-deps -- only on opening
  const [w, setW] = useState(first), [added, setAdded] = useState<string | null>(null), [adding, setAdding] = useState(false);
  const builtIn = !!TEMPLATES[id], saved = !!p.custom[id], dirty = JSON.stringify(w) !== JSON.stringify(first);
  const set = (items: CustomItem[]) => setW((now) => ({ ...now, items }));
  const items = w.items.filter((i) => p.own[i.x]?.gone !== true), draft: Profile = { ...p, custom: { ...p.custom, [id]: { ...w, items } } }, plan = buildWorkout(draft, id, 4);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);
  const save = () => {
    const name = w.name.replace(/\s+/g, ' ').trim() || TEMPLATES[id]?.name || 'My workout';
    editProfile((d) => { d.custom[id] = { ...w, id, name, items: tidy(items) }; if (workoutIdOn(d, day) !== id) d.put[day] = id; });
    toast(`${name} saved`);
    go(back);
  };
  const remove = () => {
    const { custom, put } = p;
    editProfile((d) => { delete d.custom[id]; if (!builtIn) for (const k in d.put) if (d.put[k] === id) delete d.put[k]; });
    toast(builtIn ? 'Suggested workout restored' : 'Workout deleted', { label: 'Undo', run: () => editProfile((d) => { d.custom = custom; d.put = put; }) });
    go(back);
  };
  const leave = () => {
    if (dirty) toast('Changes not saved', { label: 'Undo', run: () => { stash = w; openEditor(id, day, back); } });
    go(back);
  };
  useEffect(() => { if (stash?.id === id) { setW(stash); stash = null; } }, [id]);
  return (
    <div className="narrow editor">
      <div className="askhead"><Button label="Cancel" variant="ghost" data-a="cancel" onClick={leave} /><Button label="Save" variant="primary" data-a="save" isDisabled={!items.length} onClick={save} /></div>
      <h1>{saved || builtIn ? 'Edit workout' : 'New workout'}</h1>
      <label className="field"><span>Name</span><input id="wname" type="text" maxLength={LIMITS.name} value={w.name} placeholder="My workout" onChange={(e) => setW({ ...w, name: e.target.value })} /></label>
      <p className="soft">{items.length ? `${items.length} exercise${items.length > 1 ? 's' : ''}, ${plan.reduce((n, e) => n + e.n, 0)} sets, about ${minutes(p, plan)} minutes.` : 'Add your first exercise.'}</p>
      {items.length > 0 && <ItemList s={s} items={items} start={added} onChange={set} />}
      <Big variant={items.length ? 'secondary' : 'primary'} label={items.length >= LIMITS.items ? `${LIMITS.items} exercises is the most` : 'Add an exercise'} data-a="add" isDisabled={items.length >= LIMITS.items} onClick={() => setAdding(true)} />
      {saved && <div className="center"><Button label={builtIn ? 'Go back to the suggested workout' : 'Delete this workout'} variant="ghost" data-a="reset" onClick={remove} /></div>}
      {adding && <Picker p={p} used={items.map((i) => i.x)} onClose={() => setAdding(false)} onPick={(x) => { set([...items, { x: x.id, ...doseFor(p, x, !items.length) }]); setAdded(x.id); }} />}
    </div>
  );
}
/** Edits that were cancelled, kept so the Undo button can bring them back. */
let stash: CustomWorkout | null = null;

export function Editor() {
  const { edit } = useUi();
  return edit ? <EditWorkout key={edit.id} {...edit} /> : null;
}
