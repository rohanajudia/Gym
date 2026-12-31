import { useState } from 'react';
import { HowTo, Still } from '../components/Demo';
import { Sheet, Tabs } from '../components/bits';
import { LIBRARY } from '../data/exercises';
import { about, irritates, irritatesText } from '../logic/plan';
import type { Exercise, Muscle } from '../types';
import { useApp } from '../store';

const GROUPS: [string, Muscle[]][] = [['Chest', ['Chest']], ['Back', ['Back']], ['Shoulders', ['Front delts', 'Side delts', 'Rear delts']], ['Arms', ['Biceps', 'Triceps']], ['Legs', ['Quads', 'Hamstrings', 'Glutes', 'Calves']], ['Abs', ['Abs', 'Core']]];
export const LEARN: [string, string][] = [['library', 'Exercises'], ['guide', 'Training guide']];

export function Library() {
  const { p } = useApp(), [group, setGroup] = useState(''), [find, setFind] = useState(''), [open, setOpen] = useState<Exercise | null>(null);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean), muscles = GROUPS.find((g) => g[0] === group)?.[1];
  const list = [...Object.values(LIBRARY), ...Object.values(p.own).filter((x) => !x.gone)].filter((x) => (!muscles || muscles.includes(x.muscle)) && words.every((w) => `${x.name} ${x.muscle} ${x.kind}`.toLowerCase().includes(w)));
  const hurts = open ? irritates(p, open) : [];
  return (
    <div className="wrap stack">
      <h1>Learn the lifts</h1>
      <Tabs label="Guide" tabs={LEARN} now="library" />
      <input id="find" type="search" aria-label="Search exercises" placeholder="Search exercises" value={find} onChange={(e) => setFind(e.target.value)} />
      <div className="chips" role="group" aria-label="Body part">{GROUPS.map(([g]) => <button key={g} data-group={g} aria-pressed={group === g} onClick={() => setGroup(group === g ? '' : g)}>{g}</button>)}</div>
      <p className="soft flush" role="status">{list.length} exercise{list.length === 1 ? '' : 's'}</p>
      <div className="cards">
        {list.map((x) => <button className="lift" key={x.id} data-x={x.id} onClick={() => setOpen(x)}><Still x={x} /><b>{x.name}</b><span className="soft">{x.muscle}</span></button>)}
      </div>
      {open && (
        <Sheet label={open.name} onClose={() => setOpen(null)}>
          <h1 className="small">{open.name}</h1>
          <p className="soft">{about(open)}</p>
          {hurts.length > 0 && <p className="tip">{irritatesText(hurts)}.</p>}
          <HowTo x={open} />
          <button className="go big gap" data-a="close" onClick={() => setOpen(null)}>Close</button>
        </Sheet>
      )}
    </div>
  );
}
