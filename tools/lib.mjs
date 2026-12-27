import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname } from 'node:path';
export const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
/** liefert dist/ unter einem Unterpfad aus, wie GitHub Pages */
export async function serve(port = 0) {
  const srv = createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith('/Urkern/')) { r.writeHead(404).end(); return; }
    p = p.slice(8) || 'index.html'; try { const b = await readFile(join('dist', p)); r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(b); } catch { r.writeHead(404).end(); }
  });
  await new Promise((ok) => srv.listen(port, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${srv.address().port}/Urkern/`, close: () => new Promise((ok) => { srv.closeAllConnections(); srv.close(ok); }) };
}
export const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
export const PHONE = { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: 'de-DE' };
export function watch(page, errs) { page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|KHR_parallel_shader_compile|GL Driver|swiftshader|SwiftShader/i.test(m.text()))) errs.push(m.text()); }); page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); }
