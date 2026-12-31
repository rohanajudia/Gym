// Workouts outside the weekly plan: which exercises train a muscle, and how to put a sensible session together from them.
import { DETAILS, type Detail } from '../data/details';
import { LIBRARY } from '../data/exercises';
import { GROUPS, PRESETS, REGION_IDS, REGIONS, type Region } from '../data/regions';
import { TEMPLATES } from '../data/workouts';
import type { AppState, CustomItem, Exercise, Profile } from '../types';
import { fromIso, iso } from './dates';
import { doneSets, live } from './log';
import { doseFor, exercise, hasGear, irritates, itemsOf, levelOf, minutes, tooHard } from './plan';
import { KINDS, LIMITS } from './saved';

/** Exercises that do the same job. A session holds one of each before it repeats any. */
export const ALIKE = [
  'bench dbbench mpress floor', 'incbar incdb incsmith', 'pushup incpush decpush', 'dip', 'cfly pecdeck squeeze', 'lowfly',
  'ohp dbohp macohp landmine kneelpress', 'frontraise', 'latdb latcab latmac', 'uprow', 'revpec facepull rearraise', 'cabext sideext kneeext',
  'pullup chinup pulldown npulldown asspull', 'cabrow macrow onearm', 'csrow barrow invrow', 'sapd pullover macpull', 'yraise', 'dbshrug barshrug',
  'backext goodmorning', 'birddog superman', 'deadlift rdl dbrdl cabpull', 'ezcurl dbcurl cabcurl', 'incurl', 'preacher conc', 'hammer ropeham cross revcurl',
  'pushdown kick', 'skull ohcab ohdb', 'cgbench diamond', 'wristcurl', 'revwrist', 'farmer deadhang',
  'ccrunch macrunch crunch', 'rcrunch hkr capt legraise', 'plank deadbug', 'bicycle russian woodchop', 'pallof sideplank', 'sidebend',
  'scappush', 'cabpunch floorpunch', 'thrust macthrust slbridge bridge', 'longbridge', 'cabkick', 'abmachine cababd sidelift', 'admachine cabadd', 'copen', 'sumosq',
  'cabknee march slraise', 'squat hack legpress goblet frontsq bwsquat cyclist', 'lunge bss stepup', 'legext wallsit', 'securl lycurl slider ballcurl nordic',
  'stcalf lpcalf slcalf', 'secalf dbseat', 'tibraise dbtib heelwalk',
].map((row) => row.split(' '));
const jobOf = Object.fromEntries(ALIKE.flatMap((ids, n) => ids.map((id) => [id, n])));

/** How good a first choice an exercise is: what the suggested workouts open a place with, then what else they use. */
const worth: Record<string, number> = {};
for (const { slots } of Object.values(TEMPLATES)) for (const { options } of slots) options.forEach((id, i) => { worth[id] = Math.max(worth[id] ?? 0, i ? 0.7 : 2); });
for (const id of 'incbar ohp dip chinup barrow dbshrug barshrug cabext farmer wristcurl backext woodchop cabpunch abmachine admachine cabknee tibraise cgbench'.split(' ')) worth[id] = 1.2;
// A fly after two presses does more for the chest than a third press.
worth.cfly = 2.2;
worth.pushup = 1;
/** Too light to build muscle for someone who has trained for a while. */
const EASY = 'incpush stepup longbridge bwsquat bridge crunch superman birddog march slraise heelwalk'.split(' ');

/** Muscles, equipment and safety for an exercise. One that someone added themselves only has what they entered. */
export const infoOf = (x: Exercise): Omit<Detail, 'skill'> & { skill?: Detail['skill'] } =>
  DETAILS[x.id] ?? { main: REGION_IDS.filter((r) => REGIONS[r].muscle === x.muscle), help: [], needs: x.bodyweight ? [] : [KINDS.find((k) => k[0] === x.gear)?.[2] ?? 'Machine'], mistakes: [], safety: [] };

/** Everything there is to choose from, with the person's own exercises first. */
export const allExercises = (p: Profile) => [...Object.values(p.own).filter((x) => !x.gone), ...Object.values(LIBRARY)];
const overlap = (a: Region[], b: Region[]) => a.filter((r) => b.includes(r)).length;

/** Exercises that train a muscle directly, the most useful first. One that only helps with it is not included. */
export function exercisesFor(p: Profile, region: Region, chosen: Region[] = [region]): Exercise[] {
  const { intermediate } = levelOf(p), hard = tooHard(p), big = REGIONS[region].size > 2 || region === 'deltF';
  const score = (x: Exercise) => {
    const { main, help, skill } = infoOf(x);
    return (main[0] === region ? 3 : 0) + (worth[x.id] ?? 0) + overlap(main, chosen) * 0.5 + overlap(help, chosen) * 0.1 + (x.compound && big ? 1 : 0) + (p.own[x.id] ? 1 : 0)
      - (intermediate ? (EASY.includes(x.id) ? 2 : 0) : skill === 'Advanced' ? 6 : skill === 'Intermediate' ? 1.5 : 0) - (hard.has(x.id) ? 4 : 0) - (irritates(p, x).length ? 20 : 0);
  };
  return allExercises(p).filter((x) => infoOf(x).main.includes(region)).map((x) => [x, score(x)] as const).sort((a, b) => b[1] - a[1]).map(([x]) => x);
}

/** Exercises that could stand in for another one, those that do the same job first. */
export function similar(p: Profile, x: Exercise, used: string[]): Exercise[] {
  const { main } = infoOf(x), job = (o: Exercise) => (jobOf[o.id] === jobOf[x.id] ? 0 : 1);
  return exercisesFor(p, main[0], main).filter((o) => o.id !== x.id && !used.includes(o.id) && infoOf(o).main[0] === main[0] && hasGear(p, o) && !irritates(p, o).length).sort((a, b) => job(a) - job(b)).slice(0, 6);
}

/** Big lifts first while fresh. Grip, calves and abs last, because the other lifts need them. */
function order(list: Exercise[]): Exercise[] {
  const rank = (x: Exercise) => {
    const [first] = infoOf(x).main;
    return (x.compound ? 0 : 10) - REGIONS[first].size * 2 - (x.gear === 'bar' ? 0.5 : 0) - (worth[x.id] ?? 0) * 0.1 + (['abs', 'obliques', 'forearms', 'calves', 'shins', 'lower'].includes(first) ? 8 : 0);
  };
  return [...list].sort((a, b) => rank(a) - rank(b));
}

const minutesOf = (p: Profile, items: CustomItem[]) => minutes(p, itemsOf(p, items));

/** A whole session for the chosen muscles that fits the person's time, equipment and joints. With `random`, one of the many that would. */
export function suggest(p: Profile, chosen: Region[], random?: () => number): CustomItem[] {
  const time = Number(p.a.time ?? 75), most = Math.min(LIMITS.items, Math.max(chosen.length, Math.round(time / 12) + 1)), each = chosen.length === 1 ? 4 : 3;
  const work = {} as Record<Region, number>, jobs = new Set<number | undefined>(), out: Exercise[] = [];
  const { intermediate } = levelOf(p), hard = tooHard(p), prefer = (list: Exercise[], test: (x: Exercise) => boolean) => { const good = list.filter(test); return good.length ? good : list; };
  const fits = (r: Region) => {
    const all = exercisesFor(p, r, chosen).filter((x) => !out.includes(x) && hasGear(p, x) && !irritates(p, x).length);
    // Something within reach that is mostly about the chosen muscles. A deadlift trains the lower back, but doesn't belong in a session for the core.
    return prefer(prefer(all, (x) => intermediate || (infoOf(x).skill !== 'Advanced' && !hard.has(x.id))), (x) => chosen.includes(infoOf(x).main[0]));
  };
  while (out.length < most) {
    // Every muscle gets an exercise of its own. After that, whichever has had the least work for its size comes next.
    const own = (r: Region) => out.some((x) => infoOf(x).main.includes(r)), open = chosen.filter((r) => (work[r] ?? 0) < Math.min(each, REGIONS[r].size + 1) && fits(r).length), missing = open.filter((r) => !own(r));
    const next = (missing.length ? missing : open).sort((a, b) => (missing.length ? 0 : (work[a] ?? 0) / REGIONS[a].size - (work[b] ?? 0) / REGIONS[b].size) || REGIONS[b].size - REGIONS[a].size)[0];
    if (!next) break;
    const all = fits(next), fresh = all.filter((x) => !jobs.has(jobOf[x.id])), list = fresh.length ? fresh : all;
    // Nothing new left for this muscle, and it has been trained: that is enough.
    if (!fresh.length && (work[next] ?? 0) >= 1 && chosen.length > 1) { work[next] = 9; continue; }
    const x = list[random ? Math.floor(random() * Math.min(4, list.length)) : 0];
    out.push(x);
    jobs.add(jobOf[x.id]);
    for (const r of infoOf(x).main) work[r] = (work[r] ?? 0) + 1;
    for (const r of infoOf(x).help) work[r] = (work[r] ?? 0) + 0.3;
  }
  let items: CustomItem[] = order(out).map((x, i) => ({ x: x.id, ...doseFor(p, x, i === 0) }));
  // Too long: no fourth sets, then fewer lifts as long as every muscle keeps one, then fewer sets of the small lifts and at last of the big ones.
  while (minutesOf(p, items) > time + 4) {
    const back = [...items].reverse(), mains = (i: CustomItem) => infoOf(exercise(p, i.x)!).main;
    const spare = items.length > 3 && back.find((i) => mains(i).every((r) => !chosen.includes(r) || items.some((z) => z !== i && mains(z).includes(r))));
    const long = back.find((i) => i.n > 3) ?? (spare ? undefined : back.find((i) => i.n > 2 && !exercise(p, i.x)?.compound) ?? back.find((i) => i.n > 2));
    if (long) items = items.map((i) => (i === long ? { ...i, n: i.n - 1 } : i));
    else if (spare) items = items.filter((i) => i !== spare);
    else break;
  }
  return items;
}

/** Muscles trained hard today or yesterday. */
export function tired(s: AppState): Region[] {
  const since = new Date();
  since.setDate(since.getDate() - 1);
  const sets = {} as Record<Region, number>;
  for (const t of live(s)) if (t.d >= iso(since)) for (const id of Object.keys(t.sets)) { const x = exercise(s.p, id); if (x) for (const r of infoOf(x).main) sets[r] = (sets[r] ?? 0) + doneSets(t, id).length; }
  return REGION_IDS.filter((r) => sets[r] >= 3);
}

/** Muscles for a random workout: one big group and two smaller ones, leaving out what was just trained. */
export function surprise(s: AppState, random: () => number = Math.random): Region[] {
  const skip = tired(s), mix = <T,>(list: T[]) => list.map((v) => [v, random()] as const).sort((a, b) => a[1] - b[1]).map(([v]) => v);
  const from = (name: string, n: number) => mix(GROUPS.find((g) => g[0] === name)![1].filter((r) => !skip.includes(r) && REGIONS[r].size > 1 && exercisesFor(s.p, r).some((x) => hasGear(s.p, x) && !irritates(s.p, x).length))).slice(0, n);
  const big = mix(['Chest', 'Back', 'Legs']).map((g) => from(g, 2)).find((r) => r.length) ?? [], small = mix(['Shoulders', 'Arms', 'Core', 'Hips']).map((g) => from(g, 1)).filter((r) => r.length).slice(0, 2).flat();
  const found = [...big, ...small];
  // Everything was trained in the last two days: pick what was trained longest ago instead of nothing.
  return found.length ? REGION_IDS.filter((r) => found.includes(r)) : mix(['abs', 'calves', 'biceps', 'triceps'] as Region[]).slice(0, 2);
}

/** The muscles a list of exercises trains, and the ones that help. */
export function trained(p: Profile, ids: string[]): { main: Region[]; help: Region[] } {
  const all = ids.map((id) => exercise(p, id)).filter((x): x is Exercise => !!x).map(infoOf), main = REGION_IDS.filter((r) => all.some((d) => d.main.includes(r)));
  return { main, help: REGION_IDS.filter((r) => !main.includes(r) && all.some((d) => d.help.includes(r))) };
}
/** What a workout is for: the chosen muscles it trains, and the main muscle of everything else in it. */
export function targets(p: Profile, ids: string[], chosen: Region[]): Region[] {
  const lead = ids.map((id) => exercise(p, id)).filter((x): x is Exercise => !!x).map((x) => infoOf(x).main[0]);
  return trained(p, ids).main.filter((r) => chosen.includes(r) || lead.includes(r));
}
/** Everything to have at hand, each thing once. */
export const equipment = (p: Profile, ids: string[]) => [...new Set(ids.flatMap((id) => { const x = exercise(p, id); return x ? infoOf(x).needs : []; }))];

/** "Chest, triceps and abs" */
export const inWords = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
/** Equipment as one phrase, such as "Barbell and bench press rack". */
export const listed = (needs: string[]) => inWords(needs.map((n, i) => (i && /^[A-Z][a-z]/.test(n) && !/^S(mith|wiss)/.test(n) ? n[0].toLowerCase() + n.slice(1) : n)));
export const names = (regions: Region[]) => { const t = inWords(regions.map((r) => REGIONS[r].name.toLowerCase())); return t.charAt(0).toUpperCase() + t.slice(1); };

/** A short name for a workout, made from its muscles. */
export function nameFor(regions: Region[]): string {
  const same = (list: Region[]) => list.length === regions.length && list.every((r) => regions.includes(r));
  const known = PRESETS.find((x) => same(x[1])) ?? GROUPS.find((x) => same(x[1]));
  if (known) return known[0];
  if (!regions.length) return 'My workout';
  const all = regions.map((r, i) => (i ? REGIONS[r].name.toLowerCase() : REGIONS[r].name)), full = all.join(', ');
  return full.length <= LIMITS.name ? full : `${all[0]} + ${all.length - 1} more`;
}

/** How long ago a date was, in days. */
export const daysAgo = (d: string) => Math.round((+fromIso(iso(new Date())) - +fromIso(d)) / 864e5);
