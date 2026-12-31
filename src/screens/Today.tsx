import { useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Barbell } from '../components/Barbell';
import { HowTo, Still } from '../components/Demo';
import { Both } from '../components/Muscles';
import { Alternatives, Big, Choice, NeedsDoctor, Points, Sheet } from '../components/bits';
import { DAY_NAMES, shortDay } from '../data/workouts';
import { iso, today } from '../logic/dates';
import { doneCount, live, planOn, progressOf, sessionName, sessionOn, show, streak, streakGoal, target } from '../logic/log';
import { about, coolList, coolTime, dose, isBlocked, isSetUp, minutes, nextDay, titleOf, warmList, warmTime, weekNo, workoutOn } from '../logic/plan';
import figure from '../body/thumb.webp';
import type { AppState, Item, Ready } from '../types';
import { editSession, focusOn, go, setUi, useApp, useUi } from '../store';
import { openEditor } from './Editor';
import { resumeSetup } from './Setup';
import { begin } from './Workout';

export function WeekBar({ s, sel }: { s: AppState; sel: number }) {
  return (
    <div className="strip" role="group" aria-label="Choose a day">
      {DAY_NAMES.map((name, d) => {
        const w = workoutOn(s.p, d), { done, total } = progressOf(s, d, w ? planOn(s, d) : []), now = d === today(), full = total > 0 && done >= total;
        return (
          <button key={d} className={`${w ? '' : 'free'}${now ? ' now' : ''}`} data-day={d} aria-pressed={d === sel} onClick={() => { setUi({ sel: d }); focusOn(`[data-day="${d}"]`); }}
            aria-label={`${name}${now ? ', today' : ''}: ${w ? `${titleOf(w)}, ${done} of ${total} sets done` : 'rest day'}`}>
            <span>{shortDay(d)}</span>
            <i className={!w ? 'off' : full ? 'full' : ''} style={{ '--f': total ? done / total : 0 }} />
            <small>{w ? w.name : 'Rest'}</small>
          </button>
        );
      })}
    </div>
  );
}

/** Swipe left or right on the poster to change day. */
function useSwipe(sel: number) {
  const from = useRef<[number, number] | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { from.current = [e.touches[0].clientX, e.touches[0].clientY]; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!from.current) return;
      const x = e.changedTouches[0].clientX - from.current[0], y = e.changedTouches[0].clientY - from.current[1];
      from.current = null;
      if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) setUi({ sel: (sel + (x < 0 ? 1 : 6)) % 7 });
    },
  };
}

function Details({ s, day, q, onClose }: { s: AppState; day: number; q: number; onClose: () => void }) {
  const items = planOn(s, day), e = items.find((z) => z.q === q), w = workoutOn(s.p, day);
  if (!e || !w) return null;
  return (
    <Sheet label="Exercise details" onClose={onClose}>
      {(close) => (
        <>
          <h1 className="small">{e.x.name}</h1>
          <p className="soft">{about(e.x)}</p>
          <p className="num" style={{ fontSize: 'var(--t5)' }}>{dose(e)}, rest {e.r} s</p>
          <p className="tip">{target(s, day, e).why}</p>
          <HowTo x={e.x} />
          <h2>Alternatives</h2>
          <Alternatives p={s.p} item={e} workoutId={w.id} all={items} />
          <Big className="gap" variant="secondary" label="Close" data-a="close" onClick={close} />
        </>
      )}
    </Sheet>
  );
}

function Row({ s, day, e, onOpen }: { s: AppState; day: number; e: Item; onOpen: () => void }) {
  const n = doneCount(s, day, e), goal = target(s, day, e);
  return (
    <button className="row x" data-info={e.q} onClick={onOpen}>
      <Still x={e.x} />
      <span><b>{e.x.name}</b><span className="soft">{n ? `${n} of ${e.n} sets done` : goal.w ? `${e.x.muscle}, aim for ${show(goal.w, s.p.unit)} ${s.p.unit}` : about(e.x)}</span></span>
      <span className="num">{n >= e.n ? '✓' : dose(e)}</span>
    </button>
  );
}

function RestCards({ next }: { next: string }) {
  return (
    <div className="trio">
      <div className="card"><h2>Why rest?</h2><p className="flush">Muscle is built between sessions. A full day off lets joints, tendons and sleep catch up before your next workout.</p></div>
      <div className="card"><h2>Do</h2><Points list={['Sleep 7–9 hours.', 'Walk for 20–40 minutes if you feel stiff. Keep it easy.', 'Eat as much protein as on training days.', 'Stretch for 10 minutes if you like.']} /></div>
      <div className="card"><h2>Skip</h2><Points list={['Lifting, “light” gym sessions and abs circuits.', 'Hard running or sport.', `Making up a missed workout. Pick up again on ${next}.`]} /></div>
    </div>
  );
}

/** Workouts outside the plan that were started today. */
function FreeToday({ s }: { s: AppState }) {
  const { work } = useUi(), list = live(s).filter((t) => t.items && (t.d === iso(new Date()) || t.id === work?.key)).sort((a, b) => (a.id < b.id ? -1 : 1));
  return list.map((t) => {
    const { done, total } = progressOf(s, t.id, planOn(s, t.id)), over = done >= total, on = work?.key === t.id;
    // One that was opened and left without a set is only shown while it is still in progress.
    if (!done && !on) return null;
    return (
      <div className="card between free" key={t.id} data-free={t.id}>
        <p className="flush"><b>{sessionName(t)}</b><br /><span className="soft">{over ? `Done, ${total} sets` : `${done} of ${total} sets done`}</span></p>
        <Button label={`${over ? 'See' : 'Continue'} ${sessionName(t)}`} onClick={() => { begin(t.id); go('workout'); }}>{over ? 'See it' : 'Continue'}</Button>
      </div>
    );
  });
}

export function Today() {
  const s = useApp(), { sel } = useUi(), [open, setOpen] = useState<number | null>(null), swipe = useSwipe(sel);
  const { p } = s;
  if (isBlocked(p)) return <section className="wrap"><NeedsDoctor /></section>;
  const w = workoutOn(p, sel), items = w ? planOn(s, sel) : [], week = weekNo(p), weeks = streak(s), next = nextDay(p, sel);
  const { done, total } = progressOf(s, sel, items), ready: Ready = sessionOn(s, sel)?.ready ?? 'ok';
  const name = w?.name ?? 'Rest day', focus = w?.focus ?? 'No gym';
  return (
    <div className="wrap stack">
      {!isSetUp(p) && (
        <div className="notice"><p><b>This is a beginner preview.</b> Answer a few questions to get your own plan.</p><Button label="Finish setup" data-a="setup" onClick={resumeSetup} /></div>
      )}
      <WeekBar s={s} sel={sel} />
      <section className="hero" {...swipe}>
        <Barbell plates={items.length} lit={items.filter((e) => doneCount(s, sel, e) >= e.n).length || 1} wide={{ yaw: 0.66, pitch: 0.13, distance: 6.8, x: 0.5, y: 0.06, look: 1.75 }} narrow={{ yaw: 0.95, pitch: 0.17, distance: 9.4, x: 0.06, y: 0.5, look: 1.9 }} />
        <div>
          <h1 className={name.length > 9 ? 'long' : undefined}>{name}</h1>
          <p className="sub">{focus[0].toUpperCase() + focus.slice(1)}</p>
          {w && (
            <div className="dock">
              <div className="facts">
                <div><b>{minutes(p, items)}</b><span>minutes</span></div>
                <div><b>{total}</b><span>sets</span></div>
                <div><b>{week}/8</b><span>{week === 8 ? 'deload week' : 'program week'}</span></div>
              </div>
              <Big label={done >= total ? 'Review workout' : done ? `Continue, ${done} of ${total} done` : sel === today() ? 'Start workout' : `Start ${DAY_NAMES[sel]}’s workout`} data-a="start" onClick={() => { begin(sel); go('workout'); }} />
            </div>
          )}
        </div>
      </section>
      <FreeToday s={s} />
      <a className="card anymuscle" href="#custom" data-a="custom"><img src={figure} width="72" height="96" alt="" loading="lazy" /><span><b>Train any muscle</b><span className="soft">Pick muscles on a 3D body and build a workout from them, on any day.</span></span></a>
      {weeks > 0 && <div className="card streak"><span className="num">{weeks}</span><span><b>week{weeks > 1 ? 's' : ''} in a row</b><br /><span className="soft">with {streakGoal(s)} or more workouts</span></span></div>}
      {!w ? <RestCards next={DAY_NAMES[next]} /> : (
        <div className="duo">
          <div className="stack">
            <div className="card list">{items.map((e) => <Row key={e.x.id} s={s} day={sel} e={e} onOpen={() => setOpen(e.q)} />)}</div>
            <Button label="Edit this workout" width="100%" data-a="edit" onClick={() => openEditor(w.id, sel, 'train')} />
          </div>
          <div className="stack">
            <div className="card">
              <h2>How do you feel?</h2>
              <Choice<Ready> label="How do you feel?" options={[['ok', 'Ready'], ['sore', 'Sore'], ['pain', 'Joint pain']]} value={ready} onPick={(v) => editSession(sel, (t) => { t.ready = v; })} />
              {ready === 'sore' && <p className="after">One set is removed from the longer exercises. If soreness still changes how you move after the warm-up, train another day.</p>}
              {ready === 'pain' && <p className="after"><b>Don’t train through joint pain.</b> Swap to a pain-free lift, keep it light, or stop. See a professional if it is sharp, swollen or lasts over 2 weeks.</p>}
            </div>
            <div className="card worked"><div><h2>Muscles today</h2><p className="flush">{w.muscles}</p></div><Both p={p} ids={items.map((e) => e.x.id)} /></div>
            <div className="card"><h2>Why this order?</h2><p className="flush">{w.why}</p></div>
            <div className="card">
              <h2>Warm up, then cool down</h2>
              <p className="soft">{warmTime(p)} before. The guided workout ticks these off with you.</p>
              <Points list={warmList(p, w.kind)} />
              <p className="soft" style={{ marginTop: 12 }}>{coolTime(p)} after</p>
              <Points list={coolList(p, w.kind)} />
            </div>
          </div>
        </div>
      )}
      {open != null && <Details s={s} day={sel} q={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
