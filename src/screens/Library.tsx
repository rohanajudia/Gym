import { useState } from 'react';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { HowTo, Still } from '../components/Demo';
import { Big, Sheet, Tabs } from '../components/bits';
import { LIBRARY } from '../data/exercises';
import { about, irritates, irritatesText } from '../logic/plan';
import type { Exercise, Muscle } from '../types';
import { useApp } from '../store';

const GROUPS: [string, Muscle[]][] = [['Chest', ['Chest', 'Serratus']], ['Back', ['Back', 'Traps', 'Lower back']], ['Shoulders', ['Front delts', 'Side delts', 'Rear delts', 'Rotator cuff']], ['Arms', ['Biceps', 'Triceps', 'Forearms']], ['Core', ['Abs', 'Core']], ['Hips', ['Glutes', 'Outer hips', 'Inner thighs', 'Hip flexors']], ['Legs', ['Quads', 'Hamstrings', 'Calves', 'Shins']]];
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
      <div className="chips" role="group" aria-label="Body part">{GROUPS.map(([g]) => <ToggleButton key={g} label={g} data-group={g} isPressed={group === g} onPressedChange={(on) => setGroup(on ? g : '')} />)}</div>
      <p className="soft flush" role="status">{list.length} exercise{list.length === 1 ? '' : 's'}</p>
      <div className="cards">
        {list.map((x) => <button className="lift" key={x.id} data-x={x.id} onClick={() => setOpen(x)}><Still x={x} large /><b>{x.name}</b><span className="soft">{x.muscle}</span></button>)}
      </div>
      <p className="soft credit"><a href="https://repdb.co" target="_blank" rel="nofollow noreferrer">Exercise data by RepDB (repdb.co)</a>. <a href="licenses/exercise-pictures.txt" target="_blank" rel="noreferrer">Changes and terms of the pictures</a>.</p>
      {open && (
        <Sheet label={open.name} onClose={() => setOpen(null)}>
          {(close) => (
            <>
              <h1 className="small">{open.name}</h1>
              <p className="soft">{about(open)}</p>
              {hurts.length > 0 && <p className="tip">{irritatesText(hurts)}.</p>}
              <HowTo x={open} />
              <Big className="gap" variant="secondary" label="Close" data-a="close" onClick={close} />
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
