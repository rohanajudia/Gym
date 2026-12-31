// A 3D barbell in plain WebGL. Plates slide on when they are added, and it only draws while something moves.

type V3 = [number, number, number];
export interface BarbellOptions {
  /** Plates on each side, and how many of them are lit in the accent colour, counted from the inside. */
  plates: number;
  lit: number;
  /** Turn and tilt of the camera in radians, its distance, and where the bar sits on screen from -1 to 1. */
  yaw: number; pitch: number; distance: number; x: number; y: number;
  /** Which point along the bar to look at. */
  look: number;
  still: boolean;
}
export interface Barbell { set(change: Partial<BarbellOptions>): void; destroy(): void }

const VERTEX = `attribute vec3 p,n;uniform mat4 view;uniform float shift,scale,turn;varying vec3 P,N,L;
void main(){float c=cos(turn),s=sin(turn);vec3 q=vec3(p.x*scale+shift,p.yz);vec3 m=vec3(n.x*scale,n.yz);L=vec3(p.x,p.yz);
P=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);N=vec3(m.x,m.y*c-m.z*s,m.y*s+m.z*c);gl_Position=view*vec4(P,1.);}`;
// The room is a dark studio with one large light above, a strip at each side and a low red glow.
const FRAGMENT = `precision highp float;varying vec3 P,N,L;uniform vec3 eye,color;uniform float metal,rough,knurl,face;uniform sampler2D words;
float lamp(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
vec3 room(vec3 r,float k){float s=.03+k*.5;vec3 c=mix(vec3(.012,.012,.016),vec3(.06,.06,.075),smoothstep(-.6,1.,r.y));
c+=vec3(1.5,1.47,1.42)*lamp(r.y,.52,.93,s)*lamp(r.x,-.75,.5,s+.05);
c+=vec3(.95,.97,1.05)*lamp(r.x,-.98,-.78,s*.6)*lamp(r.y,-.35,.6,s);
c+=vec3(.7)*lamp(r.x,.8,.95,s*.5)*lamp(r.y,-.2,.7,s);
c+=vec3(.5,.03,.05)*lamp(r.y,-.75,-.2,s+.12)*(.4+.6*smoothstep(-.4,.8,r.x));return c;}
void main(){vec3 n=normalize(N),v=normalize(eye-P);if(dot(n,v)<0.)n=-n;
if(knurl>.5){float a=atan(L.y,L.z)*22.,x=L.x*150.;n=normalize(n+.2*vec3(sin(a+x)+sin(a-x),sin(a+x)-sin(a-x),0.));}
vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),5.);vec3 base=color;float k=rough;
if(face>.5&&abs(N.x)>.6){vec2 u=vec2(L.z*-sign(N.x),L.y)*.5+.5;float w=texture2D(words,u).a;base=mix(base,vec3(.93,.92,.9),w);}
vec3 light=vec3(.1)+vec3(1.)*max(dot(n,normalize(vec3(-.35,.9,.5))),0.)*.85+vec3(.5)*max(dot(n,normalize(vec3(.9,.15,.45))),0.)+vec3(.35)*max(dot(n,normalize(vec3(-.9,.1,.5))),0.);
vec3 spec=room(r,k);vec3 c=base*light*(1.-metal)+spec*mix(vec3(.05+f*.3),base*(1.+f),metal);
c=c/(1.+c*.28);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`;

/** Spins an outline of [x, radius] points around the bar. Corners stay crisp and rounded edges stay smooth. */
function lathe(outline: [number, number][], around: number): Float32Array {
  const out: number[] = [], push = (x: number, r: number, a: number, nx: number, nr: number) => out.push(x, r * Math.cos(a), r * Math.sin(a), nx, nr * Math.cos(a), nr * Math.sin(a));
  const normals = outline.slice(1).map(([x, r], i): [number, number] => { const dx = x - outline[i][0], dr = r - outline[i][1], d = Math.hypot(dx, dr) || 1; return [-dr / d, dx / d]; });
  const soft = (i: number, j: number): [number, number] => { const a = normals[i], b = normals[j] ?? a; if (!a || a[0] * b[0] + a[1] * b[1] < 0.6) return normals[i]; const x = a[0] + b[0], y = a[1] + b[1], d = Math.hypot(x, y); return [x / d, y / d]; };
  for (let i = 0; i < normals.length; i++) {
    const [x0, r0] = outline[i], [x1, r1] = outline[i + 1], n0 = soft(i, i - 1), n1 = soft(i, i + 1);
    for (let k = 0; k < around; k++) {
      const a = (k / around) * 2 * Math.PI, b = ((k + 1) / around) * 2 * Math.PI;
      push(x0, r0, a, ...n0); push(x1, r1, a, ...n1); push(x1, r1, b, ...n1);
      push(x0, r0, a, ...n0); push(x1, r1, b, ...n1); push(x0, r0, b, ...n0);
    }
  }
  return new Float32Array(out);
}
const T = 0.17; // plate thickness
const PLATE: [number, number][] = [[-T / 2, 0.055], [-T / 2, 0.2], [-T / 2 + 0.02, 0.22], [-T / 2 + 0.035, 0.24], [-T / 2 + 0.035, 0.8], [-T / 2 + 0.02, 0.83], [-T / 2, 0.85], [-T / 2, 0.965], [-T / 2 + 0.012, 0.99], [-T / 2 + 0.035, 1], [T / 2 - 0.035, 1], [T / 2 - 0.012, 0.99], [T / 2, 0.965], [T / 2, 0.85], [T / 2 - 0.02, 0.83], [T / 2 - 0.035, 0.8], [T / 2 - 0.035, 0.24], [T / 2 - 0.02, 0.22], [T / 2, 0.2], [T / 2, 0.055]];
const INNER = 1.42, STEP = T + 0.012;

function words(): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 1024;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const ring = (text: string, size: number, middle: number, radius: number, flip: boolean) => {
    g.font = `italic 800 ${size}px "Barlow Condensed","Arial Narrow",sans-serif`;
    const widths = [...text].map((ch) => g.measureText(ch).width + size * 0.07), total = widths.reduce((a, b) => a + b, 0);
    let at = -total / 2;
    [...text].forEach((ch, i) => {
      const a = (at + widths[i] / 2) / radius;
      at += widths[i];
      g.save();
      g.translate(512, 512);
      g.rotate(middle + (flip ? -a : a));
      g.translate(0, -radius);
      if (flip) g.rotate(Math.PI);
      g.fillText(ch, 0, 0);
      g.restore();
    });
  };
  ring('GYM COACH', 142, 0, 268, false);
  ring('25 KG', 142, Math.PI, 268, true);
  return c;
}

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const d = Math.hypot(...a); return [a[0] / d, a[1] / d, a[2] / d]; };
const ease = (x: number) => 1 - (1 - x) ** 4;

/** Some browsers still offer 3D without a graphics chip, and drawing it on the processor would freeze the page. */
function drawnBySoftware(gl: WebGLRenderingContext): boolean {
  let name = String(gl.getParameter(gl.RENDERER));
  if (/^webkit webgl$/i.test(name)) { const info = gl.getExtension('WEBGL_debug_renderer_info'); if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)); }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

/** Returns null when the device has no graphics chip to draw with, and the page then keeps its plain background. */
export function barbell(canvas: HTMLCanvasElement, start: Partial<BarbellOptions>): Barbell | null {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl || drawnBySoftware(gl)) return null;
  const want: BarbellOptions = { plates: 4, lit: 1, yaw: 0.8, pitch: 0.16, distance: 7, x: 0, y: 0, look: 1.7, still: false, ...start };
  const now = { yaw: want.yaw - (want.still ? 0 : 0.5), pitch: want.pitch, distance: want.distance, x: want.x, y: want.y, look: want.look, turn: 0 };
  const shader = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const program = gl.createProgram()!;
  let live = true, seen = true, frame = 0, last = 0, slow = 0, budget = 3.4e6, going = false, u: Record<string, WebGLUniformLocation | null> = {}, meshes: Record<string, { buffer: WebGLBuffer; count: number }> = {};

  function build() {
    gl!.attachShader(program, shader(gl!.VERTEX_SHADER, VERTEX));
    gl!.attachShader(program, shader(gl!.FRAGMENT_SHADER, FRAGMENT));
    // Without this each graphics driver picks its own order, and some would mix positions up with directions.
    gl!.bindAttribLocation(program, 0, 'p');
    gl!.bindAttribLocation(program, 1, 'n');
    gl!.linkProgram(program);
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) return false;
    gl!.useProgram(program);
    for (const k of ['view', 'shift', 'scale', 'turn', 'eye', 'color', 'metal', 'rough', 'knurl', 'face', 'words']) u[k] = gl!.getUniformLocation(program, k);
    const mesh = (data: Float32Array) => { const buffer = gl!.createBuffer()!; gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer); gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW); return { buffer, count: data.length / 6 }; };
    meshes = {
      plate: mesh(lathe(PLATE, 96)),
      bar: mesh(lathe([[-1.3, 0.052], [1.3, 0.052]], 40)),
      sleeve: mesh(lathe([[1.24, 0.052], [1.24, 0.12], [1.26, 0.135], [1.31, 0.135], [1.33, 0.12], [1.33, 0.09], [3, 0.09], [3.02, 0.08], [3.02, 0]], 48)),
      collar: mesh(lathe([[-0.07, 0.09], [-0.07, 0.17], [-0.055, 0.185], [0.055, 0.185], [0.07, 0.17], [0.07, 0.09]], 48)),
    };
    gl!.bindTexture(gl!.TEXTURE_2D, gl!.createTexture());
    paint();
    gl!.enable(gl!.DEPTH_TEST);
    return true;
  }
  function paint() {
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, words());
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
  }
  if (!build()) return null;

  // Each plate remembers when it was added, so it can slide in from the end of the bar.
  let added: number[] = Array.from({ length: want.plates }, (_, i) => (want.still ? -1e6 : performance.now() + 150 + i * 110)), glow = Array.from({ length: 12 }, (_, i) => (i < want.lit ? 1 : 0));

  function draw(time: number) {
    frame = 0;
    if (!live || !seen) return;
    const gap = last ? time - last : 16, dt = Math.min(0.05, gap / 1000);
    last = time;
    // On a slow graphics chip, draw fewer pixels. If that isn't enough, stop moving.
    slow = gap > 45 ? slow + (gap > 150 ? 3 : 1) : Math.max(0, slow - 1);
    if (slow > 8) { slow = 0; budget /= 2.5; if (budget < 5e5) want.still = true; }
    let moving = false;
    const pull = want.still ? 1 : 1 - Math.exp(-dt * 5);
    for (const k of ['yaw', 'pitch', 'distance', 'x', 'y', 'look'] as const) { const d = want[k] - now[k]; if (Math.abs(d) > 0.0005) { now[k] += d * pull; moving = true; } else now[k] = want[k]; }
    for (let i = 0; i < 12; i++) { const d = (i < want.lit ? 1 : 0) - glow[i]; if (Math.abs(d) > 0.005) { glow[i] += d * pull; moving = true; } else glow[i] += d; }

    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    // Drawn at up to twice the size for clean edges, with a limit so large screens stay smooth.
    const dpr = Math.max(budget < 3e6 ? 0.6 : 1, Math.min(2, Math.sqrt(budget / (w * h))));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);

    const at: V3 = [now.look, 0, 0], eye: V3 = [at[0] + now.distance * Math.sin(now.yaw) * Math.cos(now.pitch), now.distance * Math.sin(now.pitch), now.distance * Math.cos(now.yaw) * Math.cos(now.pitch)];
    const back = unit([eye[0] - at[0], eye[1], eye[2]]), right = unit(cross([0, 1, 0], back)), up = cross(back, right), f = 1 / Math.tan(0.26), near = 0.5, farAway = 40;
    const dot = (a: V3) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]), sx = f / (w / h), a = (farAway + near) / (near - farAway), b = (2 * farAway * near) / (near - farAway);
    // Camera, lens, then the shift that places the bar beside the text.
    const col = (i: number) => [right[i] * sx - back[i] * now.x, up[i] * f - back[i] * now.y, back[i] * a, -back[i]];
    const tr = [dot(right), dot(up), dot(back)];
    gl!.uniformMatrix4fv(u.view, false, [...col(0), ...col(1), ...col(2), tr[0] * sx - tr[2] * now.x, tr[1] * f - tr[2] * now.y, tr[2] * a + b, -tr[2]]);
    gl!.uniform3fv(u.eye, eye);

    const part = (name: string, shift: number, scale: number, color: V3, metal: number, rough: number, extra: { knurl?: number; face?: number; turn?: number } = {}) => {
      const { buffer, count } = meshes[name];
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
      gl!.enableVertexAttribArray(0); gl!.vertexAttribPointer(0, 3, gl!.FLOAT, false, 24, 0);
      gl!.enableVertexAttribArray(1); gl!.vertexAttribPointer(1, 3, gl!.FLOAT, false, 24, 12);
      gl!.uniform1f(u.shift, shift); gl!.uniform1f(u.scale, scale); gl!.uniform1f(u.turn, extra.turn ?? 0);
      gl!.uniform3fv(u.color, color); gl!.uniform1f(u.metal, metal); gl!.uniform1f(u.rough, rough);
      gl!.uniform1f(u.knurl, extra.knurl ?? 0); gl!.uniform1f(u.face, extra.face ?? 0);
      gl!.drawArrays(gl!.TRIANGLES, 0, count);
    };
    part('bar', 0, 1, [0.72, 0.73, 0.76], 1, 0.35, { knurl: 1 });
    let end = INNER - T / 2;
    for (const side of [1, -1]) {
      part('sleeve', 0, side, [0.86, 0.87, 0.9], 1, 0.12);
      added.forEach((when, i) => {
        const t = Math.max(0, Math.min(1, (time - when) / 900));
        if (t < 1) moving = true;
        if (t <= 0) return;
        const x = INNER + i * STEP + (1 - ease(t)) * 3.4, g = glow[i], mix = (from: number, to: number) => from + (to - from) * g;
        part('plate', side * x, side, [mix(0.05, 0.62), mix(0.05, 0.012), mix(0.058, 0.03)], 0, 0.42, { face: 1, turn: (1 - ease(t)) * 2.6 + i * 0.12 });
        if (side > 0) end = Math.max(end, Math.min(x, INNER + i * STEP) + T / 2);
      });
      part('collar', side * (end + 0.08), side, [0.8, 0.81, 0.84], 1, 0.2);
    }
    going = moving;
    if (moving) ask();
  }
  const ask = () => { if (!frame && live && seen) { if (!going) last = 0; frame = requestAnimationFrame(draw); } };

  const size = new ResizeObserver(ask), watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; ask(); });
  size.observe(canvas);
  watch.observe(canvas);
  const lost = (e: Event) => { e.preventDefault(); live = false; canvas.style.visibility = 'hidden'; };
  canvas.addEventListener('webglcontextlost', lost);
  // The lettering is drawn again once its font has loaded.
  document.fonts?.load('italic 800 40px "Barlow Condensed"').then(() => { if (live) { paint(); ask(); } }).catch(() => {});
  ask();
  return {
    set(change) {
      const before = want.plates;
      Object.assign(want, change);
      if (want.plates !== before) {
        const t = performance.now();
        added = Array.from({ length: want.plates }, (_, i) => (i < before ? added[i] : want.still ? -1e6 : t + (i - before) * 90));
      }
      ask();
    },
    destroy() {
      live = false;
      cancelAnimationFrame(frame);
      size.disconnect();
      watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      for (const m of Object.values(meshes)) gl.deleteBuffer(m.buffer);
      gl.deleteProgram(program);
    },
  };
}
