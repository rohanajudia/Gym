// Pictures of the finished model, drawn by the app's own viewer. For each: how far the body is turned in degrees, and what is lit.
// Needs Playwright with its Chromium. Usage: node pictures.mjs <work folder>
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), work = process.argv[2];
const PICTURES = {
  front: [0, ''], back: [180, ''], 'front-lit': [0, 'all'], 'back-lit': [180, 'all'],
  // The arms cover the serratus from the front, so it has a picture of its own.
  aside: [43, 'serratus'],
  // The card on the Today screen, and the two figures on the landing page.
  card: [0, 'chestU,chest,biceps,abs'], one: [-26, 'chestU,chest,deltF,abs'], two: [154, 'lats,midback,deltR,triceps'],
};
const server = await createServer({ root: fileURLToPath(new URL('../..', import.meta.url)), configFile: false, logLevel: 'error', server: { port: 4870, hmr: false, ws: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
try {
  await Promise.all(Object.entries(PICTURES).map(async ([name, [yaw, lit]]) => {
    const page = await browser.newPage({ viewport: { width: 400, height: 1000 }, deviceScaleFactor: 3 });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`${server.resolvedUrls.local[0]}tools/body/pictures.html?yaw=${yaw}&lit=${lit}`);
    await page.waitForFunction(() => document.title === 'ready', null, { timeout: 25000 });
    await page.screenshot({ path: `${work}/${name}.png`, omitBackground: true });
  }));
} finally { await browser.close(); await server.close(); }
