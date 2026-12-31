import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { flatten, prune, slim, usedClasses } from '../vite.astryx';

const CORE = 'node_modules/@astryxdesign/core/dist/astryx.css', THEME = 'src/themes/gym/gym.css';

describe('the Astryx styles that ship', () => {
  test('rules for unused classes go, everything else stays', () => {
    const css = '@layer a, b;@layer a{.xon{color:red}.xoff{color:blue}.xon.xoff{top:0}@media (hover:hover){.xoff:hover{left:0}}@media print{.xon{left:1px}}}.astryx-tab{top:1px}@keyframes xspin{to{rotate:1turn}}';
    expect(prune(css, new Set(['xon']))).toBe('@layer a, b;@layer a{.xon{color:red}@media print{.xon{left:1px}}}.astryx-tab{top:1px}@keyframes xspin{to{rotate:1turn}}');
  });
  test('dark values replace light-dark(), and @scope is gone, for older phones', () =>
    expect(flatten('@scope ([data-astryx-theme="gym"]) to ([data-astryx-theme]){:scope{--a:light-dark(rgb(0,0,0), rgb(1,2,3));--b:light-dark(#fff,light-dark(#000,#111))}}')).toBe('@media all{[data-astryx-theme]{--a:rgb(1,2,3);--b:#111}}'));
  test('every class the controls use keeps its rules, in much less space', () => {
    const used = usedClasses(), names = (css: string) => new Set([...css.matchAll(/\.(x[\w-]+)/g)].map((m) => m[1])), before = readFileSync(CORE, 'utf8'), after = slim(before, used);
    const lost = [...names(before)].filter((n) => used.has(n) && !names(after).has(n));
    // A rule can need two classes, and one of them may belong to a control this app does not use.
    expect(lost.filter((n) => new RegExp(`\\.${n}(?![\\w-]|[^{},]*\\.x)`).test(before))).toEqual([]);
    expect(after.length).toBeLessThan(before.length / 2);
    for (const css of [after, slim(readFileSync(THEME, 'utf8'), used)]) expect(css).not.toMatch(/light-dark\(|@scope/);
  });
});
