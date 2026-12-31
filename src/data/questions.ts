import type { Answers, Joint } from '../types';

export const JOINT_NAMES: Record<Joint, string> = { s: 'shoulder', e: 'elbow or wrist', b: 'lower back', k: 'knee', h: 'hip' };

export type AnswerKey = Exclude<keyof Answers, 'cleared'>;
export interface Question {
  k: AnswerKey | 'goal' | 'days';
  /** Short name for the list of answers. */
  n: string;
  q: string;
  multi?: boolean;
  /** Can be left empty. */
  opt?: boolean;
  o: [value: string, label: string][];
}

export const GOALS: [string, string][] = [['both', 'Muscle and strength'], ['muscle', 'Bigger muscles'], ['strength', 'Strength first'], ['fit', 'General fitness']];
export const TIMES: [string, string][] = [['30', 'About 30 min'], ['45', 'About 45 min'], ['60', 'About 60 min'], ['75', 'About 75 min'], ['90', 'Up to 90 min']];

export const QUESTIONS: Question[] = [
  { k: 'goal', n: 'Goal', q: 'What do you want most?', o: GOALS },
  { k: 'days', n: 'Training days', q: 'Which days can you train?', o: [] },
  { k: 'time', n: 'Session length', q: 'How long do you want each session to be?', o: TIMES },
  { k: 'exp', n: 'Experience', q: 'How long have you trained with weights, without long gaps?', o: [['0', 'Under 3 months'], ['1', '3–12 months'], ['2', '1–2 years'], ['3', 'Over 2 years']] },
  { k: 'gap', n: 'Trained the last 2 months', q: 'Have you trained at least twice a week for the last 2 months?', o: [['y', 'Yes'], ['n', 'No']] },
  { k: 'lifts', n: 'Lifts you know', multi: true, opt: true, q: 'Which lifts can you do with good form, without a coach watching?', o: [['sq', 'Squat'], ['bp', 'Bench press'], ['rd', 'Romanian deadlift'], ['ro', 'Row'], ['oh', 'Overhead press']] },
  { k: 'push', n: 'Push-ups', q: 'How many clean push-ups can you do in one go?', o: [['0', 'Under 10'], ['1', '10–25'], ['2', 'Over 25']] },
  { k: 'pull', n: 'Pull-ups', q: 'How many full pull-ups?', o: [['0', '0'], ['1', '1–5'], ['2', '6 or more']] },
  { k: 'inj', n: 'Joints that hurt', multi: true, opt: true, q: 'Do any joints bother you, now or from an old injury?', o: [['s', 'Shoulder'], ['e', 'Elbow or wrist'], ['b', 'Lower back'], ['k', 'Knee'], ['h', 'Hip']] },
  { k: 'flag', n: 'Health', multi: true, opt: true, q: 'Do any of these apply to you?', o: [['heart', 'Heart condition or high blood pressure'], ['chest', 'Chest pain, fainting or dizziness with effort'], ['surg', 'Surgery or serious injury in the last 6 months'], ['pain', 'Joint pain at rest, or numbness'], ['doc', 'A doctor told me to limit exercise']] },
  { k: 'miss', n: 'Missing at your gym', multi: true, opt: true, q: 'Is anything missing or always busy at your gym?', o: [['bar', 'Barbell and rack'], ['cab', 'Cable machines'], ['leg', 'Leg press or hack squat'], ['mac', 'Other machines'], ['pub', 'Pull-up bar']] },
  { k: 'sleep', n: 'Sleep', q: 'How much do you usually sleep?', o: [['0', 'Under 6 hours'], ['1', '6–7 hours'], ['2', '7 hours or more']] },
];
