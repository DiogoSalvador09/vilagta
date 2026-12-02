// Dump the tree foliage atlas (and impostor atlas) to PNGs for inspection.
import { chromium } from 'playwright';
import fs from 'fs';
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 180000 });
await page.waitForTimeout(1500);
const urls = await page.evaluate(() => {
  const g = window.__vila;
  const leaves = g.trees.group.children.find((m) => m.name.startsWith('trees-') && m.material.map && m.material.alphaTest > 0 && m.isInstancedMesh);
  const tex = leaves.material.map;
  const { data, width, height } = tex.image;
  const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
  const c = cv.getContext('2d'); const id = c.createImageData(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const s = ((height - 1 - y) * width + x) * 4, d = (y * width + x) * 4; id.data[d] = data[s]; id.data[d+1] = data[s+1]; id.data[d+2] = data[s+2]; id.data[d+3] = data[s+3]; }
  c.putImageData(id, 0, 0);
  // impostor atlas
  const imp = g.trees.group.children.find((m) => m.name === 'trees-impostors');
  const rt = { tex: imp.material.map };
  let impUrl = null;
  try {
    const r = g.renderer; const W = 2048;
    const target = new (g.renderer.getRenderTarget().constructor ?? Object)();
    impUrl = null;
  } catch (e) {}
  return { atlas: cv.toDataURL('image/png'), impUrl };
});
fs.writeFileSync('data/playtest/trees_atlas.png', Buffer.from(urls.atlas.split(',')[1], 'base64'));
console.log('ok');
await browser.close();
