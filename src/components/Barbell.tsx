import { useEffect, useRef } from 'react';
import type { Barbell as Scene, BarbellOptions } from '../gl/barbell';

/** The 3D barbell behind a title. It turns a little as the page scrolls, and as the mouse moves. */
export function Barbell({ plates, lit, wide, narrow }: { plates: number; lit: number; wide: Partial<BarbellOptions>; narrow: Partial<BarbellOptions> }) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), latest = useRef({ plates, lit });
  latest.current = { plates, lit };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let gone = false, stop = () => {};
    // Loaded after the page is up, so text never waits for it.
    void import('../gl/barbell').then(({ barbell }) => {
      if (gone) return;
      const canvas = document.createElement('canvas'), small = matchMedia('(max-width:760px)'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
      el.append(canvas);
      const view = () => (small.matches ? narrow : wide), made = barbell(canvas, { ...view(), ...latest.current, still });
      if (!made) { canvas.remove(); return; }
      scene.current = made;
      let mouse = 0;
      const turn = () => { const v = view(); made.set({ ...v, yaw: (v.yaw ?? 0.8) + (still ? 0 : Math.min(0.9, scrollY * 0.0016) + mouse) }); };
      const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse = (e.clientX / innerWidth - 0.5) * 0.24; turn(); } };
      small.addEventListener('change', turn);
      if (!still) { addEventListener('scroll', turn, { passive: true }); addEventListener('pointermove', move, { passive: true }); }
      stop = () => { small.removeEventListener('change', turn); removeEventListener('scroll', turn); removeEventListener('pointermove', move); made.destroy(); canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); scene.current = null; };
    }).catch(() => {});
    return () => { gone = true; stop(); };
  }, []);
  useEffect(() => { scene.current?.set({ plates, lit }); }, [plates, lit]);
  return <div className="scene" ref={box} aria-hidden="true" />;
}
