// The anatomical figure in plain WebGL. It turns, zooms and lights up muscles, and it only draws while something changes.
import { drawnBySoftware } from './gpu';
import { pick, type Model, type V3 } from './model';

export type Side = 'front' | 'back';
/** Angles in radians, and the point it looks at in metres: x across the body and y up from the floor. */
export interface Camera { yaw: number; pitch: number; zoom: number; x: number; y: number }
export interface Found { id: string; x: number; y: number }
export interface MannequinOptions {
  /** Parts that cannot be chosen, such as the head. They are drawn darker and never picked. */
  plain: string[];
  /** Parts that the arms cover from straight ahead. They are shown from an angle. */
  aside: string[];
  still: boolean;
  /** A tap or a click. Null when it missed. */
  onPick: (found: Found | null) => void;
  /** A mouse moving over the figure. */
  onHover: (found: Found | null) => void;
  /** Which side is showing, after any turn, and whether the camera has been moved. */
  onView: (side: Side, moved: boolean) => void;
  onLost: () => void;
}
export interface Mannequin {
  /** The muscles that are lit, those that help them, and the one pointed at in a list. */
  light(on: string[], some: string[], hover: string | null): void;
  /** Turns until a muscle can be seen, if it is hidden now. */
  show(id: string): void;
  turn(side: Side): void;
  zoom(by: number): void;
  reset(): void;
  /** Turns by an angle in radians, for the arrow keys. */
  rotate(yaw: number, pitch: number): void;
  /** Puts the camera somewhere at once. */
  place(to: Partial<Camera>): void;
  destroy(): void;
}

const VERTEX = `#version 300 es
layout(location=0) in vec4 p;layout(location=1) in vec3 n;layout(location=2) in vec4 s;
uniform mat4 view;uniform float size,side;uniform vec4 glow[32];
out vec3 P,N;out float light,across,cord;flat out vec4 G;
void main(){vec3 q=p.xyz*vec3(side,1.,1.)*size;P=q;N=n*vec3(side,1.,1.);light=s.x/255.;across=(s.y+s.z*256.)*.1;cord=s.w/255.;G=glow[int(p.w)];gl_Position=view*vec4(q,1.);}`;
// A dark studio: one large light high in front, a cool edge light on each side and a trace of red from below.
const FRAGMENT = `#version 300 es
precision highp float;in vec3 P,N;in float light,across,cord;flat in vec4 G;uniform vec3 eye,key,left,right;out vec4 colour;
float rnd(float x){return fract(sin(x*91.17)*4375.85);}
// How steep the fibres are here: the slope of a random wave that runs along them.
float slope(float x){float i=floor(x),f=x-i;return(rnd(i+1.)-rnd(i))*6.*f*(1.-f);}
void main(){vec3 n=normalize(N),v=normalize(eye-P);if(dot(n,v)<0.)n=-n;
if(G.w<.5){float w=fwidth(across);vec3 px=dFdx(P),py=dFdy(P),r1=cross(py,n),r2=cross(n,px);float d=dot(px,r1);
float h=slope(across/1.7)*(1.-smoothstep(.45,1.1,w/1.7))*.00042/1.7+slope(across/4.6+7.)*(1.-smoothstep(.45,1.1,w/4.6))*.0011/4.6;
if(abs(d)>1e-14)n=normalize(n-sign(d)*h*(dFdx(across)*r1+dFdy(across)*r2)/abs(d));}
float open=pow(light,1.3),edge=1.-max(dot(n,v),0.),belly=1.-cord;
vec3 flesh=vec3(.315,.28,.262),sinew=vec3(.42,.395,.365);
flesh=mix(flesh,vec3(.30,.062,.06),G.y*(1.-G.x));
flesh=mix(flesh,vec3(.76,.016,.03),G.x);
vec3 base=mix(mix(flesh,sinew,cord),mix(vec3(.10,.10,.115),sinew*.86,cord),G.w);
base=mix(base,base*1.3+vec3(.07),G.z);
float k=dot(n,key),a=max(dot(n,left),0.),b=max(dot(n,right),0.);
vec3 lit=vec3(.20,.20,.22)*(.55+.45*n.y)*open+vec3(1.30,1.25,1.18)*(max(k,0.)*.82+max(k*.5+.5,0.)*.18)*mix(open,1.,.22)+(vec3(.46,.49,.58)*a+vec3(.38,.40,.47)*b)*open;
vec3 half_=normalize(key+v);float shine=pow(max(dot(n,half_),0.),24.)*mix(.15,.2,G.x*belly)*open*(1.-G.w*.4);
vec3 c=base*lit+vec3(shine)+vec3(.55,.60,.70)*pow(edge,3.5)*(a+b)*.6*open;
c+=vec3(.42,.012,.02)*G.x*belly*(.06+.34*pow(edge,2.))*open+vec3(.32,.31,.30)*G.z*pow(edge,2.2);
c=c/(1.+c*.32);colour=vec4(pow(c,vec3(1./2.2)),1.);}`;

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const d = Math.hypot(...a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const TAU = Math.PI * 2, LENS = 1 / Math.tan(0.19), WIDEST = 0.74, NEAREST = 5;

/** Returns null when there is no graphics chip to draw with. The page then shows the flat body map. */
export function mannequin(canvas: HTMLCanvasElement, model: Model, o: MannequinOptions): Mannequin | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl || drawnBySoftware(gl)) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const u = Object.fromEntries(['view', 'size', 'side', 'glow', 'eye', 'key', 'left', 'right'].map((k) => [k, gl.getUniformLocation(program, k)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, model.points, gl.STATIC_DRAW);
  for (const [at, count, type, unit_, from] of [[0, 4, gl.SHORT, false, 0], [1, 3, gl.BYTE, true, 8], [2, 4, gl.UNSIGNED_BYTE, false, 12]] as const) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, count, type, unit_, 16, from); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.index, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform1f(u.size, model.scale);

  const middle = model.height / 2, plain = model.parts.map((p) => o.plain.includes(p.id));
  const home: Camera = { yaw: 0, pitch: 0.02, zoom: 1, x: 0, y: middle }, want = { ...home }, now = { ...home, yaw: o.still ? 0 : -0.9 };
  // For each part: lit, helping, pointed at, and whether it is plain.
  const glow = new Float32Array(128), aim = new Float32Array(128);
  plain.forEach((v, i) => { glow[i * 4 + 3] = aim[i * 4 + 3] = v ? 1 : 0; });
  let live = true, seen = true, frame = 0, last = 0, slow = 0, budget = 2.6e6, going = false, pace = 7, eye: V3 = [0, middle, 5], axes: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], side: Side = 'front', moved = false;

  const distance = (zoom: number) => { const wide = (canvas.clientWidth || 1) / (canvas.clientHeight || 1); return (Math.max(model.height * 0.53, WIDEST / 2 / wide) * LENS) / zoom; };
  /** Zoomed in, the camera can travel over the body. Zoomed out, it returns to the middle. */
  const keep = () => { const free = 1 - 1 / want.zoom; want.zoom = clamp(want.zoom, 1, NEAREST); want.pitch = clamp(want.pitch, -0.5, 0.7); want.y = clamp(want.y, middle - free * middle * 0.98, middle + free * middle * 0.98); want.x = clamp(want.x, -free * 0.3, free * 0.3); };
  const tell = () => {
    const now_: Side = Math.cos(want.yaw) >= 0 ? 'front' : 'back', was = Math.cos(want.yaw) < 0.9998 || want.zoom > 1.02 || Math.abs(want.pitch - home.pitch) > 0.02;
    if (now_ !== side || was !== moved) { side = now_; moved = was; o.onView(side, moved); }
    canvas.style.touchAction = want.zoom > 1.02 ? 'none' : 'pan-y';
  };

  function draw(time: number) {
    frame = 0;
    if (!live || !seen) return;
    const gap = last ? time - last : 16, dt = Math.min(0.05, gap / 1000);
    last = time;
    // On a slow graphics chip, draw fewer pixels.
    slow = gap > 45 ? slow + (gap > 150 ? 3 : 1) : Math.max(0, slow - 1);
    if (slow > 8) { slow = 0; budget = Math.max(3e5, budget / 2); }
    let moving = false;
    const pull = o.still ? 1 : 1 - Math.exp(-dt * pace), fade = o.still ? 1 : 1 - Math.exp(-dt * 11);
    for (const k of ['yaw', 'pitch', 'zoom', 'x', 'y'] as const) { const d = want[k] - now[k]; if (Math.abs(d) > 0.0004) { now[k] += d * pull; moving = true; } else now[k] = want[k]; }
    for (let i = 0; i < model.parts.length * 4; i++) { const d = aim[i] - glow[i]; if (Math.abs(d) > 0.004) { glow[i] += d * fade; moving = true; } else glow[i] = aim[i]; }

    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2.5, Math.max(0.6, Math.sqrt(budget / (w * h))));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);

    const far = distance(now.zoom), back: V3 = [Math.sin(now.yaw) * Math.cos(now.pitch), Math.sin(now.pitch), Math.cos(now.yaw) * Math.cos(now.pitch)], right = unit(cross([0, 1, 0], back)), up = cross(back, right);
    const at: V3 = [right[0] * now.x, now.y, right[2] * now.x];
    eye = [at[0] + back[0] * far, at[1] + back[1] * far, at[2] + back[2] * far]; axes = [right, up, back];
    const near = Math.max(0.05, far - 0.6), end = far + 1.2, a = (end + near) / (near - end), b = (2 * end * near) / (near - end), sx = LENS / (w / h);
    const dot = (q: V3) => -(q[0] * eye[0] + q[1] * eye[1] + q[2] * eye[2]), col = (i: number) => [right[i] * sx, up[i] * LENS, back[i] * a, -back[i]];
    gl!.uniformMatrix4fv(u.view, false, [...col(0), ...col(1), ...col(2), dot(right) * sx, dot(up) * LENS, dot(back) * a + b, -dot(back)]);
    // The lights stay with the camera, so every side of the body is lit as well as the front.
    const lamp = (x: number, y: number, z: number) => unit([0, 1, 2].map((i) => right[i] * x + up[i] * y + back[i] * z) as V3);
    gl!.uniform3fv(u.eye, eye); gl!.uniform3fv(u.key, lamp(-0.42, 0.62, 0.78)); gl!.uniform3fv(u.left, lamp(-0.95, 0.12, -0.32)); gl!.uniform3fv(u.right, lamp(0.95, 0.2, -0.22));
    gl!.uniform4fv(u.glow, glow);
    for (const half of [1, -1]) { gl!.uniform1f(u.side, half); gl!.drawElements(gl!.TRIANGLES, model.index.length, gl!.UNSIGNED_SHORT, 0); }
    going = moving;
    if (moving) ask();
  }
  const ask = () => { if (!frame && live && seen) { if (!going) last = 0; frame = requestAnimationFrame(draw); } };
  const go = (change: Partial<typeof want>, speed = 7) => { pace = speed; Object.assign(want, change); keep(); tell(); ask(); };

  /* ---------- pointing ---------- */

  const ray = (x: number, y: number): V3 => {
    const box = canvas.getBoundingClientRect(), nx = (((x - box.left) / box.width) * 2 - 1) * (box.width / box.height), ny = 1 - ((y - box.top) / box.height) * 2, [r, t, b] = axes;
    return unit([0, 1, 2].map((i) => (r[i] * nx + t[i] * ny) / LENS - b[i]) as V3);
  };
  /** What lies under a point. A finger is wide, so near misses count. */
  const find = (x: number, y: number, reach: number): Found | null => {
    const id = (dx: number, dy: number) => { const hit = pick(model, eye, ray(x + dx, y + dy)); return hit && !plain[hit.part] ? model.parts[hit.part].id : null; };
    let got = id(0, 0);
    for (let ring = 1; !got && reach && ring <= 2; ring++) for (let k = 0; !got && k < 8; k++) got = id(Math.cos((k / 8) * TAU) * reach * (ring / 2), Math.sin((k / 8) * TAU) * reach * (ring / 2));
    return got ? { id: got, x, y } : null;
  };

  const fingers = new Map<number, [number, number]>();
  let start: [number, number] | null = null, dragged = false, speed = 0, when = 0, over: string | null = null;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const centre = (): [number, number] => { const all = [...fingers.values()]; return [all.reduce((n, p) => n + p[0], 0) / all.length, all.reduce((n, p) => n + p[1], 0) / all.length]; };
  /** Metres that one pixel covers at the distance of the body. */
  const metres = () => (2 * distance(want.zoom)) / LENS / (canvas.clientHeight || 1);
  const hover = (f: Found | null) => { if (f || over) { over = f?.id ?? null; o.onHover(f); } };
  /** Zooms while the point under the pointer stays where it is. */
  const zoomAt = (by: number, x: number, y: number, speed_ = 12) => {
    const box = canvas.getBoundingClientRect(), dx = x - box.left - box.width / 2, dy = y - box.top - box.height / 2, before = metres(), zoom = clamp(want.zoom * by, 1, NEAREST);
    want.zoom = zoom;
    const change = before - metres();
    go({ x: want.x + dx * change, y: want.y - dy * change }, speed_);
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) { start = [e.clientX, e.clientY]; dragged = false; speed = 0; when = e.timeStamp; } else dragged = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already let go */ }
  };
  const move = (e: PointerEvent) => {
    const before = fingers.get(e.pointerId);
    if (!before) { if (e.pointerType === 'mouse') hover(find(e.clientX, e.clientY, 0)); return; }
    if (fingers.size === 1) {
      if (!dragged && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < (e.pointerType === 'mouse' ? 4 : 8)) return;
      if (!dragged) { dragged = true; hover(null); }
      const dx = e.clientX - before[0], dy = e.clientY - before[1], t = Math.max(8, e.timeStamp - when);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      when = e.timeStamp;
      const by = (-dx * 0.011) / Math.sqrt(want.zoom);
      speed = speed * 0.6 + (by / t) * 0.4;
      // Zoomed in, moving up and down travels along the body. Zoomed out, it tilts with a mouse and scrolls the page with a finger.
      go(want.zoom > 1.02 ? { yaw: want.yaw + by, y: want.y + dy * metres() } : { yaw: want.yaw + by, pitch: want.pitch + (e.pointerType === 'mouse' ? dy * 0.005 : 0) }, 22);
    } else {
      const wide = spread(), [cx, cy] = centre();
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const [x, y] = centre();
      want.x -= (x - cx) * metres(); want.y += (y - cy) * metres();
      zoomAt(spread() / (wide || 1), x, y, 22);
    }
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    if (e.type === 'pointercancel') { start = null; return; }
    if (!dragged && start) { const f = find(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 14); o.onPick(f); if (e.pointerType === 'mouse') hover(f); } else if (!fingers.size && !o.still && e.timeStamp - when < 60) go({ yaw: want.yaw + clamp(speed * 170, -1.6, 1.6) }, 5);
    if (!fingers.size) start = null;
  };
  const out = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !fingers.size) hover(null); };
  // The wheel zooms, but never holds the page back: a page that is moving keeps moving, and zoomed out it scrolls on as usual.
  // Pinching a trackpad arrives as a wheel with the control key.
  let zoomed = -999, scrolled = -999;
  const scroll = (e: Event) => { scrolled = e.timeStamp; };
  const wheel = (e: WheelEvent) => {
    const pinch = e.ctrlKey || e.metaKey, same = e.timeStamp - zoomed < 250, free = e.timeStamp - scrolled > 250;
    if (!pinch && !same && !(free && (want.zoom > 1.02 || (e.deltaY < 0 && (scrollY < 2 || document.activeElement === canvas))))) return;
    e.preventDefault();
    zoomed = e.timeStamp;
    zoomAt(Math.exp(-(pinch ? clamp(e.deltaY, -30, 30) * 0.01 : clamp(e.deltaY, -80, 80) * 0.0028)), e.clientX, e.clientY);
  };
  // Two fingers are for the figure. Without this, a pinch that drifts up or down would scroll the page.
  const pinch = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
  const lost = (e: Event) => { e.preventDefault(); live = false; o.onLost(); };
  const events: [string, (e: never) => void][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', out], ['wheel', wheel], ['touchmove', pinch], ['webglcontextlost', lost]];
  for (const [name, run] of events) canvas.addEventListener(name, run as EventListener, { passive: name.startsWith('pointer') });
  addEventListener('scroll', scroll, { passive: true });
  const size = new ResizeObserver(ask), watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; ask(); });
  size.observe(canvas);
  watch.observe(canvas);
  canvas.style.touchAction = 'pan-y';
  ask();

  /** How well a part can be seen from an angle: 1 is straight on. The better of its two halves counts. */
  const visible = (i: number, yaw: number) => { const { id, facing: [x, , z] } = model.parts[i], ahead = Math.cos(yaw); return o.aside.includes(id) && (ahead > 0.88 || ahead < 0.2) ? 0 : Math.abs(x * Math.sin(yaw)) + z * ahead; };
  const nearest = (yaw: number) => want.yaw + ((((yaw - want.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return {
    light(on, some, point) {
      model.parts.forEach((p, i) => { aim[i * 4] = on.includes(p.id) ? 1 : 0; aim[i * 4 + 1] = some.includes(p.id) ? 1 : 0; aim[i * 4 + 2] = p.id === point ? 1 : 0; });
      ask();
    },
    show(id) {
      const i = model.parts.findIndex((p) => p.id === id);
      if (i < 0 || visible(i, want.yaw) > 0.42) return;
      const best = [0, Math.PI, 0.75, -0.75, Math.PI - 0.75, Math.PI + 0.75].map((yaw) => ({ yaw: nearest(yaw), good: visible(i, yaw) })).filter((c, _, all) => c.good > Math.max(...all.map((z) => z.good)) - 0.12);
      go({ yaw: best.sort((a, b) => Math.abs(a.yaw - want.yaw) - Math.abs(b.yaw - want.yaw))[0].yaw, pitch: home.pitch }, 5);
    },
    turn: (to) => go({ yaw: nearest(to === 'front' ? 0 : Math.PI), pitch: home.pitch }, 5),
    zoom: (by) => go({ zoom: want.zoom * by }, 7),
    reset: () => go({ ...home, yaw: nearest(0) }, 5),
    place: (to) => { go(to); Object.assign(now, want); },
    rotate: (yaw, pitch) => go({ yaw: want.yaw + yaw, pitch: want.pitch + pitch }, 9),
    destroy() {
      live = false;
      cancelAnimationFrame(frame);
      size.disconnect();
      watch.disconnect();
      for (const [name, run] of events) canvas.removeEventListener(name, run as EventListener);
      removeEventListener('scroll', scroll);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
