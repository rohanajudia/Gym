import { DAY_NAMES } from '../data/workouts';
import type { AppState, Profile } from '../types';
import { iso, monday } from './dates';
import { countSets, live } from './log';
import { isBlocked, minutes, planFor, titleOf, workoutOn } from './plan';

/** Alerts come this many minutes before a workout, so there is time to get to the gym. */
export const AHEAD = 30;
const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) => `${iso(d).replace(/-/g, '')}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const parts = (time: string) => time.split(':').map(Number) as [number, number];
export const timeText = (time: string) => { const [h, m] = parts(time); return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };

/** Every training day with its workout and the next time it starts. */
const coming = (p: Profile, now: Date) => p.days.flatMap((day) => {
  const w = workoutOn(p, day), at = monday(now);
  if (!w) return [];
  at.setDate(at.getDate() + day);
  at.setHours(...parts(p.remind.time));
  if (at < now) at.setDate(at.getDate() + 7);
  const items = planFor(p, day);
  return [{ day, w, at, items, length: minutes(p, items) }];
});

const escape = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
/** Calendar files wrap long lines, with a space at the start of each new one. Counted in bytes. */
function fold(line: string): string {
  let out = '', size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 73) { out += '\r\n '; size = 1; }
    out += c;
    size += n;
  }
  return out;
}

/** A calendar file with one weekly event and alert for each training day. */
export function calendar(s: AppState, link: string, now = new Date()): string {
  const made = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const events = coming(s.p, now).flatMap(({ day, w, at, items, length }) => [
    'BEGIN:VEVENT', `UID:gym-coach-${CODES[day].toLowerCase()}@gym-coach`, `DTSTAMP:${made}`,
    `DTSTART:${stamp(at)}`, `DURATION:PT${length}M`, `RRULE:FREQ=WEEKLY;BYDAY=${CODES[day]}`,
    `SUMMARY:${escape(`Gym: ${w.name}`)}`, `DESCRIPTION:${escape(`${items.map((e) => e.x.name).join('\n')}\n\n${link}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(`Gym: ${w.name}`)}`, `TRIGGER:-PT${AHEAD}M`, 'END:VALARM', 'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gym coach//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Gym coach', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

/** Opens Google Calendar with one weekly event on every training day, ready to save. */
export function googleLink(s: AppState, link: string, now = new Date()): string {
  const list = coming(s.p, now);
  if (!list.length) return 'https://calendar.google.com/';
  const first = list.reduce((a, b) => (b.at < a.at ? b : a)).at, end = new Date(first.getTime() + Math.max(...list.map((e) => e.length)) * 6e4);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: 'Gym', dates: `${stamp(first)}/${stamp(end)}`, recur: `RRULE:FREQ=WEEKLY;BYDAY=${list.map((e) => CODES[e.day]).join(',')}`,
    details: `${list.map((e) => `${DAY_NAMES[e.day]}: ${titleOf(e.w)}`).join('\n')}\n\n${link}`,
  })}`;
}

/** What to say now, or null. It gives up two hours after the start, or once a set is logged. */
export function dueReminder(s: AppState, now = new Date()): { title: string; body: string } | null {
  const { p } = s, day = (now.getDay() + 6) % 7, w = p.remind.on && !isBlocked(p) ? workoutOn(p, day) : null;
  if (!w) return null;
  const [h, m] = parts(p.remind.time), start = h * 60 + m, clock = now.getHours() * 60 + now.getMinutes();
  if (clock < start - AHEAD || clock > start + 120 || live(s).some((t) => t.d === iso(now) && countSets(t))) return null;
  const items = planFor(p, day);
  return { title: clock < start ? `${w.name} at ${timeText(p.remind.time)}` : `Time to train: ${w.name}`, body: `${items.length} exercises, about ${minutes(p, items)} minutes. First up: ${items[0]?.x.name.toLowerCase()}.` };
}
