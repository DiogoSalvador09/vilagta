// Trees' render cost: draw calls / triangles with the trees group on vs off, per view, plus frame time.
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 180000 });
const views = { river: [[168, 3, 150], [135, 6, 40]], forest: [[-300, 3, 1150], [-360, 6, 1250]], west: [[-560, 4, 160], [-650, 4, 230]], town: [[60, 30, 120], [0, 0, 0]] };
for (const [name, [pos, look]] of Object.entries(views)) {
  const r = await page.evaluate(async ([pos, look]) => {
    const g = window.__vila;
    g.view(pos, look, 60);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(0)));
    const measure = async () => {
      await wait(1500);
      const inf = g.renderer.info; inf.autoReset = false; inf.reset(); await frame();
      const calls = inf.render.calls, tris = inf.render.triangles; inf.autoReset = true;
      const t0 = performance.now(); for (let i = 0; i < 60; i++) await frame();
      return { calls, tris, ms: +((performance.now() - t0) / 60).toFixed(2) };
    };
    const on = await measure();
    g.trees.group.visible = false;
    const off = await measure();
    g.trees.group.visible = true;
    return { on, off };
  }, [pos, look]);
  console.log(name, JSON.stringify(r));
}
await browser.close();
