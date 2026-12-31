import { lazy, memo, Suspense, useState } from 'react';
import { PICTURES, smallPicture } from '../data/pictures';
import type { Exercise } from '../types';
import { Cues } from './bits';
import { One } from './Muscles';

/** A small picture of the exercise. Without one, it is the muscle that the exercise trains. */
export const Still = memo(({ x, large }: { x: Exercise; large?: boolean }) => {
  const [failed, setFailed] = useState<string[]>([]), files = PICTURES[x.id]?.files;
  // Without signal the large one may be missing. The small ones are all kept on the phone.
  const src = files && [...(large ? files.slice(-1) : []), smallPicture(x.id)].find((f) => !failed.includes(f));
  if (!src) return <span className="fig own" aria-hidden="true"><One x={x} /></span>;
  return <img className="fig" key={src} src={src} width="192" height="192" alt="" loading="lazy" decoding="async" onError={() => setFailed([...failed, src])} />;
});

/** The start and the end of a rep next to each other. */
export function Demo({ x }: { x: Exercise }) {
  const [failed, setFailed] = useState(false), picture = PICTURES[x.id];
  if (!picture || failed) return null;
  const { shape, files, note } = picture, pair = files.length > 1;
  return (
    <div className="demo">
      <div className={`poses ${shape}${pair ? '' : ' one'}`}>
        {files.map((file, i) => (
          <figure key={file}>
            <img src={file} alt={pair ? `${x.name}, ${i ? 'end' : 'start'} position` : x.name} decoding="async" onError={() => setFailed(true)} />
            {pair && <figcaption aria-hidden="true">{i ? 'End' : 'Start'}</figcaption>}
          </figure>
        ))}
      </div>
      {note && <p className="soft">{note}</p>}
    </div>
  );
}

// If it can't be fetched, the steps are still there.
const Anatomy = lazy(() => import('./Anatomy').catch(() => ({ default: Cues })));
/** Everything that explains one exercise: the pictures, its muscles and equipment, the steps, mistakes, safety and videos of it. */
export const HowTo = ({ x }: { x: Exercise }) => (
  <>
    <Demo key={x.id} x={x} />
    <Suspense fallback={<Cues x={x} />}><Anatomy x={x} /></Suspense>
    <a className="video" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`how to ${x.name} proper form`)}`} target="_blank" rel="noreferrer">Find a video on YouTube</a>
  </>
);
