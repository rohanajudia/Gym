// Pictures of the finished model from the front and the back, neutral and with every muscle lit, drawn by the app's own viewer.
// Needs Playwright with its Chromium. Usage: node pictures.mjs <work folder>
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright'), work = process.argv[2];
const server = await createServer({ root: fileURLToPath(new URL('../..', import.meta.url)), configFile: false, logLevel: 'error', server: { port: 4870, hmr: false, ws: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
try {
  await Promise.all(['front', 'back', 'front-lit', 'back-lit'].map(async (name) => {
    const page = await browser.newPage({ viewport: { width: 400, height: 1000 }, deviceScaleFactor: 3 });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`${server.resolvedUrls.local[0]}tools/body/pictures.html?side=${name.split('-')[0]}${name.endsWith('lit') ? '&lit' : ''}`);
    await page.waitForFunction(() => document.title === 'ready', null, { timeout: 25000 });
    await page.screenshot({ path: `${work}/${name}.png`, omitBackground: true });
  }));
} finally { await browser.close(); await server.close(); }
