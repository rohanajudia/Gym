// Which exercises have a picture. The files are made during the build by pictures/get.mjs, which reads the same list.
import list from '../../pictures/list.json';

export interface Picture {
  shape: 'tall' | 'square' | 'wide' | 'flat';
  /** The start and the end of a rep, or a single one for a position that is held. */
  files: string[];
  /** The one that says the most on its own. */
  cover: string;
  /** Where the picture differs from the exercise. */
  note?: string;
}
type Row = [name: string, shape: Picture['shape'], more?: { cover?: 'start'; note?: string }];
const single = (name: string) => /-(start|peak|main)$/.test(name);

export const PICTURES: Record<string, Picture | undefined> = Object.fromEntries(
  Object.entries(list as unknown as Record<string, Row>).map(([id, [name, shape, more]]) => {
    const files = (single(name) ? [1] : [1, 2]).map((n) => `pictures/${id}-${n}.webp`);
    return [id, { shape, files, cover: more?.cover === 'start' ? files[0] : files[files.length - 1], note: more?.note }];
  }),
);
export const smallPicture = (id: string) => `pictures/small/${id}.webp`;
