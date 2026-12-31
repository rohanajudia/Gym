import { useEffect, useRef, useState } from 'react';

/** A number that rolls to its value when it first shows and whenever it changes. */
export function CountUp({ to }: { to: number }) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, [v, setV] = useState(still ? to : to * 0.6), from = useRef(v);
  useEffect(() => {
    if (still) { setV(to); return; }
    const start = performance.now(), a = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / 700), next = a + (to - a) * (1 - (1 - t) ** 4);
      from.current = t < 1 ? next : to;
      setV(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, still]);
  const places = Number.isInteger(to) ? 0 : 1, text = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places });
  return <><span aria-hidden="true">{text(v)}</span><span className="sr">{text(to)}</span></>;
}
