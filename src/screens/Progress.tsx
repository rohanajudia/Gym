import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Tabs } from '../components/bits';
import { LineChart } from '../components/Chart';
import { CountUp } from '../components/CountUp';
import { DAY_NAMES } from '../data/workouts';
import { iso, monday, fromIso, shortDate, today } from '../logic/dates';
import { countSets, doneSets, history, inWeek, isStalled, knownExercise, LB, live, sessionName, setsText, trend, volume } from '../logic/log';
import type { AppState, Session } from '../types';
import { TRACK } from './BodyLog';
import { deleteSession, go, setUi, useApp } from '../store';

// Rough weights, in kg
const THINGS: [number, string][] = [[500, 'a grand piano'], [1500, 'a family car'], [6000, 'an elephant'], [12000, 'a double-decker bus'], [41000, 'an empty Boeing 737'], [150000, 'a blue whale'], [420000, 'the International Space Station']];

function Lifted({ s }: { s: AppState }) {
  const { unit } = s.p, kg = live(s).reduce((n, t) => n + volume(t), 0);
  if (!kg) return null;
  const at = THINGS.findIndex((x) => x[0] > kg), next = THINGS[at], passed = THINGS[(at < 0 ? THINGS.length : at) - 1], shown = (v: number) => Math.round(unit === 'lb' ? v * LB : v), text = (v: number) => shown(v).toLocaleString();
  return (
    <div className="tons">
      <div className="num"><CountUp to={shown(kg)} /></div>
      <p>{unit} lifted so far{passed && `. That’s more than ${passed[1]}`}.{next && ` Next up: ${next[1]}, about ${text(next[0])} ${unit}.`}</p>
      {next && <ProgressBar label={`On the way to ${next[1]}`} isLabelHidden value={kg} max={next[0]} />}
    </div>
  );
}

function SixWeeks({ sessions }: { sessions: Session[] }) {
  const weeks = Array.from({ length: 6 }, (_, r) => { const d = monday(new Date()); d.setDate(d.getDate() - 7 * (5 - r)); return iso(d); });
  return (
    <div className="cal">
      <span />{DAY_NAMES.map((d) => <span key={d}>{d[0]}</span>)}
      {weeks.map((w) => [
        <span key={w}>{shortDate(w)}</span>,
        ...DAY_NAMES.map((name, day) => { const t = sessions.find((z) => z.day === day && iso(monday(fromIso(z.d))) === w); return <i key={w + day} className={t ? 'y' : ''} title={`${name}${t ? ', trained' : ''}`} />; }),
      ])}
    </div>
  );
}

export function Progress() {
  const s = useApp(), [picked, setPicked] = useState(''), { p } = s;
  const sessions = live(s).filter(countSets).sort((a, b) => (a.id < b.id ? 1 : -1));
  if (!sessions.length)
    return (
      <div className="wrap stack">
        <h1>Your progress</h1>
        <Tabs label="Progress" tabs={TRACK} now="progress" />
        <div className="card empty"><h2>Your first set starts the chart</h2><p>Log a workout and this page fills with your strength trend, best lifts, stalled lifts and session history.</p><Button label="Go to today" variant="primary" data-a="open" onClick={() => { setUi({ sel: today() }); go('train'); }} /></div>
      </div>
    );
  const ids = [...new Set(sessions.flatMap((t) => Object.keys(t.sets).filter((k) => doneSets(t, k).length)))].filter((id) => knownExercise(s, id));
  const id = ids.includes(picked) ? picked : [...ids].sort((a, b) => history(s, b).length - history(s, a).length)[0], x = knownExercise(s, id)!;
  const week = sessions.filter(inWeek), stalled = ids.filter((i) => isStalled(s, i)), extra = week.filter((t) => t.items).length;
  /** The same exercises again, with the weights left to what was lifted since. */
  const again = (t: Session) => { setUi({ make: { id: t.from && p.custom[t.from] ? t.from : null, name: sessionName(t), on: [], items: t.items!.filter((i) => !knownExercise(s, i.x)?.gone).map(({ x, n, lo, hi, r }) => ({ x, n, lo, hi, r })) } }); go('review'); };
  return (
    <div className="wrap stack">
      <h1>Your progress</h1>
      <Tabs label="Progress" tabs={TRACK} now="progress" />
      <Lifted s={s} />
      <div className="nums">
        <div className="card"><span className="num">{new Set(week.filter((t) => !t.items).map((t) => t.day)).size}/{p.days.length}</span>workouts this week{extra > 0 && `, and ${extra} of your own`}</div>
        <div className="card"><span className="num">{week.reduce((n, t) => n + countSets(t), 0)}</span>set{week.reduce((n, t) => n + countSets(t), 0) === 1 ? '' : 's'} this week</div>
        <div className="card"><span className="num">{sessions.length}</span>workouts in total</div>
      </div>
      {stalled.length > 0 && <div className="notice"><p><b>Stalled for three sessions: {stalled.map((i) => knownExercise(s, i)!.name.toLowerCase()).join(', ')}.</b> Check sleep and food first. Then cut the weight 10% and rebuild, or swap the lift for 6–8 weeks.</p></div>}
      <div className="duo">
        <div className="card">
          <select id="chx" aria-label="Exercise" value={id} onChange={(e) => setPicked(e.target.value)}>{ids.map((i) => <option key={i} value={i}>{knownExercise(s, i)!.name}</option>)}</select>
          <p className="soft" style={{ margin: '16px 0 8px' }}>{trend(s, id).loaded ? `Estimated one-rep max, ${p.unit}` : x.hold ? 'Longest hold, seconds' : 'Best set, reps'}</p>
          <LineChart key={id} id="chart" points={trend(s, id).points} label={`Trend for ${x.name}`} />
        </div>
        <div className="card"><h2>Last six weeks</h2><SixWeeks sessions={sessions} /></div>
      </div>
      <h2 className="over">Workouts</h2>
      <div className="card list">
        {sessions.slice(0, 60).map((t) => (
          <details className="past" key={t.id} data-h={t.id}>
            <summary><span>{sessionName(t)}<br /><span className="soft">{shortDate(t.d)}, {countSets(t)} set{countSets(t) === 1 ? '' : 's'}{t.sec ? `, ${Math.max(1, Math.round(t.sec / 60))} min` : ''}</span></span></summary>
            {Object.keys(t.sets).filter((k) => doneSets(t, k).length).map((k) => <div key={k} style={{ marginBottom: 8 }}><b>{knownExercise(s, k)?.name}</b><br /><span className="soft">{setsText(t, k, p.unit)}</span></div>)}
            <div className="acts pastacts">{t.items && <Button label="Do it again" data-again={t.id} onClick={() => again(t)} />}<Button label="Delete workout" data-del={t.id} onClick={() => deleteSession(t)} /></div>
          </details>
        ))}
      </div>
    </div>
  );
}
