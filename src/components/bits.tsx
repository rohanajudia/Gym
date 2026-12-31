import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { irritates, irritatesText, hasGear } from '../logic/plan';
import { show, toKg, toNumber } from '../logic/log';
import type { Exercise, Item, Profile, Unit } from '../types';
import { editProfile, getUi, hideToast, setWork, toast, useToast } from '../store';

export const Points = ({ list }: { list: string[] }) => <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>;

/** A full-width button. Red unless told otherwise, and there is one red one on a screen. */
export const Big = ({ className = '', ...rest }: ButtonProps) => <Button variant="primary" size="lg" width="100%" className={`big ${className}`} {...rest} />;

/** A few options side by side, with one chosen or none yet. */
export function Choice<T extends string>({ options, value, onPick, label }: { options: [T, string][]; value?: T; onPick: (v: T) => void; label: string }) {
  return (
    <SegmentedControl label={label} value={value ?? ''} onChange={(v) => onPick(v as T)} layout="fill">
      {options.map(([v, text]) => <SegmentedControlItem key={v} value={v} label={text} data-pick={v} />)}
    </SegmentedControl>
  );
}

/** Links between two halves of one section. The address does the switching, so there is nothing to do on change. */
export const Tabs = ({ label, tabs, now }: { label: string; tabs: [string, string][]; now: string }) => (
  <TabList className="tabs" aria-label={label} value={now} onChange={() => {}} hasDivider edge="outset">
    {tabs.map(([to, text]) => <Tab key={to} value={to} label={text} href={`#${to}`} />)}
  </TabList>
);

/** The steps of an exercise. `plain` leaves the mistake to avoid for a list of its own. */
export function Cues({ x, plain }: { x: Exercise; plain?: boolean }) {
  if (!x.cue) return <p className="soft">You added this exercise, so there are no instructions for it.</p>;
  return (
    <>
      <ol className="cue">{x.cue.split(/(?<=\.) (?=[A-Z])/).map((c) => <li key={c}>{c}</li>)}</ol>
      {!plain && <p><b>Avoid:</b> {x.avoid}</p>}
    </>
  );
}

/** Other exercises for the same place in the workout, with a button to swap each one in. That changes the plan, unless `onPick` does something else. */
export function Alternatives({ p, item, workoutId, all, onSwap, onPick }: { p: Profile; item: Item; workoutId: string; all: Item[]; onSwap?: () => void; onPick?: (x: Exercise) => void }) {
  if (!item.options.length) return <p className="soft">No other exercise fits here.{!onPick && ' Edit the workout to choose any exercise.'}</p>;
  const swap = (x: Exercise) => {
    if (onPick) { onPick(x); onSwap?.(); return; }
    editProfile((d) => {
      const custom = d.custom[workoutId];
      if (custom) custom.items[item.q].x = x.id;
      else d.swap[`${workoutId}-${item.q}`] = x.id;
    });
    if (getUi().work) setWork({ edit: null, rest: null });
    onSwap?.();
    toast(`${x.name} swapped in`);
  };
  return (
    <>
      {item.options.map((o) => {
        const hurts = irritates(p, o), why = hurts.length ? irritatesText(hurts) : !hasGear(p, o) ? 'Not at your gym' : all.some((z) => z.x.id === o.id) ? 'Already in this session' : '';
        return (
          <div className="alt" key={o.id}>
            <span><b>{o.name}</b><br /><span className="soft">{why || `${o.compound ? 'Compound' : 'Isolation'}, ${o.kind.toLowerCase()}`}</span></span>
            {!why && <Button label={`Swap in ${o.name}`} data-swap={item.q} onClick={() => swap(o)}>Swap in</Button>}
          </div>
        );
      })}
    </>
  );
}

const loadSheet = () => import('@astryxdesign/core/BottomSheet');
const BottomSheet = lazy(() => loadSheet().then((m) => ({ default: m.BottomSheet })));
/** Fetches the sheet ahead of the first tap. It is left out of the first download, because no screen opens with one. */
export const readySheet = () => { void loadSheet().catch(() => {}); };

/** A sheet that slides up. It closes with a swipe down, Escape, a tap outside or the `close` it gives its contents. */
export function Sheet({ label, onClose, children, tall }: { label: string; onClose: () => void; children: (close: () => void) => ReactNode; tall?: boolean }) {
  const [open, setOpen] = useState(true), close = useCallback(() => setOpen(false), []);
  // The dialog closes once the sheet has slid away. Only then does the screen let go of it.
  const watch = useCallback((panel: HTMLDivElement | null) => {
    const dialog = panel?.closest('dialog');
    dialog?.addEventListener('close', onClose);
    return () => dialog?.removeEventListener('close', onClose);
  }, []);
  return (
    <Suspense fallback={null}>
      <BottomSheet ref={watch} label={label} isOpen={open} onOpenChange={setOpen} height={tall ? 'tall' : 'hug'} padding={6}>{children(close)}</BottomSheet>
    </Suspense>
  );
}

export function Toast() {
  const t = useToast();
  return (
    <div id="toast" role="status" hidden={!t} style={t?.action ? undefined : { padding: '8px 16px' }}>
      {t?.text}
      {t?.action && <button onClick={() => { hideToast(); t.action?.run(); }}>{t.action.label}</button>}
    </div>
  );
}

/** A number box that lets you type freely, such as "62.", and reports the value as you go. */
export function NumberBox({ value, onValue, ...rest }: { value: number | null; onValue: (v: number | null) => void; id?: string; label: string; onEnter?: () => void; className?: string; max?: number; placeholder?: string }) {
  const { label, onEnter, ...props } = rest;
  const [typed, setText] = useState('');
  // What was typed, unless the value has since changed some other way, such as with the + button.
  const text = toNumber(typed) === value ? typed : value == null ? '' : String(value);
  return (
    <input {...props} type="number" inputMode="decimal" min="0" step="any" aria-label={label} value={text}
      onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') onEnter?.(); }}
      onChange={(e) => { setText(e.target.value); onValue(toNumber(e.target.value)); }} />
  );
}
/** The same for a weight, stored in kg and shown in the person's unit. */
export function WeightBox({ kg, unit, onKg, ...rest }: { kg: number | null; unit: Unit; onKg: (v: number | null) => void; id?: string; label: string; onEnter?: () => void; placeholder?: string }) {
  const shown = show(kg, unit), typed = useRef(''), was = useRef(unit);
  // A number typed by hand was read off the weight. If only its unit was wrong, the number stays. Any other weight is converted.
  useLayoutEffect(() => {
    const before = show(kg, was.current), changed = was.current !== unit;
    was.current = unit;
    if (changed && typed.current && typed.current === before) onKg(toKg(typed.current, unit));
  }, [unit]); // eslint-disable-line react-hooks/exhaustive-deps -- only when the unit changes
  return <NumberBox {...rest} value={shown === '' ? null : Number(shown)} onValue={(v) => { typed.current = v == null ? '' : String(v); onKg(v == null ? null : toKg(String(v), unit)); }} />;
}
/** Kilograms or pounds, next to a weight. It applies to every weight in the app. */
export const UnitSwitch = ({ unit }: { unit: Unit }) => (
  <span className="unit">
    <SegmentedControl label="Weight unit" size="sm" value={unit} onChange={(u) => editProfile((p) => { p.unit = u as Unit; })}>
      <SegmentedControlItem value="kg" label="kg" data-unit="kg" />
      <SegmentedControlItem value="lb" label="lb" data-unit="lb" />
    </SegmentedControl>
  </span>
);
export const NeedsDoctor = () => (
  <div className="notice">
    <p><b>See a doctor before you start.</b> One of your health answers needs medical clearance before hard training. Your plan stays hidden until then.</p>
    <Button label="A doctor has cleared me to lift" data-a="clear" onClick={() => editProfile((p) => { p.a.cleared = true; })} />
  </div>
);
