import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

const CORE = 'node_modules/@astryxdesign/core/dist';
const bare = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '');

/** Every style class named by the Astryx controls this app imports, and by the files those import. */
export function usedClasses(): Set<string> {
  const seen = new Set<string>(), names = new Set<string>();
  const read = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = bare(readFileSync(file, 'utf8'));
    for (const [name] of code.matchAll(/\bx[\w-]+/g)) names.add(name);
    for (const [, to] of code.matchAll(/(?:from|import)\s*\(?["'](\.[^"']+)["']/g)) read(join(dirname(file), to));
  };
  for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const [, part] of readFileSync(`src/${file}`, 'utf8').matchAll(/'@astryxdesign\/core\/(\w+)'/g)) read(`${CORE}/${part}/index.js`);
  }
  return names;
}

/** Leaves out rules that can never match, because they need a class nobody uses. */
export function prune(css: string, used: Set<string>): string {
  let out = '', at = 0;
  while (at < css.length) {
    const open = css.indexOf('{', at), semi = css.indexOf(';', at);
    if (open < 0) break;
    if (semi >= 0 && semi < open) { out += css.slice(at, semi + 1); at = semi + 1; continue; }
    let end = open + 1;
    for (let depth = 1; depth; end++) { if (css[end] === '{') depth++; else if (css[end] === '}') depth--; }
    const head = css.slice(at, open).trim(), body = css.slice(open + 1, end - 1);
    at = end;
    if (/^@(layer|media|supports|container|starting-style)/.test(head)) {
      const inner = prune(body, used);
      if (inner.trim()) out += `${head}{${inner}}`;
    } else if ([...head.matchAll(/\.(x[\w-]+)/g)].every(([, name]) => used.has(name))) out += `${head}{${body}}`;
  }
  return out;
}

/** Writes the rules so older phones read them too. The app has one dark theme, so it needs neither `light-dark()` nor `@scope`. */
export function flatten(css: string): string {
  let out = css.replace(/@scope \(([^)]+)\) to \([^)]+\)/g, '@media all').replaceAll(':scope', '[data-astryx-theme]');
  for (let from; (from = out.indexOf('light-dark(')) >= 0;) {
    let end = from + 11, comma = 0;
    for (let depth = 1; depth; end++) { if (out[end] === '(') depth++; else if (out[end] === ')') depth--; else if (out[end] === ',' && depth === 1) comma ||= end; }
    out = out.slice(0, from) + out.slice(comma + 1, end - 1).trim() + out.slice(end);
  }
  return out;
}

export const slim = (css: string, used: Set<string>) => flatten(prune(bare(css), used));

/** Ships only the parts of Astryx that this app uses. The neutral theme is needed to build ours, but at run time it would only add an icon library. */
export function astryx(): Plugin {
  return {
    name: 'astryx',
    enforce: 'pre',
    resolveId: (id) => (id === '@astryxdesign/theme-neutral' ? '\0no-icons' : null),
    load: (id) => (id === '\0no-icons' ? 'export const neutralTheme = { icons: {} };' : null),
    transform: (code, id) => (/@astryxdesign\/core\/.*\.css$|themes\/gym\/gym\.css$/.test(id) ? { code: slim(code, usedClasses()), map: null } : null),
  };
}
