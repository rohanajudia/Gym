import { useEffect, useMemo } from 'react';
import { PICTURES, smallPicture } from './data/pictures';
import { isSetUp, planFor, weekNo } from './logic/plan';
import type { Profile } from './types';

/** The pictures someone will need without signal: every small one, and the large ones of their own workouts. */
export function picturesFor(p: Profile): string[] {
  const mine = isSetUp(p) ? p.days.flatMap((d) => planFor(p, d, weekNo(p)).map((e) => e.x.id)) : [], saved = Object.values(p.custom).flatMap((c) => c.items.map((i) => i.x));
  return [...Object.keys(PICTURES).map(smallPicture), ...[...new Set([...mine, ...saved])].flatMap((id) => PICTURES[id]?.files ?? [])];
}

/** Asks the offline worker to fetch them, once the first screen has settled. It skips the ones it has. */
export function useOfflinePictures(p: Profile) {
  const list = useMemo(() => picturesFor(p).join(), [p]);
  useEffect(() => {
    const { serviceWorker, connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!import.meta.env.PROD || !serviceWorker || connection?.saveData) return;
    const timer = setTimeout(() => { serviceWorker.ready.then((r) => r.active?.postMessage({ pictures: list.split(',') })).catch(() => {}); }, 4000);
    return () => clearTimeout(timer);
  }, [list]);
}
