// Which exercises have a picture. The files are made during the build by pictures/get.mjs, which reads the same list.
import list from '../../pictures/list.json';

export interface Picture {
  shape: 'tall' | 'square' | 'wide' | 'flat';
  /** The start and the end of a rep, or a single one for a position that is held. */
  files: string[];
  /** Where the picture differs from the exercise. */
  note?: string;
}
const single = (name: string) => /-(start|peak|main)$/.test(name);

export const PICTURES: Record<string, Picture | undefined> = Object.fromEntries(
  Object.entries<string[]>(list).map(([id, [name, shape, note]]) => [id, { shape: shape as Picture['shape'], files: (single(name) ? [1] : [1, 2]).map((n) => `pictures/${id}-${n}.webp`), note }]),
);
export const smallPicture = (id: string) => `pictures/small/${id}.webp`;
