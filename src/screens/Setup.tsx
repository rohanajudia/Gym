import { useEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Barbell } from '../components/Barbell';
import { ReminderCard } from '../components/Reminders';
import { Big, Choice, NeedsDoctor, Points, WeightBox } from '../components/bits';
import { BackupCard } from '../components/Backup';
import { DayPicker } from '../components/DayPicker';
import { QUESTIONS, type Question } from '../data/questions';
import { shortDay, splitFor } from '../data/workouts';
import { today } from '../logic/dates';
import { show } from '../logic/log';
import { isBlocked, isSetUp, levelOf, planNotes } from '../logic/plan';
import type { Profile } from '../types';
import { editProfile, focusOn, getApp, getUi, go, setUi, useApp, useUi } from '../store';

const LAST = QUESTIONS.length; // the body-weight step comes after the questions

const answerOf = (p: Profile, q: Question): string | string[] | undefined => (q.k === 'goal' ? p.goal : q.k === 'days' ? undefined : p.a[q.k]);
function answerText(p: Profile, q: Question): string {
  if (q.k === 'days') return p.days.map(shortDay).join(', ');
  const v = answerOf(p, q), name = (x: string) => q.o.find((o) => o[0] === x)?.[1] ?? '';
  return Array.isArray(v) ? v.map(name).join(', ') || 'None' : v ? name(v) : q.multi ? 'None' : 'Not answered';
}

function advance() {
  const { editing, step } = getUi();
  setUi(editing ? { editing: false, step: null } : { step: (step ?? 0) + 1 });
  scrollTo(0, 0);
  focusOn('#qh');
}
function skip() { setUi({ step: null }); go('train'); }

function Welcome() {
  return (
    <div className="welcome">
      <Barbell plates={5} lit={2} wide={{ yaw: 1.1, pitch: 0.12, distance: 5.4, x: 0.56, y: 0.04, look: 2 }} narrow={{ yaw: 0.98, pitch: 0.16, distance: 10.6, x: 0, y: 0.42, look: 1.8 }} />
      <div>
        <h1>Your days. Your plan.</h1>
        <p className="lead">Pick your training days, answer a few quick questions and get a plan built around you.</p>
        <Big label="Build my plan" data-a="meet" onClick={() => { setUi({ welcomed: true }); scrollTo(0, 0); }} />
        <div className="center"><Button label="Look around first" variant="ghost" data-a="skip" onClick={skip} /></div>
      </div>
    </div>
  );
}

function LoadedBar({ n }: { n: number }) {
  return (
    <div className="load" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={LAST + 1} aria-valuenow={n}>
      {Array.from({ length: n }, (_, i) => <i key={i} style={{ '--i': i }} />)}
    </div>
  );
}

const Scores = ({ p }: { p: Profile }) => (
  <>
    {levelOf(p).parts.map(([label, points, max]) => (
      <ProgressBar className="score" key={label} label={label} value={points} max={max} hasValueLabel formatValueLabel={() => `${points} of ${max}`} />
    ))}
    <p className="soft flush">Intermediate needs 5 of 9 points, at least 3 months of lifting and recent training.</p>
  </>
);

function Question({ q, p }: { q: Question; p: Profile }) {
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (q.k === 'days') return <div className="opts"><DayPicker days={p.days} onChange={(days) => editProfile((d) => { d.days = days; })} /><Choice<Profile['style']> label="Schedule" options={[['auto', 'Suggested split'], ['parts', 'By body part']]} value={p.style} onPick={(v) => editProfile((d) => { d.style = v; d.put = {}; })} /><p className="soft flush">{p.style === 'parts' && p.days.length === 2 ? 'Body-part days need three or more days a week.' : `${p.days.length} days: ${splitFor(p.days, p.style).name.toLowerCase()}`}</p></div>;
  const value = answerOf(p, q), key = q.k;
  const pick = (v: string) => {
    editProfile((d) => {
      if (key === 'goal') d.goal = v as Profile['goal'];
      else if (q.multi) {
        const list = (d.a[key] as string[] | undefined) ?? [];
        Object.assign(d.a, { [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
        if (key === 'flag') d.a.cleared = false;
      } else Object.assign(d.a, { [key]: v });
    });
    if (q.multi) return;
    // A short pause shows which answer was chosen before the next question.
    clearTimeout(timer.current);
    timer.current = window.setTimeout(advance, 220);
  };
  // The goal has a default, so it only looks chosen once the person has been here before.
  const fresh = key === 'goal' && p.a.time == null;
  return (
    <div className="opts">
      {q.o.map(([v, label]) => (
        <button key={v} data-q={q.k} data-v={v} aria-pressed={q.multi ? !!value?.includes(v) : !fresh && value === v} onClick={() => pick(v)}>{label}</button>
      ))}
    </div>
  );
}

/** The unit of every weight in the app. Measurements follow it. */
const Units = ({ p }: { p: Profile }) => <Choice<Profile['unit']> label="Weight unit" options={[['kg', 'Kilograms'], ['lb', 'Pounds']]} value={p.unit} onPick={(u) => editProfile((d) => { d.unit = u; })} />;

function Steps({ p, step, editing }: { p: Profile; step: number; editing: boolean }) {
  if (step > LAST)
    return (
      <div className="ask">
        <LoadedBar n={LAST + 1} />
        <p className="soft">Your level</p>
        <h1 className="result">{levelOf(p).intermediate ? 'Intermediate' : 'Beginner'}</h1>
        <div className="card"><Scores p={p} /></div>
        <div style={{ margin: '24px 0' }}><Points list={planNotes(p)} /></div>
        {isBlocked(p) ? <NeedsDoctor /> : <Big label="See my plan" data-a="open" onClick={() => { setUi({ step: null, sel: today() }); go('train'); }} />}
      </div>
    );
  const units = step === LAST, q = QUESTIONS[step];
  const back = () => { setUi(editing ? { editing: false, step: null } : { step: step - 1 }); scrollTo(0, 0); };
  const next = () => {
    if (!units && q.multi && !answerOf(p, q)) editProfile((d) => { Object.assign(d.a, { [q.k]: [] }); });
    advance();
  };
  const chosen = units ? [] : answerOf(p, q);
  const label = units ? (editing ? 'Save' : 'Show my level') : q.k === 'days' ? (editing ? 'Done' : 'Continue') : chosen?.length ? 'Continue' : q.k === 'miss' ? 'Nothing missing' : 'None of these';
  return (
    <div className="ask">
      <div className="askhead">
        {editing || step ? <Button label="Back" variant="ghost" data-a="back" onClick={back} /> : <span className="gapbox" />}
        <span className="soft">{editing ? '' : `${step + 1} of ${LAST + 1}`}</span>
        {editing ? <span className="gapbox" /> : <Button label="Skip for now" variant="ghost" data-a="skip" onClick={skip} />}
      </div>
      {editing ? <div style={{ height: 32 }} /> : <LoadedBar n={step} />}
      <h1 id="qh" tabIndex={-1}>{units ? 'What do you weigh?' : q.q}</h1>
      {units ? (
        <>
          <p className="soft hint">Optional. It sets your protein target.</p>
          <div className="opts">
            <Units p={p} />
            <WeightBox id="bw" label={`Body weight in ${p.unit}`} placeholder={`Body weight in ${p.unit}`} kg={p.bw} unit={p.unit} onKg={(v) => editProfile((d) => { d.bw = v; })} onEnter={next} />
          </div>
        </>
      ) : (
        <>
          {q.multi && <p className="soft hint">Choose all that apply.</p>}
          {q.k === 'days' && <p className="soft hint">Choose 2 to 6. Your plan rearranges itself around them.</p>}
          <Question key={q.k} q={q} p={p} />
        </>
      )}
      {(units || q.multi || q.k === 'days') && <Big label={label} data-a="next" onClick={next} />}
    </div>
  );
}

function You({ p }: { p: Profile }) {
  const edit = (step: number) => { setUi({ step, editing: true }); scrollTo(0, 0); };
  return (
    <section className="wrap stack">
      <h1>{levelOf(p).intermediate ? 'Intermediate' : 'Beginner'} lifter</h1>
      {isBlocked(p) ? <NeedsDoctor /> : <ReminderCard />}
      <div className="card units"><div><h2>Weights in kg or pounds</h2><p className="soft flush">Everything you logged is converted. You can also switch next to any weight.</p></div><Units p={p} /></div>
      <div className="duo">
        <div className="card">
          <h2>Your answers</h2>
          <div className="answers">
            {QUESTIONS.map((q, i) => <button className="row" key={q.k} data-edit={i} onClick={() => edit(i)}><span>{q.n}</span><b>{answerText(p, q)}</b></button>)}
            <button className="row" data-edit={LAST} onClick={() => edit(LAST)}><span>Body weight</span><b>{p.bw ? `${show(p.bw, p.unit)} ${p.unit}` : 'Not set'}</b></button>
          </div>
        </div>
        <div className="stack">
          <div className="card"><h2>What this changes</h2><Points list={planNotes(p)} /></div>
          <div className="card"><h2>How you scored</h2><Scores p={p} /></div>
          <BackupCard />
        </div>
      </div>
    </section>
  );
}

export function Setup() {
  const { p } = useApp(), { step, editing, welcomed } = useUi();
  if (step == null) return <You p={p} />;
  if (!step && !welcomed && !editing && !Object.keys(p.a).some((k) => k !== 'cleared')) return <Welcome />;
  return <Steps key={step} p={p} step={step} editing={editing} />;
}
/** Where setup should continue: the first question without an answer. */
export function resumeSetup() {
  const { p } = getApp(), at = QUESTIONS.findIndex((q) => (q.k === 'goal' || q.k === 'days' ? !Object.keys(p.a).length : p.a[q.k] == null));
  setUi({ step: isSetUp(p) ? null : Math.max(0, at), welcomed: true });
  go('assess');
}
