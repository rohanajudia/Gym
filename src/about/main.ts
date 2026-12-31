// The landing page. It shares the plan rules, the exercise figures and the 3D barbell with the app.
import { DAY_NAMES, splitFor, TEMPLATES } from '../data/workouts';
import { bestFrame, drawMove, frameOf, repAt } from '../demo/draw';
import { barbell, type BarbellOptions } from '../gl/barbell';
import type { Style } from '../types';

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Hero: it opens on one huge plate, and scrolling swings round to show the whole bar. */
function hero() {
  type View = Pick<BarbellOptions, 'yaw' | 'pitch' | 'distance' | 'x' | 'y' | 'look'>;
  const WIDE: [View, View] = [{ yaw: 1.1, pitch: 0.12, distance: 5.4, x: 0.56, y: 0, look: 2 }, { yaw: 0.4, pitch: 0.2, distance: 9, x: 0.1, y: 0, look: 0.2 }];
  const TALL: [View, View] = [{ yaw: 0.98, pitch: 0.16, distance: 10.4, x: 0, y: 0.38, look: 1.8 }, { yaw: 0.45, pitch: 0.26, distance: 17, x: 0, y: 0.2, look: 0.2 }];
  const canvas = document.createElement('canvas'), tall = matchMedia('(max-width:820px),(max-aspect-ratio:11/10)');
  $('#scene').append(canvas);
  const bar = barbell(canvas, { ...(tall.matches ? TALL : WIDE)[0], plates: 5, lit: 2, still });
  if (!bar) { canvas.remove(); return; }
  let mouse = 0;
  const turn = () => {
    const [from, to] = tall.matches ? TALL : WIDE, t = still ? 0 : Math.min(1, Math.max(0, scrollY / innerHeight)), view = { ...from };
    for (const k of Object.keys(view) as (keyof View)[]) view[k] = from[k] + (to[k] - from[k]) * t;
    bar.set({ ...view, yaw: view.yaw + mouse, lit: 2 + Math.round(t * 3) });
  };
  addEventListener('scroll', turn, { passive: true });
  tall.addEventListener('change', turn);
  if (!still) addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse = (e.clientX / innerWidth - 0.5) * 0.24; turn(); } }, { passive: true });
  turn();
}

/* Pieces of a section arrive one after another. Without scripts they are simply there. */
function reveal() {
  const list = $$('.sec h2:not(.also *),.sec .lede:not(.also *),.week,.pickdays>:last-child,.pickany>img,.trio>div,.demos figure,.weeks>div,.rules>div,.inst>.glass,.faq>.glass,.stage,.also>div');
  const watch = new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) { e.target.classList.add('in-view'); watch.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('js');
  for (const e of list) {
    e.classList.add('rise');
    e.style.setProperty('--i', String([...e.parentElement!.children].filter((x) => x.tagName === e.tagName).indexOf(e) % 4));
    watch.observe(e);
  }
}

/* Three of the app's demonstrations, each at a different point in its rep. */
function demos() {
  const figures = $$('[data-m]'), button = $('#hold');
  let on = !still, seen = false, frame = 0, last = 0, drawn = 0, clock = 0;
  for (const f of figures) { f.setAttribute('viewBox', frameOf(f.dataset.m!)); f.innerHTML = drawMove(f.dataset.m!, bestFrame(f.dataset.m!)); }
  const step = (now: number) => {
    if (last) clock += Math.min(60, now - last);
    last = now;
    if (now - drawn > 30) { drawn = now; figures.forEach((f, i) => { f.innerHTML = drawMove(f.dataset.m!, repAt(clock + i * 1200)); }); }
    frame = on && seen ? requestAnimationFrame(step) : 0;
  };
  const run = () => { last = 0; if (on && seen && !frame) frame = requestAnimationFrame(step); button.textContent = on ? 'Pause' : 'Play'; };
  button.onclick = () => { on = !on; run(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe($('.demos'));
}

/* The day picker uses the app's own rules, so it always shows the week a visitor would really get. */
function days() {
  const picks = $('#picks'), styles = $('#style'), note = $('#split');
  let on = [0, 1, 3, 5], style: Style = 'auto';
  const paint = () => {
    const { ids } = splitFor(on, style), week = DAY_NAMES.map((day, d) => ({ day, name: on.includes(d) ? TEMPLATES[ids[on.indexOf(d)]].name : '' }));
    for (const b of picks.querySelectorAll('button')) b.setAttribute('aria-pressed', String(on.includes(Number(b.dataset.d))));
    for (const b of styles.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.s === style));
    note.textContent = style === 'parts' && on.length === 2 ? 'Body-part days need three or more days' : `${on.length} training days, ${7 - on.length} to recover`;
    $('#result').innerHTML = week.map((w, i) => `<li style="--i:${i}"><span>${w.day}</span>${w.name ? `<b>${w.name.replace(/ [ABC]$/, '').replace(/^(Upper|Lower|Full)$/, '$1 body')}</b>` : '<span>Rest</span>'}</li>`).join('');
    $('#events').innerHTML = week.filter((w) => w.name).map((w) => `<li><b>Gym: ${w.name}</b><span>${w.day}, 18:00</span></li>`).join('');
  };
  picks.innerHTML = DAY_NAMES.map((d, i) => `<button class="flip" data-d="${i}">${d.slice(0, 3)}</button>`).join('');
  picks.onclick = (e) => {
    const b = (e.target as Element).closest('button'), d = Number(b?.dataset.d);
    if (!b) return;
    const next = on.includes(d) ? on.filter((x) => x !== d) : [...on, d].sort((x, y) => x - y);
    if (next.length < 2) note.textContent = 'Keep at least two training days';
    else if (next.length > 6) note.textContent = 'Keep one day free for rest';
    else { on = next; paint(); }
  };
  styles.onclick = (e) => { const b = (e.target as Element).closest('button'); if (b) { style = b.dataset.s as Style; paint(); } };
  paint();
}

/* A sample month of weigh-ins every other day, with the same weekly average the app draws. */
function weight() {
  const kg = [82.1, 81.4, 81.9, 81.2, 81.5, 80.9, 81.3, 80.6, 80.9, 80.4, 80.8, 80.1, 80.3, 79.7];
  const average = kg.map((_, i) => { const near = kg.slice(Math.max(0, i - 3), i + 1); return near.reduce((a, b) => a + b, 0) / near.length; });
  const x = (i: number) => 8 + (i / (kg.length - 1)) * 584, y = (v: number) => 16 + ((82.4 - v) / 3) * 168;
  $('#trend').innerHTML = kg.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5"/>`).join('') + `<polyline class="draw" pathLength="1" points="${average.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>`;
}

/* Plate loader */
function loader() {
  const PLATES: [kg: number, colour: string, height: number, width: number][] = [[25, 'var(--red)', 210, 34], [20, '#5b5c65', 210, 29], [15, '#6c6d76', 186, 25], [10, '#80818a', 158, 21], [5, '#9b9ca3', 118, 18], [2.5, '#b5b6bb', 94, 14], [1.25, '#cfd0d3', 76, 12]];
  const dial = $<HTMLInputElement>('#w'), less = $<HTMLButtonElement>('#less'), more = $<HTMLButtonElement>('#more');
  let was: number[] = [];
  const paint = (wanted: number) => {
    const v = Math.min(200, Math.max(20, wanted)), on: typeof PLATES = [], size = innerWidth < 370 ? 0.62 : innerWidth < 820 ? 0.8 : 1;
    let left = (v - 20) / 2;
    for (const p of PLATES) while (left >= p[0]) { on.push(p); left -= p[0]; }
    dial.value = String(v);
    less.disabled = v <= 20;
    more.disabled = v >= 200;
    $('#kg').textContent = String(v);
    for (const [side, from] of [['.l', '-40px'], ['.r', '40px']]) $(`.side${side}`).innerHTML = '<u></u>' + on.map(([kg, colour, h, w], i) => `<i class="${was[i] === kg ? '' : 'new'}" style="--f:${from};background:${colour};height:${h * size}px;width:${w * size}px"></i>`).join('');
    was = on.map((p) => p[0]);
    $('#each').textContent = on.length ? `Each side: ${was.join(' + ')} kg, on a 20 kg bar` : 'Just the bar, 20 kg';
  };
  dial.oninput = () => paint(Number(dial.value));
  less.onclick = () => paint(Number(dial.value) - 2.5);
  more.onclick = () => paint(Number(dial.value) + 2.5);
  paint(100);
}

days();
weight();
loader();
demos();
reveal();
hero();
