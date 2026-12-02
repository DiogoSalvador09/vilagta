// Several headless screenshots of the trees from one page load, plus draw calls / fps per view.
// Usage: node tools/tree-shots.mjs <prefix> [views...]   views: river praca west forest forestfar night golden top
import { chromium } from 'playwright';
const [prefix = 'data/playtest/trees', ...want] = process.argv.slice(2);
const VIEWS = {
  river: { pos: [168, 3, 150], look: [135, 6, 40], fov: 55, sky: 2 },
  riverclose: { pos: [150, 2.2, 95], look: [138, 7, 60], fov: 60, sky: 2 },
  praca: { pos: [45, 12, 45], look: [0, 2, 0], fov: 55, sky: 2 },
  west: { pos: [-560, 4, 160], look: [-650, 4, 230], fov: 60, sky: 2 },
  forest: { pos: [-300, 3, 1150], look: [-360, 6, 1250], fov: 60, sky: 2 },
  forestfar: { pos: [-200, 40, 800], look: [-400, 0, 1300], fov: 55, sky: 2 },
  golden: { pos: [168, 3, 150], look: [135, 6, 40], fov: 55, sky: 3 },
  night: { pos: [168, 3, 150], look: [135, 6, 40], fov: 55, sky: 6 },
  top: { pos: [60, 60, 120], look: [0, 0, 0], fov: 55, sky: 1 },
};
const list = want.length ? want : ['river', 'praca', 'west', 'forest'];
const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', (m) => { if (!['log', 'info', 'debug'].includes(m.type())) logs.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto(process.env.URL ?? 'http://localhost:5199/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__vila, null, { timeout: 180000 }).catch(() => logs.push('never loaded'));
await page.evaluate(() => { document.getElementById('help')?.classList.add('off'); });
if (process.env.PRE) console.log('pre:', await page.evaluate(process.env.PRE).catch((e) => 'ERR ' + e.message));
for (const name of list) {
  const v = VIEWS[name];
  if (!v) { console.log('unknown view', name); continue; }
  const r = await page.evaluate(async (v) => {
    const g = window.__vila;
    await g.setSky(v.sky);
    g.view(v.pos, v.look, v.fov);
    await new Promise((r) => setTimeout(r, 2500));
    const inf = g.renderer.info;
    inf.autoReset = false; inf.reset();
    await new Promise((r) => requestAnimationFrame(() => r(0)));
    const calls = inf.render.calls, tris = inf.render.triangles;
    inf.autoReset = true;
    const fps = g.info().fps;
    let tc = 0; g.trees?.group?.children?.forEach((m) => { if (m.count) tc += m.count; });
    return { fps, calls, tris, treeInstances: tc };
  }, v).catch((e) => 'ERR ' + e.message);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${prefix}_${name}.png` });
  console.log(name, JSON.stringify(r));
}
const shown = logs.filter((l) => !/warning X4000|PCFSoft/.test(l)).map((l) => l.slice(0, 600)).slice(0, 12);
console.log(shown.length ? shown.join('\n') : 'no errors');
await browser.close();
