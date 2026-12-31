import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { Big, NumberBox, Tabs, UnitSwitch } from '../components/bits';
import { LineChart } from '../components/Chart';
import { CountUp } from '../components/CountUp';
import { change, entries, inUnit, lengthUnit, showLength, SITES, sizes, smooth, toCm, weights, type Point } from '../logic/body';
import { iso, shortDate } from '../logic/dates';
import { toKg } from '../logic/log';
import type { AppState, Site } from '../types';
import { deleteBody, saveBody, toast, useApp } from '../store';

export const TRACK: [string, string][] = [['progress', 'Lifting'], ['body', 'Body']];
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 10) / 10)}`;

function LogForm({ s }: { s: AppState }) {
  const { unit } = s.p, now = iso(new Date()), [day, setDay] = useState(now), had = s.b[day]?.del ? undefined : s.b[day];
  const [typed, setTyped] = useState<Record<string, number | null>>({}), [wrong, setWrong] = useState('');
  const saved = (k: string) => (k === 'w' ? (had?.w == null ? null : inUnit(had.w, unit)) : had?.m[k as Site] == null ? null : Number(showLength(had.m[k as Site]!, unit)));
  const value = (k: string) => (k in typed ? typed[k] : saved(k)), set = (k: string) => (v: number | null) => { setWrong(''); setTyped({ ...typed, [k]: v }); };
  const save = () => {
    const v = value('w'), w = v == null ? null : 'w' in typed ? toKg(String(v), unit) : had!.w, m: Partial<Record<Site, number>> = {};
    for (const [k] of SITES) { const n = value(k); if (n != null) m[k] = k in typed ? toCm(n, unit) : had!.m[k]!; }
    if (w == null && !Object.keys(m).length) return setWrong('Enter your weight or a measurement.');
    if (w != null && (w < 20 || w > 400)) return setWrong('Check the weight. It looks too high or too low.');
    const bad = SITES.find(([k]) => m[k] != null && (m[k]! < 5 || m[k]! > 300));
    if (bad) return setWrong(`Check the ${bad[1].toLowerCase()} measurement. It looks too high or too low.`);
    saveBody(day, { w, m });
    setTyped({});
    setDay(now);
    toast('Saved');
  };
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <h2>Log your body</h2>
      <label className="field"><span>Date</span><input id="bday" type="date" max={now} value={day} onChange={(e) => { if (e.target.value && e.target.value <= now) { setDay(e.target.value); setTyped({}); setWrong(''); } }} /></label>
      <div className="field gap"><div className="named"><label htmlFor="bw-w">Weight</label><UnitSwitch unit={unit} /></div><NumberBox id="bw-w" className="hero-num" label={`Weight, ${unit}`} placeholder="0" value={value('w')} onValue={set('w')} /></div>
      <details className="sizes"><summary>Measurements</summary>
        {SITES.map(([k, name, how]) => <label className="size" key={k}><span><b>{name}</b><span className="soft">{how}</span></span><NumberBox id={`bm-${k}`} label={`${name}, ${lengthUnit(unit)}`} placeholder={lengthUnit(unit)} value={value(k)} onValue={set(k)} /></label>)}
      </details>
      <p role="alert" className="wrong" hidden={!wrong}>{wrong}</p>
      <Big className="gap" type="submit" label="Save" data-a="savebody" />
    </form>
  );
}

export function BodyLog() {
  const s = useApp(), { unit } = s.p, [picked, setPicked] = useState<'w' | Site>('w'), [all, setAll] = useState(false);
  const list = entries(s).reverse(), w = weights(s), of = (k: 'w' | Site): Point[] => (k === 'w' ? w.map((p) => ({ d: p.d, v: inUnit(p.v, unit) })) : sizes(s, k).map((p) => ({ d: p.d, v: Number(showLength(p.v, unit)) })));
  const has = SITES.filter(([k]) => sizes(s, k).length), pick = picked === 'w' ? (w.length || !has.length ? 'w' : has[0][0]) : has.some(([k]) => k === picked) ? picked : 'w';
  const points = of(pick), moved = change(of('w')), u = pick === 'w' ? unit : lengthUnit(unit), name = pick === 'w' ? 'Weight' : SITES.find((z) => z[0] === pick)![1];
  return (
    <div className="wrap stack">
      <h1>Your body</h1>
      <Tabs label="Progress" tabs={TRACK} now="body" />
      <div className="duo">
        {points.length ? (
          <div className="card">
            {w.length > 0 && <div className="lead"><Button className="quick" label="Log today" data-a="logbody" onClick={() => document.getElementById('bw-w')?.focus()} /><p className="num"><CountUp to={inUnit(w[w.length - 1].v, unit)} /><small> {unit}</small></p><p className="flush">{moved ? <><b>{signed(moved.by)} {unit}</b> over {moved.days} days, from your weekly average</> : 'Weigh in for a week to see your trend'}</p></div>}
            {has.length > 0 && <div className="chips" role="group" aria-label="Chart">{w.length > 0 && <ToggleButton label="Weight" isPressed={pick === 'w'} onPressedChange={() => setPicked('w')} />}{has.map(([k, n]) => <ToggleButton key={k} label={n} data-site={k} isPressed={pick === k} onPressedChange={() => setPicked(k)} />)}</div>}
            <p className="soft" style={{ margin: '16px 0 8px' }}>{pick === 'w' && points.length > 1 ? <>Dots are weigh-ins. The line is your weekly average, now <b>{Math.round(smooth(points).pop()!.v * 10) / 10} {unit}</b></> : `${name}, ${u}`}</p>
            <LineChart key={pick} points={points} line={pick === 'w' && points.length > 1 ? smooth(points) : undefined} dated label={`${name}, now ${points[points.length - 1].v} ${u}`} />
          </div>
        ) : (
          <div className="card empty"><h2>Start with today’s weight</h2><p className="flush">Weigh yourself in the morning, before eating. Measure once every two weeks, at the same time of day.</p></div>
        )}
        <LogForm s={s} />
      </div>
      {has.length > 0 && (
        <>
          <h2 className="over">Measurements</h2>
          <div className="card list">
            {has.map(([k, n]) => { const p = of(k), first = p[0], last = p[p.length - 1]; return <div className="row flat" key={k}><span><b>{n}</b><span className="soft">{p.length > 1 ? `${signed(last.v - first.v)} ${lengthUnit(unit)} since ${shortDate(first.d)}` : `Measured ${shortDate(last.d)}`}</span></span><span className="num">{last.v} {lengthUnit(unit)}</span></div>; })}
          </div>
        </>
      )}
      {list.length > 0 && (
        <>
          <h2 className="over">History</h2>
          <div className="card list">
            {list.slice(0, all ? 400 : 8).map((e) => { const text = [e.w != null && `${inUnit(e.w, unit)} ${unit}`, ...SITES.filter(([k]) => e.m[k] != null).map(([k, n]) => `${n.toLowerCase()} ${showLength(e.m[k]!, unit)}`)].filter(Boolean).join(', '); return <div className="row flat" key={e.d}><span><b>{shortDate(e.d)}</b><span className="soft">{text}</span></span><Button label={`Delete ${shortDate(e.d)}`} variant="ghost" data-delbody={e.d} onClick={() => deleteBody(e)}>Delete</Button></div>; })}
          </div>
          {list.length > 8 && !all && <Button label={`Show all ${list.length}`} width="100%" onClick={() => setAll(true)} />}
        </>
      )}
    </div>
  );
}
