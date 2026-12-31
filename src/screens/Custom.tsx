import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { HowTo, Still } from '../components/Demo';
import { Picker } from '../components/ItemList';
import { Mannequin } from '../components/Mannequin';
import { Big, NeedsDoctor, Sheet, Tabs } from '../components/bits';
import { GROUPS, PRESETS, REGIONS, type Region } from '../data/regions';
import { TEMPLATES } from '../data/workouts';
import { exercisesFor, infoOf, inWords, listed, names, suggest, surprise, targets } from '../logic/custom';
import { doseFor, hasGear, irritates, irritatesText, isBlocked, itemsOf, minutes, range } from '../logic/plan';
import { LIMITS } from '../logic/saved';
import type { CustomItem, CustomWorkout, Exercise, Profile } from '../types';
import { blankMake, editProfile, getUi, go, setMake, setUi, toast, useApp, useUi, type Make } from '../store';
import { PLAN_TABS } from './Plan';
import { beginFree } from './Workout';

const ORDER = GROUPS.flatMap((g) => g[1]);
const sorted = (list: Region[]) => ORDER.filter((r) => list.includes(r));
const same = (a: Region[], b: Region[]) => a.length === b.length && a.every((r) => b.includes(r));
export const sizeOf = (p: Profile, items: CustomItem[]) => ({ sets: items.reduce((n, i) => n + i.n, 0), time: minutes(p, itemsOf(p, items)) });
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const doseText = (d: Omit<CustomItem, 'x'>, x: Exercise) => `${d.n} × ${range(d)} ${x.hold ? 'seconds' : 'reps'}, rest ${d.r} s`;

/** What a saved workout trains. Worked out anew each time, because its exercises may have changed. */
const goals = (p: Profile, c: CustomWorkout) => targets(p, c.items.map((i) => i.x), c.muscles ?? []);
/** Opens a saved workout to change it. */
function edit(p: Profile, c: CustomWorkout) {
  setUi({ make: { id: c.id, name: c.name, on: goals(p, c), items: structuredClone(c.items) } });
  go('review');
}
export function removeSaved(p: Profile, c: CustomWorkout) {
  const { custom, put } = p;
  editProfile((d) => { delete d.custom[c.id]; for (const k in d.put) if (d.put[k] === c.id) delete d.put[k]; });
  if (getUi().make.id === c.id) setUi({ make: blankMake });
  toast(`${c.name} deleted`, { label: 'Undo', run: () => editProfile((d) => { d.custom[c.id] = custom[c.id]; d.put = { ...d.put, ...put }; }) });
}

function Saved({ p }: { p: Profile }) {
  const list = Object.values(p.custom).filter((c) => !TEMPLATES[c.id]);
  if (!list.length) return null;
  return (
    <section aria-label="Your saved workouts" className="saved">
      {list.map((c) => {
        const { sets, time } = sizeOf(p, c.items);
        return (
          <article key={c.id} data-saved={c.id}>
            <h2>{c.name}</h2>
            <p className="soft"><span className="what">{names(goals(p, c))}<br /></span>{count(c.items.length, 'exercise')}, {count(sets, 'set')}, about {time} min</p>
            <Button label={`Start ${c.name}`} data-startsaved={c.id} onClick={() => beginFree(c.name, c.items, c.id)}>Start</Button>
            <div>
              <Button label={`Edit ${c.name}`} variant="ghost" data-editsaved={c.id} onClick={() => edit(p, c)}>Edit</Button>
              <Button label={`Delete ${c.name}`} variant="ghost" data-delsaved={c.id} onClick={() => removeSaved(p, c)}>Delete</Button>
            </div>
          </article>
        );
      })}
    </section>
  );
}

/* ---------- choosing muscles ---------- */

function Panel({ on, point, onSet, onToggle, onPoint, onRandom }: { on: Region[]; point: Region | null; onSet: (list: Region[]) => void; onToggle: (id: Region) => void; onPoint: (id: Region | null) => void; onRandom: () => void }) {
  const box = useRef<HTMLDivElement>(null), before = useRef(on);
  // On a phone the groups lie side by side. Bring the one that was just touched on the body into view.
  useEffect(() => {
    const added = on.filter((r) => !before.current.includes(r));
    before.current = on;
    const el = box.current, group = added.length && el?.querySelector<HTMLElement>(`[data-region="${added[0]}"]`)?.closest<HTMLElement>('.group');
    if (el && group && el.scrollWidth > el.clientWidth) el.scrollTo({ left: group.offsetLeft - (el.clientWidth - group.offsetWidth) / 2, behavior: 'smooth' });
  }, [on]);
  return (
    <section className="muscles-panel" aria-label="Muscles">
      <div className="presets" role="group" aria-label="Quick choices">
        <Button label="Random workout" data-a="random" onClick={onRandom}>Random</Button>
        {PRESETS.map(([name, list]) => <ToggleButton key={name} label={name} data-preset={name} isPressed={same(list, on)} onPressedChange={(yes) => onSet(yes ? list : [])} />)}
      </div>
      <div className="groups" ref={box}>
        {GROUPS.map(([name, list]) => {
          const all = list.every((r) => on.includes(r));
          return (
            <div className="group" key={name} role="group" aria-label={name}>
              <button className="groupname" data-all={name} aria-label={`${all ? 'Clear' : 'Choose'} all of ${name.toLowerCase()}`} onClick={() => onSet(all ? on.filter((r) => !list.includes(r)) : [...on, ...list.filter((r) => !on.includes(r))])}><b>{name}</b><span className="soft">{all ? 'Clear' : 'All'}</span></button>
              <div className="chips">
                {list.map((id) => (
                  <span key={id} className={point === id ? 'pointed' : ''} onPointerEnter={(e) => { if (e.pointerType === 'mouse') onPoint(id); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') onPoint(null); }}>
                    <ToggleButton label={REGIONS[id].name} data-region={id} isPressed={on.includes(id)} onPressedChange={() => onToggle(id)} />
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- choosing exercises ---------- */

type Kind = '' | 'Free weight' | 'Machine' | 'Bodyweight';
const isKind = (x: Exercise, kind: Kind) => !kind || (kind === 'Machine' ? x.kind.includes('achine') : x.kind === kind);

function Option({ p, x, region, taken, onOpen, onTake }: { p: Profile; x: Exercise; region: Region; taken: boolean; onOpen: () => void; onTake: () => void }) {
  const { main, help, needs, skill } = infoOf(x), hurts = irritates(p, x), also = [...main.filter((r) => r !== region), ...help];
  return (
    <li>
      <button className="row x" data-see={x.id} onClick={onOpen}>
        <Still x={x} />
        <span>
          <b>{x.name}</b>
          <span>{doseText(doseFor(p, x), x)}</span>
          <span className="soft">{needs.length ? listed(needs) : 'No equipment'}{skill && `. ${skill}`}</span>
          {hurts.length ? <span className="soft">{irritatesText(hurts)}</span> : also.length > 0 && <span className="soft also">Also works {inWords(also.slice(0, 3).map((r) => REGIONS[r].name.toLowerCase()))}</span>}
        </span>
      </button>
      <button className="take" data-take={x.id} aria-pressed={taken} aria-label={`${x.name} in the workout`} onClick={onTake}>{taken ? <Icon icon="check" size="md" /> : '+'}</button>
    </li>
  );
}

function Exercises({ p, on, items, onTake, onOpen, onAny, onPickForMe }: { p: Profile; on: Region[]; items: CustomItem[]; onTake: (x: Exercise) => void; onOpen: (x: Exercise) => void; onAny: () => void; onPickForMe: () => void }) {
  const [kind, setKind] = useState<Kind>(''), [skill, setSkill] = useState(''), [all, setAll] = useState<Region[]>([]);
  const seen = new Set<string>(), few = on.length > 2 ? 3 : 5;
  let missing = 0;
  const lists = sorted(on).map((region) => {
    const list = exercisesFor(p, region, on).filter((x) => {
      if (seen.has(x.id)) return false;
      seen.add(x.id);
      const have = hasGear(p, x);
      if (!have) missing++;
      return have && isKind(x, kind) && (!skill || infoOf(x).skill === skill);
    });
    return { region, list, shown: all.includes(region) ? list : list.filter((x, i) => i < few || items.some((z) => z.x === x.id)) };
  });
  return (
    <section id="options" aria-label="Exercises">
      <div className="between"><h2>{on.length ? `Exercises for ${on.length > 2 ? count(on.length, 'muscle') : inWords(sorted(on).map((r) => REGIONS[r].name.toLowerCase()))}` : 'Exercises'}</h2>{on.length > 0 && items.length > 0 && <Button label="Shuffle" data-a="auto" onClick={onPickForMe} />}</div>
      {!on.length && <p className="soft">Tap a muscle on the body or in the list. The exercises that train it appear here.</p>}
      {on.length > 0 && (
        <div className="find">
          <select data-f="kind" aria-label="Equipment" value={kind} onChange={(e) => setKind(e.target.value as Kind)}><option value="">All equipment</option><option value="Free weight">Free weights</option><option value="Machine">Machines and cables</option><option value="Bodyweight">Bodyweight</option></select>
          <select data-f="skill" aria-label="Level" value={skill} onChange={(e) => setSkill(e.target.value)}><option value="">All levels</option>{['Beginner', 'Intermediate', 'Advanced'].map((v) => <option key={v}>{v}</option>)}</select>
        </div>
      )}
      {lists.map(({ region, list, shown }) => (
        <div key={region} className="options" data-for={region}>
          <h3>{REGIONS[region].name}</h3>
          {list.length ? <ul>{shown.map((x) => <Option key={x.id} p={p} x={x} region={region} taken={items.some((i) => i.x === x.id)} onOpen={() => onOpen(x)} onTake={() => onTake(x)} />)}</ul> : <p className="soft">{kind || skill ? 'Nothing matches the filters.' : 'The exercises for this muscle are listed above, or need equipment your gym doesn’t have.'}</p>}
          {shown.length < list.length && <Button label={`Show all ${list.length} for ${REGIONS[region].name.toLowerCase()}`} width="100%" data-more={region} onClick={() => setAll([...all, region])} />}
        </div>
      ))}
      {missing > 0 && <p className="soft">{count(missing, 'more exercise')} would fit, but your gym doesn’t have the equipment. You can change that under You.</p>}
      <Button label="Add any other exercise" width="100%" data-a="any" onClick={onAny} />
    </section>
  );
}

/* ---------- the screen ---------- */

export function Custom() {
  const s = useApp(), { make } = useUi(), { p } = s, { on, items } = make;
  const [point, setPoint] = useState<Region | null>(null), [open, setOpen] = useState<Exercise | null>(null), [any, setAny] = useState(false), [said, setSaid] = useState('');
  if (isBlocked(p)) return <section className="wrap"><NeedsDoctor /></section>;
  const choose = (list: Region[]) => { setMake({ on: list }); setSaid(list.length ? `${names(sorted(list))} chosen` : 'No muscles chosen'); };
  const toggle = (id: Region) => { const now = getUi().make.on; choose(now.includes(id) ? now.filter((r) => r !== id) : [...now, id]); };
  const take = (x: Exercise) => {
    if (items.some((i) => i.x === x.id)) setMake({ items: items.filter((i) => i.x !== x.id) });
    else if (items.length >= LIMITS.items) toast(`${LIMITS.items} exercises is the most`);
    else setMake({ items: [...items, { x: x.id, ...doseFor(p, x, !items.length) }] });
  };
  /** Replaces the list, with a way back if there was one. */
  const fill = (next: Region[], random: boolean, text = '', from: Partial<Make> = {}) => {
    const old = getUi().make, found = suggest(p, next, random ? Math.random : undefined);
    // All there is for these muscles needs equipment the gym doesn't have, or a joint that hurts.
    if (!found.length) { toast(`Nothing for your ${inWords(next.map((r) => REGIONS[r].name.toLowerCase()))} fits your gym and joints. You can still add an exercise yourself.`); return; }
    setMake({ ...from, on: next, items: found });
    if (old.items.length) toast(text || 'New exercises chosen', { label: 'Undo', run: () => setUi({ make: old }) }); else if (text) toast(text);
    setSaid(`${count(found.length, 'exercise')} chosen`);
  };
  const { sets, time } = sizeOf(p, items);
  const taken = open && items.some((i) => i.x === open.id);
  return (
    <div className="wrap stack custom">
      <h1>Train any muscle</h1>
      <Tabs label="Plan" tabs={PLAN_TABS} now="custom" />
      <Saved p={p} />
      <div className="builder">
        <Mannequin on={on} point={point} onPick={toggle} onPoint={setPoint} />
        <div className="stack">
          <Panel on={on} point={point} onSet={choose} onToggle={toggle} onPoint={setPoint} onRandom={() => { const next = sorted(surprise(s)); fill(next, true, `${names(next)} today`, blankMake); }} />
          <Exercises p={p} on={on} items={items} onTake={take} onOpen={setOpen} onAny={() => setAny(true)} onPickForMe={() => fill(on, true)} />
          {(on.length > 0 || items.length > 0) && (
            <div className="bar glass" role="region" aria-label="Your workout">
              <Button label={make.id ? `Close ${make.name}` : 'Clear everything'} isIconOnly icon={<Icon icon="close" size="md" />} data-a="clearall" onClick={() => { const old = make; setUi({ make: blankMake }); toast(old.id ? `${old.name} closed` : 'Cleared', { label: 'Undo', run: () => setUi({ make: old }) }); }} />
              <p><b>{make.id ? make.name : items.length ? count(items.length, 'exercise') : count(on.length, 'muscle')}</b><span className="soft">{items.length ? `${make.id ? count(items.length, 'exercise') : count(sets, 'set')}, about ${time} min` : 'Now add exercises'}</span></p>
              {items.length ? <Button variant="primary" label="Review" data-a="review" onClick={() => go('review')} /> : <Button variant="primary" label="Choose for me" data-a="auto2" onClick={() => fill(on, false)} />}
            </div>
          )}
        </div>
      </div>
      <p className="soft credit">The body is made from BodyParts3D, © The Database Center for Life Science, <a href="licenses/muscle-figure.txt" target="_blank" rel="noreferrer">CC BY 4.0, adapted</a>.</p>
      <p className="sr" role="status">{said}</p>
      {any && <Picker p={p} used={items.map((i) => i.x)} like={on.length ? REGIONS[sorted(on)[0]].muscle : undefined} onClose={() => setAny(false)} onPick={take} />}
      {open && (
        <Sheet label={open.name} onClose={() => setOpen(null)}>
          {(close) => (
            <>
              <div className="between"><h1 className="small">{open.name}</h1><Button label="Close" isIconOnly icon={<Icon icon="close" size="md" />} data-a="close" onClick={close} /></div>
              <p className="num dose">{doseText(doseFor(p, open), open)}</p>
              {irritates(p, open).length > 0 && <p className="tip">{irritatesText(irritates(p, open))}.</p>}
              <HowTo x={open} />
              <Big className="gap" variant={taken ? 'secondary' : 'primary'} label={taken ? 'Remove from workout' : 'Add to workout'} data-a="take" onClick={() => { take(open); close(); }} />
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
