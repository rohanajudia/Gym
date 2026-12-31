import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { astryx } from './vite.astryx.ts';

/** Writes sw.js with the list of files to keep offline, and a version that changes whenever any of them does. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const list = (dir: string) => readdirSync(`public/${dir}`).filter((f) => !f.endsWith('.txt')).map((f) => `${dir}/${f}`);
      const kept = ['manifest.webmanifest', ...list('icons'), ...list('fonts')], built = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !/about/.test(f));
      const hash = createHash('sha256').update([...built].sort().join());
      for (const f of kept) hash.update(readFileSync(`public/${f}`));
      hash.update(readFileSync('src/sw.js')).update(readFileSync('index.html'));
      const pictures = createHash('sha256');
      for (const f of readdirSync('pictures').sort()) pictures.update(readFileSync(`pictures/${f}`));
      const source = readFileSync('src/sw.js', 'utf8').replace("'__VERSION__'", `'${hash.digest('hex').slice(0, 12)}'`).replace("['__FILES__']", JSON.stringify(['./', ...built, ...kept], null, 2)).replace('__PICTURES__', pictures.digest('hex').slice(0, 12));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './', // Relative addresses, so the same build works in any folder.
  plugins: [astryx(), react(), offline()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: { main: 'index.html', about: 'about/index.html' },
      // React and Astryx rarely change. In a file of their own, they are not downloaded again with every app update.
      output: { codeSplitting: { groups: [{ name: 'library', test: /node_modules/, tags: ['$initial'] }] } },
    },
  },
});
