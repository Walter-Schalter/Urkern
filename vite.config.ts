import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Service Worker mit Dateiliste erzeugen: ein Cache je Version */
function serviceWorker(): Plugin {
  return {
    name: 'urkern-sw', apply: 'build',
    closeBundle() {
      const dir = join(import.meta.dirname, 'dist'); const files: string[] = [];
      const walk = (d: string): void => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(dir, p).replaceAll('\\', '/')); } };
      walk(dir);
      const list = files.filter((f) => f !== 'sw.js' && !f.endsWith('.map')).sort();
      const h = createHash('sha256'); for (const f of list) h.update(f).update(readFileSync(join(dir, f)));
      const src = readFileSync(join(import.meta.dirname, 'src/platform/sw.js'), 'utf8');
      writeFileSync(join(dir, 'sw.js'), src.replace('__VERSION__', h.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(list)));
    },
  };
}
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  define: { __BUILD__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'lokal') },
  plugins: [serviceWorker()],
});
