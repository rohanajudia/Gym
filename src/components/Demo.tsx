import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { bestFrame, drawMove, frameOf, hasDemo, repAt } from '../demo/draw';
import type { Exercise } from '../types';
import { Cues } from './bits';
import { One } from './Muscles';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Thumbnails that were drawn before. A long list shows the same ones again and again. */
const stills = new Map<string, string>();
const still = (id: string) => { const old = stills.get(id), made = old ?? drawMove(id, bestFrame(id)); if (!old) stills.set(id, made); return made; };
/** One frame of the exercise, used as a thumbnail. Exercises people add themselves show the muscle instead. */
export const Still = memo(({ x: { id }, x }: { x: Exercise }) => (hasDemo(id) ? <svg className="fig" viewBox={frameOf(id)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: still(id) }} /> : <span className="fig own" aria-hidden="true"><One x={x} /></span>));

/** The exercise performed on a loop, with buttons to pause it and to look at the start or the end of a rep. */
export function Demo({ x }: { x: Exercise }) {
  const svg = useRef<SVGSVGElement>(null), clock = useRef(0), [show, setShow] = useState<'play' | 'start' | 'end'>(() => (calm() ? 'end' : 'play'));
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    if (show !== 'play' || x.hold) { el.innerHTML = drawMove(x.id, show === 'start' ? 0 : 1); return; }
    let frame = 0, last = 0, drawn = 0, seen = true;
    const step = (now: number) => {
      if (last) clock.current += Math.min(60, now - last);
      last = now;
      // Thirty pictures a second look smooth and save battery.
      if (now - drawn > 30) { drawn = now; el.innerHTML = drawMove(x.id, repAt(clock.current)); }
      frame = seen ? requestAnimationFrame(step) : 0;
    };
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen && !frame) frame = requestAnimationFrame(step); });
    watch.observe(el);
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [show, x]);
  if (!hasDemo(x.id)) return null;
  return (
    <div className="demo">
      <svg ref={svg} className="fig" viewBox={frameOf(x.id)} role="img" aria-label={`${x.name}, shown by a figure with the ${x.muscle.toLowerCase()} lit`} />
      {!x.hold && (
        <div className="demoacts">
          <Button label={show === 'play' ? 'Pause' : 'Play'} data-demo="play" onClick={() => setShow(show === 'play' ? 'end' : 'play')} />
          <ToggleButton label="Start" data-demo="start" isPressed={show === 'start'} onPressedChange={() => setShow('start')} />
          <ToggleButton label="End" data-demo="end" isPressed={show === 'end'} onPressedChange={() => setShow('end')} />
        </div>
      )}
    </div>
  );
}

// If it can't be fetched, the steps are still there.
const Anatomy = lazy(() => import('./Anatomy').catch(() => ({ default: Cues })));
/** Everything that explains one exercise: the demonstration, its muscles and equipment, the steps, mistakes, safety and videos of it. */
export const HowTo = ({ x }: { x: Exercise }) => (
  <>
    <Demo x={x} />
    <Suspense fallback={<Cues x={x} />}><Anatomy x={x} /></Suspense>
    <a className="video" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`how to ${x.name} proper form`)}`} target="_blank" rel="noreferrer">Find a video on YouTube</a>
  </>
);
