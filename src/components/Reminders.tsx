import { useEffect, useState } from 'react';
import { AHEAD, calendar, dueReminder, googleLink } from '../logic/reminders';
import { iso } from '../logic/dates';
import { editProfile, getApp, toast, useApp } from '../store';
import { saveFile } from './share';

const SEEN = 'gym-coach-reminded';
const can = () => 'Notification' in window;
const allowed = () => can() && Notification.permission === 'granted';
/** iPhones and iPads freeze web apps in the background, so nothing can be timed there. */
const APPLE_PHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const APPLE = APPLE_PHONE || /Mac/.test(navigator.userAgent);

/** Phones only allow notifications through the service worker. A computer without one can show them directly. */
export async function notify(title: string, body: string, tag: string) {
  if (!allowed()) return;
  const options = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, options); else new Notification(title, options);
  } catch { /* not supported here */ }
}
/** A finished rest needs no notification once the app is back on screen. */
async function clearRest() {
  try { for (const n of (await (await navigator.serviceWorker?.getRegistration())?.getNotifications({ tag: 'rest' })) ?? []) n.close(); } catch { /* not supported here */ }
}

/** Checks for a due reminder while the app is open. */
export function useReminders() {
  useEffect(() => {
    const check = () => {
      if (!document.hidden) void clearRest();
      const due = allowed() ? dueReminder(getApp()) : null, day = iso(new Date());
      try { if (!due || localStorage.getItem(SEEN) === day) return; localStorage.setItem(SEEN, day); } catch { return; }
      void notify(due.title, due.body, 'workout');
    };
    check();
    const id = setInterval(check, 20000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); };
  }, []);
}

function Switch({ name, on, onFlip, title, children }: { name: string; on: boolean; onFlip: () => void; title: string; children: string }) {
  return <button className="switch" role="switch" data-switch={name} aria-checked={on} onClick={onFlip}><span><b>{title}</b><span className="soft">{children}</span></span><i /></button>;
}

export function ReminderCard() {
  const s = useApp(), { remind } = s.p, [ok, setOk] = useState(allowed), link = location.href.split('#')[0];
  const flip = async (key: 'on' | 'rest') => {
    if (ok && remind[key]) return editProfile((d) => { d.remind[key] = false; });
    if (!can()) return toast(APPLE_PHONE ? 'Add the app to your Home Screen first' : 'This browser has no notifications');
    const answer = await Notification.requestPermission();
    setOk(answer === 'granted');
    if (answer !== 'granted') return toast('Notifications are blocked in your settings');
    editProfile((d) => { d.remind[key] = true; });
  };
  const save = () => {
    saveFile(new File([calendar(getApp(), link)], 'gym-coach-reminders.ics', { type: 'text/calendar' }));
    toast('Open the file to add it');
  };
  const google = <a key="g" className={APPLE ? 'btn' : 'btn go'} data-a="google" href={googleLink(s, link)} target="_blank" rel="noreferrer">Google Calendar</a>;
  const file = <button key="f" className={APPLE ? 'go' : ''} data-a="calendar" onClick={save}>{APPLE ? 'Apple Calendar' : 'Other calendar'}</button>;
  return (
    <div className="card" id="reminders">
      <h2>Reminders</h2>
      <div className="split">
        <div>
          <label className="field"><span>Workout time</span><input id="rtime" type="time" value={remind.time} onChange={(e) => { const { value } = e.target; if (value) editProfile((d) => { d.remind.time = value; }); }} /></label>
          <p className="hint">Add your training days to your calendar. It alerts you before each workout, even when this app is closed.</p>
          <div className="acts">{APPLE ? [file, google] : [google, file]}</div>
          <p className="soft after">If your days or time change, delete the old events and add them again.</p>
        </div>
        <div className="switches">
          <Switch name="on" title="Workout notifications" on={ok && remind.on} onFlip={() => void flip('on')}>{`${AHEAD} minutes before, if the app is open`}</Switch>
          {!APPLE_PHONE && <Switch name="rest" title="Rest is over" on={ok && remind.rest} onFlip={() => void flip('rest')}>When you’re in another app between sets. It can be late if the screen is off.</Switch>}
          {APPLE_PHONE && <p className="soft after">iPhones pause web apps in the background, so the rest timer only sounds while this app is on screen.</p>}
        </div>
      </div>
    </div>
  );
}
