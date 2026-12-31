import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { HowTo } from '../components/Demo';
import { ItemList, newId, Picker, tidy } from '../components/ItemList';
import { Worked } from '../components/MuscleMap';
import { Big, NeedsDoctor, Sheet } from '../components/bits';
import { REGIONS, type Region } from '../data/regions';
import { equipment, inWords, listed, nameFor, targets, tired, trained } from '../logic/custom';
import { doseFor, isBlocked } from '../logic/plan';
import { LIMITS } from '../logic/saved';
import type { Exercise } from '../types';
import { blankMake, editProfile, go, setMake, setUi, toast, useApp, useUi } from '../store';
import { removeSaved, sizeOf } from './Custom';
import { beginFree } from './Workout';

const lower = (list: Region[]) => inWords(list.map((r) => REGIONS[r].name.toLowerCase()));

/** The workout before it starts: what it trains, how long it takes, what it needs and in which order. */
export function Review() {
  const s = useApp(), { make } = useUi(), { p } = s, { id, items } = make;
  const [added, setAdded] = useState<string | null>(null), [adding, setAdding] = useState(false), [open, setOpen] = useState<Exercise | null>(null);
  if (isBlocked(p)) return <section className="wrap"><NeedsDoctor /></section>;
  const ids = items.map((i) => i.x), { main, help } = trained(p, ids), { sets, time } = sizeOf(p, items), needs = equipment(p, ids), saved = id ? p.custom[id] : undefined;
  const muscles = targets(p, ids, make.on), without = make.on.filter((r) => !main.includes(r)), sore = tired(s).filter((r) => muscles.includes(r));
  const suggested = nameFor(muscles), called = make.name.replace(/\s+/g, ' ').trim() || suggested;
  // Saved as it stands: going back leaves a clean slate.
  const same = !!saved && saved.name === called && JSON.stringify(saved.items) === JSON.stringify(tidy(items));
  const back = () => { if (same) setUi({ make: blankMake }); go('custom'); };
  const save = () => {
    const to = id ?? newId();
    editProfile((d) => { d.custom[to] = { id: to, name: called, items: tidy(items), ...(muscles.length && { muscles }) }; });
    setMake({ id: to, name: called });
    toast(id ? `${called} updated` : `${called} saved`);
  };
  if (!items.length)
    return (
      <div className="wrap editor review">
        <div className="askhead"><Button label="Back" variant="ghost" data-a="back" onClick={() => go('custom')} /></div>
        <h1>Nothing here yet</h1>
        <p>Choose a few exercises first.</p>
        <Big label="Choose exercises" data-a="back2" onClick={() => go('custom')} />
      </div>
    );
  return (
    <div className="wrap editor review">
      <div className="askhead"><Button label="Back" variant="ghost" data-a="back" onClick={back} />{saved && <Button label="Delete" variant="ghost" data-a="delete" onClick={() => { removeSaved(p, saved); go('custom'); }} />}</div>
      <h1>{called}</h1>
      <div className="reviewgrid">
        <section className="card summary" aria-label="Summary">
          <div className="facts">
            <div data-n="exercises"><b>{items.length}</b><span>exercise{items.length === 1 ? '' : 's'}</span></div>
            <div data-n="sets"><b>{sets}</b><span>set{sets === 1 ? '' : 's'}</span></div>
            <div data-n="minutes"><b>~{time}</b><span>minutes</span></div>
          </div>
          <Worked on={main} some={help} />
          <dl>
            <div><dt>Target muscles</dt><dd id="targets">{lower(muscles).replace(/^./, (c) => c.toUpperCase())}</dd></div>
            <div><dt>Equipment</dt><dd id="needs">{needs.length ? listed(needs) : 'None'}</dd></div>
          </dl>
          {without.length > 0 && <p className="tip">Nothing trains your {lower(without)} yet.</p>}
          {sore.length > 0 && <p className="tip">You trained your {lower(sore)} in the last two days. Muscles grow best with about 48 hours between hard sessions.</p>}
          <Big label="Start workout" data-a="startfree" onClick={() => { const began = beginFree(called, tidy(items), id ?? undefined); setUi({ make: { ...make, began } }); }} />
        </section>
        <section className="sequence" aria-label="Exercises in order">
          <h2>Your order</h2>
          <p className="soft">Drag an exercise to move it. Tap one to change its sets, reps, weight or rest.</p>
          <ItemList s={s} items={items} start={added} onInfo={setOpen} onChange={(next) => setMake({ items: next })} />
          <div className="acts"><Button label={items.length >= LIMITS.items ? `${LIMITS.items} is the most` : 'Add an exercise'} data-a="add" isDisabled={items.length >= LIMITS.items} onClick={() => setAdding(true)} /><Button label="Change muscles" data-a="muscles" onClick={() => go('custom')} /></div>
          <form className="card keep" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <label className="field"><span>{id ? 'Name' : 'Save it to use again'}</span><input id="wname" type="text" maxLength={LIMITS.name} value={make.name} placeholder={suggested} onChange={(e) => setMake({ name: e.target.value })} /></label>
            <Button type="submit" label={id ? (same ? 'Saved' : 'Save changes') : 'Save workout'} data-a="save" isDisabled={same} icon={same ? <Icon icon="check" size="sm" /> : undefined} />
          </form>
        </section>
      </div>
      {adding && <Picker p={p} used={ids} like={muscles.length ? REGIONS[muscles[0]].muscle : undefined} onClose={() => setAdding(false)} onPick={(x) => { setMake({ items: [...items, { x: x.id, ...doseFor(p, x) }] }); setAdded(x.id); }} />}
      {open && (
        <Sheet label={open.name} onClose={() => setOpen(null)}>
          {(close) => (
            <>
              <div className="between"><h1 className="small">{open.name}</h1><Button label="Close" isIconOnly icon={<Icon icon="close" size="md" />} data-a="close" onClick={close} /></div>
              <HowTo x={open} />
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
