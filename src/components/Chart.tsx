import { useEffect, useRef, useState } from 'react';
import type { Point } from '../logic/body';
import { fromIso, shortDate } from '../logic/dates';

/** A line over time. With `line`, the points are drawn faintly behind that smoother line. */
export function LineChart({ id, points, line, label, dated }: { id?: string; points: Point[]; line?: Point[]; label: string; dated?: boolean }) {
  const ref = useRef<SVGSVGElement>(null), [width, setWidth] = useState(0), H = 240;
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const o = new ResizeObserver(() => setWidth(box.clientWidth));
    o.observe(box);
    return () => o.disconnect();
  }, []);
  const main = line ?? points, values = points.map((p) => p.v), low = Math.min(...values), high = Math.max(...values), room = Math.max((high - low) * 0.2, high * (dated ? 0.01 : 0.05), 1), a = Math.max(0, low - room), b = high + room, z = points.length - 1;
  const time = (i: number) => fromIso(points[i].d).getTime(), part = (i: number) => (dated ? (time(i) - time(0)) / (time(z) - time(0)) : i / z);
  const x = (i: number) => (z > 0 ? 46 + part(i) * (width - 76) : width / 2), y = (v: number) => 22 + ((b - v) / (b - a)) * (H - 60), text = (v: number) => v.toFixed(Math.round(v * 10) % 10 ? 1 : 0);
  return (
    <svg id={id} className="chart" ref={ref} role="img" aria-label={label}>
      {width > 0 && points.length > 0 && (
        <>
          {[0, 0.5, 1].map((f) => { const v = a + (b - a) * f; return <g key={f}><line x1="46" x2={width} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x="0" y={y(v) + 5}>{b - a < 4 ? v.toFixed(1) : Math.round(v)}</text></g>; })}
          {line && points.map((p, i) => <circle key={i} className="faint" cx={x(i)} cy={y(p.v)} r="4"><title>{`${shortDate(p.d)}: ${text(p.v)}`}</title></circle>)}
          <polyline className="draw" pathLength="1" fill="none" stroke="var(--hot)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" points={main.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
          {!line && points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="5" fill="var(--hot)"><title>{`${shortDate(p.d)}: ${text(p.v)}`}</title></circle>)}
          {/* Below a falling line and above a rising one, so the number never sits on it. */}
          {!line && <text x={x(z)} y={y(main[z].v) + (z && main[z - 1].v > main[z].v ? 26 : -13)} textAnchor={z ? 'end' : 'middle'} className="latest">{text(main[z].v)}</text>}
          <text x="46" y={H - 4}>{shortDate(points[0].d)}</text>
          {z > 0 && <text x={width} y={H - 4} textAnchor="end">{shortDate(points[z].d)}</text>}
        </>
      )}
    </svg>
  );
}
