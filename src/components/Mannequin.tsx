import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import modelFile from '../body/muscles.glb?url';
import { REGIONS, isRegion, type Region } from '../data/regions';
import type { Mannequin as Scene, Side } from '../gl/mannequin';
import type { Model } from '../gl/model';
import { Choice } from './bits';
import { MuscleMap, isOn, sideFor } from './MuscleMap';

let kept: Promise<Model> | null = null;
/** The 3D model. It is fetched and unpacked once, however often the figure opens. */
const loadModel = () => (kept ??= Promise.all([import('../gl/model'), fetch(modelFile).then((r) => { if (!r.ok) throw new Error(`Model: ${r.status}`); return r.arrayBuffer(); })]).then(([m, file]) => m.readModel(file)).catch((e: unknown) => { kept = null; throw e; }));

const Glyph = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
interface Tag { id: Region; x: number; y: number }
interface Props {
  on: Region[];
  /** Muscles that help, shown darker. */
  some?: Region[];
  /** The muscle pointed at, here or in a list. */
  point: Region | null;
  onPick: (id: Region) => void;
  onPoint: (id: Region | null) => void;
}

/** The body in 3D. Drag to turn, pinch to zoom, tap a muscle to choose it. */
export function Mannequin({ on, some, point, onPick, onPoint }: Props) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), shown = useRef<Region[]>([]), picked = useRef<Region | null>(null), hide = useRef(0);
  const [mode, setMode] = useState<'loading' | '3d' | 'flat'>('loading'), [side, setSide] = useState<Side>('front'), [moved, setMoved] = useState(false), [used, setUsed] = useState(false), [tag, setTag] = useState<Tag | null>(null), [round, setRound] = useState(0);
  const latest = useRef({ on, some, point, side, onPick, onPoint });
  latest.current = { on, some, point, side, onPick, onPoint };

  /** Shows a muscle's name next to the pointer or finger. After a tap it goes away by itself. */
  const name = useCallback((id: string | null, x = 0, y = 0, stay = true) => {
    clearTimeout(hide.current);
    const at = box.current?.getBoundingClientRect();
    if (!at || !isRegion(id)) { setTag(null); return; }
    setTag({ id, x: Math.min(at.width - 88, Math.max(88, x - at.left)), y: y - at.top });
    if (!stay) hide.current = window.setTimeout(() => setTag(null), 2400);
  }, []);
  const pick = useCallback((id: Region) => { picked.current = id; latest.current.onPick(id); }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let gone = false, made: Scene | null = null, wave = 0;
    const canvas = document.createElement('canvas'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    void Promise.all([import('../gl/mannequin'), loadModel()]).then(([{ mannequin }, model]) => {
      if (gone) return;
      el.append(canvas);
      made = mannequin(canvas, model, {
        plain: ['body', 'neck'], aside: ['serratus'], still,
        onPick: (f) => { if (f && isRegion(f.id)) { pick(f.id); name(f.id, f.x, f.y, matchMedia('(hover:hover)').matches); } else name(null); },
        onHover: (f) => { name(f?.id ?? null, f?.x, f?.y); latest.current.onPoint(f && isRegion(f.id) ? f.id : null); },
        onView: (to, changed) => { setSide(to); setMoved(changed); },
        // The phone took the graphics memory back, for example while another app was open. Start again.
        onLost: () => { setMode('loading'); setTimeout(() => setRound((n) => n + 1), 300); },
      });
      if (!made) { canvas.remove(); setMode('flat'); return; }
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'application');
      canvas.setAttribute('aria-label', 'Body in 3D. Arrow keys turn it, plus and minus zoom, zero resets. The muscles are also in the list.');
      canvas.addEventListener('pointerdown', () => { clearTimeout(wave); setUsed(true); });
      canvas.addEventListener('keydown', (e) => {
        const run = { ArrowLeft: () => made?.rotate(-0.4, 0), ArrowRight: () => made?.rotate(0.4, 0), ArrowUp: () => made?.rotate(0, 0.15), ArrowDown: () => made?.rotate(0, -0.15), '+': () => made?.zoom(1.4), '=': () => made?.zoom(1.4), '-': () => made?.zoom(1 / 1.4), 0: () => made?.reset() }[e.key];
        if (run && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setUsed(true); run(); }
      });
      scene.current = made;
      const { on: a, some: b, point: c } = latest.current;
      made.light(a, b ?? [], c);
      made.place({ yaw: latest.current.side === 'back' ? Math.PI : 0 });
      setMode('3d');
      // One small turn, to show that it can.
      if (!still && !round && latest.current.side === 'front') wave = window.setTimeout(() => { made?.rotate(0.55, 0); wave = window.setTimeout(() => made?.turn('front'), 700); }, 500);
    }).catch(() => { if (!gone) setMode('flat'); });
    return () => { gone = true; clearTimeout(wave); made?.destroy(); canvas.remove(); scene.current = null; };
  }, [round, name, pick]);
  useEffect(() => () => clearTimeout(hide.current), []);

  useEffect(() => { scene.current?.light(on, some ?? [], point); }, [on, some, point]);
  useEffect(() => {
    // Chosen in a list: turn so that it can be seen. Chosen on the figure: it is already in view.
    const added = on.filter((id) => !shown.current.includes(id));
    shown.current = on;
    if (!added.length || (added.length === 1 && added[0] === picked.current)) { picked.current = null; return; }
    if (added.length === 1) scene.current?.show(added[0]);
    const back = added.filter((id) => sideFor(id) === 'back').length * 2 > added.length;
    if (added.length > 1) scene.current?.turn(back ? 'back' : 'front');
    if (!scene.current) setSide((now) => (added.some((id) => isOn(now, id)) ? now : back ? 'back' : 'front'));
  }, [on]);

  const turn = (to: Side) => { setUsed(true); if (scene.current) scene.current.turn(to); else setSide(to); };
  return (
    <div className="mannequin" data-mode={mode}>
      <div className="stage3d" ref={box}>
        {mode !== '3d' && <MuscleMap side={side} on={on} some={some} point={point} onPick={(id, e) => { pick(id); name(id, e.clientX, e.clientY, e.pointerType === 'mouse'); }} onPoint={(id, e) => { name(id, e.clientX, e.clientY); onPoint(id); }} />}
        {tag && <p className={`nametag${tag.y < 104 ? ' under' : ''}`} style={{ left: tag.x, top: tag.y }}><b>{REGIONS[tag.id].name}</b><br />{REGIONS[tag.id].latin}</p>}
        {mode === '3d' && !used && <p className="soft nudge">Drag to turn. Tap a muscle to add it.</p>}
      </div>
      <div className="views">
        <Choice<Side> label="Side of the body" options={[['front', 'Front'], ['back', 'Back']]} value={side} onPick={turn} />
        {mode === '3d' && (
          <>
            <Button label="Zoom out" isIconOnly icon={<Glyph d="M5 12h14" />} data-zoom="out" onClick={() => scene.current?.zoom(1 / 1.6)} />
            <Button label="Zoom in" isIconOnly icon={<Glyph d="M12 5v14M5 12h14" />} data-zoom="in" onClick={() => { setUsed(true); scene.current?.zoom(1.6); }} />
            <Button label="Reset the view" isIconOnly icon={<Glyph d="M4 5v5h5M4.6 10A8 8 0 1 1 4 14" />} data-zoom="reset" isDisabled={!moved} onClick={() => scene.current?.reset()} />
          </>
        )}
      </div>
      {mode === 'flat' && <p className="soft flush">The 3D body can’t be shown here, so this is the flat one. It works the same way.</p>}
    </div>
  );
}
