// Draws the exercise figure as SVG. It has no React in it, so the landing page can use it too.
import { MOVES, type Limb, type Pose } from './poses';

type P = [number, number];
const ARM: P = [28, 27], LEG: P = [43, 42], FLOOR = 186;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => Math.round(v * 10) / 10;
const at = (from: P, degrees: number, length: number, side = 1): P => [from[0] + side * length * Math.sin((degrees * Math.PI) / 180), from[1] + length * Math.cos((degrees * Math.PI) / 180)];

/** The middle joint and the end of a limb. Reaching for a place, the joint bends the way a knee (1) or an elbow (-1) does. */
function solve(from: P, a: Limb, b: Limb, t: number, [upper, lower]: P, bend: number, side: number): [P, P] {
  if ('to' in a && 'to' in b) {
    let dx = mix(a.to[0], b.to[0], t) - from[0], dy = mix(a.to[1], b.to[1], t) - from[1];
    const full = upper + lower - 0.3, far = Math.hypot(dx, dy) || 1, d = Math.min(full, far);
    dx *= d / far; dy *= d / far;
    const along = (upper * upper - lower * lower + d * d) / (2 * d), out = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
    return [[from[0] + (dx * along + dy * out) / d, from[1] + (dy * along - dx * out) / d], [from[0] + dx, from[1] + dy]];
  }
  if ('bones' in a && 'bones' in b) {
    const mid = at(from, mix(a.bones[0], b.bones[0], t), upper, side);
    return [mid, at(mid, mix(a.bones[1], b.bones[1], t), lower, side)];
  }
  // One end is planted and the other is free, so blend the two finished limbs.
  const one = solve(from, a, a, 0, [upper, lower], bend, side), two = solve(from, b, b, 0, [upper, lower], bend, side);
  return [[mix(one[0][0], two[0][0], t), mix(one[0][1], two[0][1], t)], [mix(one[1][0], two[1][0], t), mix(one[1][1], two[1][1], t)]];
}

const line = (c: string, w: number, ...p: P[]) => `<polyline class="${c}" stroke-width="${w}" points="${p.map((q) => `${n(q[0])},${n(q[1])}`).join(' ')}"/>`;
const dot = (c: string, p: P, r: number) => `<circle class="${c}" cx="${n(p[0])}" cy="${n(p[1])}" r="${r}"/>`;
const box = (c: string, x: number, y: number, w: number, h: number, r = 3) => `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}"/>`;
/** A strip beside a bone, for the muscle that works. */
function strip(a: P, b: P, from: number, to: number, out: number, w: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, p = (f: number): P => [a[0] + dx * f - (dy / d) * out, a[1] + dy * f + (dx / d) * out];
  return line('lit', w, p(from), p(to));
}

export const hasDemo = (id: string) => id in MOVES;
/** The inside of an SVG with viewBox "0 -14 240 206". t runs from 0, the start of a rep, to 1. */
export function drawMove(id: string, t: number): string {
  const { start: A, end: B, props, lit } = MOVES[id], has = (k: string) => props.some((p) => p[0] === k), prop = (k: string) => props.find((p) => p[0] === k)?.[1];
  const hip: P = [mix(A.hip[0], B.hip[0], t), mix(A.hip[1], B.hip[1], t)], lean = mix(A.lean, B.lean, t), { front, torso } = A;
  const chest = at(hip, 180 - lean, torso), head = at(chest, 180 - lean + (front ? 0 : lean > 50 ? -8 : 0), front && torso < 30 ? 10 : 20);
  const part = (k: 'arm' | 'arm2' | 'leg' | 'leg2', from: P, side: number) => solve(from, (A as Pose)[k], (B as Pose)[k], t, k.startsWith('arm') ? ARM : front && hip[1] > 120 ? [16, 40] : LEG, k.startsWith('arm') ? -1 : 1, side);
  const wide = front ? 17 : 0, hipWide = front ? 9 : 0;
  // Leaning sideways tilts the shoulders. Shrugging lifts them, and reaching slides them forward on the ribs.
  const tilt = (x: number, y: number): P => { const a = (lean * Math.PI) / 180; return [chest[0] + x * Math.cos(a) - y * Math.sin(a), chest[1] + x * Math.sin(a) + y * Math.cos(a)]; };
  const slide = (q: P): P => (has('shrug') ? [q[0], q[1] - 8 * t] : has('reach') ? at(q, 90 - lean, 7 * t) : q);
  const s1 = slide(front ? tilt(-wide, 3) : [chest[0], chest[1] + 2]), s2 = slide(front ? tilt(wide, 3) : [chest[0], chest[1] + 2]);
  const arm = part('arm', s1, front ? -1 : 1), arm2 = part('arm2', s2, 1), leg = part('leg', [hip[0] - hipWide, hip[1]], front ? -1 : 1), leg2 = part('leg2', [hip[0] + hipWide, hip[1]], 1);
  const middle: P = [(arm[1][0] + arm2[1][0]) / 2, (arm[1][1] + arm2[1][1]) / 2], pull = has('rod') ? middle : arm[1];
  const [elbow, hand] = arm, [knee, foot] = leg, still = has('toe'), hands = front && !('bones' in A.arm2 && A.arm2 !== A.arm) ? [hand, arm2[1]] : [hand];
  let under = '', over = '', behind = line('floor', 2, [-200, FLOOR + 2], [440, FLOOR + 2]);

  for (const [k, v] of props) {
    const [x, y, w, h] = v;
    if (k === 'pad') behind += `<rect class="pad" x="${-w / 2}" y="-5" width="${w}" height="10" rx="5" transform="translate(${x} ${y}) rotate(${h})"/>`;
    if (k === 'post') behind += line('iron', 5, [x, y], [x, FLOOR]);
    if (k === 'box') behind += box('pad', x, y, w, h);
    if (k === 'step') behind += box('pad', x - 6, y - 7, 34, 9, 2);
    if (k === 'wedge') behind += box('pad', x, y - 8, 14, 9, 2);
    if (k === 'wall') behind += box('pad', x - 10, 40, 8, FLOOR - 38, 2);
    if (k === 'beam') behind += line('iron', 5, [124, -14], [124, x]);
    if (k === 'rail') behind += line('iron', 3, [x, 8], [x, FLOOR]);
    if (k === 'cable') under += (y > 0 ? line('iron', 6, [x, y - 14], [x, FLOOR]) : '') + line('rope', 1.6, [x, y], pull) + dot('steel', [x, y], 5);
    if (k === 'fcable') under += line('iron', 6, [x, y - 14], [x, FLOOR]) + line('rope', 1.6, [x, y], foot) + dot('steel', [x, y], 5);
    if (k === 'bars') behind += line('iron', 5, [x - 26, y], [x + 26, y]) + line('iron', 5, [x - 22, y], [x - 22, FLOOR]) + line('iron', 5, [x + 22, y], [x + 22, FLOOR]);
    if (k === 'cable2') under += line('iron', 6, [x, y - 14], [x, FLOOR]) + line('rope', 1.6, [x, y], arm2[1]) + dot('steel', [x, y], 5);
    if (k === 'arm') under += line('iron', 6, [x, FLOOR], [x, y], hand) + dot('steel', [x, y], 5);
    if (k === 'pole') under += line('steel', 5, [x, y], hand) + dot('iron', [x, y], 5);
    if (k === 'sled') behind += line('iron', 5, [70, 8], [160, FLOOR]) + line('pad', 9, [118, 184], [156, 162]);
  }
  if (has('back')) under += line('pad', 9, at(at(hip, -90 - lean, 17), -lean, 6), at(at(chest, -90 - lean, 17), 180 - lean, 14));

  const lifted = prop('toes'), toeOf = (k: P, f: P, s: P): P => (front ? [f[0] + (s[0] < s1[0] + 1 ? -5 : 5), f[1] + 4] : still ? [prop('toe')![0], prop('toe')![1]] : lifted ? at(f, 90 + mix(lifted[0], lifted[1], t), 14) : footOf(k, f));
  const body = (c: string, [e, h]: [P, P], [k, f]: [P, P], s: P, base: P) => {
    const toe = toeOf(k, f, s);
    return { leg: line('cut', 18, base, k, f) + line(c, 15, base, k) + line(c, 11, k, f) + line(c, 8, f, toe), arm: line('cut', 14, s, e, h) + line(c, 10, s, e) + line(c, 8.5, e, h) + dot(`${c} joint`, h, 5) };
  };
  const far = body(front ? 'near' : 'far', arm2, leg2, s2, [hip[0] + hipWide, hip[1]]), near = body('near', arm, leg, s1, [hip[0] - hipWide, hip[1]]);

  let glow = '';
  const down = [chest, hip] as const;
  if (front) {
    const both = (f: (s: P, a: [P, P], o: number) => string) => f(s1, arm, 1) + (hands.length > 1 || lit !== 'bi' ? f(s2, arm2, -1) : '');
    if (lit === 'chest') glow = line('lit', 13, [chest[0] - 9, chest[1] + 13], [chest[0] - 5, chest[1] + 14]) + line('lit', 13, [chest[0] + 9, chest[1] + 13], [chest[0] + 5, chest[1] + 14]);
    if (lit === 'side' || lit === 'rear') glow = hands.length > 1 ? both((s) => dot('lit full', s, 7)) : dot('lit full', s1, 7);
    if (lit === 'bi') glow = strip(s1, elbow, 0.3, 0.85, 0, 7);
    if (lit === 'cuff') glow = dot('lit full', s1, 6.5);
    if (lit === 'trap') glow = line('lit', 7, [chest[0] - 5, chest[1] - 8], [s1[0] + 2, s1[1] - 4]) + line('lit', 7, [chest[0] + 5, chest[1] - 8], [s2[0] - 2, s2[1] - 4]);
    if (lit === 'obl') glow = line('lit', 7, tilt(-11, torso * 0.45), [hip[0] - 9, hip[1] - 5]) + line('lit', 7, tilt(11, torso * 0.45), [hip[0] + 9, hip[1] - 5]);
    if (lit === 'add') glow = strip([hip[0] - hipWide, hip[1]], knee, 0.15, 0.85, -3.5, 6.5) + (has('fcable') ? '' : strip([hip[0] + hipWide, hip[1]], leg2[0], 0.15, 0.85, 3.5, 6.5));
    if (lit === 'abd') glow = dot('lit full', [hip[0] - 13, hip[1] + 1], 7) + (has('fcable') ? '' : dot('lit full', [hip[0] + 13, hip[1] + 1], 7));
  } else {
    if (lit === 'chest') glow = strip(...down, 0.16, 0.4, -7, 9);
    if (lit === 'back') glow = strip(...down, 0.14, 0.72, 8, 8);
    if (lit === 'abs') glow = strip(...down, 0.5, 0.92, -7, 8);
    if (lit === 'front' || lit === 'rear' || lit === 'side') glow = dot('lit full', s1, 7);
    if (lit === 'bi') glow = strip(s1, elbow, 0.3, 0.85, -2.5, 5.5);
    if (lit === 'tri') glow = strip(s1, elbow, 0.25, 0.8, 2.5, 5.5);
    if (lit === 'quad') glow = strip(hip, knee, 0.2, 0.85, -4, 7.5);
    if (lit === 'ham') glow = strip(hip, knee, 0.25, 0.9, 4, 7.5);
    if (lit === 'glute') glow = dot('lit full', at(hip, -90 - lean, 5), 9);
    if (lit === 'calf') glow = strip(knee, foot, 0.12, 0.5, 3, 7);
    if (lit === 'shin') glow = strip(knee, foot, 0.12, 0.62, -3.2, 5.5);
    if (lit === 'fore') glow = strip(elbow, hand, 0.12, 0.7, 0, 6);
    if (lit === 'obl') glow = strip(...down, 0.45, 0.9, 0, 9);
    if (lit === 'low') glow = strip(...down, 0.55, 0.96, 7, 8);
    if (lit === 'serr') glow = strip(...down, 0.24, 0.5, -3, 9);
    if (lit === 'cuff') glow = dot('lit full', at(s1, -90 - lean, 2), 6.5);
    if (lit === 'add') glow = strip(hip, knee, 0.15, 0.85, -3, 7);
    if (lit === 'abd') glow = dot('lit full', at(hip, -90 - lean + 180, 4), 8);
    if (lit === 'hipf') glow = strip(hip, knee, 0, 0.34, -5, 7);
  }

  const disc = (p: P, r: number) => dot('plate', p, r) + dot('steel', p, 4.5);
  for (const h of hands) {
    if (has('db')) over += front ? line('plate', 11, [h[0] - 9, h[1] + 2], [h[0] - 7, h[1] + 2]) + line('plate', 11, [h[0] + 7, h[1] + 2], [h[0] + 9, h[1] + 2]) + line('steel', 4, [h[0] - 6, h[1] + 2], [h[0] + 6, h[1] + 2]) : disc(h, 9.5);
    if (has('grip')) over += line('steel', 5, [h[0], h[1] - 5], [h[0], h[1] + 5]);
  }
  if (has('bar')) over += disc(hand, /^(ez|rev)curl$/.test(id) ? 13 : 20);
  if (has('barfront')) over += disc(at(chest, 90 - lean, 12), 20);
  if (has('rod')) over += line('steel', 4, [hand[0] - 9, hand[1]], [arm2[1][0] + 9, arm2[1][1]]);
  if (has('longbar')) over += line('steel', 4, [38, hand[1]], [202, hand[1]]) + [48, 58, 182, 192].map((x) => line('plate', 8, [x, hand[1] - 15], [x, hand[1] + 15])).join('');
  if (has('one')) over += line('steel', 4, middle, [middle[0], middle[1] + 16]) + [2, 18].map((y) => line('plate', 9, [middle[0] - 6, middle[1] + y], [middle[0] + 6, middle[1] + y])).join('');
  const bend = prop('wrist'), side = prop('kneepads')?.[0];
  if (bend) { const end = at(hand, mix(bend[0], bend[1], t), 10); over += line('near', 8, hand, end) + disc(end, 9); }
  if (has('toedb')) over += disc(at(toeOf(knee, foot, s1), 180, 5), 8);
  if (side) over += dot('pad edge', [knee[0] - 8 * side, knee[1]], 7) + dot('pad edge', [leg2[0][0] + 8 * side, leg2[0][1]], 7);
  if (has('barback')) over += disc(at(at(chest, -90 - lean, 9), -lean, 1), 20);
  if (has('barhip')) over += disc(at(hip, 90 - lean, 14), 20);
  if (has('belt')) over += line('steel', 9, at(at(hip, 90 - lean, 11), 180 - lean, 8), at(at(hip, 90 - lean, 11), -lean, 8));
  if (has('wide')) over += disc(hand, 5);
  if (has('beam')) over += dot('steel', hand, 6);
  if (has('shin')) over += dot('pad edge', foot, 8);
  if (has('plate')) { const d = Math.atan2(foot[1] - hip[1], foot[0] - hip[0]) * 57.3; under += `<rect class="pad" x="0" y="-26" width="9" height="52" rx="3" transform="translate(${n(foot[0] + 7)} ${n(foot[1] - 5)}) rotate(${n(d)})"/>`; }
  if (has('ball')) under += dot('pad', [foot[0], foot[1] + 20], 17);
  if (has('kneepad')) over += line('pad', 10, [knee[0] - 12, knee[1] - 12], [knee[0] + 4, knee[1] - 12]);
  if (has('kneedb')) over += disc([knee[0] - 6, knee[1] - 13], 9.5);
  if (has('knee')) under += line('pad', 10, [knee[0] - 18, knee[1] + 12], [knee[0] + 8, knee[1] + 12]);
  if (has('shoulder')) over += line('pad', 9, [chest[0] - 10, chest[1] - 7], [chest[0] + 10, chest[1] - 7]);
  if (has('cuff')) for (const e of [elbow, arm2[0]]) over += dot('pad edge', e, 7);

  const xy = (x: number, y: number) => tilt(x, y).map(n).join(' ');
  const trunk = front ? `<path class="near solid" d="M${xy(-19, 0)}Q${xy(0, -7)} ${xy(19, 0)}L${n(hip[0] + 14)} ${n(hip[1] + 4)}H${n(hip[0] - 14)}Z"/>` : line('near', 21, chest, at(chest, -lean, torso * 0.4)) + line('near', 18, at(chest, -lean, torso * 0.4), hip);
  const neck = line('near', 9, chest, head), skull = dot('near joint', head, 10.5);
  return behind + under + (front ? far.leg + near.leg + trunk + neck + skull + (lit === 'chest' ? glow : '') + far.arm + near.arm + (lit === 'chest' ? '' : glow) : far.arm + far.leg + neck + trunk + skull + near.leg + (/^(bi|tri|front|rear|side|fore|cuff)$/.test(lit) ? near.arm + glow : glow + near.arm)) + over;
}
const frames: Record<string, string> = {};
/** A viewBox that fits the whole movement closely, always in the same proportions. */
export function frameOf(id: string): string {
  if (frames[id]) return frames[id];
  let [l, t, r, b] = [240, 200, 0, FLOOR + 6];
  for (const at of [0, 0.5, 1]) {
    const svg = drawMove(id, at);
    for (const [, points] of svg.matchAll(/class="(?:near|far|plate|steel|rope|lit)[^"]*"[^>]*points="([^"]+)"/g)) for (const p of points.split(' ')) {
      const [x, y] = p.split(',').map(Number);
      l = Math.min(l, x - 14); r = Math.max(r, x + 14); t = Math.min(t, y - 18);
    }
    for (const [, x, y, size] of svg.matchAll(/cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g)) { l = Math.min(l, +x - +size - 4); r = Math.max(r, +x + +size + 4); t = Math.min(t, +y - +size - 4); }
  }
  t = Math.max(t, -20);
  const w = Math.max(r - l, (b - t) * 1.2, 150), h = w / 1.2, x = (l + r) / 2 - w / 2;
  return (frames[id] = `${n(x)} ${n(b - h)} ${n(w)} ${n(h)}`);
}
/** The frame that says most in a still picture. A bar at the chest hides the chest, so presses show the start. */
export const bestFrame = (id: string) => (MOVES[id].lit === 'chest' && !MOVES[id].start.front ? 0 : 0.85);

/** Feet stay flat near the floor, and otherwise point the way the shin does. */
function footOf(knee: P, ankle: P): P {
  // Kneeling: the shin lies along the floor, and so does the foot.
  if (ankle[1] > 172 && Math.abs(ankle[1] - knee[1]) < 12) return [ankle[0] + Math.sign(ankle[0] - knee[0]) * 11, ankle[1] + 1];
  if (ankle[1] > 176 && Math.abs(ankle[0] - knee[0]) < 41) return [ankle[0] + 14, ankle[1] + 2];
  const d = (Math.atan2(ankle[0] - knee[0], ankle[1] - knee[1]) * 180) / Math.PI;
  return at(ankle, d + 82, 12);
}
/** Where the rep is, for a time in ms: lift, pause, lower more slowly, pause. */
export function repAt(ms: number): number {
  const s = (ms % 3600) / 1000, ease = (x: number) => x * x * (3 - 2 * x);
  return s < 0.3 ? 0 : s < 1.4 ? ease((s - 0.3) / 1.1) : s < 1.8 ? 1 : s < 3.4 ? 1 - ease((s - 1.8) / 1.6) : 0;
}
