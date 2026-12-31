import { useId } from 'react';
import aside from '../body/aside.webp';
import outlines from '../body/outlines.json';
import lit from '../body/lit.webp';
import plain from '../body/plain.webp';
import { REGIONS, type Region } from '../data/regions';
import type { Side } from '../gl/mannequin';

const MAP = outlines as Record<Side, Partial<Record<Region, string>>>;
/** The side that shows a muscle best. */
export const sideFor = (id: Region): Side => (REGIONS[id].side === 'back' ? 'back' : 'front');
/** Whether a side shows it well enough to stay on. */
export const isOn = (side: Side, id: Region) => [side, 'both'].includes(REGIONS[id].side);
const names = (list: Region[]) => list.map((id) => REGIONS[id].name.toLowerCase()).join(', ');

interface Props {
  side: Side;
  /** The muscles that are trained, and those that help. */
  on: Region[];
  some?: Region[];
  point?: Region | null;
  /** Makes the muscles tappable. */
  onPick?: (id: Region, e: React.PointerEvent) => void;
  onPoint?: (id: Region | null, e: React.PointerEvent) => void;
}

/** The figure as a flat picture, with the lit muscles cut out of a second one. Shown while the 3D figure loads, instead of it where a phone can't draw it, and small on cards. */
export function MuscleMap({ side, on, some = [], point, onPick, onPoint }: Props) {
  const uid = useId(), at = side === 'back' ? -400 : 0, all = Object.entries(MAP[side]) as [Region, string][], worked = on.filter((id) => MAP[side][id]);
  // The arms cover this one from the front, so by itself it is shown from an angle.
  if (!onPick && side === 'front' && on.length === 1 && on[0] === 'serratus') return <img className="muscles" src={aside} width="240" height="600" alt="The body turned to one side. Lit: serratus" />;
  // The big map keeps every muscle ready, so that they fade in and out. A small one only holds what it shows.
  const drawn = onPick ? all : all.filter(([id]) => on.includes(id) || some.includes(id));
  // Small muscles lie on top. A wide band around every muscle, below them all, catches a finger that lands just beside it.
  const hits = onPick ? all.sort(([a], [b]) => REGIONS[b].size - REGIONS[a].size) : [], react = (id: Region) => ({
    'data-part': id, onPointerUp: (e: React.PointerEvent) => onPick?.(id, e),
    onPointerMove: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') onPoint?.(id, e); }, onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') onPoint?.(null, e); },
  });
  return (
    <svg className="muscles" viewBox="0 0 400 1000" role="img" aria-label={`${side === 'front' ? 'Front' : 'Back'} of the body. ${worked.length ? `Lit: ${names(worked)}` : 'Nothing lit'}`}>
      <image href={plain} x={at} width="800" height="1000" />
      {drawn.map(([id, d]) => (
        <g key={id}>
          <clipPath id={uid + id}><path d={d} /></clipPath>
          <image className="glow" href={lit} x={at} width="800" height="1000" clipPath={`url(#${uid}${id})`} style={{ opacity: on.includes(id) ? 1 : some.includes(id) ? 0.42 : 0 }} />
        </g>
      ))}
      {hits.map(([id, d]) => <path key={id} d={d} className="near" {...react(id)} />)}
      {hits.map(([id, d]) => <path key={id} d={d} className={`hit${point === id ? ' at' : ''}${REGIONS[id].size < 2 ? ' small' : ''}`} {...react(id)} />)}
    </svg>
  );
}

/** Front and back side by side: what an exercise trains, and what helps. */
export const Worked = ({ on, some }: { on: Region[]; some?: Region[] }) => <div className="bothsides"><MuscleMap side="front" on={on} some={some} /><MuscleMap side="back" on={on} some={some} /></div>;
