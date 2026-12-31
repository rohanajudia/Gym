// What an exercise trains, shown on the figure. Loaded when it is needed, because the figure's pictures are not part of the first download.
import { REGION_IDS } from '../data/regions';
import { infoOf, listed, names, trained } from '../logic/custom';
import type { Exercise, Profile } from '../types';
import { Cues, Points } from './bits';
import { MuscleMap, sideFor, Worked } from './MuscleMap';

/** Front and back, with everything a list of exercises trains lit and what helps dimmed. */
export function Trained({ p, ids }: { p: Profile; ids: string[] }) {
  const { main, help } = trained(p, ids);
  return <Worked on={main} some={help} />;
}
/** The side of the body that shows an exercise's main muscle, as a thumbnail. */
export function Target({ x }: { x: Exercise }) {
  const { main, help } = infoOf(x);
  return <MuscleMap side={sideFor(main[0] ?? REGION_IDS[0])} on={main} some={help} />;
}

export function Facts({ x }: { x: Exercise }) {
  const { main, help, needs, skill } = infoOf(x), rows: [string, string][] = [['Trains', names(main)]];
  if (help.length) rows.push(['Also works', names(help)]);
  rows.push(['Equipment', needs.length ? listed(needs) : 'None']);
  if (skill) rows.push(['Level', skill]);
  return (
    <div className="anatomy">
      <Worked on={main} some={help} />
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}

/** Muscles, equipment, steps, mistakes and safety. */
export default function Anatomy({ x }: { x: Exercise }) {
  const { mistakes, safety } = infoOf(x);
  return (
    <>
      <Facts x={x} />
      {x.cue ? <><h3>Steps</h3><Cues x={x} plain /></> : <Cues x={x} />}
      {x.avoid && <><h3>Common mistakes</h3><Points list={[x.avoid, ...mistakes]} /></>}
      {safety.length > 0 && <><h3>Stay safe</h3><Points list={safety} /></>}
    </>
  );
}
