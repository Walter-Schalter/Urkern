// Erzeugt die PNG-Symbole aus public/icon.svg
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const svg = readFileSync('public/icon.svg', 'utf8'); const b = await chromium.launch(); const p = await b.newPage();
for (const [n, s, pad] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-mask', 512, 0]]) {
  await p.setViewportSize({ width: s, height: s });
  await p.setContent(`<body style="margin:0;background:#140a3a">${svg.replace('<svg ', `<svg width="${s}" height="${s}" style="display:block;padding:${pad}px" `)}`);
  await p.screenshot({ path: `public/${n}.png` });
}
await b.close();
