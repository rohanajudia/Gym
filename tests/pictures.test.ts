import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import hints from '../pictures/hints.json';
import list from '../pictures/list.json';
import { LIBRARY } from '../src/data/exercises';
import { PICTURES, smallPicture } from '../src/data/pictures';
import { cleanState } from '../src/logic/saved';
import { planFor } from '../src/logic/plan';
import { picturesFor } from '../src/offline';

const text = (file: string) => readFileSync(file, 'utf8');
const NONE = ['macpull', 'rearraise', 'lpcalf', 'kneelpress', 'lowfly', 'cabext', 'sideext', 'kneeext', 'yraise', 'woodchop', 'sidebend', 'cabpunch', 'cabknee', 'slraise', 'tibraise', 'heelwalk'];

describe('exercise pictures', () => {
  test('belong to real exercises, and only the known ones have none', () => {
    expect(Object.keys(list).filter((id) => !LIBRARY[id])).toEqual([]);
    expect(Object.keys(LIBRARY).filter((id) => !PICTURES[id]).sort()).toEqual([...NONE].sort());
    for (const [id, p] of Object.entries(PICTURES)) {
      expect(p!.shape, id).toMatch(/^(tall|square|wide|flat)$/);
      expect(p!.files, id).toEqual(p!.files.length > 1 ? [`pictures/${id}-1.webp`, `pictures/${id}-2.webp`] : [`pictures/${id}-1.webp`]);
    }
  });
  test('show a start and an end, or a single one for what is held', () => {
    expect(PICTURES.squat).toMatchObject({ files: ['pictures/squat-1.webp', 'pictures/squat-2.webp'], cover: 'pictures/squat-2.webp' });
    expect(PICTURES.deadlift!.cover).toBe('pictures/deadlift-1.webp');
    expect(PICTURES.pushdown!.note).toMatch(/rope/);
    for (const id of ['plank', 'sideplank', 'wallsit', 'deadhang', 'farmer']) expect(PICTURES[id]!.files, id).toHaveLength(1);
  });
  test('hints are for pictures that are used', () => {
    const names = Object.values(list).map((x) => String(x[0]));
    for (const id of hints.turned) expect(PICTURES[id]?.files, id).toHaveLength(2);
    for (const name of Object.keys(hints.cut)) expect(names.includes(name) || names.includes(name.replace(/-(start|peak|main)$/, '')), name).toBe(true);
  });
  test('stay out of the source code and carry their credit, as their licence asks', () => {
    expect(text('.gitignore').split('\n')).toContain('public/pictures');
    for (const file of ['README.md', 'about/index.html', 'src/screens/Library.tsx']) {
      expect(text(file), file).toContain('https://repdb.co');
      expect(text(file), file).toContain('Exercise data by RepDB (repdb.co)');
    }
  });
  test('the ones a person needs are kept for training without signal', () => {
    const { p } = cleanState({ p: { a: { exp: '3', gap: 'y', lifts: [], push: '2', pull: '2', inj: [], flag: [], miss: [], time: '75', sleep: '2' }, days: [0, 2, 4], custom: { 'own-a': { id: 'own-a', name: 'Mine', items: [{ x: 'facepull', n: 3, lo: 12, hi: 15, r: 60 }, { x: 'woodchop', n: 3, lo: 12, hi: 15, r: 60 }] } } } });
    const files = picturesFor(p), planned = p.days.flatMap((d) => planFor(p, d).map((e) => e.x.id));
    for (const id of Object.keys(PICTURES)) expect(files).toContain(smallPicture(id));
    for (const id of planned) for (const file of PICTURES[id]?.files ?? []) expect(files, id).toContain(file);
    expect(files).toContain('pictures/facepull-2.webp');
    expect(new Set(files).size).toBe(files.length);
    expect(files.length).toBeLessThan(Object.keys(PICTURES).length + 2 * (planned.length + 1) + 1);
    expect(picturesFor(cleanState({}).p)).toHaveLength(Object.keys(PICTURES).length);
  });
  test('are cut out: the light blue goes, the drawing stays', async () => {
    const { cut } = await import(/* @vite-ignore */ new URL('../pictures/cut.mjs', import.meta.url).href) as { cut: (file: Buffer, hints?: object) => Promise<{ data: Uint8Array; w: number; h: number }> };
    const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dcebf7"/><rect x="88" y="48" width="80" height="150" rx="12" fill="#f2b48c" stroke="#23232b" stroke-width="5"/></svg>';
    const { data, w, h } = await cut(await sharp(Buffer.from(drawing)).png().toBuffer()), alpha = (x: number, y: number) => data[(y * w + x) * 4 + 3];
    expect([w, h]).toEqual([256, 256]);
    expect([alpha(6, 6), alpha(250, 250), alpha(40, 128)]).toEqual([0, 0, 0]);
    expect([alpha(128, 120), alpha(100, 60), alpha(88, 120)]).toEqual([255, 255, 255]);
  });
});
