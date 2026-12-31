import { lazy, Suspense, useEffect, useRef, useState, type FC, type ReactNode } from 'react';
import type { Exercise, Profile } from '../types';

const load = () => import('./Anatomy');
/** A part of that file. Without a connection the first time, there is simply no picture. */
const part = <P,>(pick: (m: Awaited<ReturnType<typeof load>>) => FC<P>) => lazy<FC<P>>(() => load().then((m) => ({ default: pick(m) }), () => ({ default: () => null })));
const Trained = part((m) => m.Trained), Target = part((m) => m.Target);

/** Draws its contents once they are about to be seen. */
function Near({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !box.current) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '200px' });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [near]);
  return <span className={className} ref={box}>{near && <Suspense fallback={null}>{children}</Suspense>}</span>;
}

/** The body from both sides, with the muscles these exercises train lit. */
export const Both = ({ p, ids }: { p: Profile; ids: string[] }) => <Near className="bothbox"><Trained p={p} ids={ids} /></Near>;
/** The side that shows what one exercise trains. */
export const One = ({ x }: { x: Exercise }) => <Near className="onebox"><Target x={x} /></Near>;
