import type { Muscle } from '../types';

export type Region =
  | 'chestU' | 'chest' | 'deltF' | 'deltS' | 'deltR' | 'cuff' | 'trapsU' | 'midback' | 'lats' | 'lower' | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques' | 'serratus' | 'glutes' | 'abductors' | 'adductors' | 'hipflex' | 'quads' | 'hams' | 'calves' | 'shins';

export interface RegionInfo {
  name: string;
  /** Its anatomical name. */
  latin: string;
  /** The wider group it counts for in the rest of the app. Used for exercises people add themselves. */
  muscle: Muscle;
  /** Bigger muscles are trained first. */
  size: 1 | 2 | 3;
  /** Where most of it can be seen. */
  side: 'front' | 'back' | 'both';
}
// The 24 muscle groups of the figure. The ids are the names of the meshes in muscles.glb.
export const REGIONS: Record<Region, RegionInfo> = {
  chestU: { name: 'Upper chest', latin: 'Pectoralis major, upper part', muscle: 'Chest', size: 3, side: 'front' },
  chest: { name: 'Chest', latin: 'Pectoralis major, middle and lower part', muscle: 'Chest', size: 3, side: 'front' },
  deltF: { name: 'Front delts', latin: 'Deltoid, front part', muscle: 'Front delts', size: 2, side: 'front' },
  deltS: { name: 'Side delts', latin: 'Deltoid, middle part', muscle: 'Side delts', size: 2, side: 'front' },
  deltR: { name: 'Rear delts', latin: 'Deltoid, rear part', muscle: 'Rear delts', size: 2, side: 'back' },
  cuff: { name: 'Rotator cuff', latin: 'Infraspinatus, teres minor, supraspinatus', muscle: 'Rotator cuff', size: 1, side: 'back' },
  trapsU: { name: 'Upper traps', latin: 'Trapezius, upper part', muscle: 'Traps', size: 2, side: 'back' },
  midback: { name: 'Mid back', latin: 'Trapezius, middle and lower part, rhomboids', muscle: 'Back', size: 3, side: 'back' },
  lats: { name: 'Lats', latin: 'Latissimus dorsi, teres major', muscle: 'Back', size: 3, side: 'back' },
  lower: { name: 'Lower back', latin: 'Erector spinae, multifidus', muscle: 'Lower back', size: 2, side: 'back' },
  biceps: { name: 'Biceps', latin: 'Biceps brachii, brachialis', muscle: 'Biceps', size: 2, side: 'front' },
  triceps: { name: 'Triceps', latin: 'Triceps brachii', muscle: 'Triceps', size: 2, side: 'back' },
  forearms: { name: 'Forearms', latin: 'Brachioradialis, wrist flexors and extensors', muscle: 'Forearms', size: 1, side: 'both' },
  abs: { name: 'Abs', latin: 'Rectus abdominis', muscle: 'Abs', size: 2, side: 'front' },
  obliques: { name: 'Obliques', latin: 'External oblique', muscle: 'Core', size: 1, side: 'front' },
  serratus: { name: 'Serratus', latin: 'Serratus anterior', muscle: 'Serratus', size: 1, side: 'front' },
  glutes: { name: 'Glutes', latin: 'Gluteus maximus', muscle: 'Glutes', size: 3, side: 'back' },
  abductors: { name: 'Outer hips', latin: 'Gluteus medius and minimus, tensor fasciae latae', muscle: 'Outer hips', size: 1, side: 'both' },
  adductors: { name: 'Inner thighs', latin: 'Adductors, gracilis, pectineus', muscle: 'Inner thighs', size: 1, side: 'front' },
  hipflex: { name: 'Hip flexors', latin: 'Iliopsoas, sartorius', muscle: 'Hip flexors', size: 1, side: 'front' },
  quads: { name: 'Quads', latin: 'Quadriceps femoris', muscle: 'Quads', size: 3, side: 'front' },
  hams: { name: 'Hamstrings', latin: 'Biceps femoris, semitendinosus, semimembranosus', muscle: 'Hamstrings', size: 3, side: 'back' },
  calves: { name: 'Calves', latin: 'Gastrocnemius, soleus', muscle: 'Calves', size: 2, side: 'back' },
  shins: { name: 'Shins', latin: 'Tibialis anterior, fibularis', muscle: 'Shins', size: 1, side: 'front' },
};
export const REGION_IDS = Object.keys(REGIONS) as Region[];
export const isRegion = (v: unknown): v is Region => typeof v === 'string' && Object.hasOwn(REGIONS, v);

export const GROUPS: [name: string, regions: Region[]][] = [
  ['Chest', ['chestU', 'chest', 'serratus']],
  ['Shoulders', ['deltF', 'deltS', 'deltR', 'cuff']],
  ['Back', ['lats', 'midback', 'trapsU', 'lower']],
  ['Arms', ['biceps', 'triceps', 'forearms']],
  ['Core', ['abs', 'obliques']],
  ['Hips', ['glutes', 'abductors', 'adductors', 'hipflex']],
  ['Legs', ['quads', 'hams', 'calves', 'shins']],
];
export const PRESETS: [name: string, regions: Region[]][] = [
  ['Push', ['chestU', 'chest', 'deltF', 'deltS', 'triceps']],
  ['Pull', ['lats', 'midback', 'deltR', 'biceps']],
  ['Legs', ['quads', 'hams', 'glutes', 'calves']],
  ['Upper body', ['chest', 'lats', 'midback', 'deltS', 'biceps', 'triceps']],
  ['Full body', ['chest', 'lats', 'deltS', 'quads', 'hams', 'glutes', 'abs']],
];
