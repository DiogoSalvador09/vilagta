import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await browser.newPage();
await page.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 180000 });
console.log(await page.evaluate(() => {
  const m = window.__vila.trees.group.children.find((m) => m.name === 'trees-stoneA' && m.material.normalMap);
  const g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ix = g.index.array;
  const out = [];
  for (let t = 0; t < 3; t++) {
    const [a, b, d] = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]];
    const v = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    const A = v(a), B = v(b), C = v(d);
    const e1 = B.map((x, k) => x - A[k]), e2 = C.map((x, k) => x - A[k]);
    const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    out.push({ fn, vn: [n[a * 3], n[a * 3 + 1], n[a * 3 + 2]], col: [c[a * 3], c[a*3+1]] });
  }
  return JSON.stringify({ out, mapImg: !!m.material.map?.image, side: m.material.side, cnt: m.count });
}));
await browser.close();
